# @weftlet/toolkit

## 0.19.0

### Minor Changes

- 262cde0: Survey cache references and space, schedule owner-confirmed scope retirement after a grace period, and quarantine abandoned comparison workspaces under exclusive review. Rebuild a historical graph from a matching receipt and cached evidence without model calls. Preview and apply dataset-wide Fuseki history policies separately from offline compaction. Existing installations keep their current retention settings.

### Patch Changes

- 80e4c28: Recover an expired hosted reader lease once per read by reopening the identical verified generation. Monitor the startup reader through authenticated `GET /readyz` and compare independent saved assertions with `weftlet hosted check`. Reports distinguish lease, transport and evidence mismatches.
- @weftlet/core@0.19.0

## 0.18.2

### Patch Changes

- 208ef80: Let built-in semantic providers delegate physical file classification to Weftlet. Explicit mismatches still fail and report the expected and received kinds without revealing paths. The new Codex, Claude Code and OpenCode generation contracts require a one-time refresh of selected semantic documents. Review `hydrate --plan --json` before approving model use. Existing snapshots remain readable.
- @weftlet/core@0.18.2

## 0.18.1

### Patch Changes

- 18545b3: Report the first semantic output rejection with a safe subtype, validation stage and relevant indexes, field or size limits in `hydrate --json --quiet` and human diagnostics. Invalid citations now consistently report an extraction gap. Valid artifacts remain reusable, and rejected output never triggers an automatic retry. Each Codex retry must produce its own response. Built-in adapters now require the declared fields, including an empty diagnostics array when appropriate. Unexpected node or citation fields and inconsistent cached provenance block use of the affected evidence.
- @weftlet/core@0.18.1

## 0.18.0

### Minor Changes

- 0bfa3d6: Serve multiple retained Fuseki snapshots from one Weftlet API. Enable `hosted serve --history-readers <1..8>` only for clients authorized to read all retained publications in the configured repository and scope. MCP and JavaScript clients keep their existing snapshot pins. Open a selected graph with the viewer’s `#snapshot=<encoded-id>` link. The default remains a single snapshot. Existing published graphs require no migration.

### Patch Changes

- @weftlet/core@0.18.0

## 0.17.2

### Patch Changes

- c013b4e: Fix CLI and MCP startup on fresh npm installs by updating the Comunica SPARQL engine to match its query actors. Weftlet now loads that engine only for local SELECT queries. Existing snapshots and configuration remain compatible.
- @weftlet/core@0.17.2

## 0.17.1

### Patch Changes

- 3353710: Report the first failed Fuseki staging phase and its checkpoint counts. If releasing the writer lease also fails, preserve both errors in order so operators can identify the original failure.
- 688730d: Reduce TDB2 allocation during hosted publication by committing bounded groups of existing assertion checkpoints together. Interrupted imports can reuse checkpoints written by earlier toolkit versions.
  
  Large generation metadata strings now use shorter SPARQL tokens in the same guarded transaction. Publication keeps the original stored RDF literals, digests and request timeout.
- @weftlet/core@0.17.1

## 0.17.0

### Minor Changes

- 6694380: Serve a verified CI snapshot bundle from a standalone Node installation with `weftlet viewer serve --bundle`. Browse it over SSH or configure a dedicated HTTPS reverse proxy and read credential for the viewer and JavaScript clients.
- 4d89345: Publish a verified snapshot export to a private, colocated Fuseki/TDB2 dataset with `weftlet hosted publish`. Bind the update to a repository, scope and expected head revision, reserve disk headroom and resume checkpointed batches after interruption. Use `weftlet hosted status` to inspect the current publication.
- 32583ac: Serve a private Fuseki generation with `weftlet hosted serve`. The viewer and MCP share one pinned generation for catalog search, bounded traversal, impact and cited facts. Deploy with Node or the optional Docker Compose example.
- f09e05e: Connect an agent to a self-hosted saved snapshot with `weftlet-mcp --graph-url`. Query impact, catalog, facts, neighborhoods and paths over the shared read service using the same snapshot as the browser.
- e856d12: Query a pinned saved snapshot from JavaScript or TypeScript with the lightweight `@weftlet/toolkit/client` entry point. The local explorer uses the same versioned HTTP endpoint for catalog, fact, neighborhood and bounded path reads.

