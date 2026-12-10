import assert from 'node:assert/strict';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { importFusekiGeneration } from '../../src/storage/fuseki/import.js';
import { FusekiPublications, generation, type PublicationConnection } from '../../src/storage/fuseki/publication.js';

// Small independent controls keep injected corruption away from the two hydrated generations.
export async function checkImportControls(db: PublicationConnection) {
  const fixture = explorerFixture(300);
  const { repositoryId, snapshotId } = fixture.manifest;
  // Stop both identical writers just before their first data transaction. Both have claimed
  // the fresh generation and observed an empty checkpoint journal at this point.
  const racing = { ...fixture, manifest: { ...fixture.manifest, repositoryId: repositoryId + '/race' } };
  const racingStore = { read: async () => racing, readRevision: async () => 'fixture' };
  const racingIndexes = new SnapshotIndexReader(racingStore);
  const racingIndex = await racingIndexes.read(snapshotId);
  const racingCatalog = await new SnapshotGraphDiscoveryService(racingStore, racingIndexes).catalog({ snapshotId });
  const raceGraph = generation(racing.manifest.repositoryId, snapshotId);
  const failTransaction: PublicationConnection = { rows: q => db.rows(q), async update(q) {
    if (!q.includes('<urn:weftlet:import:part> "facts-0"')) return db.update(q);
    assert.ok(q.includes('<urn:weftlet:import:part> "facts-128"'));
    // A missing, non-SILENT source fails on the server after the earlier INSERTs.
    await db.update(q + '; COPY GRAPH <urn:fixture:absent> TO GRAPH <urn:fixture:copy>');
  } };
  await assert.rejects(importFusekiGeneration(failTransaction, racingIndex, racingCatalog), /stage-facts at ordinal 0.*Fuseki update failed/);
  assert.deepEqual(await db.rows(`SELECT ?s WHERE { GRAPH ${raceGraph} { ?s ?p ?o } } LIMIT 1`), []);
  assert.deepEqual(await db.rows(`SELECT ?part WHERE { GRAPH <urn:weftlet:publication:v1> {
    ${raceGraph} <urn:weftlet:import:part> ?part } }`), []);
  let releaseWriters!: () => void;
  const bothReady = new Promise<void>(resolve => { releaseWriters = resolve; });
  let arrivals = 0;
  const simultaneous: PublicationConnection = {
    rows: q => db.rows(q),
    async update(q) {
      if (q.includes('<urn:weftlet:import:part> "facts-0"')) {
        if (++arrivals === 2) releaseWriters();
        await bothReady;
      }
      await db.update(q);
    }
  };
  const lostClose = new DOMException('Lost lease cleanup acknowledgement', 'TimeoutError');
  const failClose: PublicationConnection = { rows: q => simultaneous.rows(q), async update(q) {
    await simultaneous.update(q);
    if (q.startsWith('DELETE WHERE')) throw lostClose;
  } };
  const [winner] = await Promise.all([
    importFusekiGeneration(simultaneous, racingIndex, racingCatalog),
    assert.rejects(importFusekiGeneration(failClose, racingIndex, racingCatalog), e => {
      assert.ok(e instanceof Error && e.cause === lostClose);
      assert.match(e.message, /Generation sealed; writer lease cleanup failed before scoped publication/);
      return true;
    })
  ]);
  assert.equal(arrivals, 2);
  assert.ok(winner.submittedParts > 0);
  const racePublication = new FusekiPublications(db, racing.manifest.repositoryId, 'controls');
  await assert.rejects(racePublication.resolve(), /Unknown published generation/);
  assert.deepEqual(await importFusekiGeneration(db, racingIndex, racingCatalog),
    { alreadySealed: true, reusedParts: 0, submittedParts: 0 });
  await racePublication.publish(snapshotId, racingIndex.digest, null);
  assert.equal((await racePublication.resolve()).evidenceDigest, racingIndex.digest);

  const store = { read: async () => fixture, readRevision: async () => 'fixture' };
  const indexes = new SnapshotIndexReader(store);
  const index = await indexes.read(snapshotId);
  const catalog = await new SnapshotGraphDiscoveryService(store, indexes).catalog({ snapshotId });
  const graph = generation(repositoryId, snapshotId);
  const sentinel = `GRAPH ${graph} { ${graph} <urn:fixture:owner> "legacy" }`;
  await db.update(`INSERT DATA { ${sentinel} }`);
  await assert.rejects(importFusekiGeneration(db, index, catalog), /different or unmanaged/);
  assert.deepEqual(await db.rows(`SELECT ?owner WHERE { GRAPH ${graph} { ${graph} <urn:fixture:owner> ?owner } }`), [{ owner: 'legacy' }]);
  await db.update(`DELETE DATA { ${sentinel} }`);

  const primary = Error('Lost transaction acknowledgement');
  const cleanup = new DOMException('Writer cleanup timed out', 'TimeoutError');
  const interrupted: PublicationConnection = { rows: q => db.rows(q), async update(q) {
    await db.update(q);
    if (q.includes('<urn:weftlet:import:part> "facts-0"')) throw primary;
    if (q.startsWith('DELETE WHERE')) throw cleanup;
  } };
  await assert.rejects(importFusekiGeneration(interrupted, index, catalog), e => {
    assert.ok(e instanceof AggregateError);
    assert.equal(e.cause, primary);
    assert.deepEqual(e.errors, [primary, cleanup]);
    assert.match(e.message, /stage-facts at ordinal 0.*acknowledgedWrites=0.*Lost transaction acknowledgement.*cleanup also failed.*TimeoutError/);
    return true;
  });
  const checkpoints = await db.rows(`SELECT ?part WHERE { GRAPH <urn:weftlet:publication:v1> {
    ${graph} <urn:weftlet:import:part> ?part } } ORDER BY ?part`);
  assert.deepEqual(checkpoints.map(row => row.part), ['facts-0', 'facts-128', 'facts-256']);
  await assert.rejects(new FusekiPublications(db, repositoryId, 'controls').resolve(), /Unknown published generation/);
  const metadataFailure = Error('Metadata update timed out');
  await assert.rejects(importFusekiGeneration({ rows: q => db.rows(q), async update(q) {
    if (q.includes('<urn:weftlet:import:part> "metadata"')) throw metadataFailure;
    await db.update(q);
  } }, index, catalog), e => {
    assert.ok(e instanceof Error && e.cause === metadataFailure);
    assert.match(e.message, /stage-metadata.*header bytes.*reusedParts=3/);
    return true;
  });
  const [entry] = await db.rows(`SELECT ?slot WHERE { GRAPH ${graph} { ?slot w:ordinal 0 } }`);
  assert.ok(entry && entry.slot?.startsWith('urn:weftlet:study:fact:'));
  const ordinal = `GRAPH ${graph} { <${entry.slot}> w:ordinal 0 }`;
  await db.update(`DELETE DATA { ${ordinal} }`);
  await assert.rejects(importFusekiGeneration(db, index, catalog), /missing membership/);
  const publication = new FusekiPublications(db, repositoryId, 'controls');
  await assert.rejects(publication.publish(snapshotId, index.digest, null), /Publication conflict/);
  await db.update(`INSERT DATA { ${ordinal} }`);
  const results = await Promise.all([importFusekiGeneration(db, index, catalog), importFusekiGeneration(db, index, catalog)]);
  assert.ok(results.some(r => r.reusedParts >= 1));
  assert.ok(results.every(r => r.submittedParts === 0));
  await publication.publish(snapshotId, index.digest, null);
  await assert.rejects(importFusekiGeneration(db, index, { ...catalog, markdown: 'competing projection' }), /different or unmanaged/);
  assert.equal((await publication.resolve()).evidenceDigest, index.digest);
}
