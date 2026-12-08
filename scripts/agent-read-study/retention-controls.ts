import { fork } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { importFusekiGeneration } from '../../src/storage/fuseki/import.js';
import { ImportJournal } from '../../src/storage/fuseki/import-journal.js';
import { FusekiPublications, generation } from '../../src/storage/fuseki/publication.js';
import { FusekiRetention } from '../../src/storage/fuseki/retention.js';
import { startExplorerServer } from '../../src/visualization/explorer-server.js';
import { FusekiDataset as Dataset } from '../../src/storage/fuseki/connection.js';
import { GenerationReader } from '../../src/application/fuseki/reader.js';

// Only the named fixture grant is changed. Other leases keep the database clock.
async function expireFixtureGrant(db: Dataset, graph: string, role: 'reader' | 'writer') {
  await db.update(`PREFIX r: <urn:weftlet:retention:>
    DELETE { GRAPH r:v1 { ?lease r:expires ?end } }
    INSERT { GRAPH r:v1 { ?lease r:expires "2000-01-01T00:00:00Z"^^<http://www.w3.org/2001/XMLSchema#dateTime> } }
    WHERE { GRAPH r:v1 { ?lease r:${role} ${graph} ; r:expires ?end } }`);
}

export async function checkRetention(db: Dataset) {
  const repository = 'public/retention', scope = 'current';
  const retention = new FusekiRetention(db);
  const publications = new FusekiPublications(db, repository, scope);
  async function stage(id: string) {
    const fixture = explorerFixture(0);
    const snapshot = { ...fixture, manifest: { ...fixture.manifest, repositoryId: repository, snapshotId: id },
      facts: fixture.facts.map((fact, i) => ({ ...fact, snapshotId: id,
        provenance: i ? fact.provenance : { ...fact.provenance, digest: id } })) };
    const store = { read: async () => snapshot, readRevision: async () => id };
    const indexes = new SnapshotIndexReader(store);
    const index = await indexes.read(id);
    const catalog = await new SnapshotGraphDiscoveryService(store, indexes).catalog({ snapshotId: id });
    await importFusekiGeneration(db, index, catalog);
    return index;
  }
  const a = await stage('A'), b = await stage('B'), c = await stage('C');
  const first = await publications.publish('A', a.digest, null);
  const other = new FusekiPublications(db, repository, 'other');
  const otherHead = await other.publish('A', a.digest, null);
  const reader = await GenerationReader.open(db, repository, scope, 'A');
  const prepareA = () => retention.prepare(repository, 'A');
  try {
    assert.deepEqual((await prepareA()).blockers, ['current', 'reader']);
    const second = await publications.publish('B', b.digest, first);
    await publications.publish('C', c.digest, second);
    assert.deepEqual((await prepareA()).blockers, ['current', 'reader']);
    const next = await other.publish('B', b.digest, otherHead);
    assert.deepEqual((await prepareA()).blockers, ['reader', 'rollback']);
    const third = await other.publish('C', c.digest, next);
    await other.publish('C', c.digest, third); // Republishing current retains the distinct rollback.
    assert.deepEqual((await prepareA()).blockers, ['reader']);
    const proof = await reader.service().discovery.fact({ snapshotId: 'A', factId: a.snapshot.facts[0]!.id });
    assert.deepEqual(proof.fact, a.snapshot.facts[0]);
    let finish!: () => void;
    const pending = reader.service().withOperation(() => new Promise<void>(resolve => { finish = resolve; }));
    await Promise.resolve();
    const closing = reader.close();
    try { assert.deepEqual((await prepareA()).blockers, ['reader']); }
    finally { finish(); await pending; await closing; }
  } finally { await reader.close(); }

  // Reproduce a pre-retention journal. It may resume with its original input,
  // but maintenance cannot collect while its write activity is unobservable.
  const legacyGraph = generation(repository, 'pre-retention');
  const legacyKey = '1'.repeat(64), newKey = '2'.repeat(64);
  await db.update(`INSERT DATA { GRAPH <urn:weftlet:publication:v1> {
    ${legacyGraph} <urn:weftlet:import:input> "${legacyKey}" } }`);
  const old = new ImportJournal(db, legacyGraph, newKey, '3'.repeat(64), legacyKey);
  assert.equal(await old.open(), false);
  assert.deepEqual((await prepareA()).blockers, ['legacyUpload']);
  await assert.rejects(retention.prepare(repository, 'pre-retention'), /unmanaged/);
  await db.update(`DELETE DATA { GRAPH <urn:weftlet:publication:v1> {
    ${legacyGraph} <urn:weftlet:import:input> "${legacyKey}" } }`);
  const plan = await prepareA();
  assert.deepEqual(plan.blockers, []);
  await retention.pin(repository, 'A', 'release-audit');
  await retention.pin(repository, 'A', 'customer-review');
  await assert.rejects(retention.apply(plan), /protected/);
  await retention.unpin(repository, 'A', 'release-audit');
  assert.deepEqual((await prepareA()).blockers, ['pin']);
  await retention.unpin(repository, 'A', 'customer-review');

  const graphA = generation(repository, 'A'), graphB = generation(repository, 'B');
  const bodies = (graph: string) => db.rows(`SELECT DISTINCT ?body WHERE { GRAPH ${graph} { ?s w:payload ?body } }`);
  const [beforeA, beforeB] = await Promise.all([bodies(graphA), bodies(graphB)]);
  const survivors = new Set(beforeB.map(row => row.body));
  assert.equal(beforeA.filter(row => !survivors.has(row.body)).length, 1);
  const lateReader = await GenerationReader.open(db, repository, scope, 'A');
  const api = await startExplorerServer(lateReader.service(), { port: 0 });
  try {
    await assert.rejects(retention.apply(plan), /protected/);
    const request = () => fetch(api.url + '/api/query', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ method: 'graph.fact', params: { snapshotId: 'A', factId: a.snapshot.facts[0]!.id } }) });
    assert.equal((await request()).status, 200);
    await expireFixtureGrant(db, graphA, 'reader');
    const expired = await request();
    assert.equal(expired.status, 400);
    assert.match(await expired.text(), /lease unavailable or expired/);
  } finally { await api.close(); await lateReader.close(); }
  const otherJournal = new ImportJournal(db, generation('public/unrelated', 'upload'), 'e'.repeat(64), 'f'.repeat(64));
  await otherJournal.open();
  const otherWriter = await otherJournal.acquireWriter();
  try {
    assert.deepEqual((await prepareA()).blockers, ['writer']);
    await assert.rejects(retention.apply(plan), /protected/);
  } finally { await otherWriter.close(); }
  const result = await retention.apply(plan);
  assert.equal(await retention.apply(plan), result);
  assert.deepEqual(await bodies(graphA), []);
  await assert.rejects(stage('A'), /different or unmanaged/);
  for (const { body } of beforeA) {
    const rows = await db.rows(`SELECT ?data WHERE { <${body}> w:record ?data }`);
    assert.equal(rows.length, survivors.has(body) ? 1 : 0);
  }
  await assert.rejects(publications.resolve('A'), /Historical generation retired/);
  await assert.rejects(new FusekiPublications(db, repository, 'foreign').resolve('A'), /Unknown published/);
  assert.equal((await publications.resolve()).evidenceDigest, c.digest);
  assert.deepEqual((await retention.prepare(repository, 'B')).blockers, ['rollback']);
  assert.deepEqual((await retention.prepare(repository, 'C')).blockers, ['current']);

  // Hold a writer between two data requests. Model a partition by advancing only
  // this fixture grant's stored expiry, then deliver the old request after a restart.
  const graph = generation(repository, 'unfinished');
  const journal = new ImportJournal(db, graph, 'a'.repeat(64), 'b'.repeat(64));
  await journal.open();
  const writer = await journal.acquireWriter();
  const triple = `GRAPH ${graph} { ${graph} <urn:fixture:state> "partial" }`;
  try {
    await journal.write('first', triple, writer);
    const active = await retention.prepare(repository, 'unfinished');
    assert.deepEqual(active.blockers, ['writer']);
    await assert.rejects(retention.apply({ ...active, blockers: [] }), /protected/);
    await expireFixtureGrant(db, graph, 'writer');
    await journal.write('delayed', triple, writer);
    assert.deepEqual(await journal.checkpoints(), new Set(['first']));
    await assert.rejects(journal.finish(writer), /lease/);
    const abandoned = await retention.prepare(repository, 'unfinished');
    assert.deepEqual(abandoned.blockers, []);
    const cleanup = await retention.apply(abandoned);
    const obsolete = new ImportJournal(db, graph, '9'.repeat(64), 'b'.repeat(64));
    await assert.rejects(obsolete.open(), /different or unmanaged/);
    assert.equal(await journal.open(), false);
    const replacement = await journal.acquireWriter();
    try {
      await journal.write('second', triple, writer);
      assert.deepEqual(await journal.checkpoints(), new Set());
      await assert.rejects(journal.finish(writer), /lease/);
      await journal.write('replacement', triple, replacement);
      assert.equal(await retention.apply(abandoned), cleanup);
      assert.deepEqual(await journal.checkpoints(), new Set(['replacement']));
    } finally { await replacement.close(); }
  } finally { await writer.close(); }
}

