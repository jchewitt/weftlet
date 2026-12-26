# Keep graph storage predictable

Git holds the source history. A graph records what one set of tools extracted at a specific revision. Keep enough live materializations to serve active users, and preserve the original evidence when a rebuild would be insufficient. Upgrading requires no cache reset or database replacement.

**Availability.** The deployment choices, compact writer, shared indexes, policy targets, one-time scope completion, archives and scheduled maintenance below work in 0.18.2. The sections marked **candidate** describe additions since that release.

## Choose who produces the graph

| Role | Recommended workflow | What occupies space |
| --- | --- | --- |
| Developer or review agent using a shared reader | Connect to the [authenticated reader](HOSTED-FUSEKI.md) with a trusted snapshot ID and content digest. | Client tooling and responses. The hosted MCP bridge can query without a local graph or provider. |
| Developer needing local working changes | Keep a matching committed baseline and one previous known-good generation. Build local overlays separately. | Local graphs, indexes, semantic artifacts, scratch and any overlays. |
| CI producer | Hydrate trusted exact revisions. Validate, compare independently when required, export and publish. Schedule maintenance after successful replacement and verification. | Allow for an outstanding generation, comparison scratch, source materialization, export and recovery space. |
| Hosted operator | Keep a dataset-wide ledger of protected publications. Track TDB2 allocation separately from local files. | Current, rollback, pinned and leased generations, staging, shared payloads, indexes and obsolete pages. |

For a review, have trusted CI record the repository, review scope, **exact** PR head or test merge commit, configuration digest, ordered source scope, snapshot ID and logical content digest. Check those fields against the job's expected inputs before passing the two pins to the client.

```sh
weftlet-mcp --graph-url http://127.0.0.1:4173 --snapshot "$SNAPSHOT_ID" --content-digest "$CONTENT_DIGEST"
```

Use authenticated HTTPS for remote access as described in the reader guide. Treat an unpublished, expired or mismatched generation as unavailable. Wait for the producer or start an explicit independent local check. Never fall back to the latest commit for a PR gate. A remote read provides saved evidence. A working overlay still requires a local baseline and remains draft evidence. Hosted queries alone cannot restore the producer's exact cache.

## Start with the existing cache

1. Inventory the whole [dedicated managed root](CACHE-COORDINATION.md). Keep plans, credentials and backups outside it. Run `weftlet cache usage --root "$ROOT" --json` first. Compare **logical** file lengths with allocated bytes from the host. On Windows the portable inventory may report allocation as unknown. Filesystem compression, sparse files and shared extents can make the two totals very different.
2. After upgrading all readers, set `WEFTLET_SNAPSHOT_FORMAT=brotli-v1` and `WEFTLET_SCIP_STORAGE=shared-v1` on producers. The defaults remain JSON and per-snapshot indexes for older readers and raw-file integrations. These settings affect future writes. A documentation-only commit still gets its own graph and index build. Identical compatible SCIP bytes can share one blob. [Measure and migrate verified indexes](CACHE-HISTORY.md) before counting savings.
3. Set a [history target](CACHE-HISTORY.md) across profiles under one root. A starting point is 10 GiB (`10737418240` logical bytes), with repository overrides as needed. Enable `retireCompanionIndexes: true` in the **retention policy**. Configure indefinite history for exceptional repositories. Ordinary installation and hydration leave history alone.
4. Track current protected branches, active worktrees, PR heads, required bases and distinct merge previews. Use stable bookmarks per scope. Register every owner. Keep exact replay requirements as pins with owner, reason and an expiry when appropriate. A Git reference or comparison receipt alone imposes no pin. A registered bookmark protects its current and tracked previous generations even if that branch disappeared years ago.
5. Check ownership with worktree, PR, deployment and audit records. Count unique paths, including previous generations. A bookmark absent from the current checkout list may still serve another user. In 0.18.2 use [one-time completion](CACHE-RETENTION.md) for confirmed closed work. Review each complete plan, including unrelated candidates and unknown profiles.
6. Resolve [interrupted coordination](CACHE-RECOVERY.md) before preparing removal. Use [reviewed scheduled maintenance](CACHE-MAINTENANCE.md) after trusted publication or during an idle window. Keep the approved root ID and policy digest fixed. A changed policy requires fresh review. Collect the result outside the cache and check actual post-run allocation.

Read `history.root.retainedMinimumBytes`, `protectedOverageBytes` and per-object reasons before changing a target. History policies govern reclaimable materializations. They leave pins, live references, receipts, journals, semantic caches and unknown data intact. Even a zero target can leave a large protected minimum. A rollback reference entered explicitly as `previousSnapshotId` remains independently protected until removed from policy.

### Candidate · Survey registered scopes and check headroom

```sh
weftlet cache retention scopes --root "$ROOT" --policy retention.json --json > scopes.json
weftlet cache retention scopes --root "$ROOT" --policy retention.json \
  --peak-bytes 3221225472 --reserve-bytes 2147483648 --json
```

