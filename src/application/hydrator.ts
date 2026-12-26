import { reconstructSnapshot, type ReconstructionOptions } from './reconstruction.js';
import { coordinateMethods } from '../storage/coordination/managed-access.js';
import { cacheOperationPaths } from './cache-operation.js';
import { settleAll } from '../infrastructure/settle-all.js';
// Modified for standalone extraction; see docs/extraction-manifest.json.
import { scipSourcePatterns } from '../configuration/scip-project.js';
import { buildCodeInventory } from '../extraction/code-inventory.js';
import type {
  ExtractionContext,
  GraphSnapshot,
  GraphDiagnostic,
} from "@weftlet/core";
import { contractPatternRoots } from "../repository/glob.js";
import { repositoryFileExtractorIdentity, repositoryContractExtractorIdentity, scipSymbolExtractorIdentity } from '../extraction/static.js';
import { sha256, stableJson, stableJsonDigest } from "../infrastructure/util.js";
import { assembleDocumentCodeBindings } from './document-code-bindings.js';
import { documentCodeBindingIdentity } from '../extraction/document-code-bindings.js';
import { documentObligationIdentity } from '../extraction/document-obligations.js';
import { assembleDocumentObligations } from './document-obligations.js';
import { staticCallIdentity } from '../extraction/static-calls.js';
import { extractEvidence } from './extractor-results.js';
import { documentLinkerIdentity, linkSemanticDocuments } from "../extraction/document.js";
import { generationContract } from '../extraction/semantic-identity.js';
import { repositoryNodeIdentityVersion } from '../extraction/repository-nodes.js';
import { selectHydrationInputs, classifyHydratedFacts, documentSelectionIdentity } from './hydration-inputs.js';
import { runtimeEvidenceFacts } from "../extraction/runtime-evidence.js";
import { matchesRepositoryGlob } from "../repository/glob.js";
import { RdfEvidenceGraph } from "../graph/rdf.js";
import { extractRoutingDeclarations, routingExtractorIdentity } from '../extraction/routing.js';
import { SemanticProviderError } from '../extraction/semantic-process.js';
import { hydrateSemanticSources } from './semantic-run.js';
export type { HydrationProgressEvent } from './semantic-run.js';
import { graphAssemblyVersion, graphAssemblyIdentity, documentExtractionVersions } from './extraction-identity.js';
import { assertGraphIdentities } from '../graph/identity-preflight.js';
import { measureValidationPhase } from '../graph/validation-progress.js';
import { runCleanComparison } from './clean-comparison.js';
import type { HydrationOptions, HydrationResult, HydratorDependencies, RuntimeEvidenceRevision } from './hydration-contract.js';
export type * from './hydration-contract.js';

export class ContextGraphHydrator {
  constructor(private readonly dependencies: HydratorDependencies) {
    return coordinateMethods(this, [...cacheOperationPaths(dependencies.repository.root, dependencies.config),
      ...(dependencies.cleanComparison ? [dependencies.cleanComparison.storageRoot] : [])], ['hydrate', 'compareClean', 'reconstruct', 'collectRuntimeEvidence'], [],
      (method, args) => ({ signal: method === 'collectRuntimeEvidence' ? undefined : (args[0] as HydrationOptions).signal }));
  }

  async collectRuntimeEvidence(commitSha: string): Promise<RuntimeEvidenceRevision> {
    const { config, repository } = this.dependencies;
    const context: ExtractionContext = {
      repositoryRoot: repository.root,
      repositoryId: config.repositoryId,
      ref: commitSha,
      commitSha,
      snapshotId: commitSha,
      changedPaths: [],
      deletedPaths: [],
      renamedPaths: {},
    };
    const references = [...(await this.dependencies.runtimeEvidenceProvider.collect(context))]
      .filter((evidence) => evidence.accepted)
      .sort((left, right) => stableJson(left).localeCompare(stableJson(right)));
    return {
      commitSha,
      digest: stableJsonDigest(references),
      references,
    };
  }