// Exercise Fuseki time and real process loss separately from the delayed-request fixture.
export async function checkDeadWriter(db: Dataset) {
  const repository = 'public/crash', snapshot = 'partial';
  const worker = fork(new URL('./hold-import.ts', import.meta.url), [db.endpoint, repository, snapshot],
    { execArgv: ['--import', 'tsx'], stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
  const exit = once(worker, 'exit');
  const retention = new FusekiRetention(db);
  const plan = () => retention.prepare(repository, snapshot);
  try {
    const [ready] = await Promise.race([once(worker, 'message'), exit]);
    assert.equal(ready, 'holding partial import');
    await delay(3500); // Across the original three-second deadline: the live writer renewed.
    assert.deepEqual((await plan()).blockers, ['writer']);
  } finally { worker.kill('SIGKILL'); await exit; }
  const until = Date.now() + 10_000;
  let candidate = await plan();
  while (candidate.blockers.includes('writer') && Date.now() < until) {
    await delay(200);
    candidate = await plan();
  }
  assert.deepEqual(candidate.blockers, []);
  await retention.apply(candidate);
  const graph = generation(repository, snapshot);
  assert.deepEqual(await db.rows(`SELECT ?s WHERE { GRAPH ${graph} { ?s ?p ?o } }`), []);
}
