export class ReaderCapacityError extends Error {}

type Reader = { readonly reusable?: boolean; close(): Promise<void> };
type Entry<T> = { reader: Promise<T>; users: number; timer?: NodeJS.Timeout };

/** A slot covers opening and all outstanding uses. Idle entries are ordered by last release. */
export class ReaderPool<T extends Reader> {
  private readonly entries = new Map<string, Entry<T>>();
  private readonly active = new Set<Promise<unknown>>();
  private releasing = 0;
  private stopping?: Promise<void>;

  constructor(private readonly capacity: number, private readonly open: (id: string) => Promise<T>) {
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 8)
      throw Error('--history-readers requires an integer from 1 to 8');
  }

  private track<R>(task: Promise<R>) {
    this.active.add(task);
    const done = () => this.active.delete(task);
    void task.then(done, done);
    return task;
  }

  use<R>(id: string, run: (reader: T) => Promise<R>): Promise<R> {
    if (this.stopping) return Promise.reject(Error('Reader pool is closing'));
    return this.track(this.read(id, run));
  }

  private async read<R>(id: string, run: (reader: T) => Promise<R>) {
    let entry = this.entries.get(id);
    if (!entry) {
      let released: Promise<void> | undefined;
      if (this.entries.size + this.releasing >= this.capacity) {
        const idle = [...this.entries].find(([, item]) => item.users === 0);
        if (!idle) throw new ReaderCapacityError('All history readers are busy. Retry after current reads complete.');
        released = this.remove(...idle);
      }
      entry = { reader: Promise.resolve(released).then(() => this.open(id)), users: 0 };
      this.entries.set(id, entry);
    }
    clearTimeout(entry.timer);
    entry.users++;
    let reader: T;
    try {
      reader = await entry.reader;
    } catch (error) {
      if (this.entries.get(id) === entry) this.entries.delete(id);
      throw error;
    }
    try {
      if (reader.reusable === false) throw new ReaderCapacityError('History reader lost its pin. Retry after outstanding reads complete.');
      return await run(reader);
    } finally {
      if (--entry.users === 0 && !this.stopping) {
        if (reader.reusable === false) {
          await this.retire(id, entry);
        } else {
          this.entries.delete(id);
          this.entries.set(id, entry);
          entry.timer = setTimeout(() => this.retire(id, entry), 60_000).unref();
        }
      }
    }
  }

  // Keep a slot reserved until the old lease is actually released. Never
  // replace the failed query's error with an asynchronous cleanup failure.
  private retire(id: string, entry: Entry<T>) {
    this.releasing++;
    const cleanup = this.remove(id, entry).finally(() => { this.releasing--; });
    return this.track(cleanup).catch(() => process.stderr.write('History reader cleanup failed\n'));
  }

  private async remove(id: string, entry: Entry<T>) {
    clearTimeout(entry.timer);
    this.entries.delete(id);
    await (await entry.reader).close();
  }

  close() {
    return this.stopping ??= this.drain();
  }

  private async drain() {
    for (const entry of this.entries.values()) clearTimeout(entry.timer);
    await Promise.allSettled([...this.active]);
    const results = await Promise.allSettled([...this.entries].map(([id, entry]) => this.remove(id, entry)));
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  }
}
