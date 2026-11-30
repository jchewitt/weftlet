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
- A generation becomes readable by ID only after publication. A missing assertion body, a missing selected native path edge and a revoked publication marker are exercised separately from genuine absence.

## How the reader works

The importer reuses the [shared payload layout](../generation-study/README.md). Each generation stores its membership, ordinal, envelope, evidence digest and small read summaries. The database also indexes the toolkit’s normalized search text per payload. Each API process receives only a query endpoint and optional pin. The stdio MCP server and browser use the same HTTP service.

For symbol-anchored impact scans, SPARQL finds matching memberships, expands incident nodes and returns the reachable records in their original order to the existing ranker. Coverage and declared-capability summaries come from the whole generation. Path queries transfer compact selected edges and fetch complete records for the resulting proofs. The study prints full payload counts separately from the size of the returned page. Path step limits govern the public traversal and its cursor. Underlying database work can exceed those limits.

This is a loopback, single-publisher qualification with trusted, immutable staged projections. The test publisher verifies complete records before it advances the head. Production use still needs authorization on each project and historical read, coordinated publication/retirement, broader query coverage, and concurrent workload measurements. The study supports symbol-anchored impact, paths, exact facts, neighborhoods and the initial intent catalog. Packaged backend configuration remains a separate milestone.

[Hosted backend decision](../../docs/GRAPH-BACKEND-EVALUATION.md)


## Recorded run

November 30, 2026, Linux, Fuseki 5.6.0. Both independent commits had 15,537 facts. All four citations were present in a 12-fact impact page at depth three. Path search retrieved the same four proof bodies in three work pages. A whole-snapshot restore was unnecessary during these reads, but ranking still fetched all 5,185 reachable bodies to return 12. The first impact call took 18.9 seconds on a shared development host. Prioritize reducing this transfer while retaining the exact ranking, coverage and continuation behavior, then measure on a larger graph under concurrency. [Validation record](../../docs/VALIDATION.md)
