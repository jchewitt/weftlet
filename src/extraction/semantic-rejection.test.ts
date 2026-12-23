import { readFile, stat, writeFile } from 'node:fs/promises';
import { assertGeneratedOutput, decodeGeneratedOutput } from './semantic-validation.js';
import { reusableArtifact } from './semantic-cache.js';
import { semanticArtifactOutputDigest } from './semantic-identity.js';
import { SemanticArtifactStore } from '../storage/storage.js';
import { Ajv } from 'ajv';
import { expect, it } from 'vitest';
import type { ExtractionContext, SemanticSource } from '@weftlet/core';
import { CodexCliSemanticExtractor, SemanticHydrator, assertSemanticOutput, semanticOutputSchema } from './semantic.js';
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
      expect(JSON.parse(await readFile(args[args.indexOf('--output-schema') + 1]!, 'utf8'))).toEqual(semanticOutputSchema(3, { delegateFileKinds: true }));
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

it('isolates retry output and requires a fresh response after a successful exit', async () => {
  const paths: string[] = [];
  let root = '';
  const extractor = new CodexCliSemanticExtractor(config, { async run(_command, args, cwd) {
    root = cwd;
    const path = args[args.indexOf('--output-last-message') + 1]!;
    paths.push(path);
    if (paths.length === 1) {
      await writeFile(path, JSON.stringify(output));
      throw new SemanticProviderError('exit', 'Transient failure', true);
    }
    // Attempt two exits successfully without returning a response.
  } }, async () => 'chatgpt');
  const error = await extractor.extract(source, context).catch(e => e);
  expect(semanticRejection(error)).toEqual({ subtype: 'invalid-envelope', validationStage: 'protocol' });
  expect(paths).toHaveLength(2);
  expect(new Set(paths).size).toBe(2);
  await expect(stat(root)).rejects.toMatchObject({ code: 'ENOENT' });
});

it('rejects undeclared generation fields without echoing keys or accepting provider provenance', () => {
  for (const [candidate, subtype] of [
    [{ ...output, PRIVATE: 'secret' }, 'schema-violation'],
    [{ assertions: [], oml: '' }, 'schema-violation'],
    [{ ...output, assertions: [{ ...assertion, PRIVATE: true }] }, 'invalid-assertion'],
    [{ ...output, assertions: [{ ...assertion, object: { ...assertion.object, codeSymbol: {} } }] }, 'invalid-assertion'],
    [{ ...output, diagnostics: [{ ...diagnostic, PRIVATE: true }] }, 'invalid-diagnostic'],
    [{ ...output, diagnostics: [{ ...diagnostic, citation: { ...citation, path: 'PRIVATE' } }] }, 'invalid-citation'],
    [{ ...output, assertions: [{ ...assertion, citation: { ...citation, PRIVATE: true } }] }, 'invalid-citation'],
  ] as const) {
    expect(schema(candidate)).toBe(false);
    const detail = rejection(() => assertGeneratedOutput(candidate, source));
    expect(detail?.subtype).toBe(subtype);
    expect(JSON.stringify(detail)).not.toContain('PRIVATE');
  }
  // A module has a separate envelope. Its citations are still checked.
  assertSemanticOutput({ assertions: [], oml: '', unresolvedMappings: ['pending'] }, source);
  expect(rejection(() => assertSemanticOutput({ ...output, diagnostics: [
    { ...diagnostic, citation: { ...citation, path: 'PRIVATE' } }] }, source)))
    .toMatchObject({ subtype: 'invalid-citation', diagnosticIndex: 0, field: 'citation' });
});

