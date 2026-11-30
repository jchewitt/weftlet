import { createWriteStream } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { link, mkdtemp, rm } from 'node:fs/promises';
import { RdfEvidenceGraph } from '../../graph/rdf.js';
import { safeTransferPath } from '../../storage/transfer-files.js';
import { withManagedCacheAccess } from '../../storage/coordination/managed-access.js';
import { withPostgres } from '../../storage/postgres/connection.js';
import { readPostgresSnapshot, writePostgresSnapshot } from '../../storage/postgres/snapshots.js';
import type { SnapshotSelector } from '../../storage/postgres/selector.js';
import { readBundleManifest, readHostedSnapshot } from './read-bundle.js';
import { transferLimit, validDigest } from './contract.js';

export function importPostgresBundle(directory: string, expectDigest: string, maxBytes?: number) {
  const input = resolve(directory);
  return withManagedCacheAccess([input], async () => {
    const bundle = await readBundleManifest(input, expectDigest, transferLimit(maxBytes));
    if (bundle.files.length !== 1) throw Error('Import a snapshot-only bundle exported without --include-semantic');
    const snapshot = await readHostedSnapshot(input, bundle);
    return withPostgres(sql => writePostgresSnapshot(sql, snapshot, bundle.persistedGraphDigest));
  });
}

/** Publish to a new ordinary file only after the complete named dataset has been written. */
export async function exportPostgresRdf(selector: SnapshotSelector, output: string) {
  if (!validDigest(selector.persistedGraphDigest)) throw Error('A trusted persisted graph SHA-256 is required');
  const snapshot = await withPostgres(sql => readPostgresSnapshot(sql, selector));
  const target = resolve(output);
  return withManagedCacheAccess([target], async () => {
    await safeTransferPath(target, false, true);
    const stage = await mkdtemp(join(dirname(target), '.weftlet-rdf-'));
    const file = join(stage, 'dataset.nq');
    try {
      await new RdfEvidenceGraph(snapshot).serializeTo(createWriteStream(file, { flags: 'wx', mode: 0o600 }));
      await link(file, target);
      return { ...selector, output: target, format: 'application/n-quads' };
    } finally { await rm(stage, { recursive: true, force: true }); }
  });
}
