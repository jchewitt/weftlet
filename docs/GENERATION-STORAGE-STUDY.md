# Two generations in a hosted graph

**Decision, November 30, 2026.** Separate immutable assertion content from generation membership in the next hosted reader prototype. Keep the public assertion IDs, provenance and saved snapshots intact. Start with Fuseki/TDB2 behind the existing Weftlet read interface. Keep Fluree available for deployments that value queryable history after retirement. Defer a second production adapter until a deployment needs that behavior. The choice remains internal to the host. Local snapshot users can continue using the filesystem.

## What changed between generations

Two real Git commits in a generated public TypeScript repository changed one implementation and one owner-document link. Real SCIP indexing and strict hydration produced 15,860 and 15,853 assertions. A deterministic fixture provider processed 18 documents initially and reused 17 on the second build. Both engines received these same saved inputs.

Only 17 public assertion IDs appeared in both snapshots. When the membership stored the original ID and inherited the generation's snapshot ID and provenance commit, **8,675 of 15,853 successor payloads (54.7%) could be reused exactly**. Distinct historical provenance values have explicit overrides. Every other field stays in the checksummed payload, including cited spans, authority, confidence, nested call evidence and extractor identity. The 7,178 new payloads included 3,870 `calls` assertions. Reuse by ID alone would miss most savings. Removing additional provenance fields to chase a higher hit rate would need its own equivalence proof.

Both experimental layouts store native subject–predicate–object edges in one named graph per generation, plus assertion memberships with ordinals. Multiple saved assertions can cite the same edge. SPARQL joins the membership to a stored payload for its complete original evidence. The full-record control includes all generation-specific fields in each payload. The two layouts have the same native edge and membership structure. This measures one projection choice. Existing arbitrary SPARQL queries against the toolkit’s richer export schema need a separate compatibility test.

## What occupied disk

Same host, Fuseki 5.6.0 / TDB2 and Fluree 4.2.9, one fresh database per arm. All sizes below are allocated MiB on the database volume. “A + B” means both verified generations were queryable. Retirement deleted A’s memberships and exclusively referenced payloads in the current view, then verified B. Each engine ran its own maintenance operation.

| Engine and payload | A | A + B | After retiring A | After maintenance | Highest sampled during retirement/maintenance¹ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fuseki full | 443.4 | 1,154.4 | 1,546.9 | 56.1 | 1,603.0 |
| Fuseki shared | 411.8 | 914.6 | 1,119.5 | 51.4 | 1,170.9 |
| Fluree full | 335.1 | 629.7 | 370.8 | 370.8 | 629.7 |
| Fluree shared | 267.1 | 408.3 | 228.5 | 228.5 | 408.3 |

¹ Sampled regular files every 200 ms. The maximum includes the A + B settled allocation, periodic samples during retirement and maintenance, and both settled endpoints. Intermediate peaks may be higher. These figures describe one Linux filesystem and these insert batches. Source fixtures, backups, application memory and database process logs outside the volume are excluded.

Sharing cut B’s SPARQL staging requests from 47,385,662 to 26,841,866 bytes (43.4%) on each engine, excluding one deliberately repeated acknowledged request of about 0.51 MB. Request bytes measure application traffic. Physical device write amplification needs separate instrumentation. With both generations retained, the reduction was **20.8% on Fuseki and 35.2% on Fluree**.

Fuseki’s offline `tdbcompact --deleteOld` reclaimed space, but required working room and an offline maintenance window. Fluree’s direct index and sweep left more disk allocated and preserved a queryable temporal commit for A. That can be desirable for historical evidence. A requirement for physical erasure or bounded long-term retention needs an independently verified Fluree policy.

## Reads, interruption and recovery

| Engine / layout | Stage B, including interruption and retry | First B page after process restart | Warm B page, median of 7 |
| --- | ---: | ---: | ---: |
| Fuseki full | 18.22 s | 340 ms | 42 ms |
| Fuseki shared | 12.50 s | 409 ms | 36 ms |
| Fluree full | 3.13 s | 24 ms | 19 ms |
| Fluree shared | 2.12 s | 41 ms | 24 ms |

Each timed page read four complete assertions incident on the same source file, ordered by saved ordinal. The OS cache remained warm. Stage time excludes verification, head publication and the explicit Fluree indexing step (0.62 s for shared B). Treat these as single-run observations. They do not predict a production latency percentile or the cost of `impact.scan`.

- The harness killed the database process after B’s first acknowledged batch. After restart, A remained current and readable. Repeating that batch, validating B’s complete contents, switching heads, paging A by its immutable generation and rolling back to A all succeeded.
- Each engine reconstructed both full snapshot envelopes and every ordered fact. Their checksums agreed with the producing toolkit’s persisted JSON digests. After retirement and maintenance, B still matched.
- Each shared database exported B independently. Both produced the same 2,876,745-byte compressed archive, SHA-256 `5924bd6f49ee90b393bba064634fc2354f3ac39f4ab41b34dde27b7496b5ed55`. Both restored it to an empty database, restarted, verified the full digest and queried a pinned page. Restoration left the current head unset.
- After Fluree retirement and sweep, an additional recovery used historical transaction 85 to export A, restore it into another empty ledger and verify its original digest. Native time travel retained value after A disappeared from the current view.

## Next implementation gate

Build one Fuseki-backed vertical slice with this projection, using the same public reader as the viewer and MCP. Scope content sharing and graph lookup to the authorized project. Keep the internal payload key and engine handle out of public IDs and continuation tokens. Qualify exact path and impact results, including authority and deterministic continuation, against the filesystem reader. Check project authorization on historical reads, failed staging, concurrent publishers, active reader pins and garbage collection before exposing writes. An interrupted multi-batch single writer leaves A readable here. A production service also needs to prevent clients querying unpublished generations by ID.

Run a longer sequence on a consumer-scale public corpus with explicit retention, publication and compaction headroom, concurrent read latency and memory measurements before promising a storage limit or selecting a managed-service default. This study used about 16,000 facts per generation. The existing consumer evidence includes graphs over 500,000 facts.

[Reproduction and exact observations](../scripts/generation-study/README.md) · [Backend evaluation and licensing](GRAPH-BACKEND-EVALUATION.md)
