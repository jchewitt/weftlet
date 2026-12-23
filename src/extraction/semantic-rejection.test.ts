import { readFile, writeFile } from 'node:fs/promises';
import { Ajv } from 'ajv';
import { expect, it } from 'vitest';
import type { ExtractionContext, SemanticSource } from '@weftlet/core';
import { CodexCliSemanticExtractor, assertSemanticOutput, semanticOutputSchema } from './semantic.js';
import { invalidOutput, semanticOutputBytes, semanticRejection, SemanticProviderError } from './semantic-rejection.js';

const source: SemanticSource = {
  path: 'docs/private-name.md', content: '# Delivery\nSee [checks](check.md)\nValidation passed.',
  stableSemanticId: 'private-id', digest: 'digest',
};
const context: ExtractionContext = { repositoryRoot: '.', repositoryId: 'public/fixture', commitSha: 'a'.repeat(40),
  ref: 'HEAD', snapshotId: 'prior', changedPaths: [], deletedPaths: [], renamedPaths: {} };
const config = { provider: 'codex-cli' as const, model: 'private-model', reasoningEffort: 'medium',
  promptVersion: '1', extractorVersion: '1.2.0', adapterVersion: '1', ontologyVersion: '1',
  minimumConfidence: 0.7, failOnUnresolved: false, concurrency: 3, retries: 2 };
const citation = { startLine: 1, endLine: 2 };
const assertion = { subject: { id: 'workflow:delivery', kind: 'Workflow', label: 'Delivery' }, predicate: 'verifiedBy',
  object: { id: 'component:file:src/check.ts', kind: 'Component', label: 'Check' }, confidence: 0.8, citation };
const diagnostic = { kind: 'ambiguousIntent', reason: 'Unclear scope', citation, relatedNodeIds: [] };
const output = { assertions: [assertion], diagnostics: [diagnostic], oml: '' };
const schema = new Ajv().compile(semanticOutputSchema(3));

function rejection(check: () => void) {
  try { check(); } catch (error) {
    expect(error).toBeInstanceOf(SemanticProviderError);
    expect(error).toMatchObject({ code: 'invalid-output', retryable: false });
    return semanticRejection(error);
  }
  throw Error('Expected validation to reject the response');
}

it('proves which schema-valid responses still fail source and identity checks', () => {
  expect(schema(output)).toBe(true);
  assertSemanticOutput(output, source);
  for (const [item, subtype, field] of [
    [{ ...assertion, object: { ...assertion.object, kind: 'Evidence' } }, 'invalid-repository-node', 'object.kind'],
    [{ ...assertion, subject: { ...assertion.subject, label: ' ' } }, 'invalid-assertion', 'subject.label'],
    [{ ...assertion, object: { ...assertion.object, id: 'x'.repeat(1001) } }, 'invalid-assertion', 'object.id'],
    [{ ...assertion, citation: { startLine: 3, endLine: 2 } }, 'invalid-citation', 'citation.endLine'],
  ] as const) {
    const candidate = { ...output, assertions: [assertion, item] };
    expect(schema(candidate)).toBe(true);
    expect(rejection(() => assertSemanticOutput(candidate, source))).toMatchObject({ subtype, field, assertionIndex: 1 });
  }
});

