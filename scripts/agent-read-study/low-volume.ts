import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, rm, statfs, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { persistedJsonDigest, sha256 } from '@weftlet/core';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { FusekiPublications, generation } from '../../src/storage/fuseki/publication.js';
import { fusekiVolumeGuard } from '../../src/storage/fuseki/volume.js';
import { Dataset, GenerationReader } from './reader.js';

const [endpoint, volume, work, phase] = process.argv.slice(2);
if (!endpoint || !/^http:\/\/127\.0\.0\.1:\d+\/study$/.test(endpoint) || !volume || !work)
  throw Error('Expected a disposable loopback dataset, mounted volume and fixture workspace');
const db = new Dataset(endpoint);
const repository = 'public/space-test', scope = 'ci';
const publication = new FusekiPublications(db, repository, scope);

async function bundle(id: string) {
  const raw = explorerFixture(600);
  const facts = raw.facts.map(f => ({ ...f, snapshotId: id }));
  const snapshot = { ...raw, facts, manifest: { ...raw.manifest, repositoryId: repository, snapshotId: id,
    extractorVersions: { assembly: 'standalone-graph-v12' }, configurationDigest: sha256('fixture'),
    contentDigest: persistedJsonDigest(facts) } };
  const directory = join(work!, id);
  await mkdir(directory);
  const data = JSON.stringify(snapshot), bytes = Buffer.byteLength(data);
  const manifest = JSON.stringify({ format: 'weftlet-snapshot-bundle', version: 1, snapshot: snapshot.manifest,
    exportingToolkitVersion: 'public-fixture', persistedGraphDigest: persistedJsonDigest(snapshot), payloadBytes: bytes,
    files: [{ name: 'snapshot.json', bytes, sha256: sha256(data) }] });
  await writeFile(join(directory, 'snapshot.json'), data);
  await writeFile(join(directory, 'manifest.json'), manifest);
  return { directory, hash: sha256(manifest), proof: facts[0]! };
}
function installed(...args: string[]) {
  const cli = process.env.WEFTLET_QUALIFIED_CLI;
  if (!cli) throw Error('Pack and install the candidate before starting the volume drill');
  return JSON.parse(execFileSync(process.execPath, [cli, 'hosted', ...args],
    { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));
}
function publish(settings: string, input: Awaited<ReturnType<typeof bundle>>, previous: string) {
  return installed('publish', '--settings', settings, '--bundle', input.directory,
    '--expect-digest', input.hash, '--expect-head', previous);
}

if (phase === 'verify-restored') {
  const { first, second, proof } = JSON.parse(await readFile(join(work, 'pressure-recovery.json'), 'utf8'));
  assert.equal((await publication.resolve()).revision, second.revision);
  assert.equal((await publication.resolve('A')).evidenceDigest, first.evidenceDigest);
  const reader = await GenerationReader.open(db, repository, scope);
  try {
    assert.deepEqual((await reader.service().discovery.fact({ snapshotId: 'B', factId: proof.id })).fact, proof);
  } finally { await reader.close(); }
  console.log('Recovered on a separate filesystem: original revision, current proof and historical evidence.');
} else if (phase === 'pressure') {
  const disk = await statfs(volume);
  const MiB = 1024 ** 2;
  assert.equal(disk.type, 0x01021994, 'Space-pressure fixture requires a dedicated Linux tmpfs');
  assert.equal(disk.bsize * disk.blocks, 128 * MiB, 'Use a fresh 128 MiB test mount');
  const floor = 16 * MiB;
  const checkSpace = await fusekiVolumeGuard(volume, floor);
  const split = join(work, 'split-layout-control');
  await mkdir(split);
  await writeFile(join(split, 'tdb.lock'), '');
  await symlink(volume, join(split, 'Data-0001'));
  await assert.rejects((await fusekiVolumeGuard(split, floor))(), /same volume/);
  const settings = join(work, 'publisher.json');
  await writeFile(settings, JSON.stringify({ endpoint, repository, scope, volume, minimumAvailableBytes: floor }));

  const a = await bundle('A'), b = await bundle('B');
  const first = publish(settings, a, 'new');
  assert.deepEqual(installed('status', '--settings', settings), {
    repository, scope, snapshotId: 'A', revision: first.revision, evidenceDigest: first.evidenceDigest
  });
  // A legacy published generation can lack an explicit snapshot registration.
  const registration = `GRAPH <urn:weftlet:publication:v1> { ${generation(repository, 'A')} <urn:weftlet:publication:snapshot> "A" }`;
  await db.update(`DELETE DATA { ${registration} }`);
  try {
    assert.deepEqual(installed('status', '--settings', settings), {
      repository, scope, snapshotId: null, revision: first.revision, evidenceDigest: first.evidenceDigest
    });
  } finally { await db.update(`INSERT DATA { ${registration} }`); }
  assert.throws(() => installed('publish', '--settings', settings, '--bundle', b.directory,
    '--expect-digest', b.hash, '--expect-head', first.revision, '--max-bytes', '1'), /oversized/);
  const pressureFile = join(dirname(volume), 'test-pressure');
  async function occupy() {
    // The runner owns this directory on the checked test mount. Leave room for reader leases and journal cleanup.
    const now = await statfs(volume!);
    const allocate = now.bavail * now.bsize - 8 * MiB;
    assert.ok(allocate > 0 && allocate < 128 * MiB);
    await writeFile(pressureFile, '', { flag: 'wx' });
    execFileSync('fallocate', ['-l', String(allocate), pressureFile]);
    const pressured = await statfs(volume!);
    const availableBytes = pressured.bavail * pressured.bsize;
    assert.ok(availableBytes > 0 && availableBytes < floor);
    console.log(JSON.stringify({ availableBytes, floorBytes: floor }));
  }
  const resume = () => stageFusekiBundle(db, b.directory, b.hash, undefined, { repository, checkSpace });
  try {
    await assert.rejects(stageFusekiBundle(db, b.directory, b.hash, undefined,
      { repository: 'public/other', checkSpace }), /different repository/);
    let filled = false;
    const filling = { rows: (q: string) => db.rows(q), async update(q: string) {
      await db.update(q);
      if (!filled && q.includes('<urn:weftlet:import:part> "facts-0"')) { await occupy(); filled = true; }
    } };
    await assert.rejects(stageFusekiBundle(filling, b.directory, b.hash, undefined, { repository, checkSpace }), /below the .* byte floor/);
    assert.ok(filled);
    await assert.rejects(publication.resolve('B'), /Unknown published/);
    assert.equal((await publication.resolve()).revision, first.revision);
    const reader = await GenerationReader.open(db, repository, scope);
    try {
      assert.deepEqual((await reader.service().discovery.fact({ snapshotId: 'A', factId: a.proof.id })).fact, a.proof);
    } finally { await reader.close(); }
    await rm(pressureFile);
    const staged = await resume();
    assert.equal(staged.reusedParts, 1);
    assert.ok(staged.submittedParts > 0);
    await occupy();
    await assert.rejects(publication.publish('B', staged.evidenceDigest, first.revision, checkSpace), /below the .* byte floor/);
    assert.equal((await publication.resolve()).revision, first.revision);
    await rm(pressureFile);
    const second = publish(settings, b, first.revision);
    assert.ok(second.alreadySealed);
    assert.equal(installed('status', '--settings', settings).revision, second.revision);
    assert.equal((await publication.resolve()).revision, second.revision);
    assert.equal((await publication.resolve('A')).evidenceDigest, first.evidenceDigest);
    await writeFile(join(work, 'pressure-recovery.json'), JSON.stringify({ first, second, proof: b.proof }));
    console.log('Low-volume import and head switch withheld; original proof readable; same bundle resumed and published.');
  } finally { await rm(pressureFile, { force: true }); }
} else throw Error('Expected pressure or verify-restored');
