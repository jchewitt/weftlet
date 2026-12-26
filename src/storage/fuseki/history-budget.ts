import { parseHistoryChoice, type HistoryChoice } from '../retention/history-policy.js';
import { generation, type PublicationConnection } from './publication.js';
import { FusekiRetention, type RetirementPlan } from './retention.js';
import { publishedHistory } from './history-membership.js';

const pub = '<urn:weftlet:publication:v1>';
const term = (name: string) => '<urn:weftlet:publication:' + name + '>';
const graphId = /^urn:weftlet:study:generation:[a-f0-9]{64}$/;
// ENCODE_FOR_URI encodes each UTF-8 octet of a non-ASCII character as %HH.
// Counting the resulting octets measures RDF term text independently of disk layout.
const width = (variable: string) => `STRLEN(REPLACE(ENCODE_FOR_URI(STR(${variable})), "%[0-9A-Fa-f]{2}", "x"))`;
const tripleBytes = (subject: string) => [subject, '?p', '?o'].map(width).join(' + ');
const keyOrder = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

function bytes(value: unknown) {
  const n = Number(value);
  if (value == null || value === '' || !Number.isSafeInteger(n) || n < 0) throw Error('Invalid history byte count');
  return n;
}

interface Entry {
  graph: string;
  repository?: string;
  snapshot?: string;
  firstPublished?: string;
  namedBytes: number;
  referencedBodyBytes: number;
  exclusiveBodyBytes: number;
  blockers: string[];
  plan?: RetirementPlan;
}

async function inventory(db: PublicationConnection) {
  const retention = new FusekiRetention(db);
  const rows = await db.rows(`SELECT ?g ?repository ?snapshot ?date ?epoch ?bytes WHERE {
    ${publishedHistory}
    OPTIONAL { GRAPH ${pub} { ?g ${term('repository')} ?repository ; ${term('snapshot')} ?snapshot ;
      ${term('firstPublished')} ?date } }
    OPTIONAL { GRAPH <urn:weftlet:retention:v1> { ?g <urn:weftlet:retention:incarnation> ?epoch } }
    OPTIONAL { SELECT ?g (SUM(${tripleBytes('?s')}) AS ?bytes) WHERE {
      ${publishedHistory} GRAPH ?g { ?s ?p ?o } } GROUP BY ?g }
  } ORDER BY ?g`);
  const entries = new Map<string, Entry>();
  for (const row of rows) {
    const graph = row.g;
    if (!graph || !graphId.test(graph) || entries.has(graph) || !row.bytes)
      throw Error('Incomplete or ambiguous published history inventory');
    const entry: Entry = { graph, namedBytes: bytes(row.bytes), referencedBodyBytes: 0, exclusiveBodyBytes: 0, blockers: [] };
    if (row.repository && row.snapshot && row.date && row.epoch) {
      if (generation(row.repository, row.snapshot) !== '<' + graph + '>' || !Number.isFinite(Date.parse(row.date)))
        throw Error('Invalid published generation identity or timestamp');
      entry.repository = row.repository;
      entry.snapshot = row.snapshot;
      entry.firstPublished = row.date;
      entry.plan = await retention.prepare(row.repository, row.snapshot);
      if (entry.plan.state !== 'sealed' || entry.plan.incarnation !== row.epoch)
        throw Error('Published generation changed during inventory');
      entry.blockers = entry.plan.blockers;
    } else entry.blockers = ['unregistered'];
    entries.set(graph, entry);
  }

  // Only aggregate sizes and owner sets leave Fuseki. A body can occur multiple
  // times in one generation, and several generations can share its stored triples.
  const groups = await db.rows(`SELECT ?owners (SUM(${tripleBytes('?body')}) AS ?bytes) WHERE {
    { SELECT ?body (GROUP_CONCAT(DISTINCT STR(?g); separator=" ") AS ?owners) WHERE {
      ${publishedHistory} GRAPH ?g { ?slot <urn:weftlet:study:payload> ?body }
    } GROUP BY ?body }
    ?body ?p ?o
  } GROUP BY ?owners`);
  const shared = groups.map(row => {
    const owners = row.owners?.split(' ');
    if (!owners?.length || owners.some(id => !entries.has(id))) throw Error('History membership changed during accounting');
    return { owners, bytes: bytes(row.bytes) };
  });
  const end = await db.rows(`SELECT ?g WHERE { ${publishedHistory} } ORDER BY ?g`);
  if (end.length !== entries.size || end.some(r => !entries.has(r.g!))) throw Error('History changed during inventory');
  return { entries, shared };
}

/** Internal hosted maintenance policy. The caller schedules runs independently of graph publication. */
export class FusekiHistoryBudget {
  constructor(private readonly db: PublicationConnection) {}

  async preview(policy: HistoryChoice = { mode: 'indefinite' }) {
    const choice = parseHistoryChoice(policy);
    const { entries, shared } = await inventory(this.db);
    let totalBytes = 0;
    for (const { namedBytes } of entries.values()) totalBytes = bytes(totalBytes + namedBytes);
    for (const group of shared) totalBytes = bytes(totalBytes + group.bytes);
    const eligible = [...entries.values()].filter(e => e.plan && !e.blockers.length).sort((a,b) =>
      Date.parse(a.firstPublished!) - Date.parse(b.firstPublished!) || keyOrder(a.graph, b.graph));
    const eligibleIds = new Set(eligible.map(e => e.graph));
    const protectedBytes = totalBytes - eligible.reduce((sum,e) => sum + e.namedBytes, 0) -
      shared.reduce((sum,g) => sum + (g.owners.every(id => eligibleIds.has(id)) ? g.bytes : 0), 0);
    const byOwner = new Map<string, { remaining: number; bytes: number }[]>();
    for (const group of shared) {
      const allocation = { remaining: group.owners.length, bytes: group.bytes };
      for (const id of group.owners) {
        const entry = entries.get(id)!;
        entry.referencedBodyBytes += group.bytes;
        if (group.owners.length === 1) entry.exclusiveBodyBytes += group.bytes;
        const list = byOwner.get(id) ?? [];
        list.push(allocation); byOwner.set(id, list);
      }
    }
    let remainingBytes = totalBytes;
    const selected = [];
    for (const entry of eligible) {
      if (choice.mode === 'indefinite' || remainingBytes <= choice.maxBytes) break;
      let releaseBytes = entry.namedBytes;
      for (const share of byOwner.get(entry.graph) ?? []) if (--share.remaining === 0) releaseBytes += share.bytes;
      selected.push({ graph: entry.graph, releaseBytes, plan: entry.plan! });
      remainingBytes -= releaseBytes;
    }
    return { policy: choice, totalBytes, protectedBytes, remainingBytes,
      overTargetBytes: choice.mode === 'target' ? Math.max(0, remainingBytes - choice.maxBytes) : 0,
      generations: [...entries.values()].map(({ plan: _plan, ...entry }) => entry), selected };
  }

  async maintain(policy: HistoryChoice = { mode: 'indefinite' },
    guards?: { authorize: (preview: Awaited<ReturnType<FusekiHistoryBudget['preview']>>) => void;
      beforeRetire: () => Promise<void> }) {
    const preview = await this.preview(policy);
    guards?.authorize(preview);
    const history = new Set(preview.generations.map(e => e.graph));
    const retention = new FusekiRetention(this.db);
    const receipts: string[] = [];
    for (const candidate of preview.selected) {
      await guards?.beforeRetire();
      receipts.push(await retention.apply(candidate.plan, [...history]));
      history.delete(candidate.graph);
    }
    return { preview, receipts };
  }
}
