// Modified for standalone extraction; see docs/extraction-manifest.json.
import { describeImpactHandoffs, impactHandoffs } from './impact-handoffs.js';
import { unexpandedCodeDescription } from './code-description.js';
import { factEvidenceDescription } from './evidence-description.js';
import { sourceLocation } from '@weftlet/core';
import { contextPackEvidenceAuthority } from "./authority.js";
import type { SnapshotEvidenceIndex } from "./snapshot-index.js";
import { RdfEvidenceGraph } from "./rdf.js";
import { sha256, stableJson } from "../infrastructure/util.js";
import type {
  ContextPack,
  ContextPackRenderer,
  GraphFact,
  GraphSnapshot,
  GraphDiagnostic,
  ImpactQueryService,
  ImpactScanRequest,
  SnapshotStore,
} from "@weftlet/core";
import { diagnosticSummary, selectDiagnostics } from "./diagnostics.js";
import type { CallSignalReader } from './impact-signals.js';
import { factSearchText, IMPACT_RANKING_VERSION, rankImpactFacts } from './ranking.js';
import { contextPackLanes, contextPackLaneForFact, isDeclaredFact, isProductIntentEvidence, coverageForFacts, coverageDescription } from './coverage.js';
import { citesOwner, normalizeOwnerDocument, ownerIntentDescription, prioritizeOwnerIntent } from './owner-intent.js';
import { documentSelectionDescription, sourceDocumentDescription } from './document-role-description.js';
export { contextPackLaneForFact } from './coverage.js';

export const DEFAULT_CONTEXT_PACK_FACTS = 60;
export const MAX_CONTEXT_PACK_FACTS = 200;
export { contextPackEvidenceAuthority } from "./authority.js";

function selectBalancedFacts(
  ranked: readonly GraphFact[],
  maxFacts: number,
): readonly GraphFact[] {
  const queues = Object.fromEntries(
    contextPackLanes.map((lane) => [
      lane,
      ranked.filter((fact) => contextPackLaneForFact(fact) === lane),
    ]),
  ) as Record<(typeof contextPackLanes)[number], GraphFact[]>;
  const facts: GraphFact[] = [];
  while (facts.length < maxFacts && contextPackLanes.some((lane) => queues[lane].length > 0)) {
    for (const lane of contextPackLanes) {
      const fact = queues[lane].shift();
      if (fact) facts.push(fact);
      if (facts.length === maxFacts) break;
    }
  }
  return facts;
}

const searchStopWords = new Set([
  'about',
  'agent',
  'and',
  'from',
  'into',
  'preserving',
  'replacing',
  'rules',
  'the',
  'while',
  'with',
]);

function focusTerms(values: readonly (string | undefined)[]): readonly string[] {
  return [
    ...new Set(
      values
        .filter((value): value is string => Boolean(value))
        .flatMap((value) => [value, ...value.split(/[^A-Za-z0-9_.:/-]+/)])
        .map((value) => value.toLowerCase())
        .filter((value) => value.length >= 4 && !searchStopWords.has(value)),
    ),
  ];
}

function boundedFactLimit(value: number | undefined): number {
  if (value === undefined) return DEFAULT_CONTEXT_PACK_FACTS;
  if (!Number.isInteger(value) || value < 1) {
    throw new Error('maxFacts must be a positive integer');
  }
  return Math.min(value, MAX_CONTEXT_PACK_FACTS);
}

