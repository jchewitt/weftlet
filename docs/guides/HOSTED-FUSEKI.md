# Serve a saved graph from Fuseki

Use this deployment when agents and developers need the same persistent graph. Your CI producer exports an immutable snapshot. The publisher verifies it, stages its RDF edges and search index in a private Fuseki/TDB2 dataset, then advances the head for one repository and scope. A reader serves that generation to the browser, HTTP clients and MCP. The reader host needs the installed toolkit and the database. The source checkout and model credentials stay in CI.

## Start a reader

Publish a generation and record its snapshot ID, content digest and revision. The same settings file identifies the reader's endpoint, repository and scope. [Publication and retry instructions](HOSTED-PUBLICATION.md)

```sh
weftlet hosted status --settings publisher.json
weftlet hosted serve --settings publisher.json --port 4173
```

Open the reported loopback URL. For another machine, forward that port over SSH. The reader selects the head once at startup and holds a renewable lease while serving. Restart it after publishing a successor to move clients to the new generation. Use `--snapshot "$SNAPSHOT_ID"` to serve an explicitly selected generation retained in this scope. A second reader can keep serving an older generation during cutover. For the MCP pin, use the snapshot manifest’s `contentDigest`. Compare it with the `contentDigest` printed by the reader on startup. The publisher’s `evidenceDigest` identifies its index and the bundle’s `manifestSha256` verifies the transfer.

```sh
weftlet-mcp --graph-url http://127.0.0.1:4173 --snapshot "$SNAPSHOT_ID" --content-digest "$CONTENT_DIGEST"
```

