import { historyGuard } from './history-membership.js';
import { randomUUID } from 'node:crypto';
import { sha256 } from '../../infrastructure/util.js';
import { generation, type PublicationConnection } from './publication.js';
import { retentionGraph as ledger, retentionTerm as term } from './lease.js';

const publication = '<urn:weftlet:publication:v1>';
const pub = (name: string) => '<urn:weftlet:publication:' + name + '>';
const journal = (name: string) => '<urn:weftlet:import:' + name + '>';
const payload = '<urn:weftlet:study:payload>';
const epoch = term('incarnation');

type State = 'sealed' | 'unfinished';
export interface RetirementPlan {
  repository: string;
  snapshot: string;
  state: State;
  incarnation: string;
  input: string;
  checkpoints: number;
  blockers: string[];
}

function guards(graph: string) {
  // A writer may have observed a reusable body before inserting its membership. Defer
  // garbage collection anywhere in this dataset until all live writers are clear.
  const held = (role: string, target: string) => `GRAPH ${ledger} { ?lease ${term(role)} ${target} .
    FILTER NOT EXISTS { ?lease ${term('expires')} ?until .
      FILTER(DATATYPE(?until) = <http://www.w3.org/2001/XMLSchema#dateTime> && ?until <= NOW())
      FILTER NOT EXISTS { ?lease ${term('expires')} ?otherEnd FILTER(!sameTerm(?otherEnd, ?until)) } } }`;
  return {
    current: `GRAPH ${publication} { ?scope ${pub('head')}/${pub('generation')} ${graph} }`,
    rollback: `GRAPH ${publication} { ?scope ${pub('rollback')} ${graph} }`,
    pin: `GRAPH ${ledger} { ${graph} ${term('pin')} ?owner }`,
    reader: held('reader', graph),
    writer: held('writer', '?anyGeneration'),
    legacyUpload: `GRAPH ${publication} { ?upload ${journal('input')} ?key .
      FILTER NOT EXISTS { ?upload ${journal('complete')} ?completed } }
      FILTER NOT EXISTS { GRAPH ${ledger} { ?upload ${epoch}|${term('restart')} ?tracked } }`
  };
}

function stateCondition(graph: string, state: State, input: string) {
  const seal = pub('verifiedDigest'), complete = journal('complete');
  if (state === 'unfinished') return `FILTER NOT EXISTS { GRAPH ${publication} {
    { ${graph} ${seal}|${complete} ?value } UNION { ?s ?p ${graph} } } }`;
  return `GRAPH ${publication} { ${graph} ${seal} ?digest ; ${complete} "${input}" .
    FILTER NOT EXISTS { ${graph} ${seal} ?other FILTER(?digest != ?other) }
    FILTER NOT EXISTS { ${graph} ${complete} ?other FILTER(?other != "${input}") } }
    GRAPH ${graph} { ${graph} <urn:weftlet:study:digest> ?digest .
      FILTER NOT EXISTS { ${graph} <urn:weftlet:study:digest> ?other FILTER(!sameTerm(?other, ?digest)) } }`;
}

/** Explicit, generation-scoped maintenance on a privately operated, coordinated dataset. */
export class FusekiRetention {
  constructor(private readonly db: PublicationConnection) {}

  async prepare(repository: string, snapshot: string): Promise<RetirementPlan> {
    const graph = generation(repository, snapshot);
    const rows = await this.db.rows(`SELECT ?epoch ?input ?complete WHERE {
      GRAPH ${ledger} { ${graph} ${epoch} ?epoch }
      GRAPH ${publication} { ${graph} ${journal('input')} ?input . OPTIONAL { ${graph} ${journal('complete')} ?complete } } }`);
    const row = rows[0];
    if (rows.length !== 1 || !row?.epoch || !/^urn:weftlet:retention:[a-f0-9-]{36}$/.test(row.epoch) ||
        !row.input || !/^[a-f0-9]{64}$/.test(row.input)) throw Error('Generation is absent, retired or unmanaged');
    const [count] = await this.db.rows(`SELECT (COUNT(?part) AS ?n) WHERE {
      GRAPH ${publication} { ${graph} ${journal('part')} ?part } }`);
    const checkpoints = Number(count?.n);
    if (!Number.isSafeInteger(checkpoints) || checkpoints < 0) throw Error('Unknown checkpoint count');
    const state = row.complete === undefined ? 'unfinished' : 'sealed';
    const reasons = Object.entries(guards(graph)).map(([reason, pattern]) =>
      `{ FILTER EXISTS { ${pattern} } BIND("${reason}" AS ?reason) }`);
    reasons.push(`{ FILTER NOT EXISTS { ${stateCondition(graph, state, row.input)} } BIND("inconsistent" AS ?reason) }`);
    const blocked = await this.db.rows(`SELECT DISTINCT ?reason WHERE { ${reasons.join(' UNION ')} } ORDER BY ?reason`);
    return { repository, snapshot, state, incarnation: row.epoch, input: row.input, checkpoints, blockers: blocked.map(r => r.reason!) };
  }

