import type {
  GraphFact,
  GraphSnapshot,
  ImpactScanRequest,
  GraphPathsRequest,
  GraphNeighborsRequest,
  GraphCatalog,
  GraphFactDetail
} from '@weftlet/core';
import { graphPredicates } from '@weftlet/core';
import { sha256, stableJsonDigest } from '../../src/infrastructure/util.js';
import { scanImpactCandidates } from '../../src/graph/query.js';
import { parseGraphPathsRequest } from '../../src/graph/path-request.js';
import { projectedPaths, GRAPH_PATHS_VERSION } from '../../src/graph/paths.js';
import { projectedNeighborhood, GRAPH_NEIGHBORHOOD_VERSION } from '../../src/graph/neighborhood.js';
import { parseGraphNeighborsRequest } from '../../src/graph/neighborhood-request.js';
import { snapshotContext } from '../../src/graph/snapshot-context.js';
import { renderGraphFact } from '../../src/graph/discovery.js';
import { selectDiagnostics } from '../../src/graph/diagnostics.js';
import type { SnapshotEvidenceIndex } from '../../src/graph/snapshot-index.js';
import type { ExplorerReadService } from '../../src/visualization/explorer-server.js';

const ns = 'urn:weftlet:study:';
const cg = 'https://context-graph.dev/record#';
const prefix = `PREFIX w: <${ns}> PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> `;
const iri = (type: string, id: string) =>
  `<${ns}${type}:${encodeURIComponent(id).replace(
    /[!'()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()
  )}>`;
const decode = (type: string, uri: string) => {
  const start = ns + type + ':';
  if (!uri.startsWith(start)) throw Error('Unexpected RDF identity');
  return decodeURIComponent(uri.slice(start.length));
};
const groups = <T>(items: T[], n: number) =>
  Array.from({ length: Math.ceil(items.length / n) }, (_, i) => items.slice(i * n, (i + 1) * n));
type Row = Record<string, string>;
export type Summary = {
  digest: string;
  code: SnapshotEvidenceIndex['code'];
  declared: string[];
  catalog: GraphCatalog;
};
export const generation = (repo: string, snapshot: string) =>
  iri('generation', sha256(JSON.stringify([repo, snapshot])));

