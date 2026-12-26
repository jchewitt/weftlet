import { join, dirname } from 'node:path';
import { hostedHistory } from '../../src/interfaces/hosted-history.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { persistedJsonDigest } from '@weftlet/core';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { importFusekiGeneration } from '../../src/storage/fuseki/import.js';
import { FusekiHistoryBudget } from '../../src/storage/fuseki/history-budget.js';
import { FusekiPublications, generation } from '../../src/storage/fuseki/publication.js';
import { FusekiRetention } from '../../src/storage/fuseki/retention.js';
import { checkRestoredClients } from './restored-clients.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';
import { GenerationReader } from '../../src/application/fuseki/reader.js';

const [endpoint, phase, stateFile] = process.argv.slice(2);
if (!endpoint || !/^http:\/\/127\.0\.0\.1:\d+\/study$/.test(endpoint) || !stateFile) throw Error('Expected disposable study dataset');
const db = new Dataset(endpoint);
const budget = new FusekiHistoryBudget(db);
const repository = 'public/history-study';
const publication = new FusekiPublications(db, repository, 'ci');
const retention = new FusekiRetention(db);
const unlimited = { mode: 'indefinite' } as const;
const target = (maxBytes: number) => ({ mode: 'target', maxBytes } as const);

async function stage(id: string, previous: string | null) {
  const saved = explorerFixture(1000);
  const facts = saved.facts.map((fact, i) => ({ ...fact, snapshotId: id, provenance: i % 4 ? fact.provenance :
    { ...fact.provenance, digest: 'public-東京-' + id + '-' + i } }));
  const contentDigest = persistedJsonDigest(facts);
  const snapshot = { ...saved, facts, manifest: { ...saved.manifest, repositoryId: repository, snapshotId: id, contentDigest } };
  const store = { read: async () => snapshot, readRevision: async () => id };
  const indexes = new SnapshotIndexReader(store);
  const index = await indexes.read(id);
  const catalog = await new SnapshotGraphDiscoveryService(store, indexes).catalog({ snapshotId: id });
  await importFusekiGeneration(db, index, catalog);
  const revision = await publication.publish(id, index.digest, previous);
  return { revision, digest: index.digest, contentDigest, proof: index.snapshot.facts[0]! };
}