### Patch Changes

- @weftlet/core@0.17.0

## 0.16.0

### Minor Changes

- 1bf7beb: Follow saved rules to their implementing methods, callers and citations in the local explorer and focused portable reports. Search by a partial name or source path, filter relationships by direction and return to a previous scope by its name.

### Patch Changes

- @weftlet/core@0.16.0

## 0.15.0

### Minor Changes

- 499b963: Add the public ImpactHandoff record and optional ContextPack.exploration.handoffs and selectedHandoffCount fields. Surface cited downstream implementations in impact.scan when an anchored product workflow routes to another area or hands off an exact contract or persistence model to a consumer. CLI and MCP return matching saved fact IDs, traversal directions and a ready-to-use graph.neighbors query. The first page shares its existing fact budget with the path evidence. Restart impact continuations after upgrading.

### Patch Changes

- Updated dependencies [499b963]
  - @weftlet/core@0.15.0

## 0.14.0

### Minor Changes

- 48f79ac: Show which profiles have snapshots or SCIP indexes outside the retention policy and how many logical bytes they account for. Review the largest profiles in the CLI or use the complete JSON list to preview enrollment with a copy of your policy.

### Patch Changes

- @weftlet/core@0.14.0

## 0.13.0

### Minor Changes

- 78b61e8: Reclaim verified shared index references after their graphs retire and release each shared blob after its last protected generation. Opted-in scheduled retention includes this check. Operators can also prepare and apply a reviewed shared retirement separately.
  
  Concurrent Windows snapshot writers retry transient NTFS sharing errors while acquiring the head lock.
- 8d7f08c: Choose the user-wide cache location with WEFTLET_USER_CACHE_ROOT. Preview and create a private archive, restore verified graph and artifact bytes, then check a quiescent cutover before restarting clients on the new volume.
- ac4748c: Move verified legacy SCIP indexes into shared storage with `cache retention prepare-index-migration` and `apply-index-migration`. Each generation keeps its graph and gains a verified reference before its legacy index is removed. Recovery checks the replacement for an interrupted unlink.
- ec1ee6f: Measure how many logical bytes existing SCIP indexes could save through sharing. Run `weftlet cache retention preview-index-sharing --root <managed-cache> --policy <file> --json` to see verified generation pairs, net savings by digest, and excluded files while preserving all stored evidence.
- 765dbdf: Opt in to sharing identical TypeScript index bytes across new snapshot generations in a coordinated cache with `WEFTLET_SCIP_STORAGE=shared-v1`. Read an exact generation's index from either layout using the verified `withSavedScipIndex` callback.

### Patch Changes

- ffc27fc: Release operation-owned compiler scratch during hydration on both backends. Standalone ontology compilation exports the RDF files into a new directory. Managed caches can reclaim verified abandoned compiler workspaces under exclusive maintenance.
- @weftlet/core@0.13.0

## 0.12.0

### Minor Changes

- ced94e1: Declare shared owners and explicit completion at an exact snapshot in a retention policy. Preview remaining owners, retained heads, pins and snapshot bytes. After the last owner finishes, a reviewed apply can retire the bookmark and return a compact receipt while preserving other references.

### Patch Changes

- fae1e7d: Recognize historical compiler workspaces during coordinated Windows NTFS cache preparation by matching the exact saved snapshot in its profile. Prepared reports explain unresolved lock ownership, active handles and inconclusive probes. The four supported Gradle scratch locks stay on disk.
- @weftlet/core@0.12.0

## 0.11.1

### Patch Changes

- a07a9b9: On local Windows NTFS caches, coordinated retention can verify that the four known Gradle 8.10.2 lock files in an openCAESAR workspace can be opened exclusively. The planner keeps those files and can prepare removal of unrelated eligible history. Busy, unrecognized and unverifiable locks continue to block. Generate a fresh prepared plan after upgrading.
- @weftlet/core@0.11.1

