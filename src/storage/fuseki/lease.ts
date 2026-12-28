import { randomUUID } from 'node:crypto';
import type { PublicationConnection } from './publication.js';

export class GenerationLeaseExpired extends Error {
  constructor() { super('Generation lease unavailable or expired'); }
}

export const retentionGraph = '<urn:weftlet:retention:v1>';
export const retentionTerm = (name: string) => '<urn:weftlet:retention:' + name + '>';
const expires = retentionTerm('expires');
export const activeLease = (token: string, time: string) =>
  `${token} ${expires} ${time} . FILTER(${time} > NOW())`;

/** Fuseki is the clock and serialization boundary. An expired grant can never renew.
 * The unique token fences delayed writes even when an identical input starts again. */
export class GenerationLease {
  private readonly token = retentionTerm(randomUUID());
  private timer?: ReturnType<typeof setTimeout>;
  private closed = false;
  private constructor(private readonly db: PublicationConnection, private readonly graph: string,
    private readonly role: 'reader' | 'writer', private readonly seconds: number) {}

  private get duration() { return `"PT${this.seconds}S"^^<http://www.w3.org/2001/XMLSchema#dayTimeDuration>`; }
  private get owner() { return `${this.token} ${retentionTerm(this.role)} ${this.graph}`; }
  get guard() { return `GRAPH ${retentionGraph} { ${this.owner} . ${activeLease(this.token, '?leaseEnd')} }`; }

  static async acquire(db: PublicationConnection, graph: string, role: 'reader' | 'writer', condition: string, seconds = 120) {
    if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > 3600) throw Error('Invalid lease duration');
    const lease = new GenerationLease(db, graph, role, seconds);
    await db.update(`INSERT { GRAPH ${retentionGraph} { ${lease.owner} ; ${expires} ?end } }
      WHERE { ${condition} BIND(NOW() + ${lease.duration} AS ?end) }`);
    await lease.assertActive();
    lease.scheduleRenewal();
    return lease;
  }

  async assertActive() {
    if (this.closed || !(await this.db.rows(`SELECT (1 AS ?ok) WHERE { ${this.guard} } LIMIT 1`)).length) {
      this.closed = true;
      clearTimeout(this.timer);
      throw new GenerationLeaseExpired();
    }
  }

  private scheduleRenewal() {
    if (this.closed) return;
    this.timer = setTimeout(async () => {
      try {
        await this.db.update(`DELETE { GRAPH ${retentionGraph} { ${this.token} ${expires} ?leaseEnd } }
          INSERT { GRAPH ${retentionGraph} { ${this.token} ${expires} ?next } }
          WHERE { ${this.guard} BIND(NOW() + ${this.duration} AS ?next) }`);
        await this.assertActive();
      } catch { /* Transient transport failures may recover before the database deadline. */ }
      this.scheduleRenewal();
    }, this.seconds * 250);
    this.timer.unref();
  }

  async close() {
    this.closed = true;
    clearTimeout(this.timer);
    await this.db.update(`DELETE WHERE { GRAPH ${retentionGraph} { ${this.token} ?p ?o } }`);
  }
}
