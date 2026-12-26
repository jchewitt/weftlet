import { createComparisonWorkspace } from '../storage/comparison-workspace.js';
import { inspectSmallJsonRecord } from '../storage/inspection/read.js';
import { FileSnapshotStore } from '../storage/storage.js';
import { toolkitIdentity } from '../infrastructure/package-identity.js';
import { stableJsonDigest } from '../infrastructure/util.js';
import type { HydrationOptions, HydrationResult, HydratorDependencies } from './hydration-contract.js';

export interface ReconstructionOptions {
  receipt: string;
  expectDigest: string;
  signal?: AbortSignal;
  /** Original ordered selection for explicit agent scopes, when different from the configuration. */
  semanticSources?: readonly string[];
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Independently rebuild a historical materialization. Never advance a head,
 * consult today's default generation, or call an extraction provider. */
export async function reconstructSnapshot(deps: HydratorDependencies, options: ReconstructionOptions,
  hydrate: (deps: HydratorDependencies, options: HydrationOptions) => Promise<HydrationResult>) {
  const tools = deps.cleanComparison;
  if (!tools) throw Error('Historical reconstruction requires isolated comparison tools');
  const { value, sha256 } = await inspectSmallJsonRecord(options.receipt, 256 * 1024, true);
  if (sha256 !== options.expectDigest) throw Error('Comparison receipt SHA-256 mismatch');
  if (!record(value) || value.kind !== 'independent-clean-comparison' || value.schemaVersion !== 1 ||
      value.status !== 'passed' || value.strictValidationPassed !== true || value.digestsMatch !== true ||
      !record(value.original) || !record(value.independent) || !record(value.scope) ||
      typeof value.commitSha !== 'string' || !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value.commitSha) ||
      value.original.contentDigest !== value.independent.contentDigest ||
      value.repositoryId !== deps.config.repositoryId || value.configurationDigest !== stableJsonDigest(deps.config) ||
      !record(value.toolkit) || stableJsonDigest(value.toolkit) !== stableJsonDigest(await toolkitIdentity()))
    throw Error('Require a successful comparison for this repository, configuration and toolkit version');
  if (!(deps.snapshotStore instanceof FileSnapshotStore) || typeof value.original.snapshotId !== 'string')
    throw Error('Reconstruction requires a file snapshot store and a recorded snapshot ID');
  if (await deps.snapshotStore.readRevision(value.original.snapshotId))
    throw Error('Snapshot already exists. Reconstruction requires an absent destination.');
  if (await deps.repository.resolveRef(value.commitSha) !== value.commitSha) throw Error('Original commit unavailable');
  const selected = options.semanticSources ?? deps.config.semanticSources;
  if (!deps.config.documentTraversal && stableJsonDigest(selected) !== value.scope.digest)
    throw Error('Original ordered semantic scope required');
  const operation = await createComparisonWorkspace(tools.storageRoot);
  try {
    const rebuilt = await hydrate({ ...deps, ...tools.createTools(operation.root),
      snapshotStore: new FileSnapshotStore(operation.root),
      semanticHydrator: deps.semanticHydrator.forCleanComparison() },
    { ref: value.commitSha, headName: 'reconstruction', signal: options.signal, semanticSources: options.semanticSources });
    const { manifest } = rebuilt.snapshot;
    const original = value.original;
    if (rebuilt.semanticExtracted || manifest.snapshotId !== original.snapshotId ||
        manifest.commitSha !== value.commitSha || manifest.repositoryId !== value.repositoryId ||
        manifest.configurationDigest !== value.configurationDigest || stableJsonDigest(manifest.scope) !== value.scope.digest ||
        manifest.contentDigest !== original.contentDigest || manifest.runtimeEvidenceDigest !== original.runtimeEvidenceDigest ||
        manifest.scipIndexDigest !== original.scipIndexDigest || manifest.rdfDigest !== original.rdfDigest ||
        !record(original.extractorVersions) || stableJsonDigest(manifest.extractorVersions) !== stableJsonDigest(original.extractorVersions) ||
        stableJsonDigest(manifest.semanticArtifactKeys) !== original.semanticArtifactKeysDigest)
      throw Error('Reconstruction differs from original evidence. No recovered snapshot published.');
    options.signal?.throwIfAborted();
    await deps.snapshotStore.write(rebuilt.snapshot, { requireAbsent: true });
    return { operation: 'snapshot-reconstruct', snapshotId: manifest.snapshotId, contentDigest: manifest.contentDigest,
      commitSha: manifest.commitSha, receiptSha256: sha256, semanticReused: rebuilt.semanticReused,
      semanticExtracted: 0, activated: false, byteExactRestore: false, strictValidation: true };
  } finally { await operation.dispose(); }
}
