# ADR 044: shared evidence queries for the graph explorer

**Status.** The local and portable explorers shipped in 0.8.0. The Node reader
shipped in 0.17.0. The [self-hosted plan](SELF-HOSTED-GRAPH-PLAN.md) tracks the
remaining open-source work. Managed commercial services remain in 2.0.

## Context

The original HTML viewer was a rendering of one bounded Context Pack. It could not discover
intent outside that page or retrieve deeper neighborhoods on navigation. The maintainer
requests an intent-first interactive graph application for both portable CI reports and local
use, with optional Docker hosting and a path to 2.0 review/backfill workflows.

## Direction

Separate the explorer UI, its data-access contract, and the underlying evidence storage.
HTTP routes and MCP tools must use shared query semantics and the same saved graph facts.
The browser must not construct a competing knowledge graph, infer missing calls, or promote
implementation into intent. Preserve exact node/fact identities, provenance, source and assertion
authority, snapshot/configuration/scope metadata, coverage, bounds and deterministic continuation.

Provide discovery/search and focused navigation rather than requesting an entire graph canvas.
Treat pinned immutable snapshot indexes as reusable across queries; measure the existing repeated
load/projection/hash cost before introducing storage machinery. Any optimized projection or index
requires equivalence tests. Keep saved evidence usable without a model, formal compiler or cloud.

Use one application with two loaders: live local/hosted read-only queries and a portable indexed
export. A bundle may contain multiple assets/data shards; a single index.html is not a constraint.
Static report coverage is explicit, and unavailable operations must not silently fall back to
incomplete data. Preserve the existing bounded export API while adding the explorer path.

The maintainer clarified the packaging decision on 2026-11-05. A team can run
the installed Node service directly or package it in Docker. Hosting and storage
are independent choices. Both a filesystem export and private Fuseki can back a
live reader, while static reports need no running API. The [deployment contract](VIEWER-EXPLORER-PLAN.md#deployment-contract)
keeps operational settings and credentials separate from evidence and extraction
identity. CI controls distribution and deployment.

For 2.0, reviewed proposals and publication events are versioned records associated with exact
claims and source revisions. Write-back occurs through supported source adapters, followed by
snapshot refresh. The graph is not an editable replacement for authoritative source documents.

## Acceptance and limits

The [viewer milestone plan](VIEWER-EXPLORER-PLAN.md) owns implementation increments and validation.
Demonstrate catalog/neighbor/path/evidence parity across loaders and agent-facing services,
usable browser navigation, explicit missing-intent cases, large-graph resource bounds, fresh
installation and immutable-byte preservation. Hosted deployment additionally needs reviewed
access controls and operational configuration; no private graph is uploaded by default.

The first [implementation increment](EXPLORER-DISCOVERY.md) adds shared discovery and index
support. The subsequent local application uses Cytoscape and shared read queries; focused
portable reports use complete selected neighborhoods with explicit frontier boundaries. The
[self-hosting guide](guides/HOSTED-FUSEKI.md) covers private deployment.
Consumer acceptance and approval workflows remain separately tracked.
