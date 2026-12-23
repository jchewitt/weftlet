// Runtime checks extracted from semantic.ts. See docs/extraction-manifest.json.
import { graphPredicates, type DiagnosticKind, type GraphNodeKind, type GraphPredicate, type SemanticSource } from '@weftlet/core';
import { isSemanticKind } from './semantic-kinds.js';
import { assertSemanticRepositoryNodes, resolveGeneratedNode } from './repository-nodes.js';
import { checkSemanticBytes, invalidOutput, semanticOutputBytes } from './semantic-rejection.js';
import { assertSemanticCitation } from './semantic-citations.js';

export interface ExtractedAssertion {
  readonly subject: { readonly id: string; readonly kind: GraphNodeKind; readonly label: string };
  readonly predicate: Exclude<GraphPredicate, 'calls'>;
  readonly object: { readonly id: string; readonly kind: GraphNodeKind; readonly label: string };
  readonly citation: { readonly startLine: number; readonly endLine: number };
  readonly confidence: number;
}

export interface SemanticOutput {
  readonly assertions: readonly ExtractedAssertion[];
  readonly oml: string;
  readonly unresolvedMappings?: readonly string[];
  readonly diagnostics?: readonly {
    readonly kind: Exclude<DiagnosticKind, 'runtimeGaps' | 'drift'>;
    readonly reason: string;
    readonly citation: { readonly startLine: number; readonly endLine: number };
    readonly relatedNodeIds: readonly string[];
  }[];
}

export interface SemanticExtractionResult {
  readonly parsed: SemanticOutput;
  readonly rawModelOutput: string;
}

// Calls and code symbols require indexed evidence. Preserve the schema and cache contract.
export const predicates = graphPredicates.filter(predicate => predicate !== 'calls');
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.length <= 1000;

function hasExtraKeys(value: object, keys: readonly string[]) {
  return Object.keys(value).some(key => !keys.includes(key));
}

function checkCount(items: readonly unknown[], field: 'assertions' | 'diagnostics' | 'relatedNodeIds' | 'unresolvedMappings',
  diagnosticIndex?: number) {
  if (items.length > 1000) throw invalidOutput('item-limit', 'Semantic item count exceeds limit',
    { field, observedItems: items.length, limitItems: 1000, ...(diagnosticIndex === undefined ? {} : { diagnosticIndex }) });
}

function checkNode(node: unknown, side: 'subject' | 'object', assertionIndex: number) {
  if (!record(node) || hasExtraKeys(node, ['id', 'kind', 'label']))
    throw invalidOutput('invalid-assertion', 'Invalid semantic assertion', { assertionIndex, field: side });
  for (const key of ['id', 'label', 'kind'] as const) {
    if (key === 'kind' ? !isSemanticKind(node.kind) : !text(node[key])) {
      throw invalidOutput('invalid-assertion', 'Invalid semantic assertion', { assertionIndex, field: `${side}.${key}` });
    }
  }
}

function checkAssertion(item: unknown, assertionIndex: number, lines: number) {
  if (!record(item) || hasExtraKeys(item, ['subject', 'predicate', 'object', 'citation', 'confidence']))
    throw invalidOutput('invalid-assertion', 'Invalid semantic assertion', { assertionIndex });
  checkNode(item.subject, 'subject', assertionIndex);
  checkNode(item.object, 'object', assertionIndex);
  if (!predicates.includes(item.predicate as ExtractedAssertion['predicate']))
    throw invalidOutput('invalid-assertion', 'Invalid semantic assertion', { assertionIndex, field: 'predicate' });
  if (typeof item.confidence !== 'number' || !Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1)
    throw invalidOutput('invalid-assertion', 'Invalid semantic assertion', { assertionIndex, field: 'confidence' });
  assertSemanticCitation(item.citation, lines, { assertionIndex });
  assertSemanticRepositoryNodes(item as unknown as ExtractedAssertion, assertionIndex);
}

