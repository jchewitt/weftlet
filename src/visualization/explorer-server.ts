import { HostedReadFailure } from '../infrastructure/hosted-read-failure.js';
import { GenerationLeaseExpired } from '../storage/fuseki/lease.js';
import type { ContextPack, ImpactScanRequest } from '@weftlet/core';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { parseGraphCatalogRequest, parseGraphFactRequest } from '../graph/discovery-request.js';
import { parseGraphNeighborsRequest } from '../graph/neighborhood-request.js';
import { parseImpactScanRequest } from '../graph/impact-request.js';
import { parseGraphPathsRequest } from '../graph/path-request.js';
import { ReaderCapacityError } from '../application/reader-pool.js';
import type { ExplorerService } from '../application/explorer-service.js';
import { graphReadPath } from '../infrastructure/graph-read-client.js';
import { sourceLink } from './source-links.js';
import { acceptsExplorerOrigin, type HostedAccess } from './hosted-access.js';
import { explorerAssetsRoot } from './explorer-assets.js';

/** The HTTP boundary needs a pinned identity and read operations. Each backend owns its indexes. */
export interface ExplorerReadService {
  snapshotIdentity: Pick<ExplorerService['index']['snapshot']['manifest'], 'snapshotId' | 'commitSha'>;
  metadata: ExplorerService['metadata'];
  pinned(): Promise<unknown>;
  withOperation<T>(run: () => Promise<T>): Promise<T>;
  impact(request: ImpactScanRequest): ContextPack | Promise<ContextPack>;
  discovery: Pick<ExplorerService['discovery'], 'fact' | 'catalog'>;
  exploration: Pick<ExplorerService['exploration'], 'neighbors'>;
  paths: Pick<ExplorerService['paths'], 'paths'>;
}

interface StartupReader {
  snapshotIdentity: ExplorerReadService['snapshotIdentity'];
  use<T>(run: (service: ExplorerReadService) => Promise<T>): Promise<T>;
  ready(): Promise<void>;
}

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']], ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/assets/app.js', ['app.js', 'text/javascript; charset=utf-8']], ['/assets/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/assets/app.js.LEGAL.txt', ['app.js.LEGAL.txt', 'text/plain; charset=utf-8']],
  ['/assets/CYTOSCAPE-LICENSE.txt', ['CYTOSCAPE-LICENSE.txt', 'text/plain; charset=utf-8']],
]);
async function jsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []; let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > 32 * 1024) { request.resume(); throw new Error('Query request exceeds 32 KiB'); }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
type ReadMethods = Omit<ExplorerReadService, 'snapshotIdentity'>;
type SelectReader = <T>(snapshotId: string, run: (service: ReadMethods) => Promise<T>) => Promise<T>;

function query(select: SelectReader, value: unknown): Promise<unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a query object');
  const envelope = value as Record<string, unknown>;
  if (Object.keys(envelope).sort().join(',') !== 'method,params') throw new Error('Expected method and params');
  const params = envelope.params;
  const snapshotId = (params as { snapshotId?: unknown } | null)?.snapshotId;
  if (typeof snapshotId !== 'string') throw Error('Query must use the pinned snapshot');
  // Validate the complete request before leasing a generation or displacing a warm reader.
  const read = <P>(parsed: P, invoke: (reader: ReadMethods, request: P) => unknown) =>
    select(snapshotId, service => service.withOperation(async () => {
      await service.pinned();
      const result = await invoke(service, parsed);
      await service.pinned();
      return result;
    }));
  switch (envelope.method) {
    case 'impact.scan': return read(parseImpactScanRequest(params), (s, q) => s.impact(q));
    case 'graph.catalog': return read(parseGraphCatalogRequest(params), (s, q) => s.discovery.catalog(q));
    case 'graph.fact': return read(parseGraphFactRequest(params), (s, q) => s.discovery.fact(q));
    case 'graph.neighbors': return read(parseGraphNeighborsRequest(params), (s, q) => s.exploration.neighbors(q));
    case 'graph.paths': return read(parseGraphPathsRequest(params), (s, q) => s.paths.paths(q));
    default: throw Error('Unsupported read query');
  }
}

function readRoute(request: IncomingMessage, defaultId: string, history: boolean) {
  const url = request.url ?? '';
  if (request.method === 'GET') {
    if (url === '/explorer.json') return { snapshot: defaultId };
    if (history && url.startsWith('/explorer.json?')) {
      const fields = new URL(url, 'http://localhost').searchParams;
      if (fields.size !== 1 || !fields.has('snapshot')) throw Error('Expected one snapshot ID');
      return { snapshot: fields.get('snapshot')! };
    }
  }
  if (url !== '/' + graphReadPath && url !== '/api/query') return { status: 404, error: 'Unknown explorer resource' };
  if (request.method !== 'POST') return { status: 405, error: 'Use POST for bounded read queries' };
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return { status: 415, error: 'Use application/json' };
  return { query: true };
}

