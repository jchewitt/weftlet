import type { GraphFact } from '@weftlet/core';
import assert from 'node:assert/strict';
import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { relationshipRetrievalProject } from '../../tests/fixtures/relationship-retrieval-project.js';
import { buildPair } from './fixture.js';
import { exportSnapshot } from '../../src/application/delivery/export.js';
import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { GenerationReader } from '../../src/application/fuseki/reader.js';
import { FusekiDataset } from '../../src/storage/fuseki/connection.js';
import { FusekiPublications } from '../../src/storage/fuseki/publication.js';
import { fusekiVolumeGuard } from '../../src/storage/fuseki/volume.js';

const [endpoint, work, phase] = process.argv.slice(2);
if (!endpoint || !/^http:\/\/127\.0\.0\.1:\d+\/study$/.test(endpoint) || !work)
  throw Error('Expected a disposable loopback dataset and study directory');
const db = new FusekiDataset(endpoint);
const receipt = join(work, 'one-generation.json');

// The runner owns the dataset and the only writer. Sample before sending the next
// phase's first transaction. st_blocks uses 512-byte units on the Linux runner.
async function sampleFiles(phase: string) {
  const root = join(work, 'tdb');
  const files: Record<string, number> = {};
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = entry.name;
    files[name] = (files[name] ?? 0) + (await stat(path)).blocks * 512;
  }
  const fileBytes = Object.values(files).reduce((sum, size) => sum + size, 0);
  console.log(JSON.stringify({ phase, fileBytes, allocatedByFilename: files }));
}

async function publish(repositoryId: string, snapshotId: string, digest: string, expected: GraphFact) {
  assert.equal((await db.rows('SELECT * WHERE { { ?s ?p ?o } UNION { GRAPH ?g { ?s ?p ?o } } } LIMIT 1')).length, 0);
  const checkSpace = await fusekiVolumeGuard(join(work, 'tdb'), 16777216);
  const stages: string[] = [];
  let factRequests = 0;
  const observed = {
    rows: (q: string) => db.rows(q),
    async update(q: string) {
      const next = q.match(/<urn:weftlet:import:part> "(facts|rank|metadata)(?:-|")/)?.[1];
      if (next === 'facts') factRequests++;
      if (next && next !== stages.at(-1)) {
        await sampleFiles(next === 'facts' ? 'before-facts' : next === 'rank' ? 'after-facts' : 'after-ranking');
        stages.push(next);
      }
      await db.update(q);
    }
  };
  const staged = await stageFusekiBundle(observed, join(work, 'bundle'), digest, undefined, { repository: repositoryId, checkSpace });
  assert.deepEqual(stages, ['facts', 'rank', 'metadata']);
  await sampleFiles('after-seal');
  const publication = new FusekiPublications(db, repositoryId, 'volume');
  const revision = await publication.publish(snapshotId, staged.evidenceDigest, null, checkSpace);
  const reader = await GenerationReader.open(db, repositoryId, 'volume');
  try {
    const proof = await reader.service().discovery.fact({ snapshotId, factId: expected.id });
    assert.deepEqual(proof.fact, expected);
  } finally { await reader.close(); }
  console.log(JSON.stringify({ manifestSha256: digest, factRequests, generationsPublished: 1, submittedParts: staged.submittedParts }));
  return revision;
}

if (phase === 'publish') {
  const fixture = await relationshipRetrievalProject();
  try {
    const { snapshots: [saved] } = await buildPair(fixture, false);
    const { repositoryId, snapshotId } = saved.manifest;
    const bundle = await exportSnapshot(join(fixture.root, 'context-graph.config.json'), { snapshotId, output: join(work, 'bundle') });
    const proof = JSON.parse(JSON.stringify(saved.facts[0]));
    const revision = await publish(repositoryId, snapshotId, bundle.manifestSha256, proof);
    await writeFile(receipt, JSON.stringify({ repositoryId, snapshotId, revision, proof }), { flag: 'wx' });
  } finally { await rm(fixture.root, { recursive: true, force: true }); }
} else if (phase === 'replay') {
  const digest = process.argv[5];
  assert.ok(digest && /^[a-f0-9]{64}$/.test(digest), 'Pass the SHA-256 of the original export manifest');
  const { repositoryId, snapshotId, revision, proof } = JSON.parse(await readFile(receipt, 'utf8'));
  assert.equal(await publish(repositoryId, snapshotId, digest, proof), revision);
} else if (phase === 'verify') {
  const { repositoryId, snapshotId, revision, proof } = JSON.parse(await readFile(receipt, 'utf8'));
  assert.equal((await new FusekiPublications(db, repositoryId, 'volume').resolve()).revision, revision);
  const reader = await GenerationReader.open(db, repositoryId, 'volume');
  try {
    assert.deepEqual((await reader.service().discovery.fact({ snapshotId, factId: proof.id })).fact, proof);
  } finally { await reader.close(); }
  console.log('Reopened compacted single generation and verified its original scoped revision and cited proof.');
} else throw Error('Expected publish, replay or verify');
