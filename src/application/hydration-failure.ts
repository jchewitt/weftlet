import type { SemanticRejection, SemanticFailureSubtype } from '../extraction/semantic-rejection.js';
export type { SemanticRejection, SemanticFailureSubtype } from '../extraction/semantic-rejection.js';
import { SemanticProviderError } from '../extraction/semantic-process.js';
import { SemanticPolicyError, type SemanticHydrationPhase } from '../extraction/semantic-diagnostics.js';

export type SemanticFailureCode = SemanticProviderError['code'] | SemanticPolicyError['code'] | 'cache-failure' | 'provider-failure';
export interface SemanticRunProgress {
  readonly total: number;
  readonly completed: number;
  readonly extracted: number;
  readonly reused: number;
  readonly failed: number;
  readonly cancelled: number;
  readonly notStarted: number;
  /** Includes failed, cancelled and not-started sources; it is not an extraction estimate. */
  readonly remaining: number;
}

export interface SemanticHydrationFailure extends Partial<SemanticRejection> {
  readonly schemaVersion: 1;
  readonly kind: 'semantic-hydration-failure';
  readonly code: SemanticFailureCode;
  readonly category: 'timeout' | 'cancellation' | 'provider' | 'infrastructure' | 'extraction-gap';
  readonly phase: SemanticHydrationPhase | 'semantic-scheduling';
  /** Absent when cancellation occurs between sources, without one failing source. */
  readonly sourceId?: string;
  readonly commitSha: string;
  readonly configurationDigest: string;
  /** Processing time through failure, including cache checks/retries for a source. */
  readonly elapsedMs: number;
  readonly elapsedScope: 'source' | 'semantic-run';
  readonly timeoutMs: number;
  readonly timeoutScope: 'provider-attempt' | 'module-execution';
  readonly progress: SemanticRunProgress;
  readonly forced: boolean;
  readonly recovery: readonly string[];
}

export function semanticFailureCode(error: unknown, phase: SemanticHydrationPhase, signal?: AbortSignal): SemanticFailureCode {
  if (signal?.aborted && (error === signal.reason ||
    (error instanceof Error && error.name === 'AbortError') ||
    (phase === 'semantic-extract' && !(error instanceof SemanticProviderError)))) return 'cancelled';
  // A module can expose an accessor. Return exactly the primitive that passed the allowlist.
  if (error instanceof SemanticProviderError) {
    const code = error.code;
    if (['timeout', 'cancelled', 'unavailable', 'exit', 'invalid-output'].includes(code)) return code;
  }
  if (error instanceof SemanticPolicyError) {
    const code = error.code;
    if (['unresolved', 'low-confidence'].includes(code)) return code;
  }
  if (phase === 'semantic-cache-read' || phase === 'semantic-cache-write') return 'cache-failure';
  return phase === 'semantic-validate' ? 'invalid-output' : 'provider-failure';
}

export function semanticFailureCategory(code: SemanticFailureCode): SemanticHydrationFailure['category'] {
  if (code === 'timeout') return 'timeout';
  if (code === 'cancelled') return 'cancellation';
  if (code === 'unavailable' || code === 'cache-failure') return 'infrastructure';
  if (code === 'invalid-output' || code === 'unresolved' || code === 'low-confidence') return 'extraction-gap';
  return 'provider';
}

const guidance: Record<SemanticFailureSubtype, string> = {
  'malformed-json': 'The response could not be decoded as JSON. Check structured output support and possible truncation.',
  'invalid-envelope': 'The provider returned an incomplete or unsuccessful structured response. Check the CLI protocol version.',
  'source-size-limit': 'Check the selected document byte count against maxSourceBytes.',
  'output-size-limit': 'The response exceeded the output byte limit. Check the amount of requested evidence separately from the input budget.',
  'item-limit': 'A result collection exceeded its item limit. Review the extraction scope before retrying.',
  'schema-violation': 'Check the response structure against the semantic output contract.',
  'invalid-assertion': 'Check assertion fields, supported node kinds, predicate and confidence against the semantic contract.',
  'invalid-citation': 'Citations must use ordered, inclusive, one-based integer lines within the numbered source.',
  'invalid-repository-node': 'Check repositoryFileNode identity and kind. A validation role does not change a physical file kind.',
  'invalid-diagnostic': 'Check the diagnostic fields and ensure that related nodes occur in assertions in this output.',
  'invalid-mapping': 'Check unresolved mappings for nonempty strings within the length limit.',
};

export function rejectionGuidance(subtype?: SemanticFailureSubtype) {
  return subtype ? guidance[subtype] : 'Review the semantic output contract locally. The provider supplied no recognized rejection details.';
}

function describeRejection(report: SemanticHydrationFailure) {
  if (!report.subtype) return '';
  const parts: string[] = [report.subtype];
  for (const key of ['assertionIndex', 'diagnosticIndex', 'mappingIndex', 'relatedNodeIndex', 'field', 'expectedKind', 'receivedKind',
    'observedBytes', 'limitBytes', 'observedItems', 'limitItems'] as const) {
    if (report[key] !== undefined) parts.push(`${key}=${report[key]}`);
  }
  return parts.join(' ') + '. ';
}

/** Public failure envelope deliberately excludes raw errors, causes and provider output. */
export class SemanticHydrationError extends Error {
  readonly code: SemanticFailureCode;
  constructor(readonly report: SemanticHydrationFailure) {
    const p = report.progress;
    super(`Semantic hydration ${report.code}: ${report.sourceId ?? 'between semantic sources'}; phase ${report.phase}; ` + describeRejection(report) +
      `${report.elapsedScope} elapsed ${report.elapsedMs} ms; configured ${report.timeoutScope} timeout ${report.timeoutMs} ms. ` +
      `${p.completed}/${p.total} completed (${p.extracted} extracted, ${p.reused} reused); ` +
      `${p.remaining} remaining (${p.failed} failed, ${p.cancelled} cancelled, ${p.notStarted} not started).\n` +
      report.recovery.join('\n'));
    this.name = 'SemanticHydrationError';
    this.code = report.code;
  }
}
