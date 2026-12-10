import assert from 'node:assert/strict';
import { stageFusekiBundle } from '../../src/application/delivery/fuseki.js';
import { GenerationReader } from '../../src/application/fuseki/reader.js';
import { FusekiDataset } from '../../src/storage/fuseki/connection.js';
import { FusekiPublications, generation } from '../../src/storage/fuseki/publication.js';
import { volumeBundle } from './volume-bundle.js';

export async function checkLargeMetadata(db: FusekiDataset, work: string) {
  const repository = 'public/metadata-study', snapshotId = 'public-envelope';
  const unresolved = Array.from({ length: 12288 }, (_, i) => 'Public coverage observation ' + i + ': ' + 'Abc def '.repeat(123));
  const bundle = await volumeBundle(work, repository, snapshotId, unresolved);
  const graph = generation(repository, snapshotId);
  let injected = false;
  await assert.rejects(stageFusekiBundle({ rows: q => db.rows(q), async update(q) {
    if (q.includes('<urn:weftlet:import:part> "metadata"')) {
      // SPARQL keeps a solution with an unbound variable on expression error.
      // The publisher's BOUND guard must withhold both metadata and its checkpoint.
      const first = q.indexOf('BIND(CONCAT(');
      const end = q.lastIndexOf(' AS ?metadata0)');
      assert.ok(first >= 0 && end > first);
      q = q.slice(0, first) + 'BIND(1 / 0' + q.slice(end);
      injected = true;
    }
    await db.update(q);
  } }, bundle.directory, bundle.hash), /Unexpected staged generation size/);
  assert.equal(injected, true);
  assert.deepEqual(await db.rows(`SELECT ?s WHERE { GRAPH <urn:weftlet:publication:v1> {
    ${graph} <urn:weftlet:import:part> "metadata" . BIND(${graph} AS ?s) } }`), []);
  const staged = await stageFusekiBundle(db, bundle.directory, bundle.hash);
  assert.equal(staged.alreadySealed, false);
  assert.ok(staged.reusedParts > 0);
  const [row] = await db.rows(`SELECT ?envelope WHERE { GRAPH ${graph} { ${graph} w:envelope ?envelope } }`);
  assert.ok(row?.envelope && Buffer.byteLength(row.envelope) > 12_000_000);
  assert.deepEqual(JSON.parse(row.envelope).unresolved, unresolved);
  await new FusekiPublications(db, repository, 'scope').publish(snapshotId, staged.evidenceDigest, null);
  const reader = await GenerationReader.open(db, repository, 'scope');
  try {
    const result = await reader.service().discovery.fact({ snapshotId, factId: bundle.proof.id });
    assert.deepEqual(result.fact, bundle.proof);
  } finally { await reader.close(); }
  assert.equal((await stageFusekiBundle(db, bundle.directory, bundle.hash)).alreadySealed, true);
}
