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

Start the installed reader for the published scope and connect your browser and MCP client. [Serve a saved graph from Fuseki](HOSTED-FUSEKI.md). The bundle reader can also use the original producer export. The public recovery and retention procedures run from the Weftlet source checkout. [Serve a verified bundle](../VIEWER.md#serve-ci-evidence-from-another-machine) · [Hosted implementation and qualification](../SELF-HOSTED-GRAPH-PLAN.md)
