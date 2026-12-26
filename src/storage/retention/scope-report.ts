import { relative } from 'node:path';
import { statfs } from 'node:fs/promises';
import { physicalArtifactKey } from '../../infrastructure/artifact-paths.js';
import { inventoryCache } from '../inspection/inventory.js';
import { headToken, lifecycle } from './scope-lifecycle.js';
import type { RetentionPlanOptions } from './plan.js';
import { parseRetentionPolicy } from './policy.js';

/** A metadata survey for the owner, never passed to an executor. Read the
 * manifest prefix, not every assertion, and never infer closure from Git. */
export async function reportScopes(options: RetentionPlanOptions & { peakBytes?: number; reserveBytes?: number }) {
  const policy = parseRetentionPolicy(options.policy);
  const now = options.now?.getTime() ?? Date.now();
  const { peakBytes, reserveBytes } = options;
  if ((peakBytes === undefined) !== (reserveBytes === undefined) ||
      [peakBytes, reserveBytes].some(v => v !== undefined && (!Number.isSafeInteger(v) || v <= 0)))
    throw Error('Supply both --peak-bytes and --reserve-bytes as positive integer estimates');
  const inventory = await inventoryCache({ ...options, roots: [options.root], verify: false });
  const disk = await statfs(inventory.roots[0]!, { bigint: true });
  const free = disk.bavail * disk.bsize;
  const capacity = peakBytes !== undefined && reserveBytes !== undefined ? {
    peakBytes, reserveBytes, sufficient: free >= BigInt(peakBytes) + BigInt(reserveBytes),
    remainingAfterPeak: String(free - BigInt(peakBytes)), reserved: false,
  } : undefined;
  const key = (profile: string, name: string) => JSON.stringify([profile, name]);
  const declared = new Map(policy.activeScopes.flatMap(scope =>
    [scope.head, physicalArtifactKey(scope.head)].map(name => [key(scope.profile, name), scope] as const)));
  const pins = new Map(policy.pins.filter(p => !p.expiresAt || Date.parse(p.expiresAt) > now)
    .map(p => [key(p.profile, p.snapshotId), p.owner]));
  const rollback = new Set(policy.activeScopes.filter(s => s.previousSnapshotId).map(s => key(s.profile, s.previousSnapshotId!)));
  const heads = inventory.objects.filter(o => o.category === 'head').map(entry => {
    const name = entry.path.split('/').at(-1)!.slice(0, -5);
    const scope = declared.get(key(entry.profile, name));
    return { profile: entry.profile, path: entry.path, snapshotId: entry.metadata?.snapshotId,
      previousSnapshotId: entry.metadata?.previousSnapshotId, inspection: entry.inspection, headToken: headToken(entry),
      lifecycle: scope ? lifecycle(scope, entry, now) : null };
  });
  const present = new Set(heads.map(h => h.lifecycle?.head && key(h.profile, h.lifecycle.head)));
  const missing = policy.activeScopes.filter(s => !present.has(key(s.profile, s.head))).map(s => lifecycle(s, undefined, now));
  const snapshots = inventory.objects.filter(o => o.category === 'snapshot' && o.headReferences.length).map(o => {
    const id = key(o.profile, o.metadata?.snapshotId ?? '');
    return { path: o.path, ...o.metadata, inspection: o.inspection, logicalBytes: o.logicalBytes,
      allocatedBytes: o.allocatedBytes, pinnedBy: pins.get(id), explicitRollback: rollback.has(id),
      heads: o.headReferences.map(path => relative(o.root, path).replaceAll('\\', '/')) };
  });
  const markers = inventory.objects.filter(o => o.category === 'lease-marker' || o.path.endsWith('.lock')).map(o => o.path);
  const complete = inventory.complete && !inventory.missingRoots.length && !inventory.danglingHeads.length &&
    !inventory.objects.some(o => o.inspection === 'invalid');
  return { kind: 'scope-inventory', schemaVersion: 1, canApply: false, complete, issues: inventory.issues,
    danglingHeads: inventory.danglingHeads, registeredHeads: heads.length,
    undeclaredHeads: heads.filter(h => !h.lifecycle).length, heads, missing, snapshots, markers,
    pins: policy.pins.map(pin => ({ ...pin, expired: !!pin.expiresAt && Date.parse(pin.expiresAt) <= now })),
    referencedSnapshotLogicalBytes: snapshots.reduce((n, s) => n + s.logicalBytes, 0),
    totals: inventory.totals, availableBytes: String(free), capacity,
    limitations: ['Unverified, non-atomic manifest preview. A registered head does not establish current use.',
      'Referenced bytes count each path once. They are not reclaim estimates. Confirm all owners, pins and external requirements before retirement.',
      'Markers indicate possible activity. Only coordinated preparation checks integrity and removal eligibility.'] };
}
