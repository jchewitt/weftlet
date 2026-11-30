import { exportPostgresRdf, importPostgresBundle } from '../application/delivery/postgres.js';
import { initializePostgres } from '../storage/postgres/snapshots.js';
import { withPostgres } from '../storage/postgres/connection.js';

export async function runPostgresCommand(args: readonly string[]) {
  if (args[0] !== 'postgres') return false;
  if (args[1] === 'init' && args.length === 2) {
    await withPostgres(initializePostgres);
    process.stdout.write(JSON.stringify({ schema: 'weftlet_v1' }) + '\n');
    return true;
  }
  const operation = args[1];
  if (operation !== 'import' && operation !== 'export-rdf') throw Error('Use postgres init, postgres import or postgres export-rdf');
  const allowed = operation === 'import' ? ['--bundle', '--expect-digest', '--max-bytes'] : ['--repository', '--snapshot', '--expect-graph-digest', '--output'];
  const flags = new Map<string, string>();
  for (let i = 2; i < args.length; i += 2) {
    const key = args[i]!, value = args[i + 1];
    if (!allowed.includes(key) || flags.has(key) || !value || value.startsWith('--')) throw Error('Invalid postgres arguments');
    flags.set(key, value);
  }
  const required = (flag: string) => {
    const value = flags.get(flag);
    if (!value) throw Error(`postgres ${operation} requires ${flag}`);
    return value;
  };
  const result = operation === 'import'
    ? await importPostgresBundle(required('--bundle'), required('--expect-digest'), flags.has('--max-bytes') ? Number(flags.get('--max-bytes')) : undefined)
    : await exportPostgresRdf({ repositoryId: required('--repository'), snapshotId: required('--snapshot'),
      persistedGraphDigest: required('--expect-graph-digest') }, required('--output'));
  process.stdout.write(JSON.stringify(result) + '\n');
  return true;
}
