import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { expect, test, vi } from 'vitest';
import { explorerFixture } from '../examples/explorer/fixture.js';
import { hostedCheck } from '../src/interfaces/hosted-check.js';

test('checks every reference independently, discloses only selectors and reports safe failures', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'proofs-'));
  const fixture = explorerFixture(0);
  const snapshot = { ...fixture.manifest, configurationDigest: 'b'.repeat(64), contentDigest: 'd'.repeat(64) };
  const fact = fixture.facts[0]!;
  const proof = { snapshot, fact, factId: fact.id, status: 'present' };
  const path = join(dir, 'reference.json');
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ error: 'Generation lease unavailable or expired' }, { status: 400 }))
    .mockRejectedValueOnce(Error('private'))
    .mockResolvedValueOnce(Response.json({ ...proof, snapshot: { ...snapshot, scope: [] } }))
    .mockResolvedValueOnce(Response.json({ ...proof, fact: { ...fact, authority: 'inferred' } }))
    .mockResolvedValueOnce(Response.json({ ...proof, fact: { ...fact, provenance: {} } }))
    .mockResolvedValueOnce(Response.json({ error: 'private' }))
    .mockResolvedValueOnce(Response.json({ category: 'lease' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json(proof));
  vi.stubGlobal('fetch', request);
  vi.stubEnv('WEFTLET_VIEWER_TOKEN', 'p'.repeat(32));
  try {
    await writeFile(path, JSON.stringify(proof));
    await writeFile(path + '.invalid', JSON.stringify({ ...proof, fact: { ...fact, subject: {}, provenance: {} } }));
    const report = await hostedCheck(['--graph-url', 'https://service.example.org/reader', '--reference', path + '.missing',
      '--reference', path + '.invalid', ...Array(8).fill(['--reference', path]).flat()]);
    expect(report).toMatchObject({ total: 10, passed: 1 });
    expect(report.results.map(item => item.category)).toEqual([
      'invalid-reference', 'invalid-reference', 'lease', 'transport', 'comparison', 'comparison',
      'invalid-response', 'invalid-response', 'lease', 'match',
    ]);
    expect(JSON.stringify(report)).not.toMatch(/private|reference.json|pppp|public-explorer|example.org/);
    for (const [url, init] of request.mock.calls) {
      expect(String(url)).toBe('https://service.example.org/reader/api/v1/query');
      expect(init?.redirect).toBe('manual');
      expect(JSON.parse(String(init?.body))).toEqual({ method: 'graph.fact', params: { snapshotId: fact.snapshotId, factId: fact.id } });
    }
    await expect(hostedCheck(['--graph-url', 'http://service.example.org', '--reference', path])).rejects.toThrow(/HTTPS/);
  } finally {
    vi.unstubAllGlobals(); vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  }
});
