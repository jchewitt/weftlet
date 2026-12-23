import { semanticPrompt } from './semantic-prompt.js';
// Modified for standalone extraction; see docs/extraction-manifest.json.
import { mkdtemp, readFile, rm, lstat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { prepareCodexAuthentication, readCodexLoginMode, type CodexLoginProbe, type SemanticCommandEnvironment } from './codex-auth.js';
export { semanticCommandEnvironment } from './codex-auth.js';
export type { SemanticCommandEnvironment } from './codex-auth.js';
import { resolveCodexInvocation } from './codex-command.js';
import { runSemanticProcess, SemanticProviderError, type SemanticRunOptions } from "./semantic-process.js";
export { SemanticProviderError } from "./semantic-process.js";
export type { SemanticRunOptions } from "./semantic-process.js";

import { kinds } from './semantic-kinds.js';
import { decodeGeneratedOutput, checkExtraction, predicates,
  type ExtractedAssertion, type SemanticOutput, type SemanticExtractionResult } from './semantic-validation.js';
export type { ExtractedAssertion, SemanticOutput, SemanticExtractionResult } from './semantic-validation.js';
export { assertSemanticOutput } from './semantic-validation.js';
import { checkSemanticBytes, invalidOutput, semanticOutputBytes } from './semantic-rejection.js';
import type {
  ExtractionContext,
  GraphFact,
  GraphNodeKind,
  SemanticArtifact,
  SemanticSource,
  GraphDiagnostic,
} from "@weftlet/core";
import type { ContextGraphConfig } from "../configuration/config.js";
import type { SemanticArtifactStore } from "../storage/storage.js";
import { sha256, stableJson } from "../infrastructure/util.js";
import { canonicalizeRepositoryDocumentNode } from './repository-nodes.js';
import { semanticArtifactKey, semanticArtifactOutputDigest, semanticProviderIdentity } from './semantic-identity.js';
import { inspectSemanticCache } from './semantic-cache.js';
import { SemanticPolicyError, type SemanticHydrationPhase } from './semantic-diagnostics.js';
import {
  numberedSemanticSource,
  semanticCitationSchema,
} from "./semantic-citations.js";

function canonicalizeRepositoryDocuments(output: SemanticOutput): SemanticOutput {
  const ids = new Map<string, string>();
  const assertions = output.assertions.map((assertion) => {
    const subject = canonicalizeRepositoryDocumentNode(assertion.subject);
    const object = canonicalizeRepositoryDocumentNode(assertion.object);
    ids.set(assertion.subject.id, subject.id);
    ids.set(assertion.object.id, object.id);
    return { ...assertion, subject, object };
  });
  return { ...output, assertions, diagnostics: output.diagnostics?.map((diagnostic) => ({
    ...diagnostic,
    relatedNodeIds: diagnostic.relatedNodeIds.map((id) => ids.get(id) ?? id),
  })) };
}

function omlEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n');
}

function renderOml(key: string, assertions: readonly ExtractedAssertion[]): string {
  const typeByKind: Record<Exclude<GraphNodeKind, 'CodeSymbol'>, string> = {
    Project: 'cg:Project',
    Document: 'cg:OwnerDocument',
    Capability: 'cg:ProductCapability',
    Workflow: 'cg:Workflow',
    Component: 'cg:RuntimeComponent',
    Contract: 'cg:APIContract',
    Evidence: 'cg:ValidationArtifact',
    Invariant: 'cg:ArchitectureInvariant',
    Snapshot: 'cg:Project',
    Provider: 'cg:Provider',
    PersistenceModel: 'cg:PersistenceModel',
    Scope: 'cg:Scope',
  };
  const relationByPredicate: Record<ExtractedAssertion['predicate'], string> = {
    realizes: 'cg:realizes',
    implementedBy: 'cg:implementedBy',
    consumes: 'cg:consumes',
    emits: 'cg:emits',
    persistsTo: 'cg:persistsTo',
    governedBy: 'cg:governedBy',
    definedBy: 'cg:definedBy',
    verifiedBy: 'cg:verifiedBy',
    operationallyOwnedBy: 'cg:operationallyOwnedBy',
    decisionAuthority: 'cg:hasDecisionAuthority',
    routesThrough: 'cg:routesThrough',
    authorizedBy: 'cg:authorizedBy',
    sourcedFrom: 'cg:sourcedFrom',
    references: 'cg:references',
    contains: 'cg:contains',
  };
  const nodes = new Map<string, ExtractedAssertion['subject']>();
  for (const assertion of assertions) {
    nodes.set(assertion.subject.id, assertion.subject);
    nodes.set(assertion.object.id, assertion.object);
  }
  const localNames = new Map(
    [...nodes.keys()].sort().map((id) => [id, `n_${sha256(id).slice(0, 16)}`]),
  );
  const relations = new Map<string, string[]>();
  for (const assertion of assertions) {
    const subject = localNames.get(assertion.subject.id) as string;
    const object = localNames.get(assertion.object.id) as string;
    const current = relations.get(subject) ?? [];
    current.push(`    ${relationByPredicate[assertion.predicate]} ${object}`);
    relations.set(subject, current);
  }
  const instances = [...nodes.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([id, node]) => {
      if (node.kind === 'CodeSymbol') throw new Error('Code symbols require deterministic code extraction');
      const local = localNames.get(id) as string;
      const properties = [
        `    cg:hasIdentifier "${omlEscape(node.id)}"`,
        ...(relations.get(local) ?? []),
      ];
      return `  instance ${local} : ${typeByKind[node.kind]} [\n${properties.join('\n')}\n  ]`;
    });
  return [
    `description <https://context-graph.dev/generated/${key}#> as generated {`,
    '  uses <https://context-graph.dev/core#> as cg',
    '',
    ...instances.flatMap((instance) => [instance, '']),
    '}',
  ].join('\n');
}

