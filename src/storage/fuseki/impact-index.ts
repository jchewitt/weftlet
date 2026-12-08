import { gzipSync, gunzipSync } from 'node:zlib';
import type { GraphFact, GraphNode, GraphSnapshot, ImpactScanRequest } from '@weftlet/core';
import { sha256, stableJsonDigest } from '../../infrastructure/util.js';
import { callRankingSignal } from '../../graph/impact-signals.js';
import { scanProjectedImpact, type ImpactSummary } from '../../graph/query.js';

const format = 'impact-rank-v1';
const targetBytes = 512 * 1024;
const blocksPerRequest = 8;
const rowLimit = 16 * 1024 * 1024;
type Saved = Omit<GraphSnapshot, 'facts'>;
type RankRow = { fact: GraphFact; call?: readonly string[] | null };
export interface ImpactIndexManifest {
  format: typeof format;
  evidenceDigest: string;
  facts: number;
  blocks: { digest: string; count: number; bytes: number }[];
}

function node({ id, kind, label, codeSymbol }: GraphNode): GraphNode {
  return { id, kind, label, codeSymbol };
}

function rankRow(f: GraphFact): RankRow {
  const {
    id,
    predicate,
    snapshotId,
    extractor,
    confidence,
    authority,
    sourceAuthority,
    sourceRole,
    extractionReview,
    codeBinding,
    contractObligation
  } = f;
  const { path, startLine, endLine, commitSha, digest } = f.provenance;
  const fact = {
    id,
    predicate,
    snapshotId,
    extractor,
    confidence,
    authority,
    sourceAuthority,
    sourceRole,
    extractionReview,
    subject: node(f.subject),
    object: node(f.object),
    provenance: { path, startLine, endLine, commitSha, digest },
    codeOccurrence: f.codeOccurrence,
    codeBinding,
    contractObligation
  };
  return { fact, call: callRankingSignal(f) };
}

/** Ordered, bounded blocks. No global JSON string or duplicate copy of the entire index is needed to publish it. */
export async function writeImpactIndex(
  facts: readonly GraphFact[],
  evidenceDigest: string,
  write: (digest: string, base64: string) => Promise<void>
): Promise<ImpactIndexManifest> {
  const blocks: ImpactIndexManifest['blocks'] = [];
  let lines: string[] = [],
    size = 0;
  const flush = async () => {
    if (!lines.length) return;
    const packed = gzipSync(lines.join('\n'), { level: 1 });
    const digest = sha256(packed);
    await write(digest, packed.toString('base64'));
    blocks.push({ digest, count: lines.length, bytes: packed.length });
    lines = [];
    size = 0;
  };
  for (const fact of facts) {
    const line = JSON.stringify(rankRow(fact));
    const bytes = Buffer.byteLength(line) + 1;
    if (bytes > rowLimit) throw Error('Impact ranking row exceeds the supported block size');
    if (size + bytes > targetBytes) await flush();
    lines.push(line);
    size += bytes;
  }
  await flush();
  return { format, evidenceDigest, facts: facts.length, blocks };
}

/** One lazy index per pinned reader. Failed loads are retryable and concurrent requests share the same load. */
export class FusekiImpactReader {
  private pending?: Promise<{ facts: GraphFact[]; calls: Map<string, readonly string[] | null> }>;
  constructor(
    private readonly saved: Saved,
    private readonly summary: ImpactSummary,
    private readonly index: ImpactIndexManifest,
    evidenceDigest: string,
    manifestDigest: string,
    private readonly readBlocks: (digests: readonly string[]) => Promise<ReadonlyMap<string, string>>,
    private readonly proofs: (ids: readonly string[]) => Promise<readonly GraphFact[]>
  ) {
    if (
      index?.format !== format ||
      stableJsonDigest(index) !== manifestDigest ||
      index.evidenceDigest !== evidenceDigest ||
      !Array.isArray(index.blocks) ||
      !Number.isSafeInteger(index.facts) ||
      index.facts < 0 ||
      index.blocks.some(
        (b) =>
          !/^[0-9a-f]{64}$/.test(b.digest) ||
          !Number.isSafeInteger(b.bytes) ||
          b.bytes <= 0 ||
          !Number.isSafeInteger(b.count) ||
          b.count <= 0
      ) ||
      index.blocks.reduce((sum, b) => sum + b.count, 0) !== index.facts
    )
      throw Error('Incompatible impact ranking index');
  }
  private async load() {
    const facts: GraphFact[] = [],
      ids = new Set<string>(),
      calls = new Map<string, readonly string[] | null>();
    for (let offset = 0; offset < this.index.blocks.length; offset += blocksPerRequest) {
      const batch = this.index.blocks.slice(offset, offset + blocksPerRequest);
      const encodedBlocks = await this.readBlocks(batch.map((block) => block.digest));
      for (const b of batch) {
        const encoded = encodedBlocks.get(b.digest);
        if (!encoded || encoded.length !== 4 * Math.ceil(b.bytes / 3)) throw Error('Incomplete impact ranking block');
        const packed = Buffer.from(encoded, 'base64');
        if (packed.length !== b.bytes || sha256(packed) !== b.digest)
          throw Error('Impact ranking block digest mismatch');
        const lines = gunzipSync(packed, { maxOutputLength: rowLimit }).toString('utf8').split('\n');
        if (lines.length !== b.count) throw Error('Impact ranking block count mismatch');
        for (const line of lines) {
          const { fact, call }: RankRow = JSON.parse(line);
          if (ids.has(fact.id)) throw Error('Duplicate impact ranking identity');
          ids.add(fact.id);
          facts.push(fact);
          if (call !== undefined) calls.set(fact.id, call);
        }
      }
    }
    return { facts, calls };
  }
  private indexRows() {
    this.pending ??= this.load().catch((error) => {
      this.pending = undefined;
      throw error;
    });
    return this.pending;
  }
  async catalogFacts(): Promise<readonly GraphFact[]> {
    return (await this.indexRows()).facts;
  }
  async scan(request: ImpactScanRequest) {
    if (request.snapshotId !== this.saved.manifest.snapshotId) throw Error('Impact scan must use the pinned snapshot');
    const { facts, calls } = await this.indexRows();
    return scanProjectedImpact({ ...this.saved, facts }, request, this.summary, (f) => calls.get(f.id), this.proofs);
  }
}