## 0.11.0

### Minor Changes

- 20d5953: Track the current and previous distinct published snapshot together in one atomic head record. Repeating publication of the same snapshot preserves its rollback reference and head bytes. Legacy heads remain readable; inventory and retention reviews account for both generations, with additional manual rollback declarations and pins retained. Scoped library consumers can inspect `readHeadState` through `withSnapshotAccess`. Upgrade all writers before relying on current and previous head protection.
- aa958ed: Set `WEFTLET_SNAPSHOT_FORMAT=brotli-v1` on a writer to store new snapshots in compressed blocks. Readers open mixed JSON and compact caches. Snapshot delivery exports the original JSON bytes, and retention counts the physical file size. Upgrade every reader before enabling compact writes.
- b122d25: Configure a root-wide history-retention target, repository overrides or indefinite retention in the standalone retention policy. Coordinated preparation selects only eligible older history, including existing oversized caches, and reports protected overages without limiting necessary graphs. Empty application now returns a journal-free no-op. Cleanup remains an explicitly reviewed prepare/apply operation; regenerate older prepared plans.
- d7f1a61: Add explicit `cache retention prepare` and `apply --expect-plan` for upgraded managed cache roots. Preparation and apply use exclusive coordination and the same head/pin rules; apply refuses stale policies/evidence, retires approved heads before dependent snapshots, and syncs per-file removal intents and outcomes. Current, previous and pinned snapshots stay protected. Existing policies retain SCIP indexes. After a partial failure, use the explicit recovery workflow for pending journals or interrupted owners.
- a744095: Add explicit offline cache recovery planning and application for supported interrupted coordination owners and removal journals. Recovery preserves evidence and original control records, requires quiescence and an exact reviewed plan, and never resumes a deletion. The guide covers interrupted recovery, conservative refusal cases and fresh retention planning afterward.
- d71e845: Add opt-in managed-cache coordination across hydration, saved queries, independent comparisons, transfers and viewer operations. Activate a dedicated cache root after quiescing older clients with `cache coordination enable --root <directory> --acknowledge-quiescence`; unmarked caches retain existing behavior. Custom integrations can declare complete operation roots through `withManagedCacheAccess` and consume snapshot files through `withSnapshotAccess`. Started extractor, invariant and guarded storage work finishes before protection is released, including on failure. Retention requires separate operator authorization.
- 8465e3a: Run recurring snapshot cleanup with `cache retention maintain`, bound to a reviewed managed-root ID and history-policy digest. Each invocation recomputes eligible history under exclusive coordination while preserving current/previous/pinned evidence and reporting protected overages. One-time head retirement stays in reviewed prepare/apply; scheduling is external and no automatic install/hydration cleanup is enabled.
- cb9499d: Set `retireCompanionIndexes: true` in a reviewed retention policy to reclaim a verified SCIP file with its superseded snapshot. The plan includes both files and their byte counts. Existing policies keep their index files. Regenerate prepared plans after upgrading, and review the new policy digest before enabling this option for recurring maintenance.

### Patch Changes

- ec6af00: Add an internal, cross-process cache coordination foundation and operation-scoped
  snapshot access, with interrupted-owner and immutable-byte regressions. Retention
  inspection recognizes its activity markers. Production lifecycle adoption,
  coordinated removal and retention-policy application remain separate work; this change does
  not enable pruning or alter existing application access.
- @weftlet/core@0.11.0

## 0.10.0

### Minor Changes

