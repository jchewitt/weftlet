# Agent-first Fuseki read qualification

This maintainer gate tests a change to a TypeScript producer whose contract is consumed in a different product area. The inputs are two public Git commits. Each passes real SCIP indexing and strict hydration. An offline grammar extracts the queue statements from configured owner Markdown. Explicit Markdown selectors bind the two workflows to indexed functions. A second commit changes the producer implementation and moves the worker to a different contract.

## Reproduce

Use Node 24, pnpm 10.18.2, Python 3.11+, JDK 21, Apache Jena Fuseki 5.6.0 standalone and a sandbox-capable Chromium. From the repository root run `pnpm install --frozen-lockfile` and `pnpm build`. Start Fuseki in its own temporary directory with an empty dataset.

```sh
db=$(mktemp -d)
mkdir "$db/tdb"
(cd "$db" && exec java -Xmx3g -jar "$FUSEKI_JAR" --localhost --tdb2 --update \
  --loc="$db/tdb" --port 18717 /study)
```

In a second terminal, from the checkout, run the gate. It requires this fresh **disposable** dataset. The final negative tests deliberately damage the fixture's evidence and revoke its publication marker. Stop the local server and remove its temporary directory when finished.

```sh
WEFTLET_BROWSER_EXECUTABLE=/usr/bin/chromium \
  pnpm exec tsx scripts/agent-read-study/qualify.ts http://127.0.0.1:18717/study
```

## What a pass requires

- Starting with the changed symbol alone, a real stdio MCP client retrieves the producer implementation, emitted contract, consuming workflow and worker implementation in the first twelve results. Every link retains its predicate, direction, fact ID, source location and authority. An empty symbol lookup reports a scoped intent gap.
- The filesystem reader independently answers the same normalized requests. The comparison includes complete fact objects, order, coverage, diagnostics, frontiers, markdown and continuation tokens. Independent expectations require the four specific links and the cited consumer document.
- An atomic head update publishes B between A's pages. A fresh head reader sees the changed contract, rejects A's impact continuation and reports the old fact ID absent. The original client and a restarted, explicitly pinned reader continue A. `graph.paths` returns the four cited links across bounded work pages.
- A real browser opens the historical consumer from the intent catalog. Its neighborhood equals the agent's at the same page size. Opening the evidence inspector shows the exact stored assertion the agent retrieved.
- Current and historical reads require publication into the service’s configured repository and scope. A missing assertion body, a missing selected native path edge and a revoked verification seal are exercised separately from genuine absence.

## Scoped publication and history

The toolkit importer stages one immutable generation at a time. It verifies stored assertions, native edges, ranking blocks and read metadata before sealing each generation with its evidence digest. Sealed generations become visible to a scope when a publisher supplies the repository, scope name, snapshot ID, evidence digest and expected head revision. Use a null revision to create a scope. A single TDB2 update advances its head, records membership and writes an immutable transition receipt. Retrying the same transition returns its original receipt, even if another publication has since advanced the head. Read the current head to learn which generation is active.

The service obtains repository and scope from deployment settings. An explicit historical snapshot must have a receipt and membership in that scope. The gate exercises competing publications, a withheld seal, retries after a lost response, rollback to an earlier generation, and isolation across repositories and scopes. The test starts with a disposable empty database because its negative controls deliberately damage fixture data. The importer itself accepts an occupied database. The test converts A to the previous journal-free published layout, then starts a separate process to stage B from a digest-pinned snapshot-only CI export. After two batches committed with the older single-checkpoint transaction boundary, it queries A through MCP, kills the writer and resumes B from the original bundle. Same-input retries reuse database checkpoints; a conflicting import for the same immutable ID fails closed. Content-addressed assertions shared with A keep their existing bodies.

The import journal binds its batch layout, generation metadata and ranking index to the input digest. Each batch writes its data and checkpoint in one TDB2 transaction. After resuming, verification checks every batch against its source, including skipped batches. A sealed retry recognizes its matching receipt and digest. This assumes the database is private to cooperating writers. Each import verifies the local bundle and holds its evidence index in memory. Final verification also tracks distinct native edges for its triple count. The toolkit staging operation does not advance a scope head. Deployment configuration and credential routing remain separate milestones.

