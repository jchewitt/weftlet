import { sha256 } from '../../infrastructure/util.js';

/** Internal catalog in the same transactional TDB2 dataset as the staged generations. */
const catalog = '<urn:weftlet:publication:v1>';
const term = (name: string) => '<urn:weftlet:publication:' + name + '>';
const head = term('head');
const member = term('member');
const rollback = term('rollback');
const verified = term('verifiedDigest');
const firstPublished = term('firstPublished');
const target = term('generation');
const owner = term('scope');
const digestPredicate = term('evidenceDigest');
const stagedDigest = '<urn:weftlet:study:digest>';
const hash = (parts: readonly (string | null)[]) => sha256(JSON.stringify(parts));

export function generation(repository: string, snapshot: string): string {
  if (!repository.trim() || !snapshot.trim()) throw Error('Expected a repository and snapshot ID');
  // Keep the existing named graph IDs for already indexed evidence.
  return '<urn:weftlet:study:generation:' + hash([repository, snapshot]) + '>';
}

export interface PublicationConnection {
  rows(query: string): Promise<Record<string, string>[]>;
  update(statement: string): Promise<void>;
}

function digest(value: string): string {
  if (!/^[a-f0-9]{64}$/.test(value)) throw Error('Invalid publication digest');
  return value;
}

const receipt = (revision: string) => '<urn:weftlet:publication:revision:' + digest(revision) + '>';

export class FusekiPublications {
  private readonly scope: string;

  constructor(private readonly db: PublicationConnection, private readonly repository: string, scopeName: string) {
    if (!repository.trim() || !scopeName.trim()) throw Error('Expected a repository and publication scope');
    this.scope = '<urn:weftlet:publication:scope:' + hash([repository, scopeName]) + '>';
  }

  /** Caller supplies the digest of the independently verified staged evidence. The revision
   * identifies a transition, so a delayed retry cannot rewind the head after rollback. */
  async publish(snapshot: string, evidenceDigest: string, previous: string | null, checkSpace?: () => Promise<void>): Promise<string> {
    const graph = generation(this.repository, snapshot);
    const fingerprint = '"' + digest(evidenceDigest) + '"';
    const revision = hash([this.scope, previous, graph, evidenceDigest]);
    const id = receipt(revision);
    const old = previous === null ? undefined : receipt(previous);
    const current = old
      ? `${this.scope} ${head} ${old} . ${old} ${target} ?previousGeneration . FILTER NOT EXISTS { ${this.scope} ${head} ?other FILTER (?other != ${old}) }`
      : `FILTER NOT EXISTS { ${this.scope} ${head} ?other }`;
    // A SPARQL update can succeed with zero solutions. The immutable transition
    // receipt distinguishes a committed update (including a lost response) from a conflict.
    await checkSpace?.();
    await this.db.update(`DELETE { GRAPH ${catalog} { ${old ? this.scope + ' ' + head + ' ' + old + ' .' : ''} ${this.scope} ${rollback} ?older } }
      INSERT { GRAPH ${catalog} { ${this.scope} ${head} ${id} ; ${member} ${graph} ; ${rollback} ?rollbackGeneration .
        ${id} ${owner} ${this.scope} ; ${target} ${graph} ; ${digestPredicate} ${fingerprint} .
        ${graph} ${firstPublished} ?timestamp ; ${term('repository')} ${JSON.stringify(this.repository)} ;
          ${term('snapshot')} ${JSON.stringify(snapshot)} } }
      WHERE { GRAPH ${catalog} { ${graph} ${verified} ${fingerprint} .
        FILTER NOT EXISTS { ${graph} ${verified} ?otherDigest FILTER (?otherDigest != ${fingerprint}) }
        FILTER NOT EXISTS { ${id} ${owner} ?existing }
        OPTIONAL { ${graph} ${firstPublished} ?recorded }
        BIND(COALESCE(?recorded, NOW()) AS ?timestamp)
        OPTIONAL { ${this.scope} ${rollback} ?older }
        ${current}
        ${old ? `BIND(IF(?previousGeneration = ${graph}, ?older, ?previousGeneration) AS ?rollbackGeneration)` : ''} }
        GRAPH ${graph} { ${graph} ${stagedDigest} ${fingerprint} .
          FILTER NOT EXISTS { ${graph} ${stagedDigest} ?extra FILTER (?extra != ${fingerprint}) } } }`);
    const rows = await this.db.rows(`SELECT ?digest WHERE { GRAPH ${catalog} {
      ${id} ${owner} ${this.scope} ; ${target} ${graph} ; ${digestPredicate} ?digest } }`);
    if (rows.length !== 1 || rows[0]?.digest !== evidenceDigest) {
      throw Error('Publication conflict or generation has not been verified');
    }
    return revision;
  }

  /** The service supplies the configured repository/scope; a client supplies at most a snapshot ID. */
  async resolve(snapshot?: string) {
    const selector = snapshot === undefined
      ? `${this.scope} ${head} ?revision . FILTER NOT EXISTS { ${this.scope} ${head} ?otherHead FILTER (?otherHead != ?revision) }`
      : `VALUES ?graph { ${generation(this.repository, snapshot)} }`;
    const rows = await this.db.rows(`SELECT DISTINCT ?graph ?digest ?savedSnapshot ${snapshot === undefined ? '?revision' : ''} WHERE {
      GRAPH ${catalog} { ${selector} ${this.scope} ${member} ?graph .
        ?revision ${owner} ${this.scope} ; ${target} ?graph ; ${digestPredicate} ?digest .
        ?graph ${verified} ?digest .
        OPTIONAL { ?graph ${term('snapshot')} ?savedSnapshot }
        FILTER NOT EXISTS { ?graph ${verified} ?other FILTER (?other != ?digest) } }
      GRAPH ?graph { ?graph ${stagedDigest} ?digest .
        FILTER NOT EXISTS { ?graph ${stagedDigest} ?extra FILTER (?extra != ?digest) } } } LIMIT 2`);
    if (!rows.length && snapshot !== undefined) {
      const graph = generation(this.repository, snapshot);
      const retired = await this.db.rows(`SELECT (1 AS ?ok) WHERE {
        GRAPH ${catalog} { ${this.scope} ${member} ${graph} }
        GRAPH <urn:weftlet:retention:v1> { ${graph} <urn:weftlet:retention:retired> ?input } } LIMIT 1`);
      if (retired.length) throw Error('Historical generation retired from hosted storage');
    }
    if (rows.length !== 1) throw Error('Unknown published generation or ambiguous publication');
    const row = rows[0]!;
    if (!/^urn:weftlet:study:generation:[a-f0-9]{64}$/.test(row.graph ?? '')) throw Error('Invalid published graph');
    const revisionPrefix = 'urn:weftlet:publication:revision:';
    if (snapshot === undefined && !row.revision?.startsWith(revisionPrefix)) throw Error('Invalid head revision');
    if (row.savedSnapshot !== undefined && generation(this.repository, row.savedSnapshot) !== '<' + row.graph + '>')
      throw Error('Registered snapshot identity differs from the published graph');
    return { ...(row.savedSnapshot !== undefined ? { snapshotId: row.savedSnapshot } : {}), graph: '<' + row.graph + '>', evidenceDigest: digest(row.digest!),
      revision: snapshot === undefined ? digest(row.revision!.slice(revisionPrefix.length)) : undefined };
  }
}
