import { ReaderPool } from '../application/reader-pool.js';
import { GenerationReader } from '../application/fuseki/reader.js';
import type { FusekiDataset } from '../storage/fuseki/connection.js';
import { startExplorerServer } from '../visualization/explorer-server.js';
import { createHostedAccess } from '../visualization/hosted-access.js';

interface ServeOptions {
  historyReaders?: string; snapshot?: string; port?: string; origin?: string; listenHost?: string; sourceUrlTemplate?: string;
}

function listenerOptions(options: ServeOptions) {
  const port = options.port === undefined ? 4173 : Number(options.port);
  if ((options.port !== undefined && !/^\d+$/.test(options.port)) || !Number.isInteger(port) || port < 0 || port > 65535) throw Error('Invalid hosted service port');
  const hostedAccess = options.origin === undefined ? undefined : createHostedAccess(options.origin, process.env.WEFTLET_VIEWER_TOKEN);
  const listenHost = options.listenHost ?? '127.0.0.1';
  if (listenHost !== '127.0.0.1' && !(listenHost === '0.0.0.0' && hostedAccess))
    throw Error('--listen-host accepts 127.0.0.1, or 0.0.0.0 with --public-origin and a read credential');
  if (options.historyReaders !== undefined && !/^[1-8]$/.test(options.historyReaders))
    throw Error('--history-readers requires an integer from 1 to 8');
  return { port, listenHost, hostedAccess } as const;
}

export async function serveFuseki(db: FusekiDataset, repository: string, scope: string, options: ServeOptions) {
  const { port, listenHost, hostedAccess } = listenerOptions(options);
  const history = options.historyReaders === undefined ? undefined : new ReaderPool(Number(options.historyReaders),
    id => GenerationReader.open(db, repository, scope, id));
  const reader = await GenerationReader.open(db, repository, scope, options.snapshot);
  const close = () => Promise.all([reader.close(), history?.close()]);
  try {
    const server = await startExplorerServer(reader.service(), {
      port, listenHost, hostedAccess, sourceUrlTemplate: options.sourceUrlTemplate,
      withSnapshot: history && ((id, run) => history.use(id, selected => run(selected.service()))),
    });
    let closing = false;
    const stop = () => {
      if (closing) return;
      closing = true;
      void server.close().finally(close).catch(() => {
        process.stderr.write('Hosted graph service shutdown failed\n'); process.exitCode = 1;
      });
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    const { snapshotId, contentDigest } = reader.saved.manifest;
    process.stdout.write(JSON.stringify({ url: hostedAccess?.origin ?? server.url, listenUrl: server.url,
      access: hostedAccess ? 'authenticated-proxy' : 'loopback-only', repository, scope, snapshotId, contentDigest,
      ...(history ? { historyReaders: Number(options.historyReaders) } : {}) }) + '\n');
  } catch (error) {
    await close();
    throw error;
  }
}