- d641397: Add opt-in assisted project setup using the configured Codex, Claude or OpenCode CLI. Preview selected inputs, request a bounded typed proposal, review source/skill/MCP/CI changes, and apply the saved plan without another model call. Existing workflow jobs and private client settings are preserved; source-authority changes require explicit acceptance.
- 145fd85: Install the packaged development skill during init, with client selection and an opt-out. Add `weftlet setup` preview/apply for existing projects, versioned managed-copy updates and preservation of customized skills. Support bulk governing-source patterns during initialization. MCP registration remains a separate setup step.
- 9231050: Add independent Claude Code and OpenCode CLI extraction and mapping proposals with explicit account or API-key authentication, provider-aware initialization and diagnostics, bounded structured output and isolated cache identity. Neither adapter requires Codex. OpenCode initially supports explicitly selected API credentials on its tested 1.19.5 CLI contract; subscription/OAuth login is separate. Live backend authentication and semantic quality validation remain pending. Project onboarding is described in the accompanying setup changes.
- f95e6dd: Add `setup ci` to preview and install managed GitHub workflows without replacing existing CI. Support npm/pnpm, nested workspace packages, selected test/build scripts and architecture policies, plus opt-in trusted Codex/Claude/OpenCode generation using explicit hosted API or self-hosted authentication. Setup preserves custom workflows and performs no model call or workflow dispatch.
- 0ce0517: Add preview/apply MCP registration for project Codex, Claude Code and OpenCode 1.x configurations. Preserve unrelated settings and customized entries, support portable or absolute launchers, and verify fresh stdio startup, tools and optional saved-snapshot access without model calls. Report the installed toolkit version in MCP initialization.
- b44556a: Add explicit snapshot export/import with trusted manifest checksums, streamed payload verification, canonical persisted-graph hashes and strict graph validation. Preserve immutable bytes, source authority and historical/configuration status. Semantic cache transfer is opt-in and adoption checks committed sources and extraction identity. Head activation uses an explicit compare-and-swap expectation; transfer never loads project adapters or starts extraction.

### Patch Changes

- 1df6d1b: Add `cache retention init`, `plan`, and `check` for declared active scopes, previous generations, historical pins and exact-target head retirement. Review reports preserve existing evidence, explain candidate dependencies and recovery limits, and detect stale or edited decision inputs. Removal and coordinated GC remain a separate milestone.
- 9231050: Make release history visible and include changelogs in both package archives. Add a guided project walkthrough, a public Document Search tutorial, manual Codex/Claude/OpenCode skill and MCP setup, and copyable credential-free/trusted-generation CI examples. Distinguish released features, candidate providers, saved graph conformance and final-commit evidence checks.
  
  Clarify current prose/code/test/runtime inputs, flexible repository document locations, intent-document authoring and the distinction between existing repository extensions and planned external source connectors.
  
  Document evidence-authority decision scenarios, viewer inspection and source/config remediation. Update the packaged agent skill to distinguish governing sources from contextual proposals and to report relevant unresolved decisions without implying automatic approval or logging.
- f778da1: Make automatic skill/MCP/CI setup and verified snapshot delivery the main tutorial path. Add a complete packaged no-model demo qualification through a test change, exact-commit refresh, repeat and independent receiving checkout. Keep live provider/client qualification separate. Explicitly scope the public demo's ambient TypeScript types so unrelated tooling declarations do not break its type check.
- a4553c2: Add read-only `cache usage` inventory and streamed `cache profile` measurements, including logical/available allocated bytes, head and lease references, explicit integrity/limit states, and bounded full-payload repetition accounting. Inspection requires no provider or hydration and preserves saved evidence. Retention and budget enforcement remain separate work.
- dc6231f: Build clean comparisons in isolated temporary snapshot/index/compiler storage and retain compact verification receipts. Reuse validated semantic artifacts without model calls, preserve normal heads during failures and concurrent publication, and expose receipt details through `clean-compare --json`.
- Updated dependencies [9231050]
  - @weftlet/core@0.10.0

## 0.9.0

### Minor Changes

- 8e2fe45: Enforce canonical physical-file identities at semantic validation, cache reuse and
  document-linker ingress. Reject mismatched file kinds without rewriting assertions;
  clarify that verifiedBy does not override physical-file kind. Version semantic
  artifact acceptance and snapshot assembly while preserving historical stored bytes.
  Use the no-model hydration plan before generating under the new artifact contract.

### Patch Changes

