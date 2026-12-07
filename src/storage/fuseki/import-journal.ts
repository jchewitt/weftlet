import type { PublicationConnection } from './publication.js';

const catalog = '<urn:weftlet:publication:v1>';
const input = '<urn:weftlet:import:input>';
const part = '<urn:weftlet:import:part>';
const complete = '<urn:weftlet:import:complete>';
const seal = '<urn:weftlet:publication:verifiedDigest>';

/** All updates are append-only. A checkpoint commits with its batch, including shared bodies. */
export class ImportJournal {
  constructor(private readonly db: PublicationConnection, private readonly graph: string,
    private readonly key: string, private readonly evidence: string) {}

  private get owned() { return `${this.graph} ${input} "${this.key}"`; }

  async open() {
    const graph = this.graph;
    await this.db.update(`INSERT { GRAPH ${catalog} { ${this.owned} } } WHERE {
      FILTER NOT EXISTS { GRAPH ${catalog} { { ${graph} ?p ?o } UNION { ?s ?p ${graph} } } }
      FILTER NOT EXISTS { GRAPH ${graph} { ?s ?p ?o } } }`);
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

  async checkpoints() {
    const rows = await this.db.rows(`SELECT ?part WHERE { GRAPH ${catalog} { ${this.owned} ; ${part} ?part } }`);
    return new Set(rows.map(row => row.part!));
  }

  async write(name: string, triples: string) {
    const checkpoint = `${this.graph} ${part} ${JSON.stringify(name)}`;
    await this.db.update(`INSERT { ${triples} GRAPH ${catalog} { ${checkpoint} } }
      WHERE { GRAPH ${catalog} { ${this.owned} .
        FILTER NOT EXISTS { ${checkpoint} } FILTER NOT EXISTS { ${this.graph} ${complete} ?done }
        FILTER NOT EXISTS { ${this.graph} ${seal} ?digest } } }`);
  }

  async finish() {
    await this.db.update(`INSERT { GRAPH ${catalog} {
      ${this.graph} ${complete} "${this.key}" ; ${seal} "${this.evidence}" } } WHERE {
      GRAPH ${catalog} { ${this.owned} . FILTER NOT EXISTS { ${this.graph} ${complete} ?done }
      FILTER NOT EXISTS { ${this.graph} ${seal} ?digest } } }`);
    if (!await this.status()) throw Error('Import verification seal was not committed');
  }
}
