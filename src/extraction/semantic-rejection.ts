import { isSemanticKind, type SemanticKind } from './semantic-kinds.js';

/** The public provider error contract. Provider messages and attached properties are private. */
export class SemanticProviderError extends Error {
  constructor(
    readonly code: 'timeout' | 'cancelled' | 'unavailable' | 'exit' | 'invalid-output',
    message: string,
    readonly retryable = false,
  ) { super(message); this.name = 'SemanticProviderError'; }
}

const stages = {
  'source-size-limit': 'input',
  'output-size-limit': 'output',
  'malformed-json': 'decode',
  'invalid-envelope': 'protocol',
  'schema-violation': 'structure',
  'item-limit': 'structure',
  'invalid-assertion': 'assertion',
  'invalid-citation': 'citation',
  'invalid-repository-node': 'repository',
  'invalid-diagnostic': 'diagnostic',
  'invalid-mapping': 'mapping',
} as const;

export type SemanticFailureSubtype = keyof typeof stages;
const fields = ['assertions', 'oml', 'diagnostics', 'unresolvedMappings', 'rawModelOutput',
  'subject', 'object', 'subject.id', 'subject.kind', 'subject.label', 'object.id', 'object.kind', 'object.label',
  'predicate', 'confidence', 'citation', 'citation.startLine', 'citation.endLine', 'kind', 'reason', 'relatedNodeIds'] as const;
const counters = ['assertionIndex', 'diagnosticIndex', 'mappingIndex', 'relatedNodeIndex',
  'observedBytes', 'limitBytes', 'observedItems', 'limitItems'] as const;
type Location = { readonly field?: typeof fields[number]; readonly expectedKind?: SemanticKind; readonly receivedKind?: SemanticKind } & Partial<Record<typeof counters[number], number>>;

export interface SemanticRejection extends Location {
  readonly subtype: SemanticFailureSubtype;
  readonly validationStage: typeof stages[SemanticFailureSubtype];
}

// Only toolkit validators issue these records. Never spread a provider error, inspect
// its message, or trust even a well-shaped "details" object attached by a module.
const issued = new WeakMap<SemanticProviderError, SemanticRejection>();

export function invalidOutput(subtype: SemanticFailureSubtype, message: string, location: Location = {}) {
  const error = new SemanticProviderError('invalid-output', message);
  if (typeof subtype !== 'string' || !Object.hasOwn(stages, subtype)) return error;
  const counts: Partial<Record<typeof counters[number], number>> = {};
  for (const key of counters) {
    const value = location[key];
    if (value !== undefined && Number.isSafeInteger(value) && value >= 0) counts[key] = value;
  }
  const { field, expectedKind, receivedKind } = location;
  const mismatch = subtype === 'invalid-repository-node' && (field === 'subject.kind' || field === 'object.kind') &&
    isSemanticKind(expectedKind) && isSemanticKind(receivedKind) && expectedKind !== receivedKind;
  issued.set(error, Object.freeze({ subtype, validationStage: stages[subtype], ...counts,
    ...(mismatch ? { expectedKind, receivedKind } : {}),
    ...(field && fields.includes(field) ? { field } : {}) }));
  return error;
}

export function semanticRejection(error: unknown) {
  return error instanceof SemanticProviderError ? issued.get(error) : undefined;
}

export const semanticOutputBytes = 2 * 1024 * 1024;
export function checkSemanticBytes(kind: 'source' | 'output', observedBytes: number, limitBytes: number) {
  if (observedBytes > limitBytes) throw invalidOutput(kind === 'source' ? 'source-size-limit' : 'output-size-limit',
    kind === 'source' ? 'Semantic source exceeds configured byte budget' : 'Semantic output exceeds 2 MiB',
    { observedBytes, limitBytes });
}
