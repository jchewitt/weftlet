/** Identifies one immutable generation independently of the storage driver. */
export interface SnapshotSelector {
  readonly repositoryId: string;
  readonly snapshotId: string;
  readonly persistedGraphDigest: string;
}
