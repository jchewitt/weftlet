import { GenerationReader } from '../application/fuseki/reader.js';
import type { FusekiDataset } from '../storage/fuseki/connection.js';
import { startExplorerServer } from '../visualization/explorer-server.js';
import { createHostedAccess } from '../visualization/hosted-access.js';

export async function serveFuseki(db: FusekiDataset, repository: string, scope: string, options: {
  snapshot?: string; port?: string; origin?: string; listenHost?: string; sourceUrlTemplate?: string;
}) {
  const port = options.port === undefined ? 4173 : Number(options.port);
  if ((options.port !== undefined && !/^\d+$/.test(options.port)) || !Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid hosted service port');
  const hostedAccess = options.origin === undefined ? undefined : createHostedAccess(options.origin, process.env.WEFTLET_VIEWER_TOKEN);
  const listenHost = options.listenHost ?? '127.0.0.1';
  if (listenHost !== '127.0.0.1' && !(listenHost === '0.0.0.0' && hostedAccess))
    throw Error('--listen-host accepts 127.0.0.1, or 0.0.0.0 with --public-origin and a read credential');
  const reader = await GenerationReader.open(db, repository, scope, options.snapshot);
  try {
    const server = await startExplorerServer(reader.service(), { port, listenHost, hostedAccess, sourceUrlTemplate: options.sourceUrlTemplate });
    let closing = false;
    const stop = () => {
      if (closing) return;
      closing = true;
      void server.close().finally(() => reader.close()).catch(() => {
        process.stderr.write('Hosted graph service shutdown failed\n'); process.exitCode = 1;
      });
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    const { snapshotId, contentDigest } = reader.saved.manifest;
    process.stdout.write(JSON.stringify({ url: hostedAccess?.origin ?? server.url, listenUrl: server.url,
      access: hostedAccess ? 'authenticated-proxy' : 'loopback-only', repository, scope, snapshotId, contentDigest }) + '\n');
  } catch (error) {
    await reader.close();
    throw error;
  }
}
