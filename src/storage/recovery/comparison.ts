import { lstat, mkdtemp, realpath, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { persistedJsonDigest } from '@weftlet/core';
import { managedRootForPath } from '../coordination/managed-root.js';
import { inspectSmallJsonRecord } from '../inspection/read.js';
import { inventoryRoots, walkCache } from '../inspection/walk.js';
import { emptyRetentionPolicy } from '../retention/policy.js';
import { assertNoPendingRemoval, withRetentionMaintenance } from '../retention/prepared.js';
import { safeTransferPath } from '../transfer-files.js';
import { controlName, ownerMayBeLive, recoveryRoot } from './state.js';

interface Options { root: string; lease: string; destination: string; signal?: AbortSignal }

async function comparisonOwner(path: string) {
  await safeTransferPath(path);
  const { value, sha256 } = await inspectSmallJsonRecord(path, 4096, true);
  const record = value as Record<string, unknown>;
  if (!record || Object.keys(record).sort().join() !== 'operationId,pid,schemaVersion,startedAt' ||
      record.schemaVersion !== 1 || typeof record.operationId !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(record.operationId) ||
      typeof record.startedAt !== 'string' || !Number.isFinite(Date.parse(record.startedAt)) ||
      new Date(record.startedAt).toISOString() !== record.startedAt ||
      typeof record.pid !== 'number' || !Number.isSafeInteger(record.pid) || record.pid <= 0 || record.pid > 2147483647)
    throw Error('Unrecognized comparison lease');
  if (ownerMayBeLive(record.pid)) throw Error('Comparison PID is live, reused or inaccessible');
  return { operationId: record.operationId, pid: record.pid, startedAt: record.startedAt, sha256 };
}

/** Only for a dedicated single-host cache. PID absence alone never releases a lease. */
export async function planComparison(options: Options) {
  const { lease } = options;
  if (!/^(?:[A-Za-z0-9._-]+\/)*work\/compare-[A-Za-z0-9]{6}\/lease\.json$/.test(lease) ||
      lease.split('/').slice(0, -3).some(p => ['.', '..', controlName].includes(p.toLowerCase()) || /^compare-/i.test(p)))
    throw Error('Select one exact relative comparison lease');
  const owner = await recoveryRoot(options.root);
  await assertNoPendingRemoval(owner.root);
  const workspace = dirname(join(owner.root, lease));
  await safeTransferPath(workspace, true);
  if (await managedRootForPath(workspace) !== owner.root) throw Error('Unexpected workspace owner');
  const operation = await comparisonOwner(join(owner.root, lease));
  await safeTransferPath(resolve(options.destination), true);
  const destination = await realpath(options.destination);
  const dir = await lstat(destination, { bigint: true });
  if (inventoryRoots([owner.root, destination]).length !== 2 || await managedRootForPath(destination) ||
      !dir.ino || dir.dev !== (await lstat(workspace, { bigint: true })).dev)
    throw Error('Choose a separate, existing private directory outside managed caches on the same volume');
  const scan = await walkCache([workspace], 10000, options.signal);
  if (scan.limited || scan.missingRoots.length || scan.issues.length ||
      !scan.objects.some(o => o.path === 'lease.json' && o.kind === 'file') ||
      scan.objects.some(o => !o.physicalIdentity?.startsWith(dir.dev + ':') ||
        !(o.kind === 'directory' || o.kind === 'file' && o.linkCount === 1) ||
        o.path.toLowerCase().split('/').includes(controlName) || (o.path !== 'lease.json' && /(?:^|\/)lease\.json$/i.test(o.path))))
    throw Error('Unsafe or incomplete comparison workspace inventory');
  await owner.verify();
  const plan = { kind: 'comparison-quarantine', schemaVersion: 1, root: owner.root, rootId: owner.rootId,
    lease, operation, destination, destinationIdentity: dir.dev + ':' + dir.ino,
    logicalBytes: scan.objects.reduce((sum, o) => sum + o.logicalBytes, 0),
    entries: scan.objects.map(({ path, kind, revision }) => ({ path, kind, revision })) };
  return { ...plan, planId: persistedJsonDigest(plan) };
}

export async function quarantineComparison(options: Options & { expectedPlan: string; acknowledgeQuiescence: boolean }) {
  if (!options.acknowledgeQuiescence || !/^[0-9a-f]{64}$/.test(options.expectedPlan))
    throw Error('Requires the reviewed comparison plan and explicit offline quiescence');
  return withRetentionMaintenance({ ...options, policy: emptyRetentionPolicy() }, async (root, rootId, scope) => {
    const review = async () => {
      const plan = await planComparison(options);
      if (plan.rootId !== rootId || plan.root !== root || plan.planId !== options.expectedPlan)
        throw Error('Comparison plan changed. Review the workspace again.');
      await scope.verify();
      return plan;
    };
    const plan = await review();
    // Record the intended move before the single same-volume rename. Preserve all
    // bytes, including the lease, even if interrupted after creating this receipt.
    const quarantine = await mkdtemp(join(plan.destination, 'weftlet-quarantine-'));
    await writeFile(join(quarantine, 'plan.json'), JSON.stringify(plan), { mode: 0o600, flag: 'wx', flush: true });
    await review();
    await safeTransferPath(quarantine, true);
    options.signal?.throwIfAborted();
    await rename(dirname(join(root, plan.lease)), join(quarantine, 'workspace'));
    return { planId: plan.planId, quarantine, status: 'moved', deletedBytes: 0 };
  });
}
