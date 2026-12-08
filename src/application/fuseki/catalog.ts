import type { GraphCatalog, GraphCatalogRequest, GraphFact } from '@weftlet/core';
import { catalogEntries, type CatalogEntry } from '../../graph/discovery-projection.js';
import { parseGraphCatalogRequest } from '../../graph/discovery-request.js';
import { catalogPage, renderGraphCatalog } from '../../graph/discovery.js';

/** The saved rank index contains all fields used for navigation and authority counts.
 * Restore each returned representative's complete node and citation from its verified proof. */
export class FusekiCatalog {
  private adjacency?: Map<string, GraphFact[]>;
  private cached?: { view: string; entries: readonly CatalogEntry[] };
  constructor(private readonly initial: GraphCatalog,
    private readonly facts: () => Promise<readonly GraphFact[]>,
    private readonly proofs: (ids: readonly string[]) => Promise<readonly GraphFact[]>,
    private readonly bind: (version: string, query: unknown) => string) {}

  async read(input: GraphCatalogRequest): Promise<GraphCatalog> {
    const q = parseGraphCatalogRequest(input);
    if (q.snapshotId !== this.initial.snapshot.snapshotId) throw Error('Catalog requires the pinned snapshot');
    const first = this.initial.selection;
    if (!q.continuation && q.view === first.view && q.maxNodes === first.maxNodes && q.search === first.search)
      return this.initial;
    const facts = await this.facts();
    if (!this.adjacency) {
      const adjacency = new Map<string, GraphFact[]>();
      for (const fact of facts) {
        for (const id of new Set([fact.subject.id, fact.object.id])) {
          const group = adjacency.get(id);
          if (group) group.push(fact); else adjacency.set(id, [fact]);
        }
      }
      this.adjacency = adjacency;
    }
    if (this.cached?.view !== q.view)
      this.cached = { view: q.view, entries: catalogEntries({ adjacency: this.adjacency }, q.view) };
    const page = catalogPage(q, this.cached.entries, this.initial.snapshot, this.initial.overview, this.bind);
    const ids = [...new Set(page.nodes.map(n => n.representativeFactId))];
    const full = new Map((await this.proofs(ids)).map(f => [f.id, f]));
    const nodes = page.nodes.map(entry => {
      const proof = full.get(entry.representativeFactId);
      const node = [proof?.subject, proof?.object].find(n => n?.id === entry.node.id);
      if (!proof || !node) throw Error('Catalog representative is missing from the pinned generation');
      return { ...entry, node, citation: proof.provenance };
    });
    const result = { ...page, nodes };
    return { ...result, markdown: renderGraphCatalog(result) };
  }
}