function markdownFactDetails(fact: GraphFact): string {
  const document = sourceDocumentDescription(fact)?.replace(/[\\`*_{}\[\]()<>!|]/g, '\\$&').replace(/[\r\n]/g, ' ');
  return `confidence ${fact.confidence}` +
    (fact.sourceAuthority ? `; source ${fact.sourceAuthority}; extraction ${fact.extractionReview ?? 'unknown'}` : '') +
    (document ? `; ${document}` : '') +
    (factEvidenceDescription(fact) ? `; ${factEvidenceDescription(fact)}` : '');
}

export class MarkdownContextPackRenderer implements ContextPackRenderer {
  render(pack: Omit<ContextPack, 'markdown'>): string {
    const lines = [
      `# Context Pack`,
      '',
      `Snapshot: \`${pack.snapshot.snapshotId}\` (${pack.snapshot.commitSha})`,
      `Configuration: ${pack.snapshot.configurationDigest ?? 'legacy/unknown'}; scope: ${pack.snapshot.scope?.join(', ') ?? 'legacy/unknown'}`,
      ...[documentSelectionDescription(pack.snapshot.documentSelection)].filter(Boolean),
      ...(pack.exploration ? [
        `Ranking: ${pack.exploration.rankingVersion ?? 'legacy/unknown'}`,
        `Relationships returned: ${pack.exploration.returned}/${pack.exploration.reachableFacts}; truncated: ${pack.exploration.truncated}; depth limit reached: ${pack.exploration.depthLimitReached}`,
        ...(pack.exploration.continuation ? [`Continuation: ${pack.exploration.continuation}`] : []),
      ] : []),
      ...ownerIntentDescription(pack.exploration),
      ...describeImpactHandoffs(pack),
      ...(pack.evidenceState ? [
        `Stale relative to checkout: ${pack.evidenceState.stale}; configuration matches: ${pack.evidenceState.configurationMatches}`,
        `Extraction compatibility: ${pack.evidenceState.extractionCompatible === undefined ? 'not assessed' : pack.evidenceState.extractionCompatible ? 'current' : `refresh required (${pack.evidenceState.incompatibleExtractors?.join(', ') || 'unknown versions'})`}`,
        `Excluded working changes: ${pack.evidenceState.excludedWorkingChanges.join(', ') || '(none)'}`,
        ...(pack.evidenceState.overlayFreshness ? [
          `Overlay freshness: ${pack.evidenceState.overlayFreshness}`,
          `Captured working changes: ${pack.evidenceState.capturedWorkingChanges?.join(', ') || '(none)'}`,
          `Changed since capture: ${pack.evidenceState.changedSinceCapture?.join(', ') || '(none)'}`,
        ] : []),
        'Saved evidence does not validate the current working diff.',
      ] : []),
      '',
      '## Capabilities',
      ...pack.capabilities.map((node) => `- ${node.label} (\`${node.id}\`)`),
      '',
      '## Governing invariants',
      ...pack.invariants.map((item) => `- ${item.status}: ${item.message}`),
      '',
      '## Coverage',
      coverageDescription(pack.coverage),
      ...contextPackLanes.map((lane) => `- ${lane}: ${pack.coverage.counts[lane]} relationships`),
      ...(pack.coverage.gaps.length
        ? pack.coverage.gaps.map((gap) => `- GAP: ${gap}`)
        : ['- No coverage gaps detected on this returned page.']),
      ...contextPackLanes.flatMap((lane) => [
        '',
        `## ${lane}`,
        ...pack.facts
          .filter((fact) => lane === 'productIntent' ? isProductIntentEvidence(fact) : contextPackLaneForFact(fact) === lane)
          .map(
            (fact) =>
              `- [${contextPackEvidenceAuthority(fact)}] ${fact.subject.label} —${fact.predicate}→ ${fact.object.label} ` +
              `(\`${sourceLocation(fact.provenance)}\`, ${markdownFactDetails(fact)})`,
          ),
      ]),
      '',
      '## Runtime evidence',
      ...(pack.runtimeEvidence.length
        ? pack.runtimeEvidence.map(
            (item) =>
              `- [observed] ${item.accepted ? 'accepted' : 'segregated'} trace \`${item.traceId}\` ` +
              `(${item.serviceName}@${item.serviceVersion}; ` +
              `${item.capability ?? 'unmapped capability'}; ` +
              `${item.operation ?? 'unmapped operation'}; ` +
              `${item.environment ?? 'unknown environment'}; ` +
              `${item.observedAt ?? 'unknown observation time'})`,
          )
        : ['- GAP: No accepted exact-deployment runtime evidence matched this request.']),
      '',
      '## Suggested files',
      ...pack.suggestedFiles.map((path) => `- \`${path}\``),
      '',
      ...unexpandedCodeDescription(pack.exploration),
      '## Scoped diagnostics',
      ...diagnosticSummary(pack).map((item) => `- ${item}`),
    ];
    return lines.join('\n');
  }
}

export class SnapshotImpactQueryService implements ImpactQueryService {
  constructor(
    private readonly store: SnapshotStore,
    private readonly headName: string,
    private readonly renderer: ContextPackRenderer = new MarkdownContextPackRenderer(),
  ) {}

