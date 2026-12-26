import { maintainSharedRetirement } from './shared-index-retirement.js';
import { persistedJsonDigest } from '@weftlet/core';
import { parseRetentionPolicy } from './policy.js';
import { prepareRetentionOwned, withRetentionMaintenance, type PreparedRetentionOptions } from './prepared.js';
import { executeRetentionOwned } from './owned-removal.js';

export interface RecurringRetentionOptions extends PreparedRetentionOptions {
  expectedRoot: string;
  expectedPolicy: string;
}
/** Explicit policy authorization permits fresh snapshot selection, never implicit head retirement. */
export async function maintainRetention(options: RecurringRetentionOptions) {
  if (!options.expectedRoot || !/^[a-f0-9]{64}$/.test(options.expectedPolicy)) throw Error('Recurring maintenance requires the reviewed --expect-root and --expect-policy from preparation');
  return withRetentionMaintenance(options, async (root, rootId, scope) => {
    if (rootId !== options.expectedRoot) throw Error('Managed root does not match --expect-root; review this cache before maintenance');
    const readPolicy = async () => {
      const policy = parseRetentionPolicy(structuredClone(await options.readPolicy?.() ?? options.policy));
      if (persistedJsonDigest(policy) !== options.expectedPolicy) throw Error('Retention policy does not match --expect-policy; review the changed policy');
      if (!policy.history || policy.releasedHeads.length) throw Error('Recurring maintenance requires configured history and no releasedHeads; finish one-time reviewed migration first');
      return policy;
    };
    const policy = await readPolicy(), bounded = { ...options, policy, readPolicy };
    if (policy.activeScopes.some(s => s.completion)) throw Error('Scope completion requires a one-time reviewed preview and apply');
    const current = await prepareRetentionOwned(bounded, root, rootId);
    if (!current.canApply) throw Error('Recurring retention is blocked; prepare --json to inspect current inventory and declarations');
    const expired = new Set(current.scopes.filter(s => s.state === 'expired').map(s => s.path));
    if (current.objects.some(o => o.disposition === 'candidate' && o.category !== 'snapshot' &&
        !(o.category === 'head' && expired.has(o.path)) && !(policy.retireCompanionIndexes && o.category === 'scip-index')))
      throw Error('Recurring retention requires explicit scoped retirement');
    const removal = await executeRetentionOwned(current, bounded, scope);
    const sharedIndexes = policy.retireCompanionIndexes && policy.history?.mode !== 'indefinite' && removal.status === 'complete'
      ? await maintainSharedRetirement(root,rootId,bounded,scope) : undefined;
    return { ...(sharedIndexes ? {sharedIndexes} : {}),schemaVersion: 1, kind: 'retention-maintenance-result' as const, rootId, policyDigest: current.policyDigest,
      scopes: current.scopes, status: removal.status, history: current.history, removal };
  });
}
