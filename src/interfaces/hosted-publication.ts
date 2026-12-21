import { serveFuseki } from './hosted-serve.js';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { transferLimit, validDigest } from '../application/delivery/contract.js';
import { stageFusekiBundle } from '../application/delivery/fuseki.js';
import { FusekiDataset } from '../storage/fuseki/connection.js';
import { FusekiPublications } from '../storage/fuseki/publication.js';
import { fusekiVolumeGuard } from '../storage/fuseki/volume.js';

export async function runHostedPublication(args: readonly string[]): Promise<boolean> {
  if (args[0] !== 'hosted') return false;
  const publish = args[1] === 'publish';
  const serve = args[1] === 'serve';
  if (!publish && !serve && args[1] !== 'status') throw Error('Use hosted publish, hosted serve or hosted status');
  const required = publish ? ['settings', 'bundle', 'expect-digest', 'expect-head'] : ['settings'];
  const options = publish ? [...required, 'max-bytes'] : serve ? [...required, 'snapshot', 'history-readers', 'port', 'public-origin', 'listen-host', 'source-url-template'] : required;
  const { values, tokens } = parseArgs({ args: args.slice(2), tokens: true,
    options: Object.fromEntries(options.map(key => [key, { type: 'string' as const }])) });
  if (tokens.length !== Object.keys(values).length || required.some(key => !values[key]))
    throw Error(`hosted ${args[1]} requires each of ${required.map(key => '--' + key).join(', ')} exactly once`);
  const config = JSON.parse(await readFile(values.settings!, 'utf8'));
  if (!config || typeof config !== 'object' || Array.isArray(config) ||
      Object.keys(config).some(key => !['endpoint', 'repository', 'scope', 'volume', 'minimumAvailableBytes'].includes(key)) ||
      typeof config.endpoint !== 'string' || typeof config.repository !== 'string' || !config.repository.trim() ||
      typeof config.scope !== 'string' || !config.scope.trim())
    throw Error('Expected private Fuseki endpoint, repository and scope in hosted settings');
  const db = new FusekiDataset(config.endpoint);
  if (serve) {
    await serveFuseki(db, config.repository, config.scope, { snapshot: values.snapshot, port: values.port, historyReaders: values['history-readers'],
      listenHost: values['listen-host'], origin: values['public-origin'], sourceUrlTemplate: values['source-url-template'] });
    return true;
  }
  const publications = new FusekiPublications(db, config.repository, config.scope);
  if (!publish) {
    const { evidenceDigest, revision, snapshotId } = await publications.resolve();
    process.stdout.write(JSON.stringify({ repository: config.repository, scope: config.scope, snapshotId: snapshotId ?? null, revision, evidenceDigest }) + '\n');
    return true;
  }
  const previous = values['expect-head']!, digest = values['expect-digest']!;
  if (!validDigest(digest) || (previous !== 'new' && !validDigest(previous)))
    throw Error('Expected a manifest SHA-256 and either new or an exact prior publication revision');
  const maxBytes = transferLimit(values['max-bytes'] === undefined ? undefined : Number(values['max-bytes']));
  const checkSpace = await fusekiVolumeGuard(config.volume, config.minimumAvailableBytes);
  await checkSpace();
  const staged = await stageFusekiBundle(db, values.bundle!, digest, maxBytes, { repository: config.repository, checkSpace });
  const revision = await publications.publish(staged.snapshotId, staged.evidenceDigest, previous === 'new' ? null : previous, checkSpace);
  process.stdout.write(JSON.stringify({ ...staged, revision }) + '\n');
  return true;
}