  async scan(request: ImpactScanRequest): Promise<ContextPack> {
    const maxFacts = boundedFactLimit(request.maxFacts);
    const saved = request.snapshotId
      ? await this.store.read(request.snapshotId)
      : await this.store.readHead(this.headName);
    if (!saved)
      throw new Error('No graph snapshot is available; run context-graph hydrate first');
    const snapshot = { ...saved, facts: await new RdfEvidenceGraph(saved).facts() };
    return ImpactScan.scanFacts(snapshot, request, maxFacts, this.renderer);
  }

  static scanIndex(index: SnapshotEvidenceIndex, request: ImpactScanRequest): ContextPack {
    if (request.snapshotId !== index.snapshot.manifest.snapshotId) throw Error('Impact scan must use the pinned snapshot');
    return ImpactScan.scanFacts(index.snapshot, request, boundedFactLimit(request.maxFacts), new MarkdownContextPackRenderer());
  }

}

// Projection callers resolve the selected page against the same immutable generation.
export type ImpactSummary = { code: SnapshotEvidenceIndex['code']; declaredCapabilities: ReadonlySet<string> };
export async function scanProjectedImpact(snapshot: GraphSnapshot, request: ImpactScanRequest, summary: ImpactSummary,
  callSignal: CallSignalReader, resolve: (ids: readonly string[]) => Promise<readonly GraphFact[]>): Promise<ContextPack> {
  if (snapshot.manifest.snapshotId !== request.snapshotId) throw Error('Impact scan must use the pinned snapshot');
  const selection = ImpactScan.selectPage(snapshot, request, boundedFactLimit(request.maxFacts), callSignal);
  const ids = selection.page.map(fact => fact.id);
  const facts = await resolve(ids);
  if (facts.length !== ids.length || ids.some((id, i) => facts[i]?.id !== id)) {
    throw Error('Incomplete or unordered impact proof');
  }
  return ImpactScan.renderPage(snapshot, request, selection, facts, new MarkdownContextPackRenderer(), summary);
}

class ImpactScan {
  static scanFacts(snapshot: GraphSnapshot, request: ImpactScanRequest, maxFacts: number, renderer: ContextPackRenderer): ContextPack {
    const selection = this.selectPage(snapshot, request, maxFacts);
    return this.renderPage(snapshot, request, selection, selection.page, renderer);
  }