  async hydrate(options: HydrationOptions): Promise<HydrationResult> {
    const checkpoint = () => {
      if (options.signal?.aborted) throw new SemanticProviderError('cancelled', 'Hydration cancelled');
    };
    checkpoint();
    options.onProgress?.({ phase: 'resolve-committed-sources' });
    const { config, repository, snapshotStore } = this.dependencies;
    const commitSha = await repository.resolveRef(options.ref);
    if (options.requireClean === true) await repository.requireExactCleanCommit(commitSha);
    if (config.documentTraversal && options.semanticSources !== undefined) {
      throw new Error('Traversal hydration does not accept a direct semanticSources override');
    }
    const selection = await selectHydrationInputs(repository, commitSha, config, options.semanticSources);
    const selectedSemanticSources = selection.documentSelection?.semanticPaths ?? options.semanticSources ?? config.semanticSources;
    const scopePaths = selection.documentSelection?.documentPaths ?? selectedSemanticSources;
    if (selection.documentSelection?.complete === false || selection.issues.some((issue) => issue.severity === 'error')) {
      throw new Error(config.documentTraversal
        ? 'Traversal hydration blocked: run hydrate --plan --json to review coverage, roles and budgets before retrying.'
        : selection.issues.map((issue) => issue.message).join('\n'));
    }
    const { sources } = selection;
    await this.dependencies.staticIndexer.checkReady?.();
    await this.dependencies.ontologyCompiler.checkReady?.();
    const prior = snapshotStore.readHeadManifest ? await snapshotStore.readHeadManifest(options.headName)
      : (await snapshotStore.readHead(options.headName))?.manifest;
    const baseSha =
      prior?.commitSha === commitSha
        ? prior.baseSha
        : (prior?.commitSha ?? (await repository.firstParent(commitSha)));
    const allRoots = [
      ...new Set([
        ...scopePaths,
        ...config.codeRoots,
        ...config.evidenceRoots,
        ...contractPatternRoots(config.contractPatterns),
        ...contractPatternRoots(scipSourcePatterns(config.scip.sourceProject)),
        ...(config.routingSources ?? []),
      ]),
    ];
    const delta = await repository.delta(baseSha, commitSha, allRoots);
    const forceRevision = options.forceSemantic
      ? `${commitSha}:${new Date().toISOString()}:${process.pid}`
      : undefined;
    const baseSuffix =
      options.snapshotSuffix ??
      (forceRevision ? `semantic-${sha256(forceRevision).slice(0, 12)}` : undefined);
    const runtimeRevision =
      options.runtimeEvidenceRevision ?? (await this.collectRuntimeEvidence(commitSha));
    if (runtimeRevision.commitSha !== commitSha) {
      throw new Error('Runtime evidence revision does not match the hydration commit');
    }
    const runtimeSuffix =
      config.runtimeEvidence.length > 0
        ? `runtime-${runtimeRevision.digest.slice(0, 12)}`
        : undefined;
    const configurationDigest = stableJsonDigest(config);
    const scopeDigest = stableJsonDigest(scopePaths).slice(0, 12);
    const contract = selectedSemanticSources.length ? generationContract(config.semantic.provider) : undefined;
    const effectiveSuffix = [`graph-v${graphAssemblyVersion}`, `links-${documentLinkerIdentity.version}`, `files-${repositoryFileExtractorIdentity.version}`,
      `contracts-${repositoryContractExtractorIdentity.version}`,
      `symbols-${scipSymbolExtractorIdentity.version}`,
      ...(config.routingSources?.length ? [`routes-${routingExtractorIdentity.version}`] : []),
      ...(selection.documentSelection ? [documentSelectionIdentity, selection.documentSelection.digest.slice(0, 16)] : []),
      contract, configurationDigest.slice(0, 16), scopeDigest, baseSuffix, runtimeSuffix].filter(Boolean).join('-');
    const snapshotId = effectiveSuffix ? `${commitSha}-${effectiveSuffix}` : commitSha;
    const context: ExtractionContext = {
      repositoryRoot: repository.root,
      repositoryId: config.repositoryId,
      ref: options.ref,
      commitSha,
      baseSha,
      snapshotId,
      changedPaths: delta.changedPaths,
      deletedPaths: delta.deletedPaths,
      renamedPaths: delta.renamedPaths,
      semanticPaths: selectedSemanticSources,
    };
    // Validate committed routing inputs before invoking any provider or indexer.
    const routing = await extractRoutingDeclarations(repository, context, config.routingSources ?? []);
    const obligations = await assembleDocumentObligations(repository, context, selection, config);
    const { hydrated, semanticExtracted, semanticReused } = await hydrateSemanticSources({
      sources, context, config: config.semantic, configurationDigest,
      hydrator: this.dependencies.semanticHydrator, forceRevision,
      signal: options.signal, onProgress: options.onProgress,
    });
    const artifacts = hydrated.map((result) => result.artifact);
    const diagnostics: GraphDiagnostic[] = hydrated.flatMap(({ source, artifact }) =>
      (artifact.diagnostics ?? []).map((item) => ({
        ...item,
        id: stableJsonDigest({ artifact: artifact.key, diagnostic: item.id, path: source.path }),
        provenance: item.provenance.map((span) => ({
          ...span,
          path: source.path,
          digest: source.digest,
          commitSha,
        })),
      })),
    );
    const semanticFacts = classifyHydratedFacts(hydrated.flatMap(({ source, artifact }) =>
      artifact.facts.map((fact) => ({
        ...fact,
        id: stableJsonDigest({ artifact: artifact.key, fact: fact.id, path: source.path }),
        provenance: {
          ...fact.provenance,
          path: source.path,
          digest: source.digest,
          commitSha,
        },
        snapshotId,
        authority: 'inferred' as const,
        extractionReview: 'unreviewed' as const,
        sourceAuthority: (config.approvedIntentSources?.some((pattern) =>
          matchesRepositoryGlob(source.path, pattern)) ? 'declared' : 'inferred') as 'declared' | 'inferred',
      })),
    ), selection.documentEvidence);
    checkpoint();
    options.onProgress?.({ phase: 'index-typescript' });
    const scip = await this.dependencies.staticIndexer.index(context);
    const codeInventory = buildCodeInventory(await repository.listEntriesAt(commitSha),
      await repository.listFilesAt(commitSha, config.codeRoots), config.codeRoots, config.scip.sourceProject, scip);
    const extracted = await extractEvidence(this.dependencies.extractorFactory(scip), context);
    const extractorFacts = extracted.facts;
    diagnostics.push(...extracted.diagnostics);
    const trackedPaths = await repository.listAllFilesAt(commitSha);
    const tracked = new Set(trackedPaths);
    for (const fact of semanticFacts) {
      for (const node of [fact.subject, fact.object]) {
        const path = /^(?:component:file:|document:)(.+)$/.exec(node.id)?.[1];
        if (path && !tracked.has(path)) diagnostics.push({
          id: stableJsonDigest({ fact: fact.id, missing: path }),
          kind: 'implementationGaps',
          reason: `Cited implementation path ${path} is absent from the committed repository.`,
          relatedNodeIds: [node.id], provenance: [fact.provenance], evidenceScope: 'snapshot-query',
        });
      }
    }
    const documents = linkSemanticDocuments(context, hydrated, trackedPaths,
      sources.filter((source) => config.approvedIntentSources?.some((pattern) =>
        matchesRepositoryGlob(source.path, pattern))).map((source) => source.path),
      { canonicalReferences: !config.documentTraversal });
    const bindings = await assembleDocumentCodeBindings(repository, context, selection, config, extractorFacts,
      [...semanticFacts, ...extractorFacts, ...routing.facts, ...obligations.facts]);
    diagnostics.push(...documents.diagnostics, ...bindings.diagnostics, ...obligations.diagnostics);
    diagnostics.push(...routing.diagnostics, ...(selection.documentEvidence?.diagnostics ?? []));
    checkpoint();
    const runtimeEvidence = runtimeRevision.references;
    const runtimeFacts = runtimeEvidenceFacts(context, runtimeEvidence);
    const structuralFacts = selection.documentEvidence?.facts.map(fact => ({ ...fact, snapshotId })) ?? [];
    const facts = [...semanticFacts, ...classifyHydratedFacts(documents.facts, selection.documentEvidence),
      ...structuralFacts, ...extractorFacts, ...bindings.facts, ...routing.facts, ...obligations.facts, ...runtimeFacts].sort(
      (left, right) => left.id.localeCompare(right.id),
    );
    const validationCounts: { factCount: number; nodeCount?: number } = { factCount: facts.length };
    await measureValidationPhase('validate-identities', validationCounts, options.onProgress, () => {
      const report = assertGraphIdentities(facts, {
        repositoryId: config.repositoryId, includeDetails: options.validationDetails,
      });
      validationCounts.nodeCount = report.nodeCount;
    });
    checkpoint();
    options.onProgress?.({ phase: 'compile-semantic-rdf' });
    const compiler = this.dependencies.ontologyCompiler;
    const rdfDigest = compiler.compileDigest ? await compiler.compileDigest(snapshotId, artifacts, context)
      : (await compiler.compile(snapshotId, artifacts, context)).digest;
    checkpoint();
    const invariants = (
      await settleAll(
        this.dependencies.invariantEvaluators.map(async (evaluator) =>
          evaluator.evaluate(snapshotId, facts),
        ),
      )
    ).flat();
    const failures = invariants.filter((invariant) => invariant.status === 'fail');
    if (failures.length > 0) {
      throw new Error(
        `Invariant validation failed: ${failures.map((failure) => failure.invariantId).join(', ')}`,
      );
    }
    const unresolved = [
      ...new Set([
        ...artifacts.flatMap((artifact) => artifact.unresolvedMappings),
        ...invariants
          .filter((invariant) => invariant.status === 'unknown')
          .map((invariant) => invariant.message),
      ]),
    ].sort();
    const logical = {
      repositoryId: config.repositoryId,
      commitSha,
      ontologyVersion: config.semantic.ontologyVersion,
      semanticArtifactKeys: artifacts.map((artifact) => artifact.key).sort(),
      scipIndexDigest: scip.digest,
      rdfDigest,
      facts: facts.map(({ snapshotId: _snapshotId, ...fact }) => fact),
      invariants,
      runtimeEvidence,
      unresolved,
      diagnostics,
      semanticSources: selectedSemanticSources,
      codeInventory,
      ...(selection.documentSelection ? { documentSelection: selection.documentSelection } : {}),
    };
    const contentDigest = stableJsonDigest(logical);
    const snapshot: GraphSnapshot = {
      manifest: {
        schemaVersion: 1,
        repositoryId: config.repositoryId,
        ref: options.ref,
        commitSha,
        baseSha,
        snapshotId,
        configurationDigest,
        scope: scopePaths,
        codeInventory,
        ...(selection.documentSelection ? { documentSelection: selection.documentSelection } : {}),
        ontologyVersion: config.semantic.ontologyVersion,
        extractorVersions: {
          assembly: graphAssemblyIdentity,
          ...documentExtractionVersions(config),
          [repositoryContractExtractorIdentity.id]: repositoryContractExtractorIdentity.version,
          [scipSymbolExtractorIdentity.id]: scipSymbolExtractorIdentity.version,
          [staticCallIdentity.id]: staticCallIdentity.version,
          'repository-node-identity': String(repositoryNodeIdentityVersion),
          [documentLinkerIdentity.id]: documentLinkerIdentity.version,
          [documentCodeBindingIdentity.id]: documentCodeBindingIdentity.version,
          [documentObligationIdentity.id]: documentObligationIdentity.version,
          ...(config.routingSources?.length ? { [routingExtractorIdentity.id]: routingExtractorIdentity.version } : {}),
          ...(contract ? { 'semantic-generation': contract } : {}),
          semantic: config.semantic.extractorVersion,
          scip: scip.version,
          ontology: config.ontology.toolVersion,
          ...Object.fromEntries(
            this.dependencies
              .extractorFactory(scip)
              .map((extractor) => [extractor.identity.id, extractor.identity.version]),
          ),
        },
        semanticModel: config.semantic.model,
        semanticPromptVersion: config.semantic.promptVersion,
        generatedAt: new Date().toISOString(),
        contentDigest,
        runtimeEvidenceDigest: runtimeRevision.digest,
        semanticArtifactKeys: artifacts.map((artifact) => artifact.key).sort(),
        scipIndexDigest: scip.digest,
        rdfDigest,
      },
      facts,
      invariants,
      runtimeEvidence,
      unresolved,
      diagnostics,
    };
    checkpoint();
    const graph = await measureValidationPhase('build-rdf-evidence', validationCounts, options.onProgress,
      () => new RdfEvidenceGraph(snapshot));
    const validation = await graph.validate({ onProgress: (event) =>
      options.onProgress?.({ ...event, nodeCount: validationCounts.nodeCount }) });
    if (!validation.conforms) {
      throw new Error(`Graph extraction failed SHACL validation: ${JSON.stringify(validation.issues)}`);
    }
    checkpoint();
    options.onProgress?.({ phase: 'publish-snapshot' });
    await snapshotStore.write(snapshot);
    await this.dependencies.staticIndexer.publishReference?.(snapshot.manifest);
    await snapshotStore.updateHead(options.headName, snapshotId);
    return { snapshot, semanticExtracted, semanticReused };
  }

  async reconstruct(options: ReconstructionOptions) {
    return reconstructSnapshot(this.dependencies, options, (dependencies, isolated) =>
      new ContextGraphHydrator(dependencies).hydrate(isolated));
  }

  async compareClean(options: Omit<HydrationOptions, 'snapshotSuffix'>): Promise<HydrationResult> {
    return runCleanComparison(this.dependencies, options, (dependencies, isolatedOptions) =>
      new ContextGraphHydrator(dependencies).hydrate(isolatedOptions));
  }
}
