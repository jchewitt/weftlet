# ADR 004: a lossless RDF dataset shared by queries and validation

Status: implemented.

Immutable JSON snapshots remain the storage envelope. Each cited fact projects losslessly into
an RDF named graph, with reified provenance, authority, confidence, source digest, scope and
configuration metadata. A structured record preserves compatibility fields. The traversal
projection is read through SPARQL and has field-for-field equivalence tests, including order.
The viewer consumes the resulting Context Pack, not an independently extracted graph.
[RDF projection](../src/graph/rdf.ts) implements the dataset;
[RDF integration tests](../tests/rdf.test.ts) check projection equivalence and cross-source linkage.

Comunica executes local SELECT queries. Parsed queries reject remote SERVICE/dataset access
and updates. `rdf-validate-shacl` checks structural integrity and identity-kind consistency.
Validation failures are extraction gaps, not proof of product-policy violations.
The direct command is `context-graph sparql --query-file query.rq --snapshot <id>`.
`context-graph validate --snapshot <id>` emits the SHACL report.

`impact.scan` defaults to 32 traversal hops, allows 1–128, and reports the reached scope,
depth exhaustion, result truncation and snapshot/query-bound continuation tokens. Page through
results using `--continuation`. Depth exhaustion requires an explicit larger `--max-depth`;
the result never represents that partial traversal as complete.
The graph projection itself has a fail-closed 100,000-fact bound.
[Impact querying](../src/graph/query.ts) produces the [core Context Pack contract](../packages/core/src/core.ts).
The [MCP interface](../src/interfaces/mcp.ts) exposes that result to agents and the
[viewer renderer](../src/visualization/visualization.ts) consumes it. [Query tests](../src/graph/query.test.ts)
exercise bounded retrieval; linked tests are evidence locations, not proof of a passing run.

Only paths explicitly listed in `approvedIntentSources` receive `sourceAuthority: declared`.
Their extracted assertions remain `authority: inferred` and `extractionReview: unreviewed`.
The intent lane can include such evidence, but labels and coverage notes require checking the
citation; source approval never approves a model assertion or creates a hard rule. Legacy Codex
records without authority also remain inferred. Approved deterministic policy is separate.

The public pipeline example has six asynchronous stages, shared message types and a runtime
test. Deterministic tests parse the example prose through a test provider, run real SCIP,
hydrate/link the sources, and retrieve downstream implementations/contracts/tests. This proves
the extraction and linkage plumbing, not live model comprehension.

RDF validation does not activate OWL reasoning or make compiled OML the query backend.

Weftlet directly pins SPARQLJS 3.7.4 to check local SELECT syntax before loading
Comunica 5.6.0. The engine upgrade removed the previous transitive dependency on
SPARQLJS. Upstream has deprecated the parser. We retained it for this startup fix
because changing the syntax tree could alter the checks for SERVICE, remote datasets
and updates. A replacement needs separate tests for those restrictions and for
equivalent results on supported local queries.
