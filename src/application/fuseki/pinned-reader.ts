import { isDeepStrictEqual } from 'node:util';
import { HostedReadFailure } from '../../infrastructure/hosted-read-failure.js';
import { GenerationLeaseExpired } from '../../storage/fuseki/lease.js';
import type { FusekiDataset } from '../../storage/fuseki/connection.js';
import type { ExplorerReadService } from '../../visualization/explorer-server.js';
import { GenerationReader } from './reader.js';

/** Only idempotent reads may replay. Never move a running server to a different head. */
export class PinnedReader {
  private reopening?: Promise<GenerationReader>;
  private stopping?: Promise<void>;
  private readonly active = new Set<Promise<unknown>>();

  private constructor(private current: GenerationReader, private readonly reopen: (id: string) => Promise<GenerationReader>) {}

  static async open(db: FusekiDataset, repository: string, scope: string, snapshot?: string) {
    const open = (id?: string) => GenerationReader.open(db, repository, scope, id);
    return new PinnedReader(await open(snapshot), open);
  }

  get snapshotIdentity() { return this.current.saved.manifest; }

  private async replace(old: GenerationReader) {
    const next = await this.reopen(old.saved.manifest.snapshotId);
    if (old.graph !== next.graph || old.rankDigest !== next.rankDigest ||
        !isDeepStrictEqual(old.saved, next.saved) || !isDeepStrictEqual(old.summary, next.summary)) {
      await next.close().catch(() => {});
      throw new HostedReadFailure('comparison', 'Reopened generation differs from the original pin');
    }
    this.current = next;
    // All callers leave their old operation before joining recovery. Close drains other in-flight reads.
    const cleanup = old.close().catch(() => process.stderr.write('Expired reader cleanup failed\n'));
    this.active.add(cleanup);
    void cleanup.finally(() => this.active.delete(cleanup));
    return next;
  }

  private async attempt<T>(read: (reader: GenerationReader) => Promise<T>) {
    const first = this.current;
    try { return await read(first); }
    catch (error) {
      if (!(error instanceof GenerationLeaseExpired)) throw error;
    }
    let replacement: GenerationReader;
    try {
      replacement = first !== this.current ? this.current :
        await (this.reopening ??= this.replace(first).finally(() => { this.reopening = undefined; }));
    } catch (error) {
      if (error instanceof HostedReadFailure || error instanceof GenerationLeaseExpired) throw error;
      throw new HostedReadFailure('unavailable', 'Original generation cannot be reopened', error);
    }
    return read(replacement);
  }

  private async run<T>(read: (reader: GenerationReader) => Promise<T>) {
    if (this.stopping) throw Error('Pinned reader is closing');
    const operation = this.attempt(read);
    this.active.add(operation);
    try { return await operation; } finally { this.active.delete(operation); }
  }

  use<T>(run: (service: ExplorerReadService) => Promise<T>) {
    return this.run(reader => run(reader.service()));
  }

  ready() { return this.run(reader => reader.probe()); }

  close() {
    return this.stopping ??= this.drain();
  }

  private async drain() {
    while (this.active.size) await Promise.allSettled([...this.active]);
    await this.current.close();
  }
}
