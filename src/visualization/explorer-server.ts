import type { ContextPack, ImpactScanRequest } from '@weftlet/core';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { parseGraphCatalogRequest, parseGraphFactRequest } from '../graph/discovery-request.js';
import { parseGraphNeighborsRequest } from '../graph/neighborhood-request.js';
import { parseImpactScanRequest } from '../graph/impact-request.js';
import { parseGraphPathsRequest } from '../graph/path-request.js';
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
async function query(service: ReadMethods, snapshotId: string, value: unknown): Promise<unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a query object');
  const envelope = value as Record<string, unknown>;
  if (Object.keys(envelope).sort().join(',') !== 'method,params') throw new Error('Expected method and params');
  const methods = {
    'impact.scan': (params: unknown) => service.impact(parseImpactScanRequest(params)),
    'graph.catalog': (params: unknown) => service.discovery.catalog(parseGraphCatalogRequest(params)),
    'graph.fact': (params: unknown) => service.discovery.fact(parseGraphFactRequest(params)),
    'graph.neighbors': (params: unknown) => service.exploration.neighbors(parseGraphNeighborsRequest(params)),
    'graph.paths': (params: unknown) => service.paths.paths(parseGraphPathsRequest(params)),
  };
  if (typeof envelope.method !== 'string' || !Object.hasOwn(methods, envelope.method)) throw new Error('Unsupported read query');
  const params = envelope.params as { snapshotId?: unknown } | undefined;
  if (!params || params.snapshotId !== snapshotId) throw new Error('Query must use the pinned snapshot');
  return service.withOperation(async () => {
    await service.pinned();
    const result = await methods[envelope.method as keyof typeof methods](params);
    await service.pinned();
    return result;
  });
}

/** Loopback by default. A container-facing listener requires authenticated proxy mode. */
export async function startExplorerServer(service: ExplorerReadService | ExplorerService, options: { port?: number; listenHost?: '127.0.0.1' | '0.0.0.0'; assetsRoot?: URL; sourceUrlTemplate?: string; hostedAccess?: HostedAccess } = {}) {
  const identity = 'snapshotIdentity' in service ? service.snapshotIdentity : service.index.snapshot.manifest;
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
    try {
      if (request.method === 'GET' && request.url === '/explorer.json') {
        send(response, 200, { ...await service.metadata(), ...(options.sourceUrlTemplate ? { sourceUrlTemplate: options.sourceUrlTemplate } : {}) }); return;
      }
      const asset = assets.get(request.url ?? '');
      if (request.method === 'GET' && asset) {
        response.writeHead(200, { 'Content-Type': asset[1]! }); response.end(assetBytes.get(asset[0]!)); return;
      }
      if (request.url !== '/' + graphReadPath && request.url !== '/api/query') { send(response, 404, { error: 'Unknown explorer resource' }); return; }
      if (request.method !== 'POST') { send(response, 405, { error: 'Use POST for bounded read queries' }); return; }
      if (request.headers['content-type']?.split(';')[0] !== 'application/json') { send(response, 415, { error: 'Use application/json' }); return; }
      if (activeQueries >= 4) { send(response, 429, { error: 'Explorer is busy; retry after current reads complete' }); return; }
      activeQueries++;
      try { send(response, 200, await query(service, identity.snapshotId, await jsonBody(request))); }
      finally { activeQueries--; }
    } catch (error) { send(response, 400, { error: error instanceof Error ? error.message : 'Read query failed' }); }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
  actualPort = (server.address() as { port: number }).port;
  return { url: `http://127.0.0.1:${actualPort}`, close: async () => {
    server.closeAllConnections(); await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  } };
}
