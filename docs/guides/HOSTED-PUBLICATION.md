# Publish a saved graph to private Fuseki

Toolkit 0.17.0 adds publication of a verified snapshot bundle to Apache Jena Fuseki 5.6.0 with TDB2. A producer exports a committed graph in CI. An operator on the database host installs the toolkit and publishes those saved bytes. The host needs Node 24 and local access to the private database. Extraction credentials and the source checkout stay on the producer.

1. On the producer, export the snapshot and record the returned `manifestSha256` in trusted deployment configuration. Transfer the bundle to private storage on the host.

   ```sh
   weftlet snapshot export --config context-graph.config.json --snapshot "$SNAPSHOT_ID" --output graph-bundle
   ```

2. Start your private Fuseki/TDB2 service with a persistent volume. Configure a loopback dataset with SPARQL query and update enabled. Restrict that endpoint to trusted host processes. Create a JSON file for the publisher. The repository value must match the bundle. Pick a scope that CI will use across publications.

   ```json
   {
     "endpoint": "http://127.0.0.1:3030/weftlet",
     "repository": "example/orders",
     "scope": "ci",
     "volume": "/srv/fuseki/tdb",
     "minimumAvailableBytes": 1073741824
   }
   ```

   Point `volume` at the actual TDB2 root for that endpoint. The operating model uses a single filesystem for the active database directory, indexes and journal. A colocated container can mount the directory read-only. Configure headroom for concurrent writers, staging and journal growth. The example reserves 1 GiB. The floor applies between transactions. History retention has its own policy.

3. From the installed toolkit, publish the first generation. Save the resulting snapshot ID, evidence digest and scoped revision with the deployment.

   ```sh
   weftlet hosted publish --settings publisher.json --bundle graph-bundle \
     --expect-digest "$MANIFEST_SHA256" --expect-head new
   ```

4. For each successor, pass the revision you intend to replace. Read the current revision and registered snapshot identity with the status command.

   ```sh
   weftlet hosted status --settings publisher.json
   weftlet hosted publish --settings publisher.json --bundle next-graph-bundle \
     --expect-digest "$NEXT_MANIFEST_SHA256" --expect-head "$EXPECTED_REVISION"
   ```

The bundle input limit defaults to 2 GiB. For a reviewed larger export, pass `--max-bytes <bytes>` to both export and publication (up to 16 GiB). This transfer bound is separate from the filesystem reserve and history policy. On older published data without an explicit snapshot registration, status returns `snapshotId: null` with the verified revision and evidence digest.

During assertion staging the publisher sends up to four original checkpoint operations per transaction. The joined statements have a 2 MiB UTF-8 packing limit before the fixed SPARQL prefix. An individual operation already larger than that limit travels alone. Disk headroom is checked before each transaction. Each operation retains its checkpoint ID and guards, including on resume from a single-checkpoint writer. Acknowledged writes count requests, while reused or submitted parts count individual checkpoints. The publisher encodes long metadata strings as shorter SPARQL tokens and stores their original values.

If staging fails while holding a writer lease, the publisher reports the phase, checkpoints reused, and writes acknowledged by the server. A transaction can commit before its acknowledgement reaches the client. If lease cleanup also fails, its error follows the original staging error. Keep both messages, the pinned bundle manifest, and the filesystem measurements when investigating a failed publication.

After interruption or a low-space refusal, restore host capacity and retry the identical input and expected revision. The import reuses verified checkpoints. An unchanged replay of a completed transition returns its original receipt. A competing head change requires checking which deployment won and choosing whether to proceed with the new head. The manifest digest authenticates the bundle bytes relative to your trusted deployment record. The evidence digest identifies the indexed generation. The revision identifies the transition for this repository and scope.

