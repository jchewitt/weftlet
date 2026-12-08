import { resolve } from 'node:path';
import { SnapshotGraphDiscoveryService } from '../../graph/discovery.js';
import { SnapshotIndexReader } from '../../graph/snapshot-index.js';
import { withManagedCacheAccess } from '../../storage/coordination/managed-access.js';
import { importFusekiGeneration } from '../../storage/fuseki/import.js';
import type { PublicationConnection } from '../../storage/fuseki/publication.js';
import { openSnapshotBundleStore } from './read-bundle.js';

/** Verify the operator's pinned CI export before any database write. No source checkout is needed. */
export async function stageFusekiBundle(db: PublicationConnection, directory: string, expectDigest: string, maxBytes?: number,
  admission?: { repository: string; checkSpace: () => Promise<void> }) {
  const input = resolve(directory);
  const { index, catalog } = await withManagedCacheAccess([input], async () => {
    const { id, store } = await openSnapshotBundleStore(input, expectDigest, maxBytes);
    const indexes = new SnapshotIndexReader(store);
    const index = await indexes.read(id);
    if (admission && admission.repository !== index.snapshot.manifest.repositoryId)
      throw Error('Verified bundle belongs to a different repository');
    const catalog = await new SnapshotGraphDiscoveryService(store, indexes).catalog({ snapshotId: id });
    return { index, catalog };
  });
  const progress = await importFusekiGeneration(db, index, catalog, admission?.checkSpace);
  return { snapshotId: index.snapshot.manifest.snapshotId, evidenceDigest: index.digest, ...progress };
}