if (phase === 'stage') {
  assert.deepEqual(await db.rows('SELECT * WHERE { { ?s ?p ?o } UNION { GRAPH ?g { ?s ?p ?o } } } LIMIT 1'), []);
  assert.equal((await budget.preview(unlimited)).totalBytes, 0);
  let previous = null;
  let last: Awaited<ReturnType<typeof stage>> | undefined;
  let historical: typeof last;
  for (const id of ['A','B','C','D','E']) {
    last = await stage(id, previous); previous = last.revision;
    if (id === 'B') historical = last;
  }
  // Duplicate scope membership must not double charge the same immutable evidence.
  await new FusekiPublications(db, repository, 'review').publish('E', last!.digest, null);
  await retention.pin(repository, 'B', 'public-audit');
  await writeFile(stateFile, JSON.stringify({ ...last, historical }), { flag: 'wx' });
} else {
  const saved = JSON.parse(await readFile(stateFile, 'utf8'));
  assert.equal((await publication.resolve()).evidenceDigest, saved.digest);
  if (phase === 'retire') {
    const preview = await budget.preview(target(0));
    assert.deepEqual(preview.generations.map(e => e.snapshot).sort(), ['A','B','C','D','E']);
    assert.deepEqual(preview.selected.map(e => e.plan.snapshot), ['A','C']);
    // Independent public-fixture byte oracle: read each named triple and the default
    // proof triples exactly once and count UTF-8 bytes in Node, including 東京.
    let allTerms = 0;
    for (const entry of preview.generations) {
      const rows = await db.rows(`SELECT ?s ?p ?o WHERE { GRAPH <${entry.graph}> { ?s ?p ?o } }`);
      const n = rows.reduce((sum,r) => sum + Buffer.byteLength(r.s! + r.p! + r.o!), 0);
      assert.equal(n, entry.namedBytes);
      assert.ok(entry.referencedBodyBytes > entry.exclusiveBodyBytes);
      allTerms += n;
    }
    for (const r of await db.rows('SELECT ?s ?p ?o WHERE { ?s ?p ?o }'))
      allTerms += Buffer.byteLength(r.s! + r.p! + r.o!);
    assert.equal(allTerms, preview.totalBytes);

    const graphA = generation(repository, 'A');
    const registration = `GRAPH <urn:weftlet:publication:v1> { ${graphA} <urn:weftlet:publication:repository> "${repository}" }`;
    await db.update(`DELETE DATA { ${registration} }`);
    try {
      const legacy = await budget.preview(target(0));
      assert.equal(legacy.totalBytes, preview.totalBytes);
      assert.deepEqual(legacy.selected.map(e => e.plan.snapshot), ['C']);
      assert.deepEqual(legacy.generations.find(e => '<' + e.graph + '>' === graphA)?.blockers, ['unregistered']);
    } finally { await db.update(`INSERT DATA { ${registration} }`); }
    assert.equal(preview.overTargetBytes, preview.protectedBytes);
    assert.ok(preview.protectedBytes > 0 && preview.totalBytes > preview.protectedBytes);
    assert.deepEqual((await budget.maintain(unlimited)).receipts, []);
    assert.deepEqual((await budget.preview(target(preview.totalBytes))).selected, []);
    const firstLimit = preview.totalBytes - preview.selected[0]!.releaseBytes;
    const policyFile = stateFile + '.policy.json';
    await writeFile(policyFile, JSON.stringify(target(firstLimit)));
    const operator = (command: 'preview' | 'maintain') => JSON.parse(execFileSync(process.execPath,
      ['--import', 'tsx', fileURLToPath(new URL('./history.ts', import.meta.url)), command, endpoint, policyFile],
      { encoding: 'utf8' }));
    assert.equal(operator('preview').selected[0].plan.snapshot, 'A');
    const first = operator('maintain');
    assert.equal(first.preview.selected.length, 1);
    assert.equal(first.preview.selected[0].plan.snapshot, 'A');
    assert.equal(first.receipts.length, 1);
    // The previously eligible C cannot be retired on the stale five-generation total.
    await assert.rejects(retention.apply(preview.selected[1]!.plan, preview.generations.map(e => e.graph)), /stale/);
    const repeat = await budget.maintain(target(firstLimit));
    assert.equal(repeat.preview.totalBytes, firstLimit);
    assert.deepEqual(repeat.receipts, []);
    const settings = stateFile + '.settings.json';
    const configure = (minimumAvailableBytes: number) => writeFile(settings, JSON.stringify({
      repository, scope: 'ci', endpoint, volume: join(dirname(stateFile), 'tdb'), minimumAvailableBytes }));
    await configure(Number.MAX_SAFE_INTEGER);
    await writeFile(policyFile, JSON.stringify(target(0)));
    const options = ['--settings', settings, '--policy', policyFile];
    const apply = (id: string) => hostedHistory(['apply', ...options, '--dataset-wide', '--expect-plan', id]);
    const blocked = await hostedHistory(['preview', ...options]);
    assert.equal(blocked.belowReserve, true);
    await assert.rejects(apply(blocked.planId), /floor/);
    await configure(1);
    await assert.rejects(apply(blocked.planId), /changed/);
    const reviewed = await hostedHistory(['preview', ...options]);
    const second = await apply(reviewed.planId);
    assert.ok('receipts' in second);
    await assert.rejects(apply(reviewed.planId), /changed/);
    assert.equal(second.receipts.length, 1);
    assert.deepEqual(second.preview.selected.map(e => e.plan.snapshot), ['C']);
    const after = await budget.maintain(target(0));
    assert.deepEqual(after.receipts, []);
    assert.deepEqual(after.preview.generations.map(e => e.snapshot).sort(), ['B','D','E']);
    assert.equal(after.preview.totalBytes, preview.protectedBytes);
    console.log(JSON.stringify({ beforeLogicalBytes: preview.totalBytes, afterLogicalBytes: after.preview.totalBytes,
      selected: preview.selected.map(e => ({ snapshot: e.plan.snapshot, releaseBytes: e.releaseBytes })),
      protected: after.preview.generations.map(e => ({ snapshot: e.snapshot, reasons: e.blockers })) }));
    await writeFile(stateFile, JSON.stringify({ ...saved, remainingBytes: after.preview.totalBytes }));
  } else if (phase === 'verify' || phase === 'verify-restored') {
    const after = await budget.preview(unlimited);
    assert.equal(after.totalBytes, saved.remainingBytes);
    assert.deepEqual(Object.fromEntries(after.generations.map(e => [e.snapshot, e.blockers])), {
      B: ['pin'], D: ['rollback'], E: ['current']
    });
    assert.equal((await publication.resolve()).revision, saved.revision);
    assert.equal((await new FusekiPublications(db, repository, 'review').resolve()).evidenceDigest, saved.digest);
    assert.equal((await publication.resolve()).graph, generation(repository, 'E'));
    await assert.rejects(publication.resolve('A'), /retired/);
    await assert.rejects(publication.resolve('C'), /retired/);
    for (const id of ['B', 'D', 'E']) await publication.resolve(id);
    const reader = await GenerationReader.open(db, repository, 'ci');
    try {
      assert.deepEqual((await reader.service().discovery.fact({ snapshotId: 'E', factId: saved.proof.id })).fact, saved.proof);
      if (phase === 'verify-restored') await checkRestoredClients(endpoint, repository, 'ci', stateFile + '.host.json', saved.contentDigest, saved.proof, saved.historical);
    } finally { await reader.close(); }
    console.log('Database reopened with the same current proof, historical protections and logical byte total.');
  } else throw Error('Unknown volume study phase');
}
