"""Stage both generated snapshots in an empty disposable dataset. Publication happens in the gate."""
import argparse
import base64
import hashlib
from http.client import HTTPConnection
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "generation-study"))
from layout import PREFIX, generation, literal, rows
from run import batches, restore


class Dataset:
    def __init__(self, endpoint):
        url = urlsplit(endpoint)
        if url.scheme != "http" or url.hostname != "127.0.0.1" or url.path != "/study":
            raise ValueError("Expected a disposable loopback /study dataset")
        self.port = url.port

    def post(self, operation, body):
        # The qualification owns a local-only server; send fixture bytes only to that listener.
        conn = HTTPConnection("127.0.0.1", self.port, timeout=120)
        try:
            conn.request("POST", "/study/" + operation, body.encode(), {
                "Content-Type": "application/sparql-" + operation,
                "Accept": "application/sparql-results+json" if operation == "query" else "*/*",
            })
            response = conn.getresponse()
            if not 200 <= response.status < 300:
                raise ValueError(f"Local Fuseki {operation} failed (HTTP {response.status})")
            return response.read()
        finally:
            conn.close()

    def query(self, query):
        reply = self.post("query", query)
        return [{k: v["value"] for k, v in r.items()}
                for r in json.loads(reply)["results"]["bindings"]]

    def write(self, entries):
        for statement in batches(entries, 512000):
            self.post("update", PREFIX + statement)


def stage(endpoint, directory):
    db = Dataset(endpoint)
    occupied = db.query("SELECT * WHERE { { ?s ?p ?o } UNION { GRAPH ?g { ?s ?p ?o } } } LIMIT 1")
    if occupied:
        raise ValueError("Study requires a fresh database")
    known = set()
    for tag in ("a", "b"):
        snapshot = json.loads((directory / (tag + ".json")).read_bytes())
        projection = json.loads((directory / (tag + "-projection.json")).read_bytes())
        graph = generation(snapshot)
        db.write(rows(snapshot, True, known))
        for block in projection["summary"]["impactIndex"]["blocks"]:
            digest = block["digest"]
            data = (directory / (digest + ".rank")).read_text()
            db.write([f"GRAPH {graph} {{ <urn:weftlet:rank:{digest}> <urn:weftlet:rank:block> {literal(data)} }}"])
            stored = db.query(f"SELECT ?bytes WHERE {{ GRAPH {graph} {{ <urn:weftlet:rank:{digest}> <urn:weftlet:rank:block> ?bytes }} }}")
            if len(stored) != 1 or hashlib.sha256(base64.b64decode(stored[0]["bytes"], validate=True)).hexdigest() != digest:
                raise ValueError("Staged ranking block differs from verified input")
        missing = db.query(PREFIX + f"""SELECT ?slot WHERE {{
          GRAPH {graph} {{ ?slot w:payload ?body }}
          FILTER NOT EXISTS {{ ?body rdf:subject ?s ; rdf:predicate ?p ; rdf:object ?o . GRAPH {graph} {{ ?s ?p ?o }} }}
        }} LIMIT 1""")
        if missing:
            raise ValueError("Missing staged native edge")
        # Full record reconstruction verifies the staged generation before the publication marker.
        restore(db, snapshot, True)
        summary = projection["summary"]
        db.write([f"GRAPH {graph} {{ {graph} w:rankDigest {literal(projection['rankDigest'])} ; w:summary {literal(json.dumps(summary))} ; w:digest {literal(summary['digest'])} }}"])
        # Only the trusted importer can seal staging. A partial load has no seal.
        expected = {"summary": json.dumps(summary), "rank": projection["rankDigest"], "digest": summary["digest"]}
        stored = db.query(PREFIX + f"SELECT ?summary ?rank ?digest WHERE {{ GRAPH {graph} {{ {graph} w:summary ?summary ; w:rankDigest ?rank ; w:digest ?digest }} }}")
        if stored != [expected]:
            raise ValueError("Staged metadata differs from verified input")
        db.write([f"GRAPH <urn:weftlet:publication:v1> {{ {graph} <urn:weftlet:publication:verifiedDigest> {literal(summary['digest'])} }}"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("endpoint")
    parser.add_argument("directory", type=Path)
    if not __debug__:
        parser.error("Validation requires ordinary Python without -O")
    args = parser.parse_args()
    stage(args.endpoint, args.directory)
