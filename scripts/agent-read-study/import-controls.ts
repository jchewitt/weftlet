import assert from 'node:assert/strict';
import { explorerFixture } from '../../examples/explorer/fixture.js';
import { SnapshotIndexReader } from '../../src/graph/snapshot-index.js';
import { SnapshotGraphDiscoveryService } from '../../src/graph/discovery.js';
import { importFusekiGeneration } from '../../src/storage/fuseki/import.js';
import { FusekiPublications, generation, type PublicationConnection } from '../../src/storage/fuseki/publication.js';

// Small independent controls keep injected corruption away from the two hydrated generations.
export async function checkImportControls(db: PublicationConnection) {
  const fixture = explorerFixture(0);
  const { repositoryId, snapshotId } = fixture.manifest;
  // Stop both identical writers just before their first data transaction. Both have claimed
  // the fresh generation and observed an empty checkpoint journal at this point.
  const racing = { ...fixture, manifest: { ...fixture.manifest, repositoryId: repositoryId + '/race' } };
  const racingStore = { read: async () => racing, readRevision: async () => 'fixture' };
  const racingIndexes = new SnapshotIndexReader(racingStore);
  const racingIndex = await racingIndexes.read(snapshotId);
  const racingCatalog = await new SnapshotGraphDiscoveryService(racingStore, racingIndexes).catalog({ snapshotId });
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
  const race = await Promise.all(Array.from({ length: 2 }, () => importFusekiGeneration(simultaneous, racingIndex, racingCatalog)));
  assert.equal(arrivals, 2);
  assert.ok(race.every(result => result.submittedParts > 0));
  const racePublication = new FusekiPublications(db, racing.manifest.repositoryId, 'controls');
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

  const interrupted: PublicationConnection = { rows: q => db.rows(q), async update(q) {
    await db.update(q);
    if (q.includes('<urn:weftlet:import:part> "facts-0"')) throw Error('Lost transaction acknowledgement');
  } };
  await assert.rejects(importFusekiGeneration(interrupted, index, catalog), /Lost transaction/);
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