export class Dataset {
  constructor(readonly endpoint: string) {}
  async rows(query: string): Promise<Row[]> {
    const response = await fetch(this.endpoint + '/query', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: { 'Content-Type': 'application/sparql-query', Accept: 'application/sparql-results+json' },
      body: prefix + query
    });
    if (!response.ok) throw Error('Query failed: ' + (await response.text()));
    const result = (await response.json()) as { results: { bindings: Record<string, { value: string }>[] } };
    return result.results.bindings.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v.value])));
  }
  async update(query: string) {
    const response = await fetch(this.endpoint + '/update', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: { 'Content-Type': 'application/sparql-update' },
      body: prefix + query
    });
    if (!response.ok) throw Error('Update failed: ' + (await response.text()));
  }
}
export class GenerationReader {
  readonly records = { impact: 0, paths: 0, neighbors: 0, fact: 0 };
  private constructor(
    readonly db: Dataset,
    readonly graph: string,
    readonly saved: Omit<GraphSnapshot, 'facts'>,
    readonly summary: Summary
  ) {}
  static async open(db: Dataset, graph?: string) {
    const ref =
      graph ??
      (await db.rows('SELECT ?g WHERE { w:scope w:head ?g }').then((rows) => {
        if (rows.length !== 1) throw Error('Expected one published head');
        return '<' + rows[0]!.g + '>';
      }));
    if (!ref || !/^<urn:weftlet:study:generation:[0-9a-f]{64}>$/.test(ref)) throw Error('Invalid generation');
    const result = await db.rows(
      `SELECT ?e ?summary WHERE { ${ref} w:published true . GRAPH ${ref} { ${ref} w:envelope ?e ; w:summary ?summary } }`
    );
    if (result.length !== 1) throw Error('Unknown published generation');
    const saved = JSON.parse(result[0]!.e!) as Omit<GraphSnapshot, 'facts'>;
    if (generation(saved.manifest.repositoryId, saved.manifest.snapshotId) !== ref)
      throw Error('Generation identity mismatch');
    return new GenerationReader(db, ref, saved, JSON.parse(result[0]!.summary!));
  }
  private get membership() {
    return `GRAPH ${this.graph} { ?slot w:payload ?b ; w:ordinal ?ord . }`;
  }
  private async ids(pattern: string) {
    return (await this.db.rows(`SELECT DISTINCT ?slot WHERE { ${this.membership} ${pattern} }`)).map((r) =>
      decode('fact', r.slot!)
    );
  }
  private async incident(nodes: string[]) {
    const result = new Set<string>();
    for (const chunk of groups(nodes, 80)) {
      const values = chunk.map((id) => iri('node', id)).join(' ');
      for (const id of await this.ids(`VALUES ?n { ${values} } { ?b rdf:subject ?n } UNION { ?b rdf:object ?n }`))
        result.add(id);
    }
    return [...result];
  }
  private async load(ids: Iterable<string>, kind: keyof GenerationReader['records']) {
    const result: { ordinal: number; fact: GraphFact }[] = [];
    for (const chunk of groups([...new Set(ids)], 100)) {
      const rows = await this.db.rows(`SELECT ?slot ?b ?ord ?record ?commit ?snapshot WHERE {
        VALUES ?slot { ${chunk.map((id) => iri('fact', id)).join(' ')} }
        GRAPH ${this.graph} { ?slot w:payload ?b ; w:ordinal ?ord .
          OPTIONAL { ?slot w:commit ?commit } OPTIONAL { ?slot w:snapshot ?snapshot } }
        ?b w:record ?record }`);
      const returned = new Set(rows.map((r) => decode('fact', r.slot!)));
      if (rows.length !== chunk.length || chunk.some((id) => !returned.has(id)))
        throw Error('Incomplete generation payload selection');
      for (const r of rows) {
        if (sha256(r.record!) !== decode('body', r.b!)) throw Error('Assertion payload checksum mismatch');
        const fact: GraphFact = JSON.parse(r.record!);
        result.push({
          ordinal: Number(r.ord),
          fact: {
            ...fact,
            id: decode('fact', r.slot!),
            snapshotId: r.snapshot ?? this.saved.manifest.snapshotId,
            provenance: { ...fact.provenance, commitSha: r.commit ?? this.saved.manifest.commitSha }
          }
        });
      }
    }
    this.records[kind] += result.length;
    return result.sort((a, b) => a.ordinal - b.ordinal);
  }
  async impact(request: ImpactScanRequest) {
    if (!request.symbols?.length || request.ownerDocument || request.changedFiles?.length)
      throw Error('Study supports symbol-anchored impact');
    const matches = request.symbols.map((term) => `CONTAINS(?text,${JSON.stringify(term.toLowerCase())})`).join(' || ');
    let ids = await this.ids(`?b w:search ?text . FILTER (${matches})`);
    const selected = new Map<string, { ordinal: number; fact: GraphFact }>();
    const visited = new Set<string>();
    for (let depth = 0; ids.length; depth++) {
      const frontier = new Set<string>();
      for (const row of await this.load(ids, 'impact')) {
        selected.set(row.fact.id, row);
        for (const node of [row.fact.subject, row.fact.object]) {
          if (
            !visited.has(node.id) &&
            node.kind !== 'Project' &&
            !(node.kind === 'CodeSymbol' && node.codeSymbol?.resolution === 'no-indexed-definition')
          )
            frontier.add(node.id);
        }
      }
      if (depth === (request.maxDepth ?? 32) || !frontier.size) break;
      for (const id of frontier) visited.add(id);
      ids = (await this.incident([...frontier])).filter((id) => !selected.has(id));
    }
    const facts = [...selected.values()].sort((a, b) => a.ordinal - b.ordinal).map((row) => row.fact);
    return scanImpactCandidates({ ...this.saved, facts }, request, {
      code: this.summary.code,
      declaredCapabilities: new Set(this.summary.declared)
    });
  }
  private binding(version: string, query: unknown) {
    return stableJsonDigest({ version, query, evidenceDigest: this.summary.digest });
  }
  async paths(input: GraphPathsRequest) {
    const q = parseGraphPathsRequest(input);
    const filter = q.predicates.length ? `VALUES ?p { ${q.predicates.map((p) => `<${cg}${p}>`).join(' ')} }` : '';
    // Fetch endpoint identities for the reachable topology, including the extra expansion
    // at the depth limit used by the canonical frontier report. Proof bodies are separate.
    const directed = new Map<string, { id: string; from: string; to: string }>();
    const seen = new Set<string>();
    const graphEdges = async (nodes: string[], direction: 'incoming' | 'outgoing' | 'both') => {
      const found = new Set<string>();
      for (const chunk of groups(nodes, 80)) {
        const side =
          direction === 'both'
            ? '{ ?b rdf:subject ?n } UNION { ?b rdf:object ?n }'
            : direction === 'incoming'
              ? '?b rdf:object ?n .'
              : '?b rdf:subject ?n .';
        const rows = await this.db.rows(`SELECT DISTINCT ?slot ?s ?o ?intact WHERE { ${this.membership} ${filter}
          VALUES ?n { ${chunk.map((id) => iri('node', id)).join(' ')} } ${side}
          ?b rdf:subject ?s ; rdf:predicate ?p ; rdf:object ?o .
          BIND(EXISTS { GRAPH ${this.graph} { ?s ?p ?o } } AS ?intact) }`);
        for (const row of rows) {
          if (row.intact !== 'true') throw Error('Native edge missing from generation');
          const id = decode('fact', row.slot!),
            from = decode('node', row.s!),
            to = decode('node', row.o!);
          if (q.direction !== 'incoming') directed.set('f' + id, { id, from, to });
          if (q.direction !== 'outgoing' && (from !== to || q.direction === 'incoming'))
            directed.set('r' + id, { id, from: to, to: from });
          found.add(from);
          found.add(to);
        }
      }
      return found;
    };
    let frontier = [q.fromNodeId];
    for (let depth = 0; depth <= q.maxDepth && frontier.length; depth++) {
      frontier.forEach((id) => seen.add(id));
      frontier = [...(await graphEdges(frontier, q.direction))].filter((id) => !seen.has(id));
    }
    // The reference search distinguishes an endpoint outside this predicate selection
    // from a selected but distant or disconnected endpoint.
    await graphEdges([q.toNodeId], 'both');
    const edges = [...directed.values()];

    const nodes = new Set<string>();
    for (const id of new Set([q.fromNodeId, q.toNodeId])) if ((await this.incident([id])).length) nodes.add(id);
    return projectedPaths(q, {
      edges,
      nodes,
      saved: this.saved,
      code: this.summary.code,
      binding: (query) => this.binding(GRAPH_PATHS_VERSION, query),
      facts: async (ids) => (await this.load(ids, 'paths')).map((row) => row.fact)
    });
  }
  async neighbors(input: GraphNeighborsRequest) {
    const q = parseGraphNeighborsRequest(input);
    const facts = (await this.load(await this.incident([q.nodeId]), 'neighbors')).map((row) => row.fact);
    const adjacent = [...new Set(facts.flatMap((f) => [f.subject.id, f.object.id]))];
    const degrees = new Map<string, number>();
    for (const chunk of groups(adjacent, 80)) {
      const rows = await this.db.rows(`SELECT ?n (COUNT(DISTINCT ?slot) AS ?total) WHERE { ${this.membership}
        VALUES ?n { ${chunk.map((id) => iri('node', id)).join(' ')} } { ?b rdf:subject ?n } UNION { ?b rdf:object ?n } } GROUP BY ?n`);
      for (const r of rows) degrees.set(decode('node', r.n!), Number(r.total));
    }
    return projectedNeighborhood(q, facts, {
      saved: this.saved,
      code: this.summary.code,
      binding: (query) => this.binding(GRAPH_NEIGHBORHOOD_VERSION, query),
      degree: (id) => degrees.get(id) ?? 0
    });
  }
  service(): ExplorerReadService {
    const snapshot = snapshotContext(this.saved.manifest);
    const pinned = async () => {
      const rows = await this.db.rows(
        `SELECT ?digest WHERE { ${this.graph} w:published true . GRAPH ${this.graph} { ${this.graph} w:digest ?digest } }`
      );
      if (rows.length !== 1 || rows[0]!.digest !== this.summary.digest) throw Error('Lost generation pin');
    };
    return {
      snapshotIdentity: snapshot,
      withOperation: (fn) => fn(),
      pinned,
      metadata: async () => {
        await pinned();
        return {
          version: 1,
          mode: 'hosted',
          snapshot,
          evidenceDigest: this.summary.digest,
          repositoryId: this.saved.manifest.repositoryId,
          diagnostics: selectDiagnostics(this.saved, {}, [], [], []),
          capabilities: { paths: true, search: false },
          predicates: graphPredicates
        };
      },
      impact: (q) => this.impact(q),
      paths: this,
      exploration: this,
      discovery: {
        catalog: async (q) => {
          if (q.view !== 'intent' || q.search || q.continuation || q.maxNodes !== 24)
            throw Error('Only initial catalog qualified');
          return this.summary.catalog;
        },
        fact: async ({ factId }) => {
          const ids = await this.ids('VALUES ?slot { ' + iri('fact', factId) + ' }');
          const fact = (await this.load(ids, 'fact'))[0]?.fact;
          const detail: Omit<GraphFactDetail, 'markdown'> = {
            snapshot,
            factId,
            status: fact ? 'present' : 'absent-from-snapshot',
            ...(fact ? { fact } : {}),
            diagnostics: selectDiagnostics(
              this.saved,
              {},
              fact ? [fact] : [],
              [],
              [],
              new Set(fact ? [fact.subject.id, fact.object.id] : [])
            )
          };
          return { ...detail, markdown: renderGraphFact(detail) };
        }
      }
    };
  }
}
