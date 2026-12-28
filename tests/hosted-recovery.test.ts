import { afterEach, expect, test, vi } from 'vitest';
import { GenerationReader } from '../src/application/fuseki/reader.js';
import { PinnedReader } from '../src/application/fuseki/pinned-reader.js';
import { HostedReadFailure } from '../src/infrastructure/hosted-read-failure.js';
import { FusekiDataset } from '../src/storage/fuseki/connection.js';
import { GenerationLeaseExpired } from '../src/storage/fuseki/lease.js';
import { startExplorerServer } from '../src/visualization/explorer-server.js';

const db = new FusekiDataset('http://127.0.0.1:3333/study');
const open = () => PinnedReader.open(db, 'public', 'main');
function reader() {
  const saved = { manifest: { snapshotId: 'original', commitSha: 'a', scope: ['a', 'b'], contentDigest: 'digest' } };
  const pinned = vi.fn(async () => {});
  const service = { pinned, metadata: vi.fn(async () => ({ snapshot: saved.manifest })) };
  return { graph: 'graph', saved, summary: { digest: 'evidence' }, rankDigest: 'rank', close: vi.fn(async () => {}),
    probe: pinned, service: () => service };
}
const asReader = (value: ReturnType<typeof reader>) => value as unknown as GenerationReader;
afterEach(() => vi.restoreAllMocks());

test('replays the entire read after final fence expiry and shares the exact reopen through shutdown', async () => {
  const old = reader(), next = reader();
  const pending = Promise.withResolvers<GenerationReader>();
  const resolve = vi.spyOn(GenerationReader, 'open').mockResolvedValueOnce(asReader(old)).mockReturnValueOnce(pending.promise);
  const pin = await open();
  const run = () => pin.use(async service => {
    await service.pinned();
    const result = await service.metadata();
    if (service === old.service() as unknown) throw new GenerationLeaseExpired();
    await service.pinned();
    return result;
  });
  const reads = [run(), run()];
  await vi.waitFor(() => expect(resolve).toHaveBeenCalledTimes(2));
  expect(resolve).toHaveBeenLastCalledWith(db, 'public', 'main', 'original');
  const closing = pin.close();
  await expect(pin.ready()).rejects.toThrow(/closing/);
  pending.resolve(asReader(next));
  await Promise.all([...reads, closing]);
  for (const value of [old, next]) {
    expect(value.service().metadata).toHaveBeenCalledTimes(2);
    expect(value.close).toHaveBeenCalledTimes(1);
  }
});

test.each(['scope', 'evidence', 'graph', 'rank', 'content'])('rejects replacement drift in %s', async field => {
  const old = reader(), next = reader();
  old.probe.mockRejectedValue(new GenerationLeaseExpired());
  if (field === 'scope') next.saved.manifest.scope.reverse();
  if (field === 'evidence') next.summary.digest = 'different';
  if (field === 'graph') next.graph = 'different';
  if (field === 'rank') next.rankDigest = 'different';
  if (field === 'content') next.saved.manifest.contentDigest = 'different';
  vi.spyOn(GenerationReader, 'open').mockResolvedValueOnce(asReader(old)).mockResolvedValueOnce(asReader(next));
  const pin = await open();
  await expect(pin.ready()).rejects.toMatchObject({ category: 'comparison' });
  expect(next.close).toHaveBeenCalledOnce();
  expect(next.probe).not.toHaveBeenCalled();
  await pin.close();
});

test.each(['lease', 'transport', 'unavailable'] as const)('fails readiness safely on %s, with at most one reopen', async category => {
  const old = reader(), next = reader();
  old.probe.mockRejectedValue(category === 'transport' ? new HostedReadFailure(category, 'private') : new GenerationLeaseExpired());
  next.probe.mockRejectedValue(new GenerationLeaseExpired());
  const resolve = vi.spyOn(GenerationReader, 'open').mockResolvedValueOnce(asReader(old));
  if (category === 'unavailable') resolve.mockRejectedValueOnce(Error('private'));
  else resolve.mockResolvedValueOnce(asReader(next));
  const pin = await open();
  const server = await startExplorerServer(pin, { port: 0 });
  try {
    const response = await fetch(server.url + '/readyz');
    expect(response.status).toBe(503);
    expect(response.headers.get('X-Weftlet-Failure')).toBe(category);
    expect(await response.json()).toEqual({ ready: false, category, error: 'Hosted reader failure (' + category + ')' });
    expect(resolve).toHaveBeenCalledTimes(category === 'transport' ? 1 : 2);
  } finally { await server.close(); await pin.close(); }
});
