import { graphPredicates, sha256, stableJson, type GraphFact, type SnapshotManifest } from '@weftlet/core';
import type { PublicationConnection } from './publication.js';

export const field = (key: string) => '<urn:weftlet:study:' + key + '>';
const iri = (type: string, id: string) => field(type + ':' + encodeURIComponent(id).replace(/[!'()*]/g,
  c => '%' + c.charCodeAt(0).toString(16).toUpperCase()));
const rdf = (key: string) => '<http://www.w3.org/1999/02/22-rdf-syntax-ns#' + key + '>';
const recordField = field('record');
type Triple = readonly [string, string, string];
const tuple = (triple: Triple) => '(' + triple.join(' ') + ')';
export const statement = (triple: Triple) => triple.join(' ') + ' .';

function encode(fact: GraphFact, manifest: SnapshotManifest, ordinal: number) {
  if (!graphPredicates.includes(fact.predicate)) throw Error('Unknown graph predicate');
  const { snapshotId, provenance: { commitSha, ...span }, id, ...rest } = fact;
  const record = stableJson({ ...rest, provenance: span });
  const digest = sha256(record), body = field('body:' + digest), slot = iri('fact', id);
  const edge: Triple = [iri('node', fact.subject.id), '<https://context-graph.dev/record#' + fact.predicate + '>', iri('node', fact.object.id)];
  const membership: Triple[] = [[slot, field('payload'), body], [slot, field('ordinal'), String(ordinal)]];
  if (snapshotId !== manifest.snapshotId) membership.push([slot, field('snapshot'), JSON.stringify(snapshotId)]);
  if (commitSha !== manifest.commitSha) membership.push([slot, field('commit'), JSON.stringify(commitSha)]);
  return { body, record, edge, membership, digest };
}

export function* factBatches(facts: readonly GraphFact[], manifest: SnapshotManifest) {
  let batch: ReturnType<typeof encode>[] = [], bytes = 0;
  for (const [i, fact] of facts.entries()) {
    const item = encode(fact, manifest, i);
    const size = Buffer.byteLength(item.record) + 256;
    if (batch.length && (batch.length >= 128 || bytes + size > 512 * 1024)) {
      yield batch;
      batch = []; bytes = 0;
    }
    batch.push(item); bytes += size;
  }
  if (batch.length) yield batch;
}
type Batch = ReturnType<typeof encode>[];

export async function batchStatements(db: PublicationConnection, graph: string, batch: Batch) {
  const unique = new Map(batch.map(item => [item.body, item]));
  const occupied = await db.rows(`SELECT DISTINCT ?body WHERE { VALUES ?body { ${[...unique.keys()].join(' ')} } ?body ?p ?o }`);
  for (const row of occupied) unique.delete('<' + row.body + '>');
  const bodies = [...unique.values()].map(({ body, record, edge }) =>
    `${body} ${recordField} ${JSON.stringify(record)} ; ${rdf('subject')} ${edge[0]} ; ${rdf('predicate')} ${edge[1]} ; ${rdf('object')} ${edge[2]} .`);
  const entries = batch.flatMap(({ membership, edge }) => [...membership, edge].map(statement));
  return bodies.join('\n') + ` GRAPH ${graph} { ${entries.join('\n')} }`;
}

/** Check every expected membership, override, edge and checksummed assertion body. Extra
 * named-graph triples are detected by the caller's cardinality check after all batches. */
export async function verifyFactBatch(db: PublicationConnection, graph: string, batch: Batch) {
  const triples = batch.flatMap(item => [...item.membership, item.edge].map(tuple));
  const missing = await db.rows(`SELECT ?s WHERE { VALUES (?s ?p ?o) { ${triples.join(' ')} }
    FILTER NOT EXISTS { GRAPH ${graph} { ?s ?p ?o } } } LIMIT 1`);
  if (missing.length) throw Error('Staged generation has a missing membership, override or native edge');
  const unique = new Map(batch.map(item => [item.body, item]));
  const values = [...unique.values()].map(item => '(' + [item.body, ...item.edge, '"' + item.digest + '"'].join(' ') + ')');
  const invalid = await db.rows(`SELECT ?body WHERE { VALUES (?body ?s ?p ?o ?digest) { ${values.join(' ')} }
    FILTER NOT EXISTS { ?body ${rdf('subject')} ?s ; ${rdf('predicate')} ?p ; ${rdf('object')} ?o ; ${recordField} ?record .
      FILTER(DATATYPE(?record) = <http://www.w3.org/2001/XMLSchema#string> && SHA256(STR(?record)) = ?digest)
      FILTER NOT EXISTS { ?body ?key ?value . FILTER(
        !( (?key = ${rdf('subject')} && sameTerm(?value,?s)) || (?key = ${rdf('predicate')} && sameTerm(?value,?p)) ||
           (?key = ${rdf('object')} && sameTerm(?value,?o)) || (?key = ${recordField} && sameTerm(?value,?record)) ) ) }
    } } LIMIT 1`);
  if (invalid.length) throw Error('Staged assertion payload or endpoints differ from verified input');
}