export interface SemanticExtractor {
  readonly identity: string;
  extract(source: SemanticSource, context: ExtractionContext, options?: SemanticRunOptions): Promise<SemanticExtractionResult>;
}

export interface SemanticCommandRunner {
  run(
    command: string,
    args: readonly string[],
    cwd: string,
    prompt: string,
    environment: SemanticCommandEnvironment,
    options?: SemanticRunOptions,
  ): Promise<void>;
}

const spawnSemanticCommand: SemanticCommandRunner = {
  async run(command, args, cwd, prompt, environment, options) {
    const started = performance.now();
    const timeoutMs = options?.timeoutMs ?? 120_000;
    const invocation = await resolveCodexInvocation(command, environment, process.platform, options);
    const remaining = Math.ceil(timeoutMs - (performance.now() - started));
    if (remaining <= 0) throw new SemanticProviderError('timeout', 'Semantic extraction timeout');
    return runSemanticProcess(invocation.command, [...invocation.prefixArgs, ...args], cwd, prompt, environment,
      { ...options, timeoutMs: remaining });
  },
};

export function semanticOutputSchema(lineCount: number, options: { delegateFileKinds?: boolean } = {}): object {
  const node = {
    type: 'object',
    additionalProperties: false,
    required: ['id', 'kind', 'label'],
    properties: {
      id: { type: 'string', minLength: 1 },
      kind: { type: 'string', enum: options.delegateFileKinds ? [...kinds, 'RepositoryFile'] : kinds },
      label: { type: 'string', minLength: 1 },
    },
  };
  return {
    type: 'object',
    additionalProperties: false,
    required: ['assertions', 'oml', 'diagnostics'],
    properties: {
      assertions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['subject', 'predicate', 'object', 'citation', 'confidence'],
          properties: {
            subject: node,
            predicate: { type: 'string', enum: predicates },
            object: node,
            citation: semanticCitationSchema(lineCount),
            confidence: { type: 'number', minimum: 0, maximum: 1 },
          },
        },
      },
      oml: { type: 'string' },
      diagnostics: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['kind', 'reason', 'citation', 'relatedNodeIds'],
          properties: {
            kind: {
              type: 'string',
              enum: ['missingIntent', 'ambiguousIntent', 'implementationGaps'],
            },
            reason: { type: 'string', minLength: 1, maxLength: 1000 },
            citation: semanticCitationSchema(lineCount),
            relatedNodeIds: { type: 'array', items: { type: 'string', minLength: 1 } },
          },
        },
      },
    },
  };
}

export class CodexCliSemanticExtractor implements SemanticExtractor {
  readonly identity: string;

  constructor(
    private readonly config: ContextGraphConfig['semantic'],
    private readonly runner: SemanticCommandRunner = spawnSemanticCommand,
    private readonly loginProbe: CodexLoginProbe = readCodexLoginMode,
  ) {
    this.identity = semanticProviderIdentity(config);
  }

