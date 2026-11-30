# Persistent graph read qualification

This developer study runs the shared Weftlet HTTP service twice with a fresh Node process each time. The browser walks from the intent catalog to a workflow in the built viewer. A new stdio MCP client issues the same request. All fields are compared with the filesystem response, including the saved assertions, scope, coverage, diagnostic counts and frontier. The script also exercises exact fact lookup, filtered and absent neighborhoods, and carries a one-fact continuation across the restart.

Use Node 24, a built Weftlet checkout, a sandbox-capable Chromium and a **new disposable** Apache Jena Fuseki dataset bound to loopback. Example commands, from the repository root, follow. Start the server in a separate terminal and stop it after the study.

```sh
pnpm install --frozen-lockfile
pnpm build
mkdir -p "$STUDY_DIRECTORY/tdb"
java -jar "$FUSEKI_JAR" --localhost --tdb2 --update \
  --loc="$STUDY_DIRECTORY/tdb" --port 17271 /study
```

```sh
WEFTLET_BROWSER_EXECUTABLE=/usr/bin/chromium \
  pnpm exec tsx scripts/hosted-graph-study/qualify.ts http://127.0.0.1:17271/study
```

Provisioning loads the public fixture, its exact N-Quads dataset and a compact ordering key per assertion for JavaScript UTF-16 ordering. The local test receipt supplies the evidence digest, code coverage summary, diagnostics and one precomputed default catalog page for the viewer's entry screen. On a neighborhood request, Fuseki selects the page of complete records, computes distinct neighbor and frontier counts and returns degrees for that page's nodes. The API starts with the receipt and a read endpoint. It has no snapshot-reader invocation. The tests compare results with an independently opened file store.

The trusted test publisher owns this isolated dataset. A digest marker identifies it to the reader. Verified publication, immutable read credentials, historical datasets, full catalog/search, ranked impact and storage-engine performance qualification are later slices. The study endpoint is for local qualification only.

## Run the same reader on another local SPARQL endpoint

Export the public dataset with its ordering and pin metadata to a new file. Load it into a disposable database using that engine's tools. Supply its complete query URL to the same harness. The `--query` mode sends read queries only. The harness still builds the local filesystem reference for the comparison.

```sh
pnpm exec tsx scripts/hosted-graph-study/qualify.ts --export-fixture ./study.nq
WEFTLET_BROWSER_EXECUTABLE=/usr/bin/chromium \
  pnpm exec tsx scripts/hosted-graph-study/qualify.ts --query "$LOCAL_PINNED_SPARQL_URL"
```

For the Fluree 4.2.9 trial, a local ledger used two batches of 154 named graphs and the URL ended in `/v1/fluree/query/drill:main@t:2`. The output reports complete records delivered to each API process. Query planning and database-internal scans need separate profiling. [Results and engine-specific limitations](../../docs/GRAPH-BACKEND-EVALUATION.md)
