import { isDeepStrictEqual, parseArgs } from 'node:util';
import { graphPredicates, type GraphFactDetail } from '@weftlet/core';
import { validDigest } from '../application/delivery/contract.js';
import { parseGraphFactRequest } from '../graph/discovery-request.js';
import { graphReadPath } from '../infrastructure/graph-read-client.js';
import { graphReadCredential, graphReadUrl } from '../infrastructure/graph-read-credential.js';
import { readFailureCategory } from '../infrastructure/hosted-read-failure.js';
import { parseUniqueJson } from '../infrastructure/unique-json.js';
import { withInspectionFile } from '../storage/inspection/read.js';

const limit = 8 * 1024 * 1024;
const text = (value: unknown) => typeof value === 'string' && !!value.trim();

function present(proof: GraphFactDetail) {
  const { fact, snapshot } = proof;
  if (proof.status !== 'present' || !fact || !text(proof.factId) || fact.id !== proof.factId ||
      !text(snapshot?.snapshotId) || fact.snapshotId !== snapshot.snapshotId ||
      !validDigest(snapshot.contentDigest) || !validDigest(snapshot.configurationDigest) ||
      !Array.isArray(snapshot.scope) || !snapshot.scope.every(text) ||
      typeof snapshot.commitSha !== 'string' || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(snapshot.commitSha))
    return false;
  const span = fact.provenance;
  return [fact.subject, fact.object].every(node => text(node?.id) && text(node.kind) && text(node.label)) &&
    graphPredicates.includes(fact.predicate) && text(fact.extractor?.id) && text(fact.extractor.version) &&
    Number.isFinite(fact.confidence) && fact.confidence >= 0 && fact.confidence <= 1 &&
    text(span?.path) && text(span.digest) && text(span.commitSha) && Number.isSafeInteger(span.startLine) &&
    span.startLine >= 1 && Number.isSafeInteger(span.endLine) && span.endLine >= span.startLine;
}

async function reference(path: string) {
  const proof = await withInspectionFile(path, limit, async file =>
    parseUniqueJson((await file.readFile('utf8')).replace(/^\uFEFF/, ''))) as GraphFactDetail;
  const { fact, snapshot } = proof;
  if (!present(proof) || !fact) throw Error('Invalid saved reference');
  const params = parseGraphFactRequest({ snapshotId: snapshot.snapshotId, factId: fact.id });
  const body = JSON.stringify({ method: 'graph.fact', params });
  if (Buffer.byteLength(body) > 32768) throw Error('Oversized selector');
  return { body, snapshot, fact };
}

async function check(path: string, url: URL, headers: Record<string, string>) {
  const expected = await reference(path).catch(() => undefined);
  if (!expected) return { http: null, category: 'invalid-reference' };
  let http: number | null = null;
  try {
    const response = await fetch(url, { method: 'POST', headers, body: expected.body, redirect: 'manual',
      signal: AbortSignal.timeout(60_000) });
    http = response.status;
    if (!response.body || response.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
      await response.body?.cancel();
      return { http, category: http === 200 ? 'invalid-response' : 'http' };
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      if (size > limit) return { http, category: 'response-too-large' };
      chunks.push(chunk);
    }
    try {
      const result = parseUniqueJson(Buffer.concat(chunks).toString('utf8')) as GraphFactDetail & { category?: string; error?: string };
      if (http !== 200) {
        // Older readers give an exact message with no category.
        const category = readFailureCategory(result?.category) ??
          (result?.error === 'Generation lease unavailable or expired' ? 'lease' : 'http');
        return { http, category };
      }
      if (result?.status === 'absent-from-snapshot') return { http, category: 'comparison' };
      if (!present(result)) return { http, category: 'invalid-response' };
      const same = result.factId === expected.fact.id &&
        (['snapshotId', 'commitSha', 'configurationDigest', 'contentDigest', 'scope'] as const)
          .every(key => isDeepStrictEqual(result.snapshot?.[key], expected.snapshot[key])) &&
        isDeepStrictEqual(result.fact, expected.fact);
      return { http, category: same ? 'match' : 'comparison' };
    } catch { return { http, category: 'invalid-response' }; }
  } catch { return { http, category: 'transport' }; }
}

export async function hostedCheck(args: readonly string[]) {
  const { values } = parseArgs({ args: args.slice(), options: {
    'graph-url': { type: 'string', multiple: true }, reference: { type: 'string', multiple: true },
  } });
  if (values['graph-url']?.length !== 1 || !values.reference?.length || values.reference.length > 16)
    throw Error('Use hosted check --graph-url <url> --reference <fact.json> (1–16 references)');
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw Error('Graph checks require TLS verification');
  const url = graphReadUrl(values['graph-url'][0]!);
  url.pathname = url.pathname.replace(/\/?$/, '/') + graphReadPath;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.WEFTLET_VIEWER_TOKEN !== undefined)
    headers.Authorization = 'Bearer ' + graphReadCredential(process.env.WEFTLET_VIEWER_TOKEN);
  const results = [];
  for (const path of values.reference) {
    const start = performance.now();
    const outcome = await check(path, url, headers);
    results.push({ reference: results.length + 1, ...outcome, elapsedMs: Math.round(performance.now() - start) });
  }
  return { passed: results.filter(row => row.category === 'match').length, total: results.length, results };
}
