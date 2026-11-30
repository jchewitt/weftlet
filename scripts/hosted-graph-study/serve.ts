// Cold-process qualification entry. The receipt holds summaries and the default catalog.
// Every neighborhood and exact assertion is fetched from an isolated, immutable dataset.
import { readFile } from 'node:fs/promises';
import type { GraphCatalog, GraphFactDetail } from '@weftlet/core';
import { startExplorerServer, type ExplorerReadService } from '../../src/visualization/explorer-server.js';
import { selectDiagnostics } from '../../src/graph/diagnostics.js';
import { renderGraphFact } from '../../src/graph/discovery.js';
import { RdfNeighborhoodReader, type ReadContext } from './rdf-reader.js';

const [endpoint, file] = process.argv.slice(2);
const context: ReadContext & { catalog: GraphCatalog } = JSON.parse(await readFile(file!, 'utf8'));
const reader = new RdfNeighborhoodReader(endpoint!, context);
await reader.pinned();
const unsupported = () => { throw Error('Outside the pinned-neighborhood study'); };
const service: ExplorerReadService = {
  snapshotIdentity: context.metadata.snapshot, metadata: async () => { await reader.pinned(); return context.metadata; },
  withOperation: run => run(), pinned: () => reader.pinned(), exploration: reader,
  impact: unsupported, paths: { paths: unsupported },
  discovery: {
    catalog: async q => {
      if (q.search || q.continuation || q.maxNodes !== 24 || q.view !== 'intent') return unsupported();
      return context.catalog;
    },
    fact: async ({ factId }) => {
      const fact = await reader.fact(factId);
      const result: Omit<GraphFactDetail,'markdown'> = { snapshot: context.metadata.snapshot, factId,
        status: fact ? 'present' : 'absent-from-snapshot', ...(fact ? { fact } : {}),
        diagnostics: selectDiagnostics(context.diagnostics, {}, fact ? [fact] : [], [], [],
          new Set(fact ? [fact.subject.id, fact.object.id] : [])) };
      return { ...result, markdown: renderGraphFact(result) };
    },
  },
};
const server = await startExplorerServer(service, { port: 0 });
console.log(server.url);
process.once('SIGTERM', async () => {
  await server.close();
  process.send?.(reader.reads);
  process.disconnect?.();
});