  async extract(
    source: SemanticSource,
    context: ExtractionContext,
    options: SemanticRunOptions = {},
  ): Promise<SemanticExtractionResult> {
    options.signal?.throwIfAborted();
    checkSemanticBytes('source', Buffer.byteLength(source.content), this.config.maxSourceBytes ?? 65_536);
    const command = 'codex';
    const environment = await prepareCodexAuthentication(this.config.auth, process.env, command, options, this.loginProbe);
    const runRoot = await mkdtemp(join(tmpdir(), 'context-graph-codex-'));
    try {
      const schemaPath = join(runRoot, 'schema.json');
      const sourcePath = join(runRoot, 'source.md');
      const lineCount = source.content.split('\n').length;
      const numberedSource = numberedSemanticSource(source.content);
      await writeFile(schemaPath, `${JSON.stringify(semanticOutputSchema(lineCount, { delegateFileKinds: true }), null, 2)}\n`, 'utf8');
      await writeFile(sourcePath, numberedSource, 'utf8');
      const prompt = semanticPrompt(source, context);
      const args = [
        'exec',
        '--ephemeral',
        '--ignore-user-config',
        '--ignore-rules',
        '--skip-git-repo-check',
        '--disable',
        'shell_tool',
        '--cd',
        runRoot,
        '--sandbox',
        'read-only',
        '--model',
        this.config.model,
        '-c',
        `model_reasoning_effort="${this.config.reasoningEffort}"`,
        '--output-schema',
        schemaPath,
      ];
      const retries = this.config.retries ?? 0;
      for (let attempt = 0; ; attempt++) {
        // A transient exit may still leave a complete-looking response on disk.
        const outputPath = join(runRoot, `output-${attempt}.json`);
        try {
          await this.runner.run(command, [...args, '--output-last-message', outputPath, '-'], runRoot, prompt, environment,
            { ...options, timeoutMs: options.timeoutMs ?? this.config.timeoutMs ?? 120_000 });
        } catch (error) {
          if (!(error instanceof SemanticProviderError) || !error.retryable || attempt >= retries || options.signal?.aborted) throw error;
          continue;
        }
        return await readCodexOutput(outputPath, source);
      }
    } finally {
      await rm(runRoot, { recursive: true, force: true });
    }
  }
}

async function readCodexOutput(path: string, source: SemanticSource): Promise<SemanticExtractionResult> {
  const file = await lstat(path).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (!file?.isFile()) throw invalidOutput('invalid-envelope', 'Missing regular semantic output file');
  checkSemanticBytes('output', file.size, semanticOutputBytes);
  const rawModelOutput = await readFile(path, 'utf8');
  let parsed: unknown;
  try { parsed = JSON.parse(rawModelOutput); }
  catch { throw invalidOutput('malformed-json', 'Semantic output is not valid JSON'); }
  return { parsed: decodeGeneratedOutput(parsed, source), rawModelOutput };
}

export class SemanticHydrator {
  constructor(
    private readonly config: ContextGraphConfig['semantic'],
    private readonly store: SemanticArtifactStore,
    private readonly extractor: SemanticExtractor,
    private readonly cacheOnly = false,
  ) {}

  /** Revalidate reusable artifacts, without provider calls or legacy-store promotion. */
  forCleanComparison(): SemanticHydrator {
    return new SemanticHydrator(this.config, this.store, this.extractor, true);
  }