/** Loopback by default. A container-facing listener requires authenticated proxy mode. */
export async function startExplorerServer(service: ExplorerReadService | ExplorerService | StartupReader, options: {
  withSnapshot?: <T>(id: string, run: (reader: ExplorerReadService) => Promise<T>) => Promise<T>;
  port?: number;
  listenHost?: '127.0.0.1' | '0.0.0.0';
  assetsRoot?: URL;
  sourceUrlTemplate?: string;
  hostedAccess?: HostedAccess;
} = {}) {
  const identity = 'snapshotIdentity' in service ? service.snapshotIdentity : service.index.snapshot.manifest;
  const select: SelectReader = async (id, run) => {
    if (id === identity.snapshotId) return 'use' in service ? service.use(run) : run(service);
    if (!options.withSnapshot) throw Error('Query must use the pinned snapshot');
    if (!id.trim() || id.length > 256) throw Error('Invalid snapshot ID');
    return options.withSnapshot(id, async selected => {
      if (selected.snapshotIdentity.snapshotId !== id) throw Error('Reader snapshot identity mismatch');
      return run(selected);
    });
  };
  const port = options.port ?? 4173;
  const host = options.listenHost ?? '127.0.0.1';
  if (host !== '127.0.0.1' && !(host === '0.0.0.0' && options.hostedAccess))
    throw Error('A non-loopback listener requires an authenticated HTTPS proxy origin');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid viewer port');
  if (options.sourceUrlTemplate) sourceLink({ path: 'README.md', startLine: 1, endLine: 1,
    commitSha: identity.commitSha, digest: '' }, options.sourceUrlTemplate);
  const assetsRoot = options.assetsRoot ?? explorerAssetsRoot();
  // Fail before announcing a URL if the installed package omitted browser assets.
  const assetBytes = new Map<string, Buffer>();
  for (const [name] of assets.values()) if (!assetBytes.has(name!)) assetBytes.set(name!, await readFile(new URL(name!, assetsRoot)));
  let actualPort = port;
  let activeQueries = 0;
  const send = (response: ServerResponse, status: number, value: unknown) => {
    if (response.destroyed || response.writableEnded) return;
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(value));
  };
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'");
    const hosted = options.hostedAccess;
    if (!acceptsExplorerOrigin(request, actualPort, hosted)) {
      send(response, 403, { error: 'Unexpected explorer host or origin' }); return;
    }
    if (hosted && !hosted.authorized(request)) {
      response.setHeader('WWW-Authenticate', 'Basic realm="Weftlet saved graph", charset="UTF-8"');
      send(response, 401, { error: 'Graph read credential required' }); return;
    }
    const probe = 'ready' in service && request.method === 'GET' && request.url === '/readyz' ? service : undefined;
    try {
      const asset = assets.get(request.url ?? '');
      if (request.method === 'GET' && asset) {
        response.writeHead(200, { 'Content-Type': asset[1]! }); response.end(assetBytes.get(asset[0]!)); return;
      }
      const route = readRoute(request, identity.snapshotId, !!options.withSnapshot);
      if (!probe && route.status) { send(response, route.status, { error: route.error }); return; }
      if (activeQueries >= 4) { send(response, 429, { error: 'Explorer is busy; retry after current reads complete' }); return; }
      activeQueries++;
      try {
        if (probe) {
          await probe.ready();
          send(response, 200, { ready: true });
        } else if (route.snapshot !== undefined) {
          const details = await select(route.snapshot, reader => reader.metadata());
          send(response, 200, { ...details, ...(options.sourceUrlTemplate ? { sourceUrlTemplate: options.sourceUrlTemplate } : {}) });
        } else {
          send(response, 200, await query(select, await jsonBody(request)));
        }
      } finally { activeQueries--; }
    } catch (error) {
      const category = error instanceof GenerationLeaseExpired ? 'lease' :
        error instanceof HostedReadFailure ? error.category : probe ? 'unavailable' : undefined;
      if (category) {
        response.setHeader('X-Weftlet-Failure', category);
        send(response, 503, { ...(probe && { ready: false }), category, error: 'Hosted reader failure (' + category + ')' });
        return;
      }
      send(response, error instanceof ReaderCapacityError ? 429 : 400,
        { error: error instanceof Error ? error.message : 'Read query failed' });
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
  actualPort = (server.address() as { port: number }).port;
  return { url: `http://127.0.0.1:${actualPort}`, close: async () => {
    server.closeAllConnections(); await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  } };
}