function checkDiagnostic(item: unknown, diagnosticIndex: number, lines: number) {
  const failure = (field?: 'kind' | 'reason' | 'relatedNodeIds') =>
    invalidOutput('invalid-diagnostic', 'Invalid semantic diagnostic', { diagnosticIndex, field });
  if (!record(item) || hasExtraKeys(item, ['kind', 'reason', 'citation', 'relatedNodeIds'])) throw failure();
  if (typeof item.kind !== 'string' || !['missingIntent', 'ambiguousIntent', 'implementationGaps'].includes(item.kind))
    throw failure('kind');
  if (!text(item.reason)) throw failure('reason');
  assertSemanticCitation(item.citation, lines, { diagnosticIndex });
  if (!Array.isArray(item.relatedNodeIds)) throw failure('relatedNodeIds');
  checkCount(item.relatedNodeIds, 'relatedNodeIds', diagnosticIndex);
  for (const [relatedNodeIndex, id] of item.relatedNodeIds.entries()) {
    if (!text(id)) throw invalidOutput('invalid-diagnostic', 'Invalid semantic diagnostic',
      { diagnosticIndex, field: 'relatedNodeIds', relatedNodeIndex });
  }
}

/** Providers share these structural checks. Some constraints depend on the source or other fields. */
export function assertSemanticOutput(value: unknown, source: SemanticSource): asserts value is SemanticOutput {
  if (!record(value)) throw invalidOutput('schema-violation', 'Invalid semantic output structure');
  if (!Array.isArray(value.assertions))
    throw invalidOutput('schema-violation', 'Invalid semantic output structure', { field: 'assertions' });
  if (typeof value.oml !== 'string')
    throw invalidOutput('schema-violation', 'Invalid semantic output structure', { field: 'oml' });
  const lines = source.content.split('\n').length;
  checkCount(value.assertions, 'assertions');
  for (const [index, item] of value.assertions.entries()) checkAssertion(item, index, lines);
  if (value.diagnostics !== undefined) {
    if (!Array.isArray(value.diagnostics))
      throw invalidOutput('schema-violation', 'Invalid semantic diagnostics', { field: 'diagnostics' });
    checkCount(value.diagnostics, 'diagnostics');
    for (const [index, item] of value.diagnostics.entries()) checkDiagnostic(item, index, lines);
  }
  if (value.unresolvedMappings !== undefined) {
    if (!Array.isArray(value.unresolvedMappings))
      throw invalidOutput('invalid-mapping', 'Invalid unresolved mappings', { field: 'unresolvedMappings' });
    checkCount(value.unresolvedMappings, 'unresolvedMappings');
    for (const [mappingIndex, item] of value.unresolvedMappings.entries()) {
      if (!text(item)) throw invalidOutput('invalid-mapping', 'Invalid unresolved mappings', { field: 'unresolvedMappings', mappingIndex });
    }
  }
}

// Resolve only an explicit wire marker. Preserve the original response for the
// artifact and run the full structural and semantic checks on the result.
export function decodeGeneratedOutput(value: unknown, source: SemanticSource): SemanticOutput {
  if (record(value) && Array.isArray(value.assertions)) {
    checkCount(value.assertions, 'assertions');
    const assertions = value.assertions.map((item, index) => {
      if (!record(item)) return item;
      return { ...item, subject: resolveGeneratedNode(item.subject, 'subject', index),
        object: resolveGeneratedNode(item.object, 'object', index) };
    });
    value = { ...value, assertions };
  }
  assertGeneratedOutput(value, source);
  return value;
}

// Built-in CLI responses follow the closed generation schema. The module
// contract separately allows optional diagnostics and unresolved mappings.
export function assertGeneratedOutput(value: unknown, source: SemanticSource): asserts value is SemanticOutput {
  assertSemanticOutput(value, source);
  if (!value.diagnostics) throw invalidOutput('schema-violation', 'Missing semantic diagnostics', { field: 'diagnostics' });
  if (hasExtraKeys(value, ['assertions', 'oml', 'diagnostics']))
    throw invalidOutput('schema-violation', 'Unexpected semantic output property');
}

/** Modules return their own parsed/raw pair, so check both again at the persistence boundary. */
export function checkExtraction(result: SemanticExtractionResult, source: SemanticSource) {
  assertSemanticOutput(result?.parsed, source);
  if (typeof result.rawModelOutput !== 'string')
    throw invalidOutput('schema-violation', 'Invalid raw semantic output', { field: 'rawModelOutput' });
  checkSemanticBytes('output', Buffer.byteLength(result.rawModelOutput), semanticOutputBytes);
}