Start the installed reader for the published scope and connect your browser and MCP client. [Serve a saved graph from Fuseki](HOSTED-FUSEKI.md). The bundle reader can also use the original producer export. The source checkout includes offline backup and restore tooling. [Serve a verified bundle](../VIEWER.md#serve-ci-evidence-from-another-machine) · [Hosted implementation and qualification](../SELF-HOSTED-GRAPH-PLAN.md)

## Maintain a shared dataset

**Candidate after 0.18.2.** The installed CLI exposes logical history maintenance for a dedicated Weftlet dataset. Use an operator account on the database host with the same private publisher settings, including the actual TDB2 volume. The configured repository and scope verify a live published revision. **The history policy covers every repository and every scope in this dataset.** Only a trusted dataset administrator should perform this operation.

### Online review and expiration

Start with `{"mode":"indefinite"}` in `hosted-history.json` for an inventory. For a bounded policy, use a separate file containing e.g. `{"mode":"target","maxBytes":10737418240}`. Run preview again after editing.

```sh
weftlet hosted history preview --settings publisher.json --policy hosted-history.json > review.json
```

Review `preview.generations`, `blockers`, `selected`, `protectedBytes`, `remainingBytes`, `overTargetBytes`, disk reserve and the exact plan ID. The target counts published RDF term bytes. Each generation retains its named edges, membership and search data. Shared proof bodies count once and become reclaimable only after their final reference. Publication records, partial imports, TDB2 indexes, transaction pages, backups and filesystem allocation have separate costs. This inventory can be expensive. If a query times out, stop and diagnose before any application.

After checking backups and authorizing all listed retirements, supply the reviewed ID from the same target policy.

```sh
weftlet hosted history apply --settings publisher.json --policy hosted-history.json \
  --dataset-wide --expect-plan "$REVIEWED_PLAN_ID"
```

The command calculates a new preview, checks the review digest and rechecks free space and anchor revision before each retirement. Current heads, rollback generations, pinned evidence, live leases and unregistered history stay protected. Readers can remain online. Pause writers to avoid contention. The database checks retirement eligibility transactionally. Earlier retirements can complete before a later one is blocked. Preserve receipts and preview again after interruption or any state change. A low-space veto can block even logical removal because updates need working space. Unfinished imports require separate recovery.

### Physical capacity and downtime

TDB2 can allocate **more** disk while removing generations. Record actual volume free bytes and physical allocation before, during and after import, retirement and compaction. Track completed generations and failed staging separately. Estimate the next peak from the largest measured overlapping growth, plus the journal, concurrent workloads and recovery reserve. For example, a 54 GiB live database with a measured 14 GiB peak increase and a 6 GiB emergency reserve needs at least 74 GiB before any same-volume backup or compaction overlap. Substitute your own measurements. A past compacted size alone cannot predict the next peak.

1. **While online**, watch free space and check `hosted status` against the expected revision. Through authenticated MCP, fetch a known saved fact and compare its ID, citation and snapshot digest. Use a second protected historical proof when serving history. Repeat after restart. Container liveness alone says nothing about authorization or query results.
2. **Offline**, pause jobs, drain readers and stop Fuseki. Use the pinned [source checkout backup and restore procedure](https://github.com/jchewitt/weftlet/tree/main/scripts/agent-read-study#back-up-and-recover-a-private-hosted-dataset). Keep the trusted N-Quads digest and configuration off-volume. Prove a restore in a fresh directory, reconnect a private reader and compare current and protected historical evidence before replacing anything.
3. For compaction use Jena 5.6.0's `tdb2.tdbcompact --loc=/path/to/tdb` on an exclusively owned stopped database with space for old and new data. Keep the previous generation and verified independent backup through checks. Reclaim the old allocation only through a reviewed Jena maintenance or verified volume replacement procedure. The disposable benchmark uses `--deleteOld` to measure settlement. Keep that shortcut out of production rehearsal.
4. On disk exhaustion pause writes, add space or restore onto a larger volume. Preserve the database and journal, check the last acknowledged revision and query a known proof. Inspect outstanding imports and publication receipts before resuming the same verified bundle with the original head precondition. A timeout can leave a committed transaction. Never patch TDB2 data files or clear an unknown lease to make room.
