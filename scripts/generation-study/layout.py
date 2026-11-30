"""Experimental RDF layouts. Keep every public fact ID and all generation-specific evidence."""

import hashlib
import json
from urllib.parse import quote

NS = "urn:weftlet:study:"
CG = "https://context-graph.dev/record#"
RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
PREFIX = f"PREFIX w: <{NS}> PREFIX rdf: <{RDF}> "


def canonical(value):
    return json.dumps(
        value,
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
        allow_nan=False,
    )


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def iri(kind, key):
    return f"<{NS}{kind}:{quote(key, safe='')}>"


def literal(value):
    return json.dumps(value, ensure_ascii=False)


def pack(fact, manifest, shared):
    overrides = {}
    if shared:
        body = fact.copy()
        del body["id"]
        if body.pop("snapshotId") != manifest["snapshotId"]:
            overrides["snapshot"] = fact["snapshotId"]
        provenance = body["provenance"].copy()
        if provenance.pop("commitSha") != manifest["commitSha"]:
            overrides["commit"] = fact["provenance"]["commitSha"]
        body["provenance"] = provenance
    else:
        body = fact
    record = canonical(body)
    return digest(record), record, overrides


def unpack(key, record, fact_id, overrides, manifest, shared):
    if digest(record) != key:
        raise ValueError("Payload checksum mismatch")
    body = json.loads(record)
    if shared:
        body.update(
            id=fact_id, snapshotId=overrides.get("snapshot", manifest["snapshotId"])
        )
        body["provenance"]["commitSha"] = overrides.get("commit", manifest["commitSha"])
    if body["id"] != fact_id:
        raise ValueError("Fact ID mismatch")
    return body


def generation(snapshot):
    return iri(
        "generation",
        digest(
            canonical(
                [
                    snapshot["manifest"]["repositoryId"],
                    snapshot["manifest"]["snapshotId"],
                ]
            )
        ),
    )


def rows(snapshot, shared, known):
    """Emit independently committable writes. Visibility is controlled outside the staging dataset."""
    manifest = snapshot["manifest"]
    graph = generation(snapshot)
    envelope = canonical({k: v for k, v in snapshot.items() if k != "facts"})
    yield f"GRAPH {graph} {{ {graph} w:envelope {literal(envelope)} }}"
    for ordinal, fact in enumerate(snapshot["facts"]):
        key, record, overrides = pack(fact, manifest, shared)
        payload = iri("body", key)
        subject = iri("node", fact["subject"]["id"])
        predicate = f"<{CG}{fact['predicate']}>"
        obj = iri("node", fact["object"]["id"])
        parts = []
        if key not in known:
            parts.append(
                f"{payload} w:record {literal(record)} ; rdf:subject {subject} ; rdf:predicate {predicate} ; rdf:object {obj} ."
            )
            known.add(key)
        extra = "".join(f" ; w:{k} {literal(v)}" for k, v in overrides.items())
        parts.append(
            f"GRAPH {graph} {{ {iri('fact', fact['id'])} w:payload {payload} ; w:ordinal {ordinal}{extra} . {subject} {predicate} {obj} . }}"
        )
        yield "\n".join(parts)


def page(graph, limit, offset=0, focus=None):
    match = " ?b rdf:subject ?s; rdf:predicate ?p; rdf:object ?o . "
    if focus:
        # Bind the endpoint before the membership join. Keep both directions and count a self-loop once.
        node = iri("node", focus)
        match = (
            f"{{ {{ ?b rdf:subject {node} }} UNION {{ ?b rdf:object {node} . FILTER NOT EXISTS {{ ?b rdf:subject {node} }} }} }} "
            + match
        )
    return (
        PREFIX
        + f"""SELECT ?slot ?ord ?b ?record ?commit ?snapshot WHERE {{
      {{ SELECT ?slot ?ord ?b ?commit ?snapshot WHERE {{
        {match} GRAPH {graph} {{
          ?slot w:ordinal ?ord ; w:payload ?b . ?s ?p ?o .
          OPTIONAL {{ ?slot w:commit ?commit }} OPTIONAL {{ ?slot w:snapshot ?snapshot }}
        }}
      }} ORDER BY ?ord LIMIT {limit} OFFSET {offset} }}
      ?b w:record ?record
    }} ORDER BY ?ord"""
    )
