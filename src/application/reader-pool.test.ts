import { afterEach, expect, it, vi } from 'vitest';
import { ReaderCapacityError, ReaderPool } from './reader-pool.js';

afterEach(() => { vi.useRealTimers(); });

const reader = (id: string) => ({ id, close: vi.fn(async () => {}) });

it('shares opening readers, protects active requests and drains before shutdown', async () => {
  const opening = Promise.withResolvers<ReturnType<typeof reader>>();
  const finish = Promise.withResolvers<void>();
  const open = vi.fn(() => opening.promise);
  const pool = new ReaderPool(1, open);
  const item = reader('one');
  const first = pool.use('one', async r => { await finish.promise; return r.id; });
  const second = pool.use('one', async r => r.id);
  await expect(pool.use('two', async r => r.id)).rejects.toBeInstanceOf(ReaderCapacityError);
  opening.resolve(item);
  expect(await second).toBe('one');
  expect(open).toHaveBeenCalledOnce();
  await expect(pool.use('two', async r => r.id)).rejects.toBeInstanceOf(ReaderCapacityError);
  const shutdown = pool.close();
  await expect(pool.use('one', async r => r.id)).rejects.toThrow('closing');
  expect(item.close).not.toHaveBeenCalled();
  finish.resolve();
  expect(await first).toBe('one');
  await shutdown;
  await pool.close();
  expect(item.close).toHaveBeenCalledOnce();
});

it('evicts the least recently used idle reader and releases idle leases after a minute', async () => {
  vi.useFakeTimers();
  const a = reader('a'), b = reader('b'), c = reader('c');
  const open = vi.fn(async (id: string) => id === 'a' ? a : id === 'b' ? b : c);
  const pool = new ReaderPool(2, open);
  const read = (id: string) => pool.use(id, async r => r.id);
  await read('a'); await read('b'); await read('a'); await read('c');
  expect(open).toHaveBeenCalledTimes(3);
  expect(b.close).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(59_999);
  expect(a.close).not.toHaveBeenCalled();
  await read('a');
  await vi.advanceTimersByTimeAsync(1);
  expect(c.close).toHaveBeenCalledOnce();
  expect(a.close).not.toHaveBeenCalled();
  await pool.close();
  expect(a.close).toHaveBeenCalledOnce();
});

it('releases slots on failed open and failed queries without changing the requested identity', async () => {
  const good = reader('b');
  const pool = new ReaderPool(1, async id => {
    if (id !== 'b') throw Error('unknown snapshot');
    return good;
  });
  await expect(pool.use('a', async r => r.id)).rejects.toThrow('unknown snapshot');
  await expect(pool.use('b', async () => { throw Error('invalid cursor'); })).rejects.toThrow('invalid cursor');
  expect(await pool.use('b', async r => r.id)).toBe('b');
  await pool.close();
  expect(good.close).toHaveBeenCalledOnce();
});

it('reserves capacity until asynchronous idle cleanup has finished', async () => {
  vi.useFakeTimers();
  const released = Promise.withResolvers<void>();
  const pool = new ReaderPool(1, async id => ({ id, close: () => released.promise }));
  await pool.use('a', async r => r.id);
  await vi.advanceTimersByTimeAsync(60_000);
  await expect(pool.use('b', async r => r.id)).rejects.toBeInstanceOf(ReaderCapacityError);
  released.resolve();
  await vi.advanceTimersByTimeAsync(1);
  expect(await pool.use('b', async r => r.id)).toBe('b');
  await pool.close();
});

it('retires a lost pin after its final active user, so retries can reacquire the same identity', async () => {
  const a = { ...reader('a'), reusable: true };
  const next = { ...reader('a'), reusable: true };
  const open = vi.fn(async () => a.reusable ? a : next);
  const pool = new ReaderPool(1, open);
  const finish = Promise.withResolvers<void>();
  const first = pool.use('a', () => finish.promise);
  await expect(pool.use('a', async r => {
    r.reusable = false;
    throw Error('lease expired');
  })).rejects.toThrow('lease expired');
  expect(a.close).not.toHaveBeenCalled();
  finish.resolve();
  await first;
  expect(a.close).toHaveBeenCalledOnce();
  expect(await pool.use('a', async r => r)).toBe(next);
  await pool.close();
});