- Updated dependencies [8e2fe45]
  - @weftlet/core@0.9.0

## 0.8.1

### Patch Changes

- 786044f: Count intent-source contracts and mappings independently of display categories. Prioritize up to four exact-owner assertions within the existing impact budget, ahead of generated document links, and report remaining owner evidence without changing its authority. Normalize owner citation path separators; preserve all saved facts and the relative order of other results. Restart impact and catalog pagination after upgrading. No extraction refresh is required.
- Updated dependencies [786044f]
  - @weftlet/core@0.8.1

## 0.8.0

### Minor Changes

- b43750e: Add snapshot-wide intent/evidence discovery and exact assertion detail queries through CLI and MCP. Share a revision-aware, read-only index across discovery, neighborhoods and paths while preserving saved evidence and authority. Existing neighborhood/path pagination must restart after upgrading; shortest-first path behavior and retrieval budgets are unchanged.
- ab4869a: Add a bundled Cytoscape evidence explorer and loopback-only read service over pinned snapshots. Start from product intent, follow exact relationships into code and back, inspect grouped citations, filter and paginate, and restore layouts while backtracking. Saved queries do not initialize adapters or providers. Retain the legacy impact-page export contract.
- abaab48: Add focused portable explorer bundles with complete selected neighborhoods, explicit frontier boundaries, bounded hashed data shards, integrity checks and local-query equivalence. Export through `viewer export`; the same bundled app runs on static HTTPS/localhost hosting without an API. Keep full-snapshot path search in the local explorer. Expose pure vocabulary/file identity helpers at `@weftlet/core/browser`.

### Patch Changes

- Updated dependencies [b43750e]
- Updated dependencies [abaab48]
  - @weftlet/core@0.8.0

## 0.7.5

### Patch Changes

- 7400df1: Use a private SELinux label for the isolated openCAESAR compiler workspace on Linux, and reject a copied root symlink before generated writes or mounting. Preserve existing Windows/macOS arguments, host-user execution, and saved evidence.
- @weftlet/core@0.7.5

## 0.7.4

### Patch Changes

- 5e71888: Prioritize indirect indexed references with selective shared-symbol evidence and corroborating legacy file consumers within the existing bounded impact query. Preserve every reachable assertion, citation and authority; no extraction or snapshot refresh is required. Restart impact pagination after upgrading. Add same-group positive and symmetric controls; private consumer acceptance remains open.
- @weftlet/core@0.7.4

## 0.7.3

### Patch Changes

- 2b6a05f: Give second-hop local references and legacy file consumers bounded retrieval turns without
  requiring or inventing call proof. Preserve the reachable set, evidence authority, immutable
  snapshots and caches; restart impact pagination after upgrading. Correct the MCP graph.paths
  description to shortest-first traversal with exact-target priority and its non-causality warning.
- @weftlet/core@0.7.3

## 0.7.2

### Patch Changes

- 2a1878b: Return direct and shorter cited paths before deep unrelated branches consume a bounded page.
  Prioritize repository call, reference and consumer relationships over unindexed symbol hubs
  and dense local-variable detail in impact scans, retaining every reachable assertion.
  Report bounded frontier examples with exact pending/omitted counts. Query-order versions reject
  old continuation tokens; saved snapshots and semantic artifacts require no refresh or migration.
- Updated dependencies [2a1878b]
  - @weftlet/core@0.7.2

## 0.7.1

### Patch Changes

- e174b96: Remove graph-sized string allocations from canonical hashing and snapshot persistence/reload. Preserve canonical digest semantics, snapshot identities, semantic-cache keys, immutable bytes and atomic publication.
  
  Validate complete RDF subject partitions with the unchanged strict SHACL constraints and global class memberships, stream N-Quads exports, and retain all facts beyond the former 100,000-record query-projection limit. Correct stale README labels for features shipped in 0.7.0.
- Updated dependencies [e174b96]
  - @weftlet/core@0.7.1

## 0.7.0

### Minor Changes

