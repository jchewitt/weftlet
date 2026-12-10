import { randomUUID } from 'node:crypto';
import { GenerationLease, retentionGraph, retentionTerm } from './lease.js';
import type { PublicationConnection } from './publication.js';

const catalog = '<urn:weftlet:publication:v1>';
const input = '<urn:weftlet:import:input>';
const part = '<urn:weftlet:import:part>';
const complete = '<urn:weftlet:import:complete>';
const seal = '<urn:weftlet:publication:verifiedDigest>';

/** All updates are append-only. A checkpoint commits with its batch, including shared bodies. */
export class ImportJournal {
  constructor(private readonly db: PublicationConnection, private readonly graph: string,
    private key: string, private readonly evidence: string, private readonly legacyKey?: string) {}

  private get owned() { return `${this.graph} ${input} "${this.key}"`; }

  async open() {
    const graph = this.graph;
    // Resume an exact pre-retention input without opting it into deletion. New
    // stages carry a different key, so an older importer cannot join their journal.
    if (this.legacyKey) {
      const legacy = await this.db.rows(`SELECT (1 AS ?ok) WHERE {
        GRAPH ${catalog} { ${graph} ${input} "${this.legacyKey}" }
        FILTER NOT EXISTS { GRAPH ${retentionGraph} { ${graph} ${retentionTerm('incarnation')}|${retentionTerm('restart')}|${retentionTerm('retired')} ?value } } } LIMIT 1`);
      if (legacy.length) this.key = this.legacyKey;
    }
    const epoch = retentionTerm(randomUUID());
    await this.db.update(`INSERT { GRAPH ${catalog} { ${this.owned} }
      GRAPH ${retentionGraph} { ${graph} ${retentionTerm('incarnation')} ${epoch} } } WHERE {
      FILTER NOT EXISTS { GRAPH ${catalog} { { ${graph} ?p ?o } UNION { ?s ?p ${graph} } } }
      FILTER NOT EXISTS { GRAPH ${graph} { ?s ?p ?o } }
      FILTER NOT EXISTS { GRAPH ${retentionGraph} { ${graph} ${retentionTerm('retired')} ?old } } };
      DELETE { GRAPH ${retentionGraph} { ${graph} ${retentionTerm('restart')} "${this.key}" } }
      INSERT { GRAPH ${retentionGraph} { ${graph} ${retentionTerm('incarnation')} ${epoch} } }
      WHERE { GRAPH ${catalog} { ${this.owned} } GRAPH ${retentionGraph} { ${graph} ${retentionTerm('restart')} "${this.key}" } }`);
    return this.status();
  }

  private async status() {
    const graph = this.graph;
    const rows = await this.db.rows(`SELECT ?key ?done ?seal ?saved WHERE { GRAPH ${catalog} {
      ${graph} ${input} ?key . OPTIONAL { ${graph} ${complete} ?done } OPTIONAL { ${graph} ${seal} ?seal } }
      OPTIONAL { GRAPH ${graph} { ${graph} <urn:weftlet:study:digest> ?saved } } }`);
    if (rows.length !== 1 || rows[0]!.key !== this.key) throw Error('Generation belongs to different or unmanaged input');
    const { done, seal: digest } = rows[0]!;
    if (done === undefined && digest === undefined) return false;
    if (done === this.key && digest === this.evidence && rows[0]!.saved === this.evidence) return true;
    throw Error('Inconsistent import completion or verification seal');
  }

  async acquireWriter(seconds?: number) {
    return GenerationLease.acquire(this.db, this.graph, 'writer', `GRAPH ${catalog} { ${this.owned} }
      FILTER NOT EXISTS { GRAPH ${retentionGraph} { ${this.graph} ${retentionTerm('restart')} ?pending } }`, seconds);
  }

  async checkpoints() {
    const rows = await this.db.rows(`SELECT ?part WHERE { GRAPH ${catalog} { ${this.owned} ; ${part} ?part } }`);
    return new Set(rows.map(row => row.part!));
  }

  async write(name: string, triples: string, lease: GenerationLease) {
    await this.db.update(this.writeStatement(name, triples, lease));
  }

  writeStatement(name: string, triples: string, lease: GenerationLease, bindings = '') {
    const checkpoint = `${this.graph} ${part} ${JSON.stringify(name)}`;
    return `INSERT { ${triples} GRAPH ${catalog} { ${checkpoint} } }
      WHERE { ${lease.guard} GRAPH ${catalog} { ${this.owned} .
        FILTER NOT EXISTS { ${checkpoint} } FILTER NOT EXISTS { ${this.graph} ${complete} ?done }
        FILTER NOT EXISTS { ${this.graph} ${seal} ?digest } } ${bindings} }`;
  }

  async finish(lease: GenerationLease) {
    await this.db.update(`INSERT { GRAPH ${catalog} {
      ${this.graph} ${complete} "${this.key}" ; ${seal} "${this.evidence}" } } WHERE { ${lease.guard}
      GRAPH ${catalog} { ${this.owned} . FILTER NOT EXISTS { ${this.graph} ${complete} ?done }
      FILTER NOT EXISTS { ${this.graph} ${seal} ?digest } } }`);
    await lease.assertActive();
    if (!await this.status()) throw Error('Import verification seal was not committed');
  }
}