  /** Owner keys let multiple independent pins coexist. Only an explicit unpin removes one. */
  async pin(repository: string, snapshot: string, owner: string) {
    if (!owner.trim()) throw Error('Expected a historical pin owner');
    const graph = generation(repository, snapshot);
    const triple = `${graph} ${term('pin')} "${sha256(owner)}"`;
    await this.db.update(`INSERT { GRAPH ${ledger} { ${triple} } } WHERE {
      GRAPH ${publication} { ${graph} ${pub('verifiedDigest')} ?digest }
      GRAPH ${graph} { ${graph} <urn:weftlet:study:digest> ?digest } }`);
    if (!(await this.db.rows(`SELECT (1 AS ?ok) WHERE { GRAPH ${ledger} { ${triple} } }`)).length)
      throw Error('Cannot pin an unavailable generation');
  }

  async unpin(repository: string, snapshot: string, owner: string) {
    await this.db.update(`DELETE DATA { GRAPH ${ledger} {
      ${generation(repository, snapshot)} ${term('pin')} "${sha256(owner)}" } }`);
  }

  async apply(plan: RetirementPlan, expectedHistory?: readonly string[]) {
    if (!Number.isSafeInteger(plan.checkpoints) || plan.checkpoints < 0 || plan.blockers.length || !['sealed', 'unfinished'].includes(plan.state) ||
        !/^urn:weftlet:retention:[a-f0-9-]{36}$/.test(plan.incarnation) || !/^[a-f0-9]{64}$/.test(plan.input))
      throw Error('Expected an eligible retention plan');
    const graph = generation(plan.repository, plan.snapshot), incarnation = '<' + plan.incarnation + '>';
    const receipt = term('receipt:' + sha256(JSON.stringify([graph, plan.incarnation, plan.input, plan.state, plan.checkpoints])));
    const operation = term(randomUUID());
    const claim = `GRAPH ${ledger} { ${graph} ${term('retiring')} ${operation} }`;
    const done = `GRAPH ${ledger} { ${receipt} ${term('retiredGeneration')} ${graph} }`;
    const protections = Object.values(guards(graph)).map(pattern => `FILTER NOT EXISTS { ${pattern} }`).join('\n');
    const disposition = plan.state === 'sealed'
      ? `${graph} ${term('retired')} "${plan.input}"` : `${graph} ${term('restart')} "${plan.input}"`;
    // Fuseki executes one SPARQL Update request in a single TDB2 write transaction.
    // A unique claim authorizes only this request's deletes. Every later statement is
    // conditioned on it. A prior receipt can acknowledge a retry but cannot authorize it.
    await this.db.update(`INSERT { ${claim} } WHERE {
      GRAPH ${ledger} { ${graph} ${epoch} ${incarnation} . FILTER NOT EXISTS { ${graph} ${epoch} ?x FILTER(?x != ${incarnation}) } }
      GRAPH ${publication} { ${graph} ${journal('input')} "${plan.input}" .
        FILTER NOT EXISTS { ${graph} ${journal('input')} ?x FILTER(?x != "${plan.input}") } }
      { SELECT (COUNT(?part) AS ?n) WHERE { GRAPH ${publication} { ${graph} ${journal('part')} ?part } } }
      FILTER(?n = ${plan.checkpoints})
      ${stateCondition(graph, plan.state, plan.input)} ${protections}
      ${expectedHistory ? historyGuard(expectedHistory) : ''} };
    DELETE { ?body ?p ?o } WHERE { ${claim} GRAPH ${graph} { ?slot ${payload} ?body }
      FILTER(REGEX(STR(?body), "^urn:weftlet:study:body:[0-9a-f]{64}$"))
      FILTER NOT EXISTS { GRAPH ?other { ?ref ${payload} ?body } FILTER(?other != ${graph}) }
      ?body ?p ?o };
    DELETE { GRAPH ${graph} { ?s ?p ?o } } WHERE { ${claim} GRAPH ${graph} { ?s ?p ?o } };
    DELETE { GRAPH ${publication} { ${graph} ?p ?o } } WHERE { ${claim}
      GRAPH ${publication} { VALUES ?p { ${journal('part')} ${journal('complete')} ${pub('verifiedDigest')}
        ${plan.state === 'sealed' ? journal('input') : ''} } ${graph} ?p ?o } };
    DELETE { GRAPH ${ledger} { ?lease ?p ?o } } WHERE { ${claim}
      GRAPH ${ledger} { ?lease ${term('reader')}|${term('writer')} ${graph} ; ?p ?o } };
    DELETE { ${claim} GRAPH ${ledger} { ${graph} ${epoch} ${incarnation} } }
    INSERT { ${done} GRAPH ${ledger} { ${disposition} }
      ${plan.state === 'sealed' ? `GRAPH ${publication} { ${graph} ${term('retired')} ${incarnation} }` : ''} } WHERE { ${claim} }`);
    if (!(await this.db.rows(`SELECT (1 AS ?ok) WHERE { ${done} }`)).length)
      throw Error('Retention plan became stale or generation is protected');
    return receipt.slice(1, -1);
  }
}