it.each([
  [null, { subtype: 'schema-violation' }],
  [{ ...output, assertions: {} }, { subtype: 'schema-violation', field: 'assertions' }],
  [{ ...output, oml: 1 }, { subtype: 'schema-violation', field: 'oml' }],
  [{ ...output, diagnostics: null }, { subtype: 'schema-violation', field: 'diagnostics' }],
  [{ ...output, assertions: [null] }, { subtype: 'invalid-assertion', assertionIndex: 0 }],
  [{ ...output, assertions: [{ ...assertion, subject: null }] }, { subtype: 'invalid-assertion', field: 'subject' }],
  [{ ...output, assertions: [{ ...assertion, predicate: 'calls' }] }, { subtype: 'invalid-assertion', field: 'predicate' }],
  [{ ...output, assertions: [{ ...assertion, confidence: -1 }] }, { subtype: 'invalid-assertion', field: 'confidence' }],
  [{ ...output, assertions: [{ ...assertion, citation: null }] }, { subtype: 'invalid-citation', field: 'citation' }],
  [{ ...output, assertions: [{ ...assertion, citation: { startLine: {}, endLine: 1 } }] },
    { subtype: 'invalid-citation', field: 'citation.startLine', assertionIndex: 0 }],
  [{ ...output, diagnostics: [{ ...diagnostic, citation: { startLine: 1, endLine: 4 } }] },
    { subtype: 'invalid-citation', field: 'citation.endLine', diagnosticIndex: 0 }],
  [{ ...output, diagnostics: [diagnostic, { ...diagnostic, kind: ['missingIntent'] }] },
    { subtype: 'invalid-diagnostic', diagnosticIndex: 1, field: 'kind' }],
  [{ ...output, diagnostics: [{ ...diagnostic, reason: '' }] }, { subtype: 'invalid-diagnostic', field: 'reason' }],
  [{ ...output, diagnostics: [{ ...diagnostic, relatedNodeIds: ['one', null] }] },
    { subtype: 'invalid-diagnostic', field: 'relatedNodeIds', relatedNodeIndex: 1 }],
  [{ ...output, unresolvedMappings: {} }, { subtype: 'invalid-mapping', field: 'unresolvedMappings' }],
  [{ ...output, unresolvedMappings: ['one', ' '] }, { subtype: 'invalid-mapping', mappingIndex: 1 }],
  ...['assertions', 'unresolvedMappings', 'diagnostics'].map(field => [{ ...output, [field]: Array(1001).fill(null) },
    { subtype: 'item-limit', field, limitItems: 1000, observedItems: 1001 }]),
  [{ ...output, diagnostics: [{ ...diagnostic, relatedNodeIds: Array(1001).fill('node') }] },
    { subtype: 'item-limit', diagnosticIndex: 0, field: 'relatedNodeIds', observedItems: 1001, limitItems: 1000 }],
])('identifies rejection $# without returning the response', (candidate, expected) => {
  expect(rejection(() => assertSemanticOutput(candidate, source))).toMatchObject(expected);
});

it('uses actual Codex output bytes, distinguishes parse and schema failures and never retries rejected output', async () => {
  const exact = JSON.stringify(output).padEnd(semanticOutputBytes, ' ');
  for (const [payload, expected] of [
    ['{"PRIVATE":', { subtype: 'malformed-json', validationStage: 'decode' }],
    ['{"PRIVATE":0}', { subtype: 'schema-violation', field: 'assertions' }],
    [exact + 'é', { subtype: 'output-size-limit', observedBytes: semanticOutputBytes + 2, limitBytes: semanticOutputBytes }],
    [exact, undefined],
  ] as const) {
    let calls = 0;
    const extractor = new CodexCliSemanticExtractor(config, { async run(_cmd, args) {
      calls++;
      expect(JSON.parse(await readFile(args[args.indexOf('--output-schema') + 1]!, 'utf8'))).toEqual(semanticOutputSchema(3));
      await writeFile(args[args.indexOf('--output-last-message') + 1]!, payload);
    } }, async () => 'chatgpt');
    const result = extractor.extract(source, context);
    if (expected) {
      const error = await result.catch(e => e);
      expect(semanticRejection(error)).toMatchObject(expected);
      expect(String(error)).not.toContain('PRIVATE');
    } else expect((await result).parsed).toEqual(output);
    expect(calls).toBe(1);
  }
});

it('never exports free-form properties even from untyped validator inputs', () => {
  const error = invalidOutput('invalid-citation', 'PRIVATE', {
    field: 'PRIVATE', assertionIndex: 'PRIVATE', observedBytes: -1, limitItems: Infinity, details: 'PRIVATE',
  } as never);
  expect(semanticRejection(error)).toEqual({ subtype: 'invalid-citation', validationStage: 'citation' });
});

it('counts source bytes separately from generated output', async () => {
  const extractor = new CodexCliSemanticExtractor({ ...config, maxSourceBytes: 3 });
  const error = await extractor.extract({ ...source, content: 'éé' }, context).catch(e => e);
  expect(semanticRejection(error)).toMatchObject({ subtype: 'source-size-limit', observedBytes: 4, limitBytes: 3 });
});
