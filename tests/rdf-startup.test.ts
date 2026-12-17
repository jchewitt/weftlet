import { fact, snapshot } from './fixtures/shacl.js';
import { expect, it, vi } from 'vitest';
import { RdfEvidenceGraph } from '../src/graph/rdf.js';

const loadEngine = vi.hoisted(() => vi.fn());
vi.mock('@comunica/query-sparql', () => {
  loadEngine();
  return { QueryEngine: class { constructor() { throw new Error('engine initialization failed'); } } };
});

it('isolates a broken local SELECT engine from saved evidence and validation', async () => {
  const facts = [fact(0)];
  const graph = new RdfEvidenceGraph(snapshot(facts));
  expect(await graph.facts()).toEqual(facts);
  expect((await graph.validate()).conforms).toBe(true);
  await expect(graph.select('SELECT * WHERE { SERVICE <https://example.org/> { ?s ?p ?o } }'))
    .rejects.toThrow('Only local read queries');
  expect(loadEngine).not.toHaveBeenCalled();
  await expect(graph.select('SELECT * WHERE { ?s ?p ?o }')).rejects.toThrow('engine initialization failed');
  expect(loadEngine).toHaveBeenCalledOnce();
  expect(await graph.facts()).toEqual(facts);
});