On Linux with iproute2 installed, the runner creates and removes its own database. It discovers the kernel-assigned port from the launched Java process.

```sh
FUSEKI_JAR=/path/to/fuseki.jar WEFTLET_BROWSER_EXECUTABLE=/usr/bin/chromium \
  bash scripts/agent-read-study/run.sh
```

## Hosted retention qualification

The internal maintenance API prepares one named generation for retirement. Its plan identifies the import attempt, input digest, checkpoint count, and current blockers. Applying an eligible plan rechecks them inside the TDB2 transaction that removes the generation. Every scope protects its current generation and its previous distinct generation. Multiple explicit owner pins can independently protect the same history. Removing a pin releases only that owner's reference.

The reader process holds a renewable lease while it serves its pinned generation. Each API query checks its pin before returning evidence. Importers must present a live grant in each batch and seal transaction. The default lease lasts two minutes by Fuseki's clock and renews every 30 seconds. A disconnected process that outlives its lease loses its grant. Retrying an unfinished upload acquires a fresh token. A cooperating reader needs narrowly scoped write access for lease bookkeeping at the backend. End users still access the read API.

Retirement deletes the selected generation's memberships, native edges and rank blocks. A shared assertion body survives while any other named generation references it. Any live importer in the database pauses retirement because that importer may be about to reference an existing body. After a successful retirement, the receipt acknowledges repeated requests. Historical queries in a scope that previously published the generation report its retirement. A reclaimed unfinished upload can start again from the same verified input.

These operations require a private dataset whose readers, publishers and importers all use the coordinated protocol. Drain older processes before enabling maintenance. Generations created before retention tracking are ineligible for deletion. An unfinished legacy journal blocks collection until its uploader completes. The resumed importer recognizes the original input key, while newly tracked stages require the lease-aware protocol key. A deployment can schedule budget-based selection after publication. The budget is independent of the local cache configuration.

### Preview and run a hosted history policy

From a built source checkout, point the maintainer command at the private Fuseki dataset on loopback. The policy applies across repositories and scopes in that dataset. Put the following in `hosted-history.json` for a 10 GiB logical target. Use `{"mode":"indefinite"}` to retain all history.

```json
{ "mode": "target", "maxBytes": 10737418240 }
```

```sh
pnpm exec tsx scripts/agent-read-study/history.ts preview http://127.0.0.1:3030/weftlet hosted-history.json
pnpm exec tsx scripts/agent-read-study/history.ts maintain http://127.0.0.1:3030/weftlet hosted-history.json
```

`preview` reads the inventory. `maintain` makes a fresh selection and applies the guarded retirements. Schedule the second command in a maintenance job with private dataset access. Publishing can complete regardless of whether that job runs. A changed published set or a newly protected candidate stops a stale removal. Each completed retirement has a durable receipt. Rerun maintenance to evaluate the remaining history after interruption.

The target counts the UTF-8 text of RDF subjects, predicates and objects in retained published generation graphs and their referenced default-graph proof triples. The byte formula for each triple is the UTF-8 length of `STR(subject)`, `STR(predicate)` and `STR(object)` added together. Graph names, datatype IRIs and language-tag suffixes are excluded. The calculation counts each stored proof body once across all published owners. `namedBytes` is the cost of a generation's own graph. `referencedBodyBytes` includes all its proof bodies and `exclusiveBodyBytes` includes only bodies it alone references among published generations. Staging, catalogs, receipts, internal RDF indexes, journals and filesystem allocation are outside this logical target. A proof can still be retained physically by an unpublished stage.

The oldest first-publication time recorded by Fuseki takes priority, with graph ID as a stable tie-breaker. Earlier unregistered generations count toward the total and stay protected. The preview lists current blockers, the projected bytes released by each selection, the protected minimum and any overage after selection. Targets apply to retention; a single current graph can exceed the configured value and remain usable.

To measure actual space on a private disposable volume, run:

```sh
FUSEKI_JAR=/path/to/fuseki.jar bash scripts/agent-read-study/run.sh --budget-volume
```

