import { fact, snapshot } from './fixtures/shacl.js';
import { expect, it, vi } from 'vitest';
import { RdfEvidenceGraph } from '../src/graph/rdf.js';

const construct = vi.hoisted(() => vi.fn(() => { throw new Error('engine initialization failed'); }));
vi.mock('@comunica/query-sparql', () => ({
  QueryEngine: class { constructor() { construct(); } },
}));

it('isolates a broken local SELECT engine from saved evidence and validation', async () => {
  const facts = [fact(0)];
  const graph = new RdfEvidenceGraph(snapshot(facts));
  expect(await graph.facts()).toEqual(facts);
  expect((await graph.validate()).conforms).toBe(true);
  await expect(graph.select('SELECT * WHERE { SERVICE <https://example.org/> { ?s ?p ?o } }'))
    .rejects.toThrow('Only local read queries');
  expect(construct).not.toHaveBeenCalled();
  await expect(graph.select('SELECT * WHERE { ?s ?p ?o }')).rejects.toThrow('engine initialization failed');
  expect(construct).toHaveBeenCalledOnce();
  expect(await graph.facts()).toEqual(facts);
});
