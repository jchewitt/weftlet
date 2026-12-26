import { persistedJsonDigest } from '@weftlet/core';
import type { CacheObject } from '../inspection/layout.js';
import type { ScopeDeclaration } from './policy.js';

export const retirementEvents = ['pr-closed', 'pr-merged', 'branch-retired', 'worktree-removed', 'task-completed'] as const;
export interface Retirement {
  event: typeof retirementEvents[number];
  retiredAt: string;
  graceDays: number;
  finishedOwners: string[];
  snapshotId: string;
  headToken: string;
  /** Operator attestation after a verified restore. Never overrides grace, pins or other owners. */
  archiveManifestSha256?: string;
}

// A delete and recreate of the same bookmark (even pointing at identical bytes)
// must not inherit a previous owner's closure decision.
export function headToken(entry: CacheObject) {
  if (entry.category !== 'head' || entry.inspection !== 'json-complete' || !entry.physicalIdentity ||
      !entry.sha256 || entry.kind !== 'file' || entry.linkCount !== 1) return;
  return persistedJsonDigest({ path: entry.path, revision: entry.revision, sha256: entry.sha256 });
}

export function lifecycle(scope: ScopeDeclaration, current: CacheObject | undefined, now: number) {
  const retirement = scope.retirement;
  const owners = [scope.owner, ...(scope.additionalOwners ?? [])];
  const remainingOwners = owners.filter(owner => !retirement?.finishedOwners.includes(owner));
  const expires = retirement && Date.parse(retirement.retiredAt) + retirement.graceDays * 86_400_000;
  const details = { profile: scope.profile, head: scope.head, path: current?.path ?? null,
    snapshotId: current?.metadata?.snapshotId ?? null, previousSnapshotId: current?.metadata?.previousSnapshotId ?? null,
    headToken: current && headToken(current), owners, remainingOwners,
    event: retirement?.event, archiveManifestSha256: retirement?.archiveManifestSha256,
    expiresAt: expires === undefined ? null : new Date(expires).toISOString() };
  const active = (reason: string) => ({ ...details, state: 'active' as const, reason });
  if (!retirement) return active('declared-active');
  if (remainingOwners.length) return active('still-owned');
  if (current && (details.snapshotId !== retirement.snapshotId || details.headToken !== retirement.headToken))
    return active('head-changed-or-unverified');
  if (now < Date.parse(retirement.retiredAt)) return active('closure-in-future');
  if (now < expires!) return { ...details, state: retirement.archiveManifestSha256 ? 'archived' as const : 'retired' as const,
    reason: 'within-grace' };
  return { ...details, state: 'expired' as const, reason: current ? 'grace-elapsed' : 'head-absent' };
}