  static selectPage(snapshot: GraphSnapshot, request: ImpactScanRequest, maxFacts: number, callSignal?: CallSignalReader) {
    const maxDepth = request.maxDepth ?? 32;
    if (!Number.isInteger(maxDepth) || maxDepth < 1 || maxDepth > 128) {
      throw new Error('maxDepth must be an integer between 1 and 128');
    }
    const anchorTerms = [
      request.ownerDocument === undefined ? undefined : normalizeOwnerDocument(request.ownerDocument),
      ...(request.changedFiles ?? []).map(normalizeOwnerDocument),
      ...(request.symbols ?? []),
    ]
      .filter((term): term is string => Boolean(term))
      .map((term) => term.toLowerCase());
    const focus = focusTerms([
      request.task,
      ...(request.checklistItems ?? []),
      ...(request.capabilities ?? []),
    ]);
    const terms = [...anchorTerms, ...focus];
    const directTerms = anchorTerms.length > 0 ? anchorTerms : focus;
    const direct = snapshot.facts.filter((fact) => this.matches(fact, directTerms) || citesOwner(fact, request.ownerDocument));
    const ranked = new Map(direct.map((fact) => [fact.id, fact]));
    const unexpandedCodeTargets = new Set<string>();
    const expand = (node: GraphFact['subject']) => {
      if (node.kind === 'CodeSymbol' && node.codeSymbol?.resolution === 'no-indexed-definition') {
        unexpandedCodeTargets.add(node.id);
        return false;
      }
      return node.kind !== 'Project';
    };
    let frontier = new Set(
      direct.flatMap((fact) =>
        [fact.subject, fact.object]
          .filter(expand)
          .map((node) => node.id),
      ),
    );
    const visitedNodes = new Set(frontier);
    for (let depth = 0; depth < maxDepth && frontier.size > 0; depth += 1) {
      const next = new Set<string>();
      for (const fact of snapshot.facts) {
        if (!frontier.has(fact.subject.id) && !frontier.has(fact.object.id)) continue;
        ranked.set(fact.id, fact);
        for (const node of [fact.subject, fact.object]) {
          if (expand(node) && !visitedNodes.has(node.id)) next.add(node.id);
        }
      }
      for (const node of next) visitedNodes.add(node);
      frontier = next;
    }
    const tiers = new Map<number, GraphFact[]>();
    for (const { fact, score } of rankImpactFacts([...ranked.values()], direct, directTerms, focus, callSignal)) {
      const tier = tiers.get(score) ?? [];
      tier.push(fact); tiers.set(score, tier);
    }
    // Balance evidence lanes within each ordering wave; retain the scorer's wave boundaries.
    const balanced = [...tiers.values()].flatMap((tier) => [
      ...selectBalancedFacts(tier, tier.length),
      ...tier.filter((fact) => contextPackLaneForFact(fact) === undefined),
    ]);
    const ownerSelection = prioritizeOwnerIntent(balanced, request.ownerDocument);
    const handoffs = impactHandoffs(balanced, request, snapshot.manifest.snapshotId);
    const leading = new Set(ownerSelection.facts.slice(0, ownerSelection.priorityCount).map(f => f.id));
    for (const path of handoffs) for (const step of path.steps) leading.add(step.factId);
    const allBalanced = handoffs.length
      ? [...Array.from(leading, id => ranked.get(id)!), ...ownerSelection.facts.filter(f => !leading.has(f.id))]
      : ownerSelection.facts;
    const { continuation: _continuation, snapshotId: _snapshotId, ...query } = request;
    const queryDigest = sha256(stableJson({ ranking: IMPACT_RANKING_VERSION, codeTraversal: 'indexed-symbols-v1', query }));
    let offset = 0;
    if (request.continuation) {
      if (request.continuation.length > 2048) throw new Error('Invalid continuation');
      const token = JSON.parse(Buffer.from(request.continuation, 'base64url').toString('utf8'));
      if (!token || typeof token !== 'object' || Array.isArray(token)) throw new Error('Invalid continuation');
      if (token.ranking !== IMPACT_RANKING_VERSION) {
        throw new Error('Continuation uses a different ranking version; restart the scan without continuation');
      }
      if (token.snapshot !== snapshot.manifest.snapshotId ||
          token.digest !== snapshot.manifest.contentDigest || token.query !== queryDigest ||
          !Number.isInteger(token.offset) || token.offset < 0 || token.offset > allBalanced.length) {
        throw new Error('Continuation does not match this snapshot and query');
      }
      offset = token.offset;
    }
    const facts = allBalanced.slice(offset, offset + maxFacts);
    const pageIds = new Set(facts.map(f => f.id));
    const shownHandoffs = handoffs.filter(path => path.steps.every(step => pageIds.has(step.factId)));
    const nextOffset = offset + facts.length;
    const continuation = nextOffset < allBalanced.length ? Buffer.from(JSON.stringify({
      snapshot: snapshot.manifest.snapshotId, digest: snapshot.manifest.contentDigest,
      query: queryDigest, ranking: IMPACT_RANKING_VERSION, offset: nextOffset,
    })).toString('base64url') : undefined;
    const exploration: NonNullable<ContextPack['exploration']> = {
      rankingVersion: IMPACT_RANKING_VERSION,
      codeTraversalVersion: 'indexed-symbols-v1',
      ...(handoffs.length ? { selectedHandoffCount: handoffs.length, handoffs: shownHandoffs } : {}),
      unexpandedCodeTargets: [...unexpandedCodeTargets].sort().slice(0, 100),
      unexpandedCodeTargetCount: unexpandedCodeTargets.size,
      unexpandedCodeTargetsTruncated: unexpandedCodeTargets.size > 100,
      ...(request.ownerDocument === undefined ? {} : { ownerIntent: ownerSelection.report(facts) }),
      returned: facts.length, reachableFacts: allBalanced.length, maxDepth,
      depthLimitReached: frontier.size > 0, truncated: Boolean(continuation) || frontier.size > 0,
      continuation,
    };
    return { page: facts, exploration, direct, focus, terms };
  }