  async hydrate(
    source: SemanticSource,
    context: ExtractionContext,
    forceRevision?: string,
    options: SemanticRunOptions & { readonly onPhase?: (phase: SemanticHydrationPhase) => void } = {},
  ): Promise<{ artifact: SemanticArtifact; reused: boolean }> {
    const checkpoint = () => {
      if (options.signal?.aborted) throw new SemanticProviderError('cancelled', 'Semantic extraction cancelled');
    };
    checkpoint();
    options.onPhase?.('semantic-cache-read');
    const key = semanticArtifactKey(this.config, source, this.extractor.identity, forceRevision);
    const cached = await inspectSemanticCache(this.store, this.config, source, this.extractor.identity, forceRevision);
    if (cached.status === 'hit') {
      // Planning remains read-only. Execution can copy an inspected legacy hit
      // atomically without rewriting its original artifact or extraction identity.
      checkpoint();
      if (cached.origin === 'legacy' && !this.cacheOnly) options.onPhase?.('semantic-cache-write');
      const artifact = cached.origin === 'legacy' && !this.cacheOnly
        ? await this.promoteLegacy(source, cached.artifact!, forceRevision) : cached.artifact!;
      return { artifact, reused: true };
    }
    if (cached.status !== 'miss') throw new Error(cached.reason);
    if (this.cacheOnly) throw new Error('Clean comparison requires a validated compatible semantic artifact. Preview and explicitly hydrate missing evidence before comparing; no model call was made.');

    checkpoint();
    options.onPhase?.('semantic-extract');
    // Phase observation belongs to hydration, not the provider extension contract.
    const extraction = await this.extractor.extract(source, context,
      { signal: options.signal, timeoutMs: options.timeoutMs });
    checkpoint();
    options.onPhase?.('semantic-validate');
    checkExtraction(extraction, source);
    const output = canonicalizeRepositoryDocuments(extraction.parsed);
    const lineCount = source.content.split('\n').length;
    const facts: Omit<GraphFact, 'snapshotId'>[] = output.assertions.map((assertion) => {
      if (assertion.confidence < this.config.minimumConfidence) {
        throw new SemanticPolicyError('low-confidence', `Low-confidence semantic assertion for ${source.path}`);
      }
      const provenance = {
        path: source.path,
        startLine: assertion.citation.startLine,
        endLine: assertion.citation.endLine,
        digest: source.digest,
        commitSha: context.commitSha,
      };
      return {
        id: sha256(stableJson({ ...assertion, provenance })),
        subject: assertion.subject,
        predicate: assertion.predicate,
        object: assertion.object,
        provenance,
        extractor: { id: this.extractor.identity, version: this.config.extractorVersion },
        confidence: assertion.confidence,
      };
    });
    const nodeIds = new Set(facts.flatMap((fact) => [fact.subject.id, fact.object.id]));
    const diagnostics: GraphDiagnostic[] = (output.diagnostics ?? []).map((item, index) => {
      const relatedNodeIndex = item.relatedNodeIds.findIndex(id => !nodeIds.has(id));
      if (relatedNodeIndex !== -1) throw invalidOutput('invalid-diagnostic', 'Invalid semantic diagnostic reference',
        { diagnosticIndex: index, field: 'relatedNodeIds', relatedNodeIndex });
      const provenance = [
        {
          path: source.path,
          startLine: item.citation.startLine,
          endLine: item.citation.endLine,
          digest: source.digest,
          commitSha: context.commitSha,
        },
      ];
      return {
        id: sha256(stableJson({ ...item, provenance })),
        kind: item.kind,
        reason: item.reason,
        relatedNodeIds: item.relatedNodeIds,
        provenance,
        evidenceScope: 'source',
      };
    });
    const unresolvedMappings = output.unresolvedMappings ?? [];
    if (this.config.failOnUnresolved && (unresolvedMappings.length > 0 || diagnostics.length > 0)) {
      throw new SemanticPolicyError('unresolved',
        `Unresolved semantic mappings for ${source.path}: ${[...unresolvedMappings, ...diagnostics.map((item) => item.reason)].join('; ')}`,
      );
    }
    const compiledOml = renderOml(key, output.assertions);
    const outputDigest = semanticArtifactOutputDigest({ facts, diagnostics, oml: compiledOml, rawModelOutput: extraction.rawModelOutput });
    const artifact: SemanticArtifact = {
      key,
      stableSemanticId: source.stableSemanticId,
      source: {
        path: source.path,
        startLine: 1,
        endLine: lineCount,
        digest: source.digest,
        commitSha: context.commitSha,
      },
      sourceDigest: source.digest,
      promptVersion: this.config.promptVersion,
      extractorVersion: this.config.extractorVersion,
      modelIdentity: this.extractor.identity,
      adapterVersion: this.config.adapterVersion,
      ontologyVersion: this.config.ontologyVersion,
      facts,
      oml: compiledOml,
      unresolvedMappings,
      diagnostics,
      rawModelOutput: extraction.rawModelOutput,
      outputDigest,
    };
    checkpoint();
    options.onPhase?.('semantic-cache-write');
    await this.store.write(artifact);
    return { artifact, reused: false };
  }

  private async promoteLegacy(source: SemanticSource, artifact: SemanticArtifact,
    forceRevision?: string): Promise<SemanticArtifact> {
    await this.store.write(artifact);
    // A concurrent winner must satisfy the full contract, not merely expose the
    // same outputDigest field. Never publish using an invalid retained artifact.
    const retained = await inspectSemanticCache(this.store, this.config, source, this.extractor.identity, forceRevision);
    if (retained.status !== 'hit') throw new Error(retained.reason);
    if (retained.origin !== 'primary' || retained.artifact!.outputDigest !== artifact.outputDigest) {
      throw new Error('Concurrent semantic artifact changed during legacy promotion; inspect cache integrity before retrying.');
    }
    return retained.artifact!;
  }
}
