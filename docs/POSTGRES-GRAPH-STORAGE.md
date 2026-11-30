# PostgreSQL snapshot storage prototype

**Draft status.** This adapter measures durable snapshot import and full-generation reload. The hosted milestone requires queries against persistent graph indexes. The [self-hosting plan](SELF-HOSTED-GRAPH-PLAN.md#hosted-graph-design) tracks that work.

Choose this adapter when CI publishes verified evidence and a separate service needs to open an exact generation from a shared PostgreSQL database. A team running a single service can also serve its [verified directory bundle](VIEWER.md#serve-ci-evidence-from-another-machine) directly.

## Import and serve a snapshot

Install the optional JavaScript driver alongside the toolkit on the host that runs the database commands.

```sh
npm install @weftlet/toolkit postgres@3
```

Supply `WEFTLET_POSTGRES_URL` through the server's secret manager. Remote connections verify the server certificate and hostname by default. Use `sslmode=verify-full` to state this explicitly. For a private CA, set `NODE_EXTRA_CA_CERTS` to its certificate file before starting Node. Plaintext connections are available on loopback. The adapter rejects weaker remote SSL modes, including `sslmode=require`. The viewer and MCP clients use the Weftlet HTTP endpoint. Only the service and importer need database access.

```sh
# Once per database, using a role with schema creation privileges
weftlet postgres init

# Run for each snapshot-only bundle delivered by CI
weftlet postgres import --bundle ./evidence --expect-digest "$MANIFEST_SHA256"

# Use repositoryId, snapshotId and persistedGraphDigest from the import receipt
weftlet viewer serve --postgres --repository "$REPOSITORY" --snapshot "$SNAPSHOT" \
  --expect-graph-digest "$PERSISTED_GRAPH_SHA256" --port 4173
```

Obtain the trusted manifest SHA-256 separately from the bundle, for example from the producing CI job. Import verifies the bundle and strict graph validation before publishing the metadata and facts in one transaction. A retry checks the existing generation. The repository and snapshot select the historical generation. The persisted graph digest pins the entire saved record. The service can use a role with only schema USAGE and SELECT on the two tables in `weftlet_v1`. The importer additionally needs INSERT. Follow the [authenticated reverse proxy instructions](VIEWER.md#serve-ci-evidence-from-another-machine) for remote access.

## Where the graph query runs

PostgreSQL holds one header per generation and one row per ordered assertion. Each record contains both endpoints, predicate, provenance, authority and extraction metadata. The versioned schema uses ordinary tables and a primary key on generation and ordinal. It requires no PostgreSQL extension. At startup the service verifies the complete selected generation, then builds Weftlet's in-memory indexes. Neighborhood, path and ranked impact queries share the same reader used for filesystem snapshots. Warm requests reuse the index. Each service process needs memory for its selected generation and index.

## Query the RDF with SPARQL

Export a fresh N-Quads file to load into an RDF store.

```sh
weftlet postgres export-rdf --repository "$REPOSITORY" --snapshot "$SNAPSHOT" \
  --expect-graph-digest "$PERSISTED_GRAPH_SHA256" --output ./evidence.nq
```

Each assertion has a named graph with the directed edge. The default graph describes that assertion, including its citation and authority. Load the file as a **dataset** to preserve the graph names. The following query returns the directed relationship and its supporting source together.

```sparql
PREFIX cg: <https://context-graph.dev/record#>
PREFIX rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#>
SELECT ?assertion ?from ?relationship ?to ?path ?authority WHERE {
  GRAPH ?assertion { ?from ?relationship ?to }
  ?assertion rdf:subject ?from ; rdf:predicate ?relationship ; rdf:object ?to ;
             cg:path ?path ; cg:authority ?authority .
}
```

**Choosing an engine.** Use PostgreSQL for durable snapshots with the existing Weftlet read API. For native SPARQL, Oxigraph offers an embedded store and Fuseki offers a separately operated SPARQL service with TDB2 persistence. A virtual mapping such as Ontop would need stable relational columns for RDF terms and citations plus explicit mappings. The current record schema supports exact snapshot reconstruction. SQL graph joins, virtual mappings and a live SPARQL endpoint are separate capabilities. [Oxigraph](https://oxigraph.org/) · [Fuseki](https://jena.apache.org/documentation/fuseki2/) · [Ontop](https://ontop-vkg.org/)

## Qualification

On PostgreSQL 17.12, a fresh database accepted a public TypeScript example through the verified bundle importer. Two concurrent imports produced one immutable generation. Reopening after a database restart produced a byte-identical 266,546-byte N-Quads export. Oxigraph 0.5.13 and Apache Jena Fuseki 5.6.0 with TDB2 each reopened the 1,092-quad dataset from disk. A named-graph SPARQL query returned the same 32 assertion IDs, directions, predicates, paths, authorities and complete saved records in both engines.

A separate storage probe used 561,777 public synthetic assertions from the explorer fixture. On this Linux host a direct adapter write including the graph digest took 24.3 s. In a fresh Node process, loading, verifying and indexing took 23.9 s and peaked at 1.62 GiB RSS. Twenty warm neighborhood reads of degree-two nodes took 0.13 ms median and 2.28 ms maximum. PostgreSQL reported 492 MiB for tables and indexes including the small test generations. The generated edges form a chain. Production fan-out, full bundle import at that size, external network latency, concurrent client load and native SPARQL engine performance need separate measurements.
