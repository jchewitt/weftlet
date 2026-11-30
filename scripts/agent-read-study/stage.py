"""Stage both generated snapshots in an empty disposable dataset. Publication happens in the gate."""
import argparse
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "generation-study"))
from layout import PREFIX, generation, literal, rows
from run import batches, post, restore


class Dataset:
    def __init__(self, endpoint):
        url = urlsplit(endpoint)
        if url.scheme != "http" or url.hostname != "127.0.0.1" or url.path != "/study":
            raise ValueError("Expected a disposable loopback /study dataset")
        self.endpoint = endpoint

    def query(self, query):
        reply = post(self.endpoint + "/query", query, "application/sparql-query")
        return [{k: v["value"] for k, v in r.items()}
                for r in json.loads(reply)["results"]["bindings"]]

    def write(self, entries):
        for statement in batches(entries, 512000):
            post(self.endpoint + "/update", PREFIX + statement, "application/sparql-update")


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
        # Full record reconstruction verifies the staged generation before the publication marker.
        restore(db, snapshot, True)
        summary = projection["summary"]
        db.write([f"GRAPH {graph} {{ {graph} w:rankDigest {literal(projection['rankDigest'])} ; w:summary {literal(json.dumps(summary))} ; w:digest {literal(summary['digest'])} }}"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("endpoint")
    parser.add_argument("directory", type=Path)
    if not __debug__:
        parser.error("Validation requires ordinary Python without -O")
    args = parser.parse_args()
    stage(args.endpoint, args.directory)