In the viewer, start in intent, contracts, implementation or evidence. Search by a fragment of a label, ID or source path. Open a relationship and its saved assertion to see its citation and authority. The agent can inspect that same assertion with `graph.fact`. First use of a custom catalog or impact query can load the checked ranking index for the generation into memory. A path query can read reachable topology up to its depth limit before applying the work-page limit. A neighborhood query can read every incident proof at a hub before selecting a page. Measure cold and warm latency and memory for those queries on representative anchors. [Agent setup](AGENTS.md#use-a-self-hosted-snapshot)

## Share one reader across pull requests

Starting in 0.18.0, `--history-readers` lets one service answer requests for
multiple retained snapshots. A reader still serves one pinned graph by default.

Use one reader for development and CI when **every client may read every retained
publication in the same repository and publication scope**. This includes older
evidence and future publications in that scope. Give separate access groups
separate scopes, credentials and listeners. A snapshot ID is a selector, never
an access credential.

Keep publisher credentials, graph tokens and private evidence out of jobs that
run untrusted PR code. Follow the [CI trust boundaries](CI.md) and run the reader
client in a trusted review job.

1. In a trusted job, choose the exact reviewed commit (PR head or test merge).
   Generate and validate the snapshot once. Keep its commit, snapshot ID and
   `contentDigest` together in a trusted job artifact. Verify that the manifest
   commit matches the intended review before starting agents.
2. [Publish the export](HOSTED-PUBLICATION.md) to the same repository and
   scope as the reader. Serialize publication or check the expected revision
   before each head change. Every successful new publication advances **that
   scope's head**, including a PR publication. Use a dedicated review scope if
   the main deployment's head must advance only on main merges.
3. On the host, select the default snapshot explicitly so a service restart
   cannot accidentally select the most recently published PR. Enable up to
   two additional live readers in this example.

   ```sh
   weftlet hosted serve --settings publisher.json --snapshot "$DEFAULT_SNAPSHOT_ID" \
     --history-readers 2 --port 4173
   ```

4. Give each reviewer the same service URL and its own exact pin. This example
   uses the loopback service or an SSH forward. For HTTPS, use the authenticated
   proxy settings below. A matching JS client takes the same `snapshotId` and
   `contentDigest` fields.

   ```sh
   weftlet-mcp --graph-url http://127.0.0.1:4173 \
     --snapshot "$REVIEW_SNAPSHOT_ID" --content-digest "$REVIEW_CONTENT_DIGEST"
   ```

The unqualified viewer stays on the startup snapshot. To inspect a retained
publication, open a new tab at `http://127.0.0.1:4173/#snapshot=review-id`
with the actual URL-encoded ID. The viewer requests `/explorer.json?snapshot=review-id`
and checks the returned identity. Protect proxy logs containing snapshot IDs.
The existing query endpoint selects the snapshot from `params.snapshotId`.
Missing, retired or out-of-scope snapshots fail closed. Rerun against a newer
commit with a new pin and fresh pagination. Hosted reads alone cannot certify
the working tree.

`--history-readers` accepts 1–8 extra readers. Start small and measure memory
with representative impact queries. Each warm generation can hold its own
ranking index. Concurrent requests for the same ID share an opening and lease.
Idle entries close after one minute or sooner under capacity pressure, starting
with the least recently used. Active requests keep their reader. HTTP 429 means
retry the same pin when a slot is available. An idle MCP session does **not**
protect history from retirement. Arrange retention for the full review window
and preserve the export for recovery.

No schema migration, reindex or hydration is needed to read an existing
retained publication. Omit the flag to restore single-snapshot access.
Automatic PR/commit lookup, publication scheduling and retirement on PR closure
remain outside this reader. Local file and verified bundle readers are unchanged.

### Monitor the startup reader and verify retained evidence

Use these checks with the updated toolkit on the reader host. A database ping
only checks the database process. Point the API health check at `GET /readyz`
with the same origin and authentication as a graph request. The
[Compose example](../examples/hosted-fuseki/compose.yaml) checks the internal
listener with the configured Host and bearer credential. Also check the public
URL through your proxy to exercise TLS and routing.

Readiness checks the startup pin and lease, reads one checksummed assertion
when facts exist, then rechecks the pin. Only HTTP 200 with `{"ready":true}`
is ready. HTTP 503 reports a failure category. HTTP 429 means capacity is
busy. Authentication or proxy failures also need investigation. A successful
probe samples one generation. Check the exact assertions reviewers depend on
separately.

When a read encounters an expired lease, concurrent requests share one attempt
to reopen the **original snapshot ID** in its repository and scope. The new
reader must match the original publication graph, saved envelope, evidence
summary and ranking digest. The service retries the entire read once. A
superseding head never replaces the startup pin during recovery. If the
original was retired, restore the reviewed evidence or explicitly deploy a
new pin. Transport errors do not trigger lease replacement. The reader never
publishes, hydrates or runs a model to repair a read.

Capture trusted references once from the independent local producer. Keep the
JSON files private. Each must contain a present assertion with its original
snapshot and provenance.

```sh
weftlet graph fact --snapshot "$DEFAULT_SNAPSHOT_ID" --fact "$DEFAULT_FACT" --json > startup.json
weftlet graph fact --snapshot "$REVIEW_SNAPSHOT_ID" --fact "$REVIEW_FACT" --json > review.json
```

On the monitoring host, supply `WEFTLET_VIEWER_TOKEN` through secret management
for authenticated readers. Use HTTPS, or HTTP on loopback only. No database
credentials or local graph are needed.

```sh
weftlet hosted check --graph-url "$READER_URL" \
  --reference startup.json --reference review.json
```

Each of 1–16 references gets a separate result, even after an invalid file,
timeout or failed comparison. Only the selectors and read credential travel
to the service. Redirects are refused. Allow up to 60 seconds per request,
8 MiB per reference or response and 32 KiB per query. The command exits
nonzero if any check fails. It reports ordinals, HTTP status, category and
elapsed milliseconds without printing assertions, paths or credentials.

* `match` verifies snapshot ID, commit, configuration digest, ordered scope,
  content digest and the complete saved fact including citation and authority.
* `lease` means a lease could not be held. Check the pinned generation and
  database availability. `unavailable` can signal a missing publication.
* `transport` covers reader or upstream connection failures and timeouts.
  Check networking and service logs. For `http`, check status, credentials,
  proxy and reader scope.
* `comparison` signals different evidence or failed integrity checks. Keep
  traffic on a verified reader while investigating. Check `invalid-reference`,
  `invalid-response` and `response-too-large` against the file and API limits.

### Check two reviews before switching traffic

Choose two retained publications A and B with different snapshot IDs in the
same scope. Record one distinguishing assertion and its citation from each
trusted export. Keep the current reader running while testing a second listener.

1. Start the new listener with A as its explicit default and two extra readers.
   In the [Compose example](../examples/hosted-fuseki/compose.yaml), add
   `--snapshot`, the ID of A, `--history-readers` and `2` as four separate
   arguments to the API service command. Keep the authenticated proxy settings.
2. Run two MCP processes against the same URL with separate ID and digest pairs.
   Use `graph.fact` to compare each proof and citation with its source. Check the
   default viewer against A and the selected viewer tab against B.
3. Replay a bounded `impact.scan` against the matching local snapshot. Compare
   the ordered assertion IDs. Confirm that B rejects a continuation from A
   and that an unknown snapshot fails without returning the default graph.
4. Restart the test listener and repeat both reads. Measure peak memory and
   cold and warm latency before switching clients. To revert, route traffic
   to the original reader and pause reviews needing unavailable snapshots.

## Run behind HTTPS

Use a dedicated HTTPS origin. Set `WEFTLET_VIEWER_TOKEN` in the service secret store to a random credential of 32–256 printable ASCII characters without spaces. The browser uses HTTP Basic with username `weftlet` and the credential as its password. MCP uses the same value as a bearer token. Give it only to readers cleared to see all saved evidence for this scope. Configure your TLS proxy to preserve the original Host and Authorization headers, and forward only to the Weftlet HTTP service. Keep the Fuseki update endpoint private.

```sh
weftlet hosted serve --settings publisher.json --public-origin https://graph.example.org --port 4173
```

The native service binds to loopback by default. A container behind the proxy can set `--listen-host 0.0.0.0` with the authenticated HTTPS origin. Each process uses one project credential and serves one snapshot by default. Use separate services for different access groups.

## Optional Docker Compose deployment

The example runs Fuseki 5.6.0 and the toolkit on a shared private loopback interface. Only the authenticated Weftlet API port is forwarded to the host's loopback. TDB2 uses a named volume. The publisher mounts the data directory read-only to measure real headroom and sends writes through the private Fuseki endpoint. Native deployments use the same CLI. [Compose files](../examples/hosted-fuseki/compose.yaml)

1. Copy the example directory, **including its hidden build-context allowlist**, to a private deployment directory. From that directory, obtain the two archives for your exact reviewed release and the pinned Jena jar. Compare the npm integrity values to the release record. The Fuseki image build checks the jar's SHA-256.

   ```sh
   mkdir archives bundles
   npm pack --pack-destination archives "@weftlet/core@$VERSION" "@weftlet/toolkit@$VERSION"
   curl -fL https://repo.maven.apache.org/maven2/org/apache/jena/jena-fuseki-server/5.6.0/jena-fuseki-server-5.6.0.jar -o jena-fuseki-server.jar
   ```

2. Copy a verified producer export to `bundles/first`. Create `settings.json` using the publication guide. In this example set `endpoint` to `http://127.0.0.1:3030/weftlet` and `volume` to `/data/tdb`. Select your repository, scope and disk reserve. Grant the publisher container's node user read access to the bundle and settings. Set `WEFTLET_PUBLIC_ORIGIN` and `WEFTLET_VIEWER_TOKEN` via your deployment environment. The example targets standalone Docker Compose. For a Portainer-managed Docker host, build on that host and supply the complete project directory. Swarm and Portainer UI deployment remain unqualified.

3. Start the database, publish, then start the API.

   ```sh
   docker compose --profile operator build
   docker compose up -d --wait fuseki
   docker compose --profile operator run --rm publisher hosted publish \
     --settings /etc/weftlet.json --bundle /bundles/first \
     --expect-digest "$MANIFEST_SHA256" --expect-head new
   docker compose up -d api
   ```

4. Point the proxy at host loopback port 4173 (override using `WEFTLET_PORT`). For an update, publish with the expected prior revision and restart the API after checking the new receipt. Keep the same Compose project name and named database volume when recreating services. Stop publishers and readers before performing a cold backup. [History policy, compaction and verified recovery](https://github.com/jchewitt/weftlet/tree/main/scripts/agent-read-study#back-up-and-recover-a-private-hosted-dataset)

## First live test on an existing project

Use a private evaluation scope and a saved snapshot whose local answers you already trust. Export it once. Record both package versions, registry integrities, producer commit, snapshot ID, evidence digest, manifest SHA-256 and scoped revision. Read one owner assertion and one implementation or consumer assertion through the local reader, hosted MCP and hosted viewer. Compare the complete fact, citation and authority. Repeat a bounded impact or path query using its original limits, then restart the service and verify that the same snapshot and proofs return. For a successor, verify a newly started reader sees the expected new head and a still-pinned reader keeps its original generation.

Record import time, free space before and during staging, settled volume use, and first and repeated query latency. Share counts, timings and pass/fail results. Keep private evidence and access credentials on the project host.
