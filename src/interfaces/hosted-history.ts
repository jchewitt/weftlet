import { parseArgs } from 'node:util';
import { statfs } from 'node:fs/promises';
import { persistedJsonDigest } from '@weftlet/core';
import { FusekiDataset } from '../storage/fuseki/connection.js';
import { FusekiHistoryBudget } from '../storage/fuseki/history-budget.js';
import { FusekiPublications } from '../storage/fuseki/publication.js';
import { fusekiVolumeGuard } from '../storage/fuseki/volume.js';
import { inspectSmallJson } from '../storage/inspection/read.js';
import { parseHistoryChoice } from '../storage/retention/history-policy.js';
import { readHostedSettings } from './hosted-settings.js';

/** A shared proof body may have owners in several scopes. Always review the
 * whole dataset and bind each apply to one exact, freshly recomputed inventory. */
export async function hostedHistory(args: readonly string[]) {
  const action = args[0];
  if (action !== 'preview' && action !== 'apply') throw Error('Use hosted history preview or apply');
  const apply = action === 'apply';
  const { values, tokens } = parseArgs({ args: args.slice(1), tokens: true, options: {
    settings: { type: 'string' }, policy: { type: 'string' },
    'expect-plan': { type: 'string' }, 'dataset-wide': { type: 'boolean' },
  } });
  if (tokens.length !== (apply ? 4 : 2) || !values.settings || !values.policy ||
      (apply && (!values['dataset-wide'] || !values['expect-plan']?.match(/^[a-f0-9]{64}$/))))
    throw Error('Require --settings and --policy. Apply also requires --dataset-wide and --expect-plan from preview.');
  const config = await readHostedSettings(values.settings);
  const policy = parseHistoryChoice(await inspectSmallJson(values.policy, 65536, true));
  const db = new FusekiDataset(config.endpoint);
  const anchor = new FusekiPublications(db, config.repository, config.scope);
  const { revision } = await anchor.resolve();
  const checkSpace = await fusekiVolumeGuard(config.volume, config.minimumAvailableBytes);
  const budget = new FusekiHistoryBudget(db);
  const digest = (preview: Awaited<ReturnType<typeof budget.preview>>) =>
    persistedJsonDigest({ version: 1, config, revision, preview });
  const result = apply ? await budget.maintain(policy, {
    authorize(preview) {
      if (digest(preview) !== values['expect-plan']) throw Error('Hosted history changed. Preview the entire dataset again.');
    },
    async beforeRetire() {
      if ((await anchor.resolve()).revision !== revision) throw Error('Hosted publication changed during maintenance');
      await checkSpace();
    },
  }) : undefined;
  const preview = result?.preview ?? await budget.preview(policy);
  const planId = digest(preview);
  const disk = await statfs(config.volume, { bigint: true });
  const free = disk.bavail * disk.bsize;
  const report = { operation: 'hosted-history', scope: 'entire-dataset', planId, revision, preview,
    accounting: 'published-rdf-term-bytes', physicalReclamation: 'separate-offline-compaction',
    availableBytes: String(free), minimumAvailableBytes: config.minimumAvailableBytes,
    belowReserve: free < BigInt(config.minimumAvailableBytes) };
  return result ? { ...report, receipts: result.receipts } : report;
}