The study stops Fuseki before each disk measurement, runs offline TDB2 compaction inside its temporary directory, then restarts and verifies the current proof and retained history. Ordinary budget maintenance leaves database compaction to the operator. [Measured results](../../docs/VALIDATION.md#december-8-2026--hosted-history-budget-and-physical-compaction)

## How the reader works

The importer writes native RDF edges and the [generation-specific memberships and shared proof bodies](../generation-study/README.md). Alongside those it writes ordered, compressed ranking blocks. The index format is versioned. Adding a required ranking field calls for a new format and regeneration from saved evidence. The manifest binds their digests, lengths, counts and order to the generation’s evidence digest. Each API reader opens one immutable generation. Both MCP and the browser query that same read service.

On its first impact query the process reads batches of up to eight ranking blocks and verifies their checksums for the **whole generation**. Concurrent requests for that pin share the load. The toolkit uses the same traversal and ranking code as the filesystem reader, then fetches the complete cited assertions selected for the page from Fuseki. Subsequent queries reuse the in-memory index and repeat ranking. Path queries use native edges and fetch only the returned proof bodies. CPU, memory, cold transfer and the additional index storage still grow with graph size.

Use `--larger` after the endpoint to include twelve extra indexed TypeScript modules across the three domains. It requires another fresh disposable dataset. Both runs keep the same anchor, page size, depth and independent owner-to-worker assertions. They also test concurrent cold requests on a restarted reader and concurrent first/continuation pages on a warm reader.

The reported query bytes count decoded SPARQL HTTP response bodies received by the API during those requests, including the base64 block literals. The separate index-byte count measures only those base64 literals. Reader startup metadata and HTTP headers are outside that measurement. Each timing is one shared-host observation. Production configuration, sustained load, project authorization and retention during active reads remain open. The default intent page is persisted. Other catalog facets, literal search and continuations reuse the verified ranking index. The returned representative nodes and citations come from their complete saved assertions.

[Hosted backend decision](../../docs/GRAPH-BACKEND-EVALUATION.md)

## Recorded run

November 30, 2026, Linux, Fuseki 5.6.0. Both independent commits had 15,537 facts. All four citations were present in a 12-fact impact page at depth three. Path search retrieved the same four proof bodies in three work pages. A whole-snapshot restore was unnecessary during these reads, but ranking still fetched all 5,185 reachable bodies to return 12. The first impact call took 18.9 seconds on a shared development host. This is the pre-index baseline. [Validation record](../../docs/VALIDATION.md)

With the batched index reader the same first page took 886 ms and fetched twelve full proof bodies. The larger corpus reached 10,404 of 31,194 facts and fetched twelve full proofs in 1,689 ms. Both runs passed the cold and warm concurrency, filesystem-oracle and browser checks. [Transfer measurements](../../docs/VALIDATION.md#november-30-2026--fuseki-impact-reader-implementation)

## Back up and recover a private hosted dataset

Run these source-checkout commands on the TDB2 host with Python 3.9+, Java 21 and the pinned Fuseki 5.6.0 server jar. Stop import, publication and maintenance jobs, drain the API readers and stop Fuseki. The dump takes Jena's exclusive database lock. Choose administrator-controlled paths, with the backup on independent private storage. The backup contains evidence across every repository in this dataset.

```sh
export FUSEKI_JAR=/opt/jena/jena-fuseki-server-5.6.0.jar
python3 scripts/agent-read-study/recovery.py backup /srv/fuseki/tdb /mnt/private-backups/weftlet-dec08
```

Keep the printed SHA-256 of the uncompressed N-Quads in a trusted recovery record along with the service version, expected scope heads and evidence digests. Restart the original service once the backup completes. The gzip archive contains the default graph, generation graphs, proofs, indexes, publication catalog and retirement records. Back up deployment configuration and access controls separately using your existing private configuration and secret stores.

For a recovery drill, provision a fresh volume and choose a new directory underneath its mount point. Use the independently recorded digest. Account for the restored TDB2 indexes and its transaction journal when sizing the destination.

```sh
python3 scripts/agent-read-study/recovery.py restore \
  /mnt/private-backups/weftlet-dec08/dataset.nq.gz /mnt/fresh-volume/recovery "$EXPECTED_NQUADS_SHA256"
```

Restore verifies the archive before allocating a database, then hashes the stream again during loading. Jena rebuilds its physical indexes. Service configuration, credentials and namespace-prefix preferences require separate backups. Only a complete load matching the pinned digest produces `recovery/tdb`. A failed backup can leave `dataset.partial`, and a failed restore can leave a full-size `incomplete` directory. Inspect that operation's output before removing it. Retry into a new directory. Compression provides no encryption. Protect the archive in transit and at rest.

Start an isolated private Fuseki instance on the recovered `tdb` and point a fresh read service at it. Verify the recorded current and rollback identities, owner pins, retirement receipts and an exact cited assertion through the viewer and MCP. Cut over only after those checks pass and writers to the old endpoint are fenced. Keep the previous volume available for rollback. Writes made after the backup require a separate replay or a newer backup before cutover.

The Linux `--budget-volume` study above exercises these commands on a public dataset and opens the restored UI using `WEFTLET_BROWSER_EXECUTABLE` (sandboxed Chrome or Chromium). [Validation record](../../docs/VALIDATION.md#december-8-2026--hosted-dataset-backup-and-recovery)

## Publish with a free-space floor

The installed publisher runs next to the private Fuseki service. It needs loopback SPARQL access and a local view of the **actual dataset directory**. Mount that directory read-only into the publisher if it runs in another mount namespace. The operator must match the endpoint to the mounted directory. Use the standard single-filesystem TDB2 layout, including its active data directory and index files. The publisher refuses a linked active data directory or a generation on another device.

Create a private settings file for the target database, repository and scope. Choose the reserve from the measured batch, journal and concurrent-write overhead on that installation. This example reserves 1 GiB.

```json
{
  "endpoint": "http://127.0.0.1:3030/weftlet",
  "repository": "example/orders",
  "scope": "ci",
  "volume": "/srv/fuseki/tdb",
  "minimumAvailableBytes": 1073741824
}
```

From the built checkout, pass the snapshot-only CI bundle and its trusted manifest digest. Use `new` for the first publication in the scope.

```sh
pnpm exec tsx scripts/agent-read-study/publish.ts publisher.json "$BUNDLE_DIR" "$MANIFEST_SHA256" new
```

Save the returned `revision` with the deployment record. Supply that exact revision as the last argument when publishing its successor. The publisher verifies the bundle and repository, checks available bytes before new staging writes, and checks again before advancing the head. On a floor refusal, the previous publication remains readable. Free capacity on the dataset volume and repeat with the same bundle, digest and expected head. A partial stage resumes from its committed checkpoints.

The reserve is independent of the eligible-history target. It has no maximum graph size. Disk availability is sampled between transactions. Peak space for a transaction, unrelated writers and filesystem failures still require operating headroom and independent backups. This command assumes trusted private operators on one host; see the [installed-service guide](../../docs/guides/HOSTED-FUSEKI.md) for authenticated deployment.

### Measure one generation by publication phase

Run `FUSEKI_JAR=/path/to/fuseki-server.jar bash scripts/agent-read-study/run.sh --single-volume` on Linux with GNU core utilities. To measure a particular filesystem, set `TMPDIR` to an existing directory on it with room for the public fixture and temporary database. The runner creates and removes its own study directory.

This mode publishes one indexed public generation into a fresh database. JSON samples report allocated file bytes by basename immediately before the first fact, ranking and metadata writes, and after sealing. Directory totals at shutdown and after offline compaction also include directory allocation. Live phase samples are checkpoints in time and may miss peaks. The runner reopens the compacted volume and verifies the original scoped revision and exact cited assertion.


For an A/B measurement, run the study driver against an empty disposable dataset in each checkout. In the control checkout, invoke `pnpm exec tsx scripts/agent-read-study/one-generation.ts "$endpoint" "$work" publish` with the dataset rooted at `$work/tdb`. Preserve the generated public `bundle/` and `one-generation.json`, and record the SHA-256 of `bundle/manifest.json`. Copy those two outputs into a fresh study directory with its own empty TDB2 dataset. In the candidate checkout, use `replay "$manifest_sha256"` in place of `publish`. Replay validates the pinned bundle and compares the exact proof and scoped revision to the control. After shutdown, offline compaction and restart, invoke the driver with `verify` in each workspace.
