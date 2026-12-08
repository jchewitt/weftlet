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

## Run behind HTTPS

Use a dedicated HTTPS origin. Set `WEFTLET_VIEWER_TOKEN` in the service secret store to a random credential of 32–256 printable ASCII characters without spaces. The browser uses HTTP Basic with username `weftlet` and the credential as its password. MCP uses the same value as a bearer token. Give it only to readers cleared to see all saved evidence for this scope. Configure your TLS proxy to preserve the original Host and Authorization headers, and forward only to the Weftlet HTTP service. Keep the Fuseki update endpoint private.

```sh
weftlet hosted serve --settings publisher.json --public-origin https://graph.example.org --port 4173
```

The native service binds to loopback by default. A container behind the proxy can set `--listen-host 0.0.0.0` with the authenticated HTTPS origin. Each process serves one snapshot and one project credential. Use separate services for different access groups.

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