The first command reads small head records and manifest prefixes. It reports registered paths, owners, unclassified bookmarks (`lifecycle: null`), missing declarations' targets, pins, predecessor references, activity markers and distinct referenced snapshot paths. Treat the report as a non-atomic discovery aid. Only coordinated preparation verifies the full evidence and selects removal candidates.

The second example checks for 3 GiB of additional temporary demand plus a 2 GiB reserve. Use your measured high-water increase during the largest build, including overlapping operations. With 4 GiB free the command exits unsuccessfully. It reserves no bytes. Run this in a trusted job before expensive work, and check other volumes separately. An incomplete survey also fails. Do not shrink coverage in response to a failed preflight.

### Candidate · Schedule an exact closure

Keep an active scope in the policy until a trusted owner or CI lifecycle event confirms closure. Add a `retirement` object to that entry. Copy the **current** snapshot ID and head token from the survey. The example token is illustrative.

```json
{
  "profile": "team/orders",
  "head": "pr-42",
  "owner": "developer",
  "additionalOwners": ["review"],
  "reason": "Review completed and merge verified",
  "retirement": {
    "event": "pr-merged",
    "retiredAt": "2026-01-02T12:00:00.000Z",
    "graceDays": 7,
    "finishedOwners": ["developer", "review"],
    "snapshotId": "example-generation",
    "headToken": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
  }
}
```

Use a target policy and exactly one of `pr-closed`, `pr-merged`, `worktree-removed`, `branch-retired` or `task-completed`. Seven days is a starting recommendation. Choose 0–3650 whole days from the recorded UTC event. Keep untrusted PR code away from the policy. Weftlet relies on the supplied event and owner roster. It does not poll GitHub. Revoke scheduled retirement immediately on reopening or renewed use, including reuse of an unchanged head. Stop the schedule while reviewing that change.

| State | Effect |
| --- | --- |
| Active | No confirmed closure, a future event, a remaining owner or a changed bookmark keeps the scope active. |
| Retired | All owners finished. The original head and its rollback stay protected during grace. |
| Archived | During grace, an optional `archiveManifestSha256` records the operator's verified external restore attestation. It grants no earlier removal or pin override. |
| Expired | At grace expiry, the exact bookmark may retire even below target. Ordinary budget selection then applies to unprotected files. A repository set to indefinite keeps its history. |

Review `cache retention prepare` and approve the new digest for `maintain`. Keep `releasedHeads` empty and omit one-time `completion` entries from the scheduled policy. The scheduler can now finish approved closures without a second policy edit. Check actual removal receipts before removing obsolete declarations. An already absent expired bookmark requires no action. Replacements and recreated bookmarks need a new review, even at the same snapshot ID. Protected readers and writers still block exclusive maintenance.

## Choose what must survive

- Keep small trusted comparison receipts, publication manifests, source and scope identities, versions, original configuration, validation results and required citations. A receipt records the historical check. It cannot supply every assertion after eviction.
- Keep validated semantic artifacts. Git alone cannot reproduce model responses. For exact audits preserve the complete snapshot, cited evidence, tooling and required artifacts in a [verified private archive](CACHE-ARCHIVE.md). Verify a restore before releasing the pin. Protect credentials separately.
- To convert an old JSON graph, export it while readable, then [import the verified bundle](SNAPSHOT-DELIVERY.md) into a compatible, empty destination with compact writing enabled. Verify identity, strict validation and representative queries before cutover. Retain the original through rollback. Rewriting immutable files in place is unsupported.
- Treat the full historical snapshot and companion index as disposable only after those decisions. Keep overlays tied to their local base and working content. A superseded draft or failed publication never advances evidence authority.

### Candidate · Reconstruct a historical graph without model access

```sh
weftlet snapshot reconstruct --config original.config.json \
  --receipt /private/receipts/comparison.json --expect-digest "$RECEIPT_SHA256"
```

Use a successful independent comparison receipt and its raw file SHA-256 recorded through a trusted channel. Run with the matching toolkit version, repository, original configuration, commit and cached semantic artifacts. Supply repeated `--source` in the original order for a custom selection. The command rebuilds in isolation with real indexing and strict validation. It checks scope, extractor versions, runtime evidence, semantic keys, index, RDF, snapshot identity and logical digest. If a required artifact is missing or the result differs, recovery stops without provider calls. A match writes the graph only into an absent slot, without advancing any head. An existing generation, including a concurrent winner, stops reconstruction. Pin the recovered graph before the next maintenance window if it must stay local. The temporary index and workspace are released.

Use an archive restore for byte-exact recovery. The new command cannot replay a receipt from a different toolkit version, including a pre-command release. Keep the original environment or bundle for those generations. Any new extraction requires a separate deliberate build and may produce different assertions.

## Operate the hosted database independently

Read [hosted maintenance](HOSTED-PUBLICATION.md#maintain-a-shared-dataset) for logical retirement, verified backup, offline compaction and readiness checks. A local target never changes the hosted dataset, and hosted retirement never cleans a producer cache.
