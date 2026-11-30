# Self-hosted graph access and exploration for 1.0

The open-source 1.0 release will let a team publish a graph once and inspect the same saved evidence through a viewer, JavaScript or MCP. Local filesystem snapshots remain the default. A portable report remains a static delivery option. Weftlet Cloud is the separate 2.0 product built on these contracts.

| Order | Deliverable | Acceptance |
| --- | --- | --- |
| 1. Versioned reads | A lightweight JavaScript client with TypeScript declarations for catalog, fact, neighborhood and bounded path queries. Use it in the live explorer. The versioned client merged in PR #140. | Install the packed toolkit in another project. Compare full responses and continuation against the local reader. Reject a mismatched snapshot ID or expected digest. |
| 2. Self-hosted service and MCP | A deployable Node artifact with an optional Docker image. Serve an explicitly selected, immutable snapshot without a source checkout or provider login. Let MCP use the service for supported reads, including agent impact queries. Document authentication, project authorization, TLS termination and operating limits before remote deployment. | Use two clients against one service. Compare IDs, directions, citations, authority, coverage, freshness and continuation with the filesystem reader. Test unauthorized requests, project isolation, restarts, and unavailability. |
| 3. Persistent graph queries | CI publishes one verified generation into a durable graph index. The viewer, JavaScript and MCP share a snapshot-pinned query service. An optional PostgreSQL record store prototypes durable import. | Restart the API and query a cited neighborhood without reading or indexing the complete generation. Switch the active generation atomically while old cursors and explicit historical reads stay pinned. Verify local parity, failure recovery, memory, first-query latency and retention at consumer scale. |
| 4. Repository overview | A Sigma overview of domains, workflows and services. Show the saved evidence behind each aggregate. Open an exact node in the focused Cytoscape explorer and preserve the way back. | Locate a downstream service from upstream intent, inspect a source citation and return to the same map position. Bound visible items and disclose coverage at portable-report boundaries. |
| 5. Graph vocabulary | Show node kinds, predicate meanings and direction. Open a cited instance from the selected snapshot when one exists. | Distinguish vocabulary from instance evidence, preserve authority and handle a defined predicate with zero saved examples. |

