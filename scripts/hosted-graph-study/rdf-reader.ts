// Qualification reader for one immutable generation. Publication is a separate milestone.
import type { GraphFact, GraphNeighborhood, GraphNeighborsRequest, GraphSnapshot } from '@weftlet/core';
import type { ExplorerMetadata } from '../../src/visualization/explorer-contract.js';
import { stableJsonDigest } from '../../src/infrastructure/util.js';
import { nodeIri, factIri } from '../../src/graph/rdf-records.js';
import { pageCoverageForFacts } from '../../src/graph/coverage-facts.js';
import { selectDiagnostics } from '../../src/graph/diagnostics.js';
import { parseGraphNeighborsRequest } from '../../src/graph/neighborhood-request.js';
import { GRAPH_NEIGHBORHOOD_VERSION, neighborhoodPageOffset, neighborhoodContinuation } from '../../src/graph/neighborhood.js';
import { renderGraphNeighborhood } from '../../src/graph/neighborhood-renderer.js';
import type { ContextPackCoverage } from '@weftlet/core';

export interface ReadContext {
  metadata: ExplorerMetadata;
  diagnostics: Pick<GraphSnapshot, 'diagnostics' | 'unresolved'>;
  code: ContextPackCoverage['code'];
}
export const orderKey = (id: string) => Buffer.from(id, 'utf16le').swap16().toString('hex');
const prefix = 'PREFIX cg: <https://context-graph.dev/record#> PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> ';
type Row = Record<string, { value: string }>;
function incident(focus: string, direction: string) {
  const outgoing = `?g rdf:subject ${focus}; rdf:object ?other; rdf:predicate ?p . GRAPH ?g { ${focus} ?p ?other }`;
  const incoming = `?g rdf:object ${focus}; rdf:subject ?other; rdf:predicate ?p . GRAPH ?g { ?other ?p ${focus} }`;
  if (direction === 'incoming') return incoming;
  if (direction === 'outgoing') return outgoing;
  return `{ ${outgoing} } UNION { ${incoming} FILTER (?other != ${focus}) }`;
}

export class RdfNeighborhoodReader {
  readonly reads = { queries: 0, records: 0, largestRecordPage: 0 };
  constructor(private endpoint: string, readonly context: ReadContext) {}
  private async rows(query: string) {
    const response = await fetch(this.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/sparql-query', Accept: 'application/sparql-results+json' }, body: prefix + query });
    if (!response.ok) throw Error(`Saved RDF query failed (HTTP ${response.status})`);
    const rows = (await response.json() as { results: { bindings: Row[] } }).results.bindings;
    const records = rows.filter(row => row.record !== undefined).length;
    this.reads.queries++;
    this.reads.records += records;
    this.reads.largestRecordPage = Math.max(this.reads.largestRecordPage, records);
    return rows;
  }
  async pinned() {
    const rows = await this.rows('SELECT ?pin WHERE { <urn:weftlet:study:generation> cg:readDigest ?pin } LIMIT 2');
    if (rows.length !== 1 || rows[0]?.pin?.value !== this.context.metadata.evidenceDigest) throw Error('Saved RDF generation does not match the pin');
  }
  async fact(id: string): Promise<GraphFact | undefined> {
    const rows = await this.rows(`SELECT ?record WHERE { <${factIri(id)}> cg:record ?record } LIMIT 2`);
    if (rows.length > 1) throw Error('Conflicting assertion records');
    return rows.length ? JSON.parse(rows[0]!.record!.value) : undefined;
  }
  async neighbors(input: GraphNeighborsRequest): Promise<GraphNeighborhood> {
    const { continuation, ...q } = parseGraphNeighborsRequest(input);
    const { metadata, diagnostics, code } = this.context;
    if (q.snapshotId !== metadata.snapshot.snapshotId) throw Error('Snapshot identity mismatch');
    const focus = `<${nodeIri(q.nodeId)}>`;
    const all = incident(focus, 'both');
    const predicates = q.predicates.length ? `VALUES ?p { ${q.predicates.map(p => 'cg:' + p).join(' ')} }` : '';
    const selected = `${incident(focus, q.direction)} ${predicates}`;
    const count = async (pattern: string) => {
      const [row] = await this.rows(`SELECT (COUNT(*) AS ?n) WHERE { ${pattern} }`);
      return Number(row!.n!.value);
    };
    const [total, matching] = await Promise.all([count(all), count(selected)]);
    const binding = stableJsonDigest({ version: GRAPH_NEIGHBORHOOD_VERSION, query: q, evidenceDigest: metadata.evidenceDigest });
    const offset = neighborhoodPageOffset(continuation, binding, matching, q.maxFacts);
    const rows = await this.rows(`SELECT ?record WHERE { { SELECT ?g ?key WHERE {
      ${selected} ?g cg:studyOrder ?key } ORDER BY ?key LIMIT ${q.maxFacts} OFFSET ${offset} }
      ?g cg:record ?record } ORDER BY ?key`);
    const facts: GraphFact[] = rows.map(row => JSON.parse(row.record!.value));
    if (facts.length !== Math.min(matching - offset, q.maxFacts)) throw Error('Incomplete RDF neighborhood');
    const end = offset + facts.length, next = neighborhoodContinuation(binding, end, matching);
    const neighbor = (f: GraphFact) => f.subject.id === q.nodeId ? f.object.id : f.subject.id;
    const ids = [...new Set(facts.map(neighbor))].filter(id => id !== q.nodeId).sort();
    const last = facts.at(-1);
    const [frontier] = await this.rows(`SELECT (COUNT(*) AS ?total) (SUM(IF(?first > "${last ? orderKey(last.id) : ''}", 1, 0)) AS ?remaining)
      WHERE { { SELECT ?other (MIN(?key) AS ?first) WHERE { ${selected} FILTER (?other != ${focus}) ?g cg:studyOrder ?key } GROUP BY ?other } }`);
    const degrees = ids.length ? await this.rows(`SELECT ?n (COUNT(*) AS ?degree) WHERE {
      VALUES ?n { ${ids.map(id => '<'+nodeIri(id)+'>').join(' ')} } ${incident('?n', 'both')} FILTER (?other != ${focus}) } GROUP BY ?n`) : [];
    const degree = new Map(degrees.map(row => [row.n!.value, Number(row.degree!.value)]));
    const plain: Omit<GraphNeighborhood, 'markdown'> = { snapshot: metadata.snapshot,
      focus: { nodeId: q.nodeId, status: total ? 'present' : 'absent-from-snapshot' }, facts,
      coverage: pageCoverageForFacts(facts, code), diagnostics: selectDiagnostics(diagnostics, {}, facts, [], [], new Set([q.nodeId, ...ids])),
      selection: { version: GRAPH_NEIGHBORHOOD_VERSION, direction: q.direction, predicates: q.predicates, maxFacts: q.maxFacts,
        incidentFacts: total, matchingFacts: matching, filteredFacts: total - matching, offset, returnedFacts: facts.length,
        remainingFacts: matching - end, truncated: Boolean(next), ...(next ? { continuation: next } : {}) },
      frontier: { scope: 'selected-one-hop-neighborhood', totalNeighbors: Number(frontier!.total!.value),
        remainingNeighbors: Number(frontier!.remaining?.value ?? 0), neighbors: ids.map(nodeId => ({ nodeId,
          factIds: facts.filter(f => neighbor(f) === nodeId).map(f => f.id), otherIncidentFacts: degree.get(nodeIri(nodeId)) ?? 0 })) } };
    return { ...plain, markdown: renderGraphNeighborhood(plain) };
  }
}