it('checks retained provenance against its producing source across stable renames, even with a valid digest', async () => {
  const extractor = new CodexCliSemanticExtractor(config, { async run(_command, args) {
    await writeFile(args[args.indexOf('--output-last-message') + 1]!, JSON.stringify(output));
  } }, async () => 'chatgpt');
  const store = Object.assign(new SemanticArtifactStore('.'), {
    async readEntry() { return undefined; }, async write() {},
  });
  const { artifact } = await new SemanticHydrator(config, store, extractor).hydrate(source, context);
  const reusable = (item: typeof artifact) => reusableArtifact({ ...item, outputDigest: semanticArtifactOutputDigest(item) },
    artifact.key, { ...source, path: 'docs/renamed.md' }, config, extractor.identity);
  expect(reusable(artifact)).toBe(true);
  expect(reusable({ ...artifact, diagnostics: artifact.diagnostics!.map(d => ({
    ...d, provenance: d.provenance.map(p => ({ ...p, path: 'docs/unrelated.md' })),
  })) })).toBe(false);
  expect(reusable({ ...artifact, facts: artifact.facts.map(f => ({
    ...f, subject: { ...f.subject, attributes: { injected: true } },
  })) })).toBe(false);
});

it('delegates only physical file kinds, preserving both sides, citations, labels and the wire response', () => {
  const delegated = new Ajv().compile(semanticOutputSchema(3, { delegateFileKinds: true }));
  for (const [id, kind] of [
    ['component:file:src/check.SPEC.MJS', 'Evidence'], ['component:file:tools/helper.test.ts', 'Evidence'],
    ['component:file:tests/helper.node.mjs', 'Component'], ['component:file:src/check.test.node.mjs', 'Component'],
    ['component:file:src/test.ts', 'Component'], ['document:docs/check.test.MD', 'Document'],
  ]) {
    const file = { id, kind: 'RepositoryFile', label: 'Public label' };
    const input = { ...output, assertions: [{ ...assertion, subject: file }, { ...assertion, object: file }] };
    const before = JSON.stringify(input);
    expect(delegated(input)).toBe(true);
    expect(schema(input)).toBe(false);
    const decoded = decodeGeneratedOutput(input, source);
    expect(schema(decoded)).toBe(true);
    expect(decoded.assertions).toEqual([{ ...assertion, subject: { ...file, kind } }, { ...assertion, object: { ...file, kind } }]);
    expect(JSON.stringify(input)).toBe(before);
    expect(rejection(() => assertSemanticOutput(input, source))).toMatchObject({ field: 'subject.kind' });
  }
});

it('rejects a misplaced marker, malformed paths, wrong explicit kinds and undeclared node fields', () => {
  const decode = (node: object) => rejection(() => decodeGeneratedOutput({ ...output, assertions: [
    { ...assertion, subject: { label: 'PRIVATE', kind: 'RepositoryFile', ...node } }] }, source));
  for (const id of ['evidence:plan', 'document:logical', 'component:file:', 'component:file:../a.ts',
    'component:file:/a.ts', 'component:file:src//a.ts', 'component:file:src/./a.ts', 'component:file:src/a.md',
    'component:file:C:/a.ts', 'component:file:src\\a.ts', 'component:file:a\nb.ts']) {
    expect(decode({ id })).toEqual({ subtype: 'invalid-repository-node', validationStage: 'repository',
      assertionIndex: 0, field: 'subject.id' });
  }
  expect(decode({ id: 'component:file:check.spec.ts', kind: 'Component' })).toMatchObject({
    field: 'subject.kind', expectedKind: 'Evidence', receivedKind: 'Component' });
  expect(decode({ id: 'document:docs/test.txt', kind: 'Evidence' })).toMatchObject({
    field: 'subject.kind', expectedKind: 'Document', receivedKind: 'Evidence' });
  expect(decode({ id: 'component:file:check.ts', attributes: {} })).toMatchObject({ subtype: 'invalid-assertion' });
  expect(decode({ id: 'component:file:check.ts', kind: 'PRIVATE' })).toEqual({
    subtype: 'invalid-assertion', validationStage: 'assertion', assertionIndex: 0, field: 'subject.kind' });
  const forged = invalidOutput('invalid-repository-node', 'PRIVATE', {
    field: 'subject.kind', expectedKind: 'Component', receivedKind: 'PRIVATE',
  } as never);
  expect(semanticRejection(forged)).toEqual({ subtype: 'invalid-repository-node', validationStage: 'repository', field: 'subject.kind' });
});
