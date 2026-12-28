import { HostedReadFailure } from '../../infrastructure/hosted-read-failure.js';
import type { PublicationConnection } from './publication.js';

function transportFailure(cause: unknown): never {
  const timeout = cause instanceof Error && cause.name === 'TimeoutError';
  throw new HostedReadFailure('transport', timeout ? 'Fuseki request timed out' : 'Fuseki request failed', cause);
}

type Row = Record<string, string>;
const prefix = `PREFIX w: <urn:weftlet:study:> PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> `;

export class FusekiDataset implements PublicationConnection {
  readBytes = 0;
  constructor(readonly endpoint: string) {
    if (!/^http:\/\/127\.0\.0\.1:\d+\/[\w-]+$/.test(endpoint))
      throw Error('Expected a private loopback Fuseki dataset URL');
  }
  async rows(query: string): Promise<Row[]> {
    const response = await fetch(this.endpoint + '/query', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: { 'Content-Type': 'application/sparql-query', Accept: 'application/sparql-results+json' },
      body: prefix + query
    }).catch(transportFailure);
    if (!response.ok) {
      await response.body?.cancel();
      throw new HostedReadFailure('transport', `Fuseki query failed (HTTP ${response.status})`);
    }
    const bytes = await response.arrayBuffer().catch(transportFailure);
    this.readBytes += bytes.byteLength;
    try {
      const result = JSON.parse(Buffer.from(bytes).toString('utf8')) as {
        results: { bindings: Record<string, { value: string }>[] };
      };
      return result.results.bindings.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v.value])));
    } catch (cause) {
      throw new HostedReadFailure('transport', 'Invalid Fuseki response', cause);
    }
  }
  async update(query: string) {
    const response = await fetch(this.endpoint + '/update', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: { 'Content-Type': 'application/sparql-update' },
      body: prefix + query
    }).catch(transportFailure);
    if (!response.ok) {
      await response.body?.cancel();
      throw new HostedReadFailure('transport', `Fuseki update failed (HTTP ${response.status})`);
    }
  }
}
