import { isDeclaredFact } from '../../graph/coverage-facts.js';
import type { SnapshotEvidenceIndex } from '../../graph/snapshot-index.js';
import { sha256, stableJson, stableJsonDigest, type GraphCatalog } from '@weftlet/core';
import { generation, type PublicationConnection } from './publication.js';
import { writeImpactIndex } from './impact-index.js';
import { readFusekiImpactBlocks } from './impact-block.js';
import { batchStatements, factBatches, field, statement, verifyFactBatch } from './import-facts.js';
import { ImportJournal } from './import-journal.js';

/** Internal staging boundary. Call with the verified, immutable local evidence and its catalog.
 * Publication remains a separate scope-specific compare-and-swap. */
export async function importFusekiGeneration(db: PublicationConnection, index: SnapshotEvidenceIndex, catalog: GraphCatalog,
  checkSpace?: () => Promise<void>) {
  const { facts, ...envelope } = index.snapshot;
  const { manifest } = envelope;
  const graph = generation(manifest.repositoryId, manifest.snapshotId);
  if (catalog.snapshot.snapshotId !== manifest.snapshotId || catalog.snapshot.contentDigest !== manifest.contentDigest ||
      catalog.overview.facts !== facts.length) throw Error('Catalog does not match the import generation');

  // The first pass binds compressed bytes and block order into the immutable input key.
  // Re-encode incrementally for upload so a large generation needs no second full index buffer.
  const impactIndex = await writeImpactIndex(facts, index.digest, async () => {});
  const declared = [...new Set(facts.filter(isDeclaredFact).flatMap(f => [f.subject, f.object])
    .filter(n => n.kind === 'Capability').map(n => n.id))];
  const summary = { impactIndex, digest: index.digest, code: index.code, declared, catalog };
  const canonical = (value: unknown) => stableJson(JSON.parse(JSON.stringify(value)));
  const metadata = { envelope: canonical(envelope), summary: canonical(summary),
    rankDigest: stableJsonDigest(impactIndex), digest: index.digest };
  const key = stableJsonDigest({ layout: 'fuseki-leased-import-v2', metadata });
  const legacyKey = stableJsonDigest({ layout: 'fuseki-import-v1', metadata });
  const journal = new ImportJournal(db, graph, key, index.digest, legacyKey);
  await checkSpace?.();
  if (await journal.open()) return { alreadySealed: true, reusedParts: 0, submittedParts: 0 };

  const lease = await journal.acquireWriter();
  try {
    return await upload();
  } finally { await lease.close(); }

  async function upload() {
    const previous = await journal.checkpoints();
    let reusedParts = 0, submittedParts = 0;
    const write = async (name: string, build: () => Promise<string>) => {
      if (previous.delete(name)) { reusedParts++; return; }
      const triples = await build();
      await checkSpace?.();
      await journal.write(name, triples, lease); submittedParts++;
    };
    let ordinal = 0;
    for (const batch of factBatches(facts, manifest)) {
      await write('facts-' + ordinal, () => batchStatements(db, graph, batch));
      ordinal += batch.length;
    }

    const blocks = await writeImpactIndex(facts, index.digest, async (digest, encoded) => {
      await write('rank-' + digest, async () =>
        `GRAPH ${graph} { <urn:weftlet:rank:${digest}> <urn:weftlet:rank:block> "${encoded}" }`);
    });
    if (stableJsonDigest(blocks) !== metadata.rankDigest) throw Error('Ranking projection changed during import');
    const header = Object.entries(metadata).map(([key, value]) => statement([graph, field(key), JSON.stringify(value)])).join('\n');
    await write('metadata', async () => `GRAPH ${graph} { ${header} }`);
    if (previous.size) throw Error('Unexpected import checkpoint');

    let tripleCount = Object.keys(metadata).length + blocks.blocks.length;
    const edges = new Set<string>();
    for (const batch of factBatches(facts, manifest)) {
      await verifyFactBatch(db, graph, batch);
      for (const item of batch) {
        tripleCount += item.membership.length;
        edges.add(statement(item.edge));
      }
    }
    const count = await db.rows(`SELECT (COUNT(*) AS ?total) WHERE { GRAPH ${graph} { ?s ?p ?o } }`);
    if (Number(count[0]?.total) !== tripleCount + edges.size) throw Error('Unexpected staged generation size');
    for (let i = 0; i < blocks.blocks.length; i += 8) {
      const batch = blocks.blocks.slice(i, i + 8);
      const stored = await readFusekiImpactBlocks(graph.slice(1, -1), batch.map(b => b.digest), q => db.rows(q));
      for (const { digest, bytes } of batch) {
        const encoded = stored.get(digest)!;
        const decoded = Buffer.from(encoded, 'base64');
        if (decoded.length !== bytes || decoded.toString('base64') !== encoded || sha256(decoded) !== digest)
          throw Error('Staged ranking block differs from verified input');
      }
    }
    const headers = await db.rows(`SELECT ?envelope ?summary ?rankDigest ?digest WHERE { GRAPH ${graph} {
      ${graph} ${field('envelope')} ?envelope ; ${field('summary')} ?summary ;
        ${field('rankDigest')} ?rankDigest ; ${field('digest')} ?digest } }`);
    if (headers.length !== 1 || Object.entries(metadata).some(([k,v]) => headers[0]![k] !== v))
      throw Error('Staged metadata differs from verified input');
    await checkSpace?.();
    await journal.finish(lease);
    return { alreadySealed: false, reusedParts, submittedParts };
  }
}