**Filesystem service progress.** The [bundle reader](VIEWER.md#serve-ci-evidence-from-another-machine) serves one verified generation over loopback or an authenticated HTTPS reverse proxy. The [hosted MCP client](guides/AGENTS.md#use-a-self-hosted-snapshot) adds impact and four graph reads on the same HTTP service. The [PostgreSQL prototype](https://github.com/jchewitt/weftlet/pull/145) measures durable assertion storage and establishes a comparison point for database-executed queries. PR #145 is held for that distinction. Consumer deployment qualification remains open.

### Hosted graph design

CI validates an immutable generation once, then bulk-loads its **complete evidence dataset** into staging. Use N-Quads or TriG to preserve each assertion’s named graph. Keep the manifest, validation receipt, coverage, original assertion records and trusted digests. The semantic compiler's output covers document extraction; the evidence dataset also includes code relationships, contracts, tests and any supplied runtime facts.

The storage engine builds and persists its own indexes at ingestion. Publish the fully verified generation by atomically advancing a repository/scope head from the expected previous generation. Requests resolve the head once. Include the selected generation and digest in results and continuation tokens. Rollback moves the head to an available previous generation. Retention protects active readers and explicit pins and reports evicted historical IDs. Give each generation an isolated logical dataset or equivalent generation key, because assertion IDs can repeat across commits and metadata uses the default graph.

The service sends bounded neighborhood and fact queries to persistent indexes. Keep Weftlet's authority interpretation, task-specific ranking and deterministic continuation in the API. Persist the query projections required for ranking when profiling shows they are needed. Prove parity using complete assertions, ordered pages, remaining coverage and truncation. A warm in-process index alone cannot qualify the hosted backend.

### Implementation order

Fuseki with the TDB2 storage engine is the first shared-service implementation. Both open-source self-hosting and the future managed product will use the same graph read contract. Each slice below has its own acceptance test.

| Slice | Deliverable | Test before advancing |
| --- | --- | --- |
| 1. Persisted neighborhood | Define backend operations for selecting a pinned generation, fetching an assertion and fetching a bounded incoming/outgoing neighborhood. Implement the first reader against Fuseki. | Cold-start the API against an existing dataset. Follow the same node in the viewer and in a fresh MCP client. Check exact fact IDs, direction, citations, authority and continuation against the filesystem reader. Instrument the request to detect any full-generation scan or reload. |
| 2. Publication and history | Stage and verify a generation, publish it under an immutable ID, then atomically advance the repository/scope pointer. Bind cursors to their original generation and digest. | Publish two generations with overlapping assertion IDs and changed evidence. Exercise retry, interrupted import, competing publishers, rollback and an in-flight historical page. Verify repository isolation. |
| 3. Paths and impact | Implement catalog, path and ranked impact reads against durable indexes. A backend can maintain additional projections during ingestion. | Run the existing bounded retrieval cases across backends, including the cross-domain worker and exact-owner intent cases. Check ordering, truncation, missing evidence, counts and provenance. Measure first and repeated query latency under concurrent viewer/MCP traffic. |
| 4. Volume management and deployment | Provide an operator usage report, configurable history retention and a tested Compose example suitable for Portainer. Run Fuseki on a private service network with its data directory on a persistent volume. Only the Weftlet API needs user-facing ingress. | Publish beyond the history allowance, restart both services, inspect allocated bytes, exercise a nearly full volume, and restore a backup to a fresh volume. Confirm that the last valid generation remains queryable through the viewer and MCP. |

Keep the interface in graph terms. A backend must be able to publish and read an isolated generation and satisfy bounded reads with the same evidence semantics. PostgreSQL is an optional candidate for a directly queryable implementation. A SQL-backed adapter can persist indexed endpoints and predicates or use a qualified native RDF extension. SQL Server, MySQL and embedded Oxigraph can be evaluated independently as users need them. Filesystem snapshots continue to support local work and offline exchange.

### How much storage to provision

The [local history policy](guides/CACHE-HISTORY.md) manages local cache objects. A 10 GiB local target does not set the size of the hosted volume. Configure hosted retention separately, with a byte target for eligible history and an explicit indefinite option. Report current generations per active scope, rollback generations, pins, active reads and eligible history. If protected generations exceed the target, report their sizes and reasons. A history target must preserve the full current graph and its evidence coverage.

Start with independently indexed generations for reliable isolation. Measure the **steady footprint** of retained generations and persistent query projections using allocated volume bytes. For **peak capacity**, add the largest concurrently staged imports and their working files, journal or compaction overhead, any local backup/export copies and a free-space reserve. Count only files on that volume and measure concurrent operations that the deployment actually allows. An N-Quads upload size or a local JSON snapshot size alone cannot predict either number. If space is insufficient, stop publication safely and leave the old head available.

| Operator question | Qualification measurement |
| --- | --- |
| What occupies disk after publishing one generation? | Measure an empty volume, then the settled volume after import and restart. Record facts, quads, export bytes, apparent file lengths and filesystem-allocated bytes. |
| How expensive is history? | Publish a representative successor with small source changes. Keep both generations, then run beyond the configured retention window. Attribute protected bytes to heads, rollback, pins and active readers. Measure actual volume use after retirement and after any required compaction. |
| How much headroom do we need? | Sample used and available volume bytes during upload, bulk load, indexing, head switch, backup and maintenance. Exercise interrupted staging and low free space. Record the maximum observed peak separately from steady usage. |

The [public sizing probe](VALIDATION.md#fusekitdb2-storage-sizing-probe) supplies a small two-generation baseline. Before recommending a TradePilot volume size, repeat this measurement with a representative complete graph and its successor on the intended storage class. A consumer can report just counts and byte totals.

**1.0 qualification.** Use one immutable snapshot for the local viewer, self-hosted viewer and MCP. Follow a product rule to a method, an incoming caller and its citation. Compare complete fact objects and traversal directions, then follow a cross-domain handoff without treating it as a runtime call. Record results at consumer scale. TradePilot can independently replay the 0.15.0 retrieval change now.

**2.0 product.** Managed hosting, organizations and permissions, review/approval, source-adapter write-back, hosted AI credits and billing use the open-source service and storage contracts. Database credentials stay with the service. A self-hosted installation requires no Weftlet Cloud account.

## Native RDF read qualification

Fuseki/TDB2 is the shared-service reference for the [pinned neighborhood study](https://github.com/jchewitt/weftlet/blob/main/scripts/hosted-graph-study/README.md). The study opens a real viewer and a real MCP client on the same pinned evidence after an API restart. Publication and scoped historical heads follow once the read boundary is established. The [backend comparison](GRAPH-BACKEND-EVALUATION.md) records the temporal-ledger alternative and deployment considerations for enterprise installations.