- f3b0f99: Add bounded cited dependency paths through the public API, CLI and MCP, with exact saved-snapshot endpoints, direction/relation filters, resumable work pages and explicit depth/work frontiers. Preserve supporting assertions and evidence state. Share the same deterministic path engine with the offline viewer, including next-path controls; paths are associations rather than causal or business-compatibility verdicts.
- ff053c2: Add opt-in, bounded rule-to-function mapping proposals with no-model planning, exact cited code candidates, isolated immutable artifacts, Codex/module provider contracts, and read-only CLI/MCP inspection. Proposals remain inferred and unreviewed and never modify saved graph evidence. Live model quality and release qualification are recorded separately.
- 18f4e43: Add read-only graph.compatibility through the public API, CLI and MCP for two exact cited producer/consumer declarations. Report numeric subset, insufficient guarantee, disjoint constraints, required revalidation or explicit unknowns while retaining source authority, citations and saved evidence state. Assessments never prove code fulfillment or supply a CI gate.
- 2ca707a: Extract explicitly cited producer guarantees and consumer requirements from selected Markdown documents. Preserve exact scoped queue/stored-data contract identities, optional documented constraints and unknowns through RDF, shared queries, viewer and draft overlays. These declarations do not establish implementation, delivery or compatibility. Refresh code/graph assembly while reusing unchanged semantic artifacts.
- 01e6aa6: Add exact-node neighborhood exploration through the public query contract, CLI and MCP. Read an explicit saved snapshot with direction/relation filters, provenance-preserving pagination, remaining-neighbor counts and further-expansion hints. Preserve source/assertion authority and report checkout/overlay evidence state without rebuilding the graph.
- c607787: Resolve explicit Markdown rule and test declarations to precise indexed symbols. Retain document, occurrence, definition and subject-evidence citations with separate approval/review state; report ambiguous or missing targets without guessing. Rebuild draft bindings on edits and preserve semantic cache reuse. Add public binding metadata, RDF validation and query/viewer source navigation.
- 1d4381e: Retain SCIP code symbols and individual definition/reference spans, including local symbols and repeated same-file references. Expose exact UTF-16 locations, native lexical enclosure and unresolved/declaration-only evidence through RDF, graph exploration and the viewer. Preserve legacy file relationships; refresh code assembly to obtain the new evidence without invalidating semantic artifacts. These are static references, not call or execution claims.
- 07e35e4: Record saved TypeScript source inventory and actual SCIP document observations, with paginated graph.coverage through the public API, CLI and MCP. Distinguish code roots, requested indexing entries, observed files, omitted packages, cross-package references and unresolved/declaration-only targets. Share the saved overview with evidence queries and the viewer without treating missing observations as zero impact. Refresh snapshots to assembly 12; unchanged semantic artifacts remain reusable and historical snapshots stay queryable with unknown inventory.
- 2aaaf67: Add cited static TypeScript call edges using exact SCIP identities and AST call sites, with caller/callee proof metadata, unresolved-dispatch diagnostics, shared graph queries and draft-overlay invalidation. Preserve references and semantic artifact reuse; static calls never establish observed execution or approved intent.

### Patch Changes

- Updated dependencies [f3b0f99]
- Updated dependencies [ff053c2]
- Updated dependencies [18f4e43]
- Updated dependencies [2ca707a]
- Updated dependencies [01e6aa6]
- Updated dependencies [c607787]
- Updated dependencies [1d4381e]
- Updated dependencies [07e35e4]
- Updated dependencies [2aaaf67]
  - @weftlet/core@0.7.0

## 0.6.1

### Patch Changes

- 00e09ac: Bound physical artifact names and temporary paths so document-traversal hydration, unchanged repeats and clean comparisons work with long snapshot identities on Windows and POSIX. Preserve full logical identities, provenance, semantic cache reuse, atomic publication and reads of existing snapshots.
- @weftlet/core@0.6.1

## 0.6.0

### Minor Changes

