import { expect, it, vi } from 'vitest';
import type { GraphFact, ImpactScanRequest } from '@weftlet/core';
import { explorerFixture } from '../../../examples/explorer/fixture.js';
import { SnapshotImpactQueryService } from '../../graph/query.js';
import { SnapshotEvidenceIndex } from '../../graph/snapshot-index.js';
import { stableJsonDigest } from '../../infrastructure/util.js';
import { FusekiImpactReader, writeImpactIndex } from './impact-index.js';
import { readFusekiImpactBlocks } from './impact-block.js';

async function fixture() {
  const original = explorerFixture(10, true);
  const index = await SnapshotEvidenceIndex.create({
    ...original,
    facts: original.facts.map((fact) => ({ ...fact, subject: { ...fact.subject, attributes: { owner: 'orders' } } }))
  });
  const { facts, ...saved } = index.snapshot;
  const blocks = new Map<string, string>();
  const manifest = await writeImpactIndex(facts, index.digest, async (key, value) => {
    blocks.set(key, value);
  });
  const load = vi.fn(async (keys: readonly string[]) => new Map(keys.map((key) => [key, blocks.get(key)!])));
  const proofs = vi.fn(
    async (ids: readonly string[]): Promise<readonly GraphFact[]> => ids.map((id) => index.byFact.get(id)!)
  );
  const summary = { code: index.code, declaredCapabilities: new Set(['capability:orders']) };
  const open = (digest = stableJsonDigest(manifest)) =>
    new FusekiImpactReader(saved, summary, manifest, index.digest, digest, load, proofs);
  const query: ImpactScanRequest = {
    ownerDocument: 'docs/order-policy.md',
    maxFacts: 3,
    maxDepth: 3,
    snapshotId: saved.manifest.snapshotId
  };
  const oracle = (request: ImpactScanRequest) => SnapshotImpactQueryService.scanIndex(index, request);
  return { blocks, manifest, load, proofs, open, query, oracle };
}

it('shares a cold read and renders only selected full proofs across owner, file, symbol and task queries', async () => {
  const { open, manifest, load, proofs, query, oracle } = await fixture();
  const reader = open();
  const first = oracle(query);
  expect(first.exploration?.continuation).toBeTruthy();
  const queries = [
    query,
    { ...query, continuation: first.exploration!.continuation },
    { snapshotId: query.snapshotId, changedFiles: ['src/worker.ts'], maxFacts: 2 },
    { snapshotId: query.snapshotId, symbols: ['code:symbol:dispatch'], maxFacts: 3 },
    { snapshotId: query.snapshotId, task: 'reservation', maxFacts: 1 },
    { snapshotId: query.snapshotId, symbols: ['missing'] }
  ];
  const expected = queries.map(oracle);
  expect(await Promise.all(queries.map((request) => reader.scan(request)))).toEqual(expected);
  expect(load.mock.calls.flatMap(([keys]) => keys)).toEqual(manifest.blocks.map(block => block.digest));
  expect(proofs.mock.calls.map(([ids]) => ids)).toEqual(expected.map((pack) => pack.facts.map((f) => f.id)));
  expect(first.facts[0]?.subject.attributes).toEqual({ owner: 'orders' });
});

it('rejects a damaged manifest or block, retries a repaired block, and rejects reordered full proofs', async () => {
  const { blocks, manifest, open, load, proofs, query, oracle } = await fixture();
  expect(() => open('incorrect')).toThrow(/ranking index/);
  const reader = open();
  const key = manifest.blocks[0]!.digest;
  const good = blocks.get(key)!;
  blocks.set(key, (good[0] === 'A' ? 'B' : 'A') + good.slice(1));
  await expect(reader.scan(query)).rejects.toThrow(/digest mismatch/);
  expect(proofs).not.toHaveBeenCalled();
  blocks.set(key, good);
  expect(await reader.scan(query)).toEqual(oracle(query));
  expect(load.mock.calls.slice(1).flatMap(([keys]) => keys)).toEqual(manifest.blocks.map(block => block.digest));
  proofs.mockResolvedValueOnce([...oracle(query).facts].reverse());
  await expect(reader.scan(query)).rejects.toThrow(/unordered impact proof/);
  await expect(reader.scan({ ...query, snapshotId: 'different' })).rejects.toThrow(/pinned snapshot/);
});

it('reads requested blocks in any result order and rejects ambiguous or incomplete batches', async () => {
  const keys = ['a'.repeat(64), 'b'.repeat(64)];
  const rows = keys.map((key) => ({ block: 'urn:weftlet:rank:' + key, bytes: key }));
  const select = vi.fn(async (_query: string) => [...rows].reverse());
  const result = await readFusekiImpactBlocks('urn:test:generation', keys, select);
  expect(keys.map((key) => result.get(key))).toEqual(keys);
  expect(select.mock.calls[0]?.[0]).toContain('GRAPH <urn:test:generation>');
  await expect(readFusekiImpactBlocks('urn:test:generation', keys, async () => [])).rejects.toThrow(/Missing/);
  await expect(readFusekiImpactBlocks('urn:test:generation', keys, async () => [rows[0]!, rows[0]!])).rejects.toThrow(
    /ambiguous/
  );
  await expect(readFusekiImpactBlocks('urn:test:>other', keys, select)).rejects.toThrow(/identity/);
  expect(select).toHaveBeenCalledTimes(1);
});