  static renderPage(snapshot: GraphSnapshot, request: ImpactScanRequest, selection: ReturnType<typeof ImpactScan.selectPage>,
    facts: readonly GraphFact[], renderer: ContextPackRenderer, summary?: ImpactSummary): ContextPack {
    const { exploration, direct, focus, terms } = selection;
    const coverage = coverageForFacts(facts, snapshot, summary?.code);
    const capabilities = [
      ...new Map(
        facts
          .flatMap((fact) => [fact.subject, fact.object])
          .filter((node) => node.kind === 'Capability')
          .map((node) => [node.id, node]),
      ).values(),
    ];
    const suggestedFiles = [
      ...new Set([...direct, ...facts].map((fact) => fact.provenance.path).filter(Boolean)),
    ].slice(0, 20);
    const runtimeEvidence = snapshot.runtimeEvidence.filter(
      (item) =>
        item.accepted &&
        (!terms.length ||
          terms.some((term) => item.capability?.includes(term) || item.operation?.includes(term))),
    );
    const declaredCapabilityIds = summary?.declaredCapabilities ?? new Set(
      snapshot.facts
        .filter(isDeclaredFact)
        .flatMap((fact) => [fact.subject, fact.object])
        .filter((node) => node.kind === 'Capability')
        .map((node) => node.id),
    );
    const queryDiagnostics: GraphDiagnostic[] = runtimeEvidence.flatMap((item) => {
      if (!item.capability) return [];
      const capability = `capability:${item.capability.replace(/^(?:[^:]+:)?capability:/, '')}`;
      if (declaredCapabilityIds.has(capability)) return [];
      return [
        {
          id: `runtime-intent-gap-${item.traceId}-${item.spanId}`,
          kind: 'drift' as const,
          reason: `Observed runtime capability ${capability} has no declared product-intent mapping. Verify the source docs before concluding intent is absent.`,
          // This is a query over runtime references, not a cited passage in the source file.
          // The actual trace/span and source digest remain in pack.runtimeEvidence.
          provenance: [],
          relatedNodeIds: [capability],
          evidenceScope: 'snapshot-query' as const,
        },
      ];
    });
    for (const [kind, missing, reason] of [
      [
        'missingIntent',
        coverage.counts.productIntent === 0,
        'No product-intent relationships appear on this returned page. Inspect continuation, scope and owner sources before concluding a requirement is missing.',
      ],
      [
        'implementationGaps',
        coverage.counts.implementationAndConsumers === 0,
        'No production implementation evidence appears on this returned page. Inspect continuation, scope and code before concluding behavior is missing.',
      ],
      [
        'runtimeGaps',
        runtimeEvidence.length === 0,
        'No accepted exact-deployment runtime evidence matched this query; runtime behavior is not observed.',
      ],
    ] as const) {
      if (missing)
        queryDiagnostics.push({
          id: `query-${kind}`,
          kind,
          reason,
          provenance: [],
          relatedNodeIds: [],
          evidenceScope: 'snapshot-query',
        });
    }
    const plain = {
      snapshot: {
        snapshotId: snapshot.manifest.snapshotId,
        commitSha: snapshot.manifest.commitSha,
        contentDigest: snapshot.manifest.contentDigest,
        configurationDigest: snapshot.manifest.configurationDigest,
        scope: snapshot.manifest.scope,
        baseSha: snapshot.manifest.baseSha,
        overlayDigest: snapshot.manifest.overlayDigest,
        overlayCapture: snapshot.manifest.overlayCapture,
        extractorVersions: snapshot.manifest.extractorVersions,
        ...(snapshot.manifest.documentSelection ? { documentSelection: snapshot.manifest.documentSelection } : {}),
      },
      capabilities,
      facts,
      invariants: snapshot.invariants.filter((item) =>
        item.provenance.some((span) => suggestedFiles.includes(span.path)),
      ),
      runtimeEvidence,
      suggestedFiles,
      coverage,
      diagnostics: selectDiagnostics(snapshot, request, facts, focus, queryDiagnostics),
      exploration,
    };
    return { ...plain, markdown: renderer.render(plain) };
  }

  private static matches(fact: GraphFact, terms: readonly string[]): boolean {
    if (terms.length === 0) return true;
    const haystack = factSearchText(fact);
    return terms.some((term) => haystack.includes(term));
  }
}