- 6c59746: Add explicit source roles and SOT owner mappings to prospective document coverage, with a bounded JSON policy supplied through `documents plan --document-policy`. Report ambiguous, unavailable and ineligible ownership without transferring approval.
  
  Expose a deterministic document-evidence extractor that retains cited document presence and references, including empty validation documents. Preserve optional source metadata through RDF/SHACL, queries and the viewer while keeping existing hydration, cache identities and legacy facts compatible. Traversal-driven hydration remains a separate increment.
- 35de52e: Add a no-model `documents plan` command and public coverage API for committed Markdown links, with explicit scope, citations, incomplete frontiers and budget reporting. This prospective preview leaves existing hydration selection, evidence authority and semantic caches unchanged.
- b44053f: Add opt-in committed document traversal to hydration and its no-model plan. Report coverage and
  source ownership, retain validation documents as deterministic evidence without model extraction,
  reuse compatible artifacts, and invalidate changed or unreachable draft document relationships.
  Preserve direct-source configuration, strict SHACL, saved snapshots and assertion authority.

### Patch Changes

- eb7a234: Generate current package versions and installation examples during versioning, and verify the source and packed documentation before publication. Keep historical release records separate and exercise the checked examples in the fresh-consumer smoke test.
- d3fe532: Count code implementation and consumer evidence independently of its display group, including SCIP and contract relationships. Mark coverage as nonexclusive and scoped to the returned page, preserve evidence authority and snapshot bytes, and avoid query-wide absence claims for paginated results.
- Updated dependencies [6c59746]
- Updated dependencies [d3fe532]
- Updated dependencies [b44053f]
  - @weftlet/core@0.6.0

## 0.5.0

### Minor Changes

- c8db1f0: Detect conflicting node kinds before ontology compilation and RDF construction, with complete producer/evidence attribution and opaque default diagnostics. Add explicit local `--validation-details` and public preflight helpers without modifying facts, authority or semantic artifacts.
  
  Report elapsed times and graph counts at validation phase boundaries while retaining full SHACL and existing conformance verdicts. Preserve previous snapshots and completed artifacts on failure. Phase timing is not a live heartbeat, incremental validation or a conformance cache.

### Patch Changes

- 795c67a: Accept `semantic.timeoutMs: 600000` for approved ten-minute extraction attempts. Raise the configuration ceiling from five to ten minutes while keeping the two-minute default, finite positive integer validation, cancellation and retry limits unchanged. Compatible Codex artifacts remain reusable after this operational change; the snapshot configuration identity still changes.
- @weftlet/core@0.5.0

## 0.4.0

### Minor Changes

- a919b82: Report semantic hydration failures with opaque source IDs, safe failure categories, elapsed time, timeout scope, final completed/remaining counts and recovery guidance. Preserve the initiating failure during concurrent cancellation, retain completed artifacts and published snapshots, and keep private provider messages out of reports.
  
  Map source IDs locally through hydration preview; use `hydrate --json --quiet` for semantic failure JSON on stderr. Distinguish missing provider infrastructure from unknown provider errors, and keep extraction/cache identities and timeout defaults unchanged.
- 5b88985: Reuse built-in Codex semantic artifacts across timeout, retry, concurrency and document/byte-limit changes in user storage. Keep snapshot profiles and full configuration digests distinct, preserve existing workspace behavior and conservative custom-provider identities, and validate every reused artifact.
  
  Read the exact compatible legacy profile without scanning other caches; hydration can retain a validated copy atomically. Add no-model `cache adopt --from-config <previous.json>` with a read-only `--dry-run` to recover completed artifacts after operational settings were already changed. Corrupt or conflicting artifacts remain intact and are reported rather than overwritten. Existing 0.2.1/0.3.0 artifact keys and source provenance are preserved.

### Patch Changes

- 7b3b0a4: Export the dependency-free `repositoryFileNode` factory from core and use its existing physical-file policy across neutral, SCIP, contract, document, routing and architecture producers. Contract consumers in spec/test files now retain Evidence kind and join the neutral file records under strict SHACL; production files remain Component and documents retain canonical Document identities.
  
  Advance deterministic extraction/assembly identities, preserve historical snapshots and semantic artifacts, label extraction-version mismatches on saved queries, and reject old versions in current validation. Validate overlays with SHACL regardless of routing configuration. Consumer adapters should adopt the public factory; this release does not modify their code or reinterpret non-document semantic assertions.
- Updated dependencies [7b3b0a4]
  - @weftlet/core@0.4.0

## 0.3.0

### Minor Changes

- 63c70f8: Add `hydrate --plan` and `--json` to inspect committed semantic documents, source approval, cache reuse estimates and document/byte budgets without loading providers or repository adapters. Incomplete scope needs review; corrupt or unavailable artifacts are distinguished from cache misses. Expose the same planner through `planHydration`.
  
  Share selection and cache identities with hydration, fix empty source lists selecting the entire repository, and resolve agent scope against the requested commit. New snapshots use graph-v6 while saved snapshots remain available and valid 0.2.1 semantic artifacts remain reusable. Recursive document traversal and operational-configuration cache reuse remain separate work.

### Patch Changes

- e45fda5: Accelerate full SHACL validation by indexing all assertion triples in a temporary union graph. Preserve the unchanged constraints, failure diagnostics, named-graph queries and provenance; no validation result is skipped or reused. Add negative parity regressions and a bounded public scaling benchmark.
- @weftlet/core@0.3.0

## 0.2.1

### Patch Changes

- 42ba9b7: Fix cross-document semantic extraction assigning both Component and Document to the same repository document. Normalize physical document references consistently with deterministic links, preserving assertions, citations and review authority. Version the extraction cache and snapshot assembly so incompatible old artifacts are not reused; old saved snapshots remain available. The first refresh re-extracts semantic sources, and subsequent unchanged refreshes reuse the corrected artifacts.
- @weftlet/core@0.2.1

## 0.2.0

### Minor Changes

- 991f93b: Resolve explicit Markdown document links against committed files, preserving precise citations and evidence authority. Report missing targets without guessing or expanding directory mentions, and align test-file identities with SCIP. New graph-v3 snapshots preserve older saved evidence. Add implementation references to the project docs and package the Markdown parser for independent consumers.
- 1c2c699: Add opt-in committed TypeScript source projects with explicit test-file selection and local package aliases. Keep source-project changes and indexed workspace imports in draft overlay scope, and document the measured impact-retrieval improvement on Weftlet.
- 5b8d496: Add opt-in committed routing declarations for explicitly mapped producer/consumer dependencies.
  Preserve declaration citations and inferred authority, report missing/ambiguous mappings, and
  rebuild draft routing evidence across edits, renames and deletions without replacing saved snapshots.

### Patch Changes

- 8e82453: Document a reproducible impact-retrieval baseline on Weftlet's own source, with bounded recall, extraction gaps and explicit limits on semantic-quality claims.
- 2e4a3bb: Prioritize nearby consumers and varied evidence sources in impact.scan while preserving the same reachable facts and continuation coverage. De-emphasize shared unresolved imports and keep keyword matches within proximity tiers. Responses identify the ranking version; continuation tokens from older orderings require restarting the scan. Saved snapshots remain unchanged and can be queried without refresh.
- e54ad71: Scope relative module requests to their importing directory so identical import spellings
  do not connect unrelated domains. Refreshes and draft overlays receive versioned identities;
  existing snapshots remain queryable and unchanged semantic artifacts remain reusable.
- 6f2f83f: Support standard global and local npm Codex launchers on Windows consistently across diagnostics,
  login checks and extraction, without a command shell. Bound executable discovery and terminate
  launcher child processes on cancellation. Preserve inventory integrity across Git CRLF checkouts
  and accept CRLF formatting in generated license notices while still rejecting substantive edits.
- Updated dependencies [2e4a3bb]
  - @weftlet/core@0.2.0

## 0.1.2

### Patch Changes

- 7969bc5: Add reviewed release PR automation, synchronized package versions and changelogs, and
  verified package tags and GitHub Releases after trusted npm publication.
- Updated dependencies [7969bc5]
  - @weftlet/core@0.1.2
