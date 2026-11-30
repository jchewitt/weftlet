"""Run one arm on fresh, disposable local storage. Python 3.11+, JDK 21 or Fluree CLI."""

import argparse
import gzip
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import threading
import time
from urllib import request, error
from urllib.parse import unquote
from layout import NS, PREFIX, canonical, digest, generation, pack, page, rows, unpack


def ms(start):
    return round(1000 * (time.monotonic() - start), 2)


def disk(path):
    return sum(
        f.stat().st_blocks * 512
        for base, _, names in os.walk(path)
        for name in names
        for f in [Path(base) / name]
        if f.exists()
    )


def post(url, body, kind, timeout=120):
    req = request.Request(
        url,
        data=body.encode(),
        headers={
            "Content-Type": kind,
            "Accept": "application/sparql-results+json"
            if kind.endswith("query")
            else "*/*",
        },
    )
    try:
        with request.urlopen(req, timeout=timeout) as response:
            return response.read()
    except error.HTTPError as ex:
        raise RuntimeError(f"HTTP {ex.code}: {ex.read()[:500]!r}") from ex


class Server:
    def __init__(self, args, existing=False):
        self.mode = args.engine
        self.root = args.output
        self.volume = self.root / "volume"
        if existing:
            if not self.volume.is_dir():
                raise ValueError("Existing database required")
        else:
            self.volume.mkdir()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            self.port = sock.getsockname()[1]
        base = f"http://127.0.0.1:{self.port}"
        self.env = dict(os.environ, FLUREE_HOME=str(self.root / "fluree-home"))
        self.log = (self.root / "engine.log").open("ab")
        if self.mode == "fuseki":
            self.cmd = [
                "java",
                "-Xmx3g",
                "-jar",
                args.binary,
                "--localhost",
                "--tdb2",
                "--update",
                f"--loc={self.volume}",
                "--port",
                str(self.port),
                "/study",
            ]
            self.read_url, self.write_url = (
                base + "/study/query",
                base + "/study/update",
            )
        else:
            for command in [] if existing else [["init"], ["create", "study"]]:
                subprocess.run(
                    [args.binary, "--direct", *command],
                    cwd=self.volume,
                    env=self.env,
                    check=True,
                    stdout=self.log,
                    stderr=self.log,
                )
            self.cmd = [
                args.binary,
                "server",
                "run",
                "--listen-addr",
                f"127.0.0.1:{self.port}",
            ]
            self.read_url, self.write_url = (
                base + "/v1/fluree/query/study:main",
                base + "/v1/fluree/update/study:main",
            )
        self.proc = None

    def start(self):
        start = time.monotonic()
        self.proc = subprocess.Popen(
            self.cmd, cwd=self.volume, env=self.env, stdout=self.log, stderr=self.log
        )
        for _ in range(300):
            if self.proc.poll() is not None:
                raise RuntimeError("Server exited; see engine.log")
            try:
                with socket.create_connection(("127.0.0.1", self.port), timeout=0.5):
                    return ms(start)
            except OSError:
                time.sleep(0.1)
        raise RuntimeError("Server did not listen")

    def stop(self, crash=False):
        if self.proc is not None:
            self.proc.send_signal(signal.SIGKILL if crash else signal.SIGTERM)
            try:
                self.proc.wait(30)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
                raise
            self.proc = None

    def query(self, sparql):
        return [
            {k: v["value"] for k, v in row.items()}
            for row in json.loads(
                post(self.read_url, sparql, "application/sparql-query")
            )["results"]["bindings"]
        ]

    def write(self, statement):
        post(self.write_url, PREFIX + statement, "application/sparql-update")

    def peak(self):
        return disk(self.volume)

    def index(self):
        # Fluree runs background indexing. Wait for a persisted index covering the last commit.
        if self.mode == "fluree":
            self.stop()
            subprocess.run(
                [self.cmd[0], "--direct", "index", "study"],
                cwd=self.volume,
                env=self.env,
                stdout=self.log,
                stderr=self.log,
                check=True,
            )
            self.start()


def batches(entries, limit):
    parts = []
    size = 0
    for entry in entries:
        n = len(entry.encode())
        if parts and size + n > limit:
            yield "INSERT DATA {\n" + "\n".join(parts) + "\n}"
            parts = []
            size = 0
        parts.append(entry)
        size += n
    if parts:
        yield "INSERT DATA {\n" + "\n".join(parts) + "\n}"


def restore(server, snapshot, shared, archive=None):
    graph = generation(snapshot)
    [header] = server.query(
        PREFIX + f"SELECT ?e WHERE {{ GRAPH {graph} {{ {graph} w:envelope ?e }} }}"
    )
    restored = json.loads(header["e"])
    facts = []
    for offset in range(0, len(snapshot["facts"]), 500):
        # Administrative reconstruction reads the entire generation. Query the ordered
        # memberships directly, separately from the bounded interactive query.
        result = server.query(
            PREFIX
            + f"""SELECT ?slot ?b ?record ?ord ?snapshot ?commit WHERE {{
          {{ SELECT ?slot ?b ?ord ?snapshot ?commit WHERE {{ GRAPH {graph} {{ ?slot w:payload ?b ; w:ordinal ?ord .
             OPTIONAL {{ ?slot w:snapshot ?snapshot }} OPTIONAL {{ ?slot w:commit ?commit }} }} }}
             ORDER BY ?ord LIMIT 500 OFFSET {offset} }} ?b w:record ?record }} ORDER BY ?ord"""
        )
        for row in result:
            assert int(row["ord"]) == len(facts)
            fact_id = unquote(row["slot"].removeprefix(NS + "fact:"))
            facts.append(
                unpack(
                    row["b"].removeprefix(NS + "body:"),
                    row["record"],
                    fact_id,
                    row,
                    restored["manifest"],
                    shared,
                )
            )
    restored["facts"] = facts
    assert restored == snapshot
    encoded = canonical(restored)
    if archive is not None:
        with (
            archive.open("xb") as out,
            gzip.GzipFile(filename="", fileobj=out, mode="wb", mtime=0) as compressed,
        ):
            compressed.write(encoded.encode())
    return digest(encoded)


def read_head(server):
    return [
        row["g"]
        for row in server.query(PREFIX + "SELECT ?g WHERE { w:scope w:head ?g }")
    ]


def advance(server, graph, previous):
    if previous:
        server.write(
            f"DELETE {{ w:scope w:head {previous} }} INSERT {{ w:scope w:head {graph} }} WHERE {{ w:scope w:head {previous} }}"
        )
    else:
        server.write(
            f"INSERT {{ w:scope w:head {graph} }} WHERE {{ FILTER NOT EXISTS {{ w:scope w:head ?old }} }}"
        )
    assert read_head(server) == [graph[1:-1]]


def check_page(server, snapshot, shared, limit=4, offset=0):
    focus = "component:file:src/module-0.ts"
    expected = [
        f for f in snapshot["facts"] if focus in (f["subject"]["id"], f["object"]["id"])
    ]
    assert len(expected) > offset + limit
    start = time.monotonic()
    result = server.query(page(generation(snapshot), limit, offset, focus))
    elapsed = ms(start)
    actual = [
        unpack(
            r["b"].removeprefix(NS + "body:"),
            r["record"],
            unquote(r["slot"].removeprefix(NS + "fact:")),
            r,
            snapshot["manifest"],
            shared,
        )
        for r in result
    ]
    assert actual == expected[offset : offset + limit]
    return elapsed


def retire(server, old, current, shared):
    """Only in this two-generation disposable study after both generations verified."""
    a, b = generation(old), generation(current)
    assert read_head(server) == [b[1:-1]]
    start = time.monotonic()
    server.write(f"DELETE WHERE {{ GRAPH {a} {{ ?s ?p ?o }} }}")
    keys = lambda s: {pack(f, s["manifest"], shared)[0] for f in s["facts"]}
    orphans = sorted(keys(old) - keys(current))
    for i in range(0, len(orphans), 200):
        values = " ".join(f"<{NS}body:{k}>" for k in orphans[i : i + 200])
        server.write(
            f"DELETE {{ ?b ?p ?o }} WHERE {{ VALUES ?b {{ {values} }} ?b ?p ?o . FILTER NOT EXISTS {{ GRAPH ?g {{ ?slot w:payload ?b }} }} }}"
        )
    server.index()
    assert not server.query(
        PREFIX + f"SELECT ?e WHERE {{ GRAPH {a} {{ {a} w:envelope ?e }} }}"
    )
    restore(server, current, shared)
    server.stop()
    return {
        "orphanBodies": len(orphans),
        "elapsedMs": ms(start),
        "settledBytes": server.peak(),
    }


def benchmark(args):
    args.output.mkdir()
    snapshots = [
        json.loads((args.input / (name + ".json")).read_text()) for name in ["a", "b"]
    ]
    shared = args.layout == "shared"
    report = {"engine": args.engine, "layout": args.layout, "generations": []}
    server = Server(args)
    known = set()
    stop = threading.Event()
    samples = []

    def sample():
        while not stop.is_set():
            try:
                samples.append(server.peak())
            except FileNotFoundError:
                pass
            stop.wait(0.2)

    sampler = threading.Thread(target=sample)
    sampler.start()
    try:
        server.start()
        report["emptyAllocatedBytes"] = server.peak()
        previous = None
        for i, s in enumerate(snapshots):
            graph = generation(s)
            before = len(known)
            volume_before = server.peak()
            sample_start = len(samples)
            start = time.monotonic()
            staged_bytes = 0
            retry_bytes = 0
            batch_count = 0
            for statement in batches(rows(s, shared, known), args.batch_bytes):
                server.write(statement)
                staged_bytes += len((PREFIX + statement).encode())
                batch_count += 1
                if i == 1 and batch_count == 1:
                    server.stop(crash=True)
                    server.start()
                    assert read_head(server) == [previous[1:-1]]
                    check_page(server, snapshots[0], shared)
                    # Retry the acknowledged private batch, simulating loss of its receipt.
                    server.write(statement)
                    retry_bytes = len((PREFIX + statement).encode())
            staged_ms = ms(start)
            start = time.monotonic()
            server.index()
            index_ms = ms(start)
            checksum = restore(server, s, shared)
            advance(server, graph, previous)
            server.stop()
            restart_ms = server.start()
            cold = check_page(server, s, shared)
            warm = sorted(check_page(server, s, shared) for _ in range(7))
            if i == 1:
                check_page(server, snapshots[0], shared, offset=4)
                assert (
                    restore(server, snapshots[0], shared)
                    == report["generations"][0]["checksum"]
                )
                advance(server, previous, graph)
                check_page(server, snapshots[0], shared)
                advance(server, graph, previous)
            server.stop()
            end_bytes = server.peak()
            r = {
                "facts": len(s["facts"]),
                "newBodies": len(known) - before,
                "checksum": checksum,
                "writeRequestBytes": staged_bytes,
                "acknowledgedRetryBytes": retry_bytes,
                "batches": batch_count,
                "stageMs": staged_ms,
                "indexMs": index_ms,
                "settledBytes": end_bytes,
                "sampledPeakBytes": max(
                    [volume_before, end_bytes] + samples[sample_start:]
                ),
                "restartMs": restart_ms,
                "firstPageMs": cold,
                "warmMedianMs": warm[3],
            }
            report["generations"].append(r)
            print(json.dumps(r), flush=True)
            previous = graph
            server.start()
        sample_start = len(samples)
        report["retirement"] = retire(server, *snapshots, shared)
        start = time.monotonic()
        if args.engine == "fuseki":
            cmd = [
                "java",
                "-Xmx3g",
                "-cp",
                args.binary,
                "tdb2.tdbcompact",
                "--loc=" + str(server.volume),
                "--deleteOld",
            ]
        else:
            cmd = [args.binary, "--direct", "sweep", "study"]
        subprocess.run(
            cmd,
            cwd=server.volume,
            env=server.env,
            stdout=server.log,
            stderr=server.log,
            check=True,
        )
        report["maintenance"] = {
            "command": "tdbcompact --deleteOld" if args.engine == "fuseki" else "sweep",
            "elapsedMs": ms(start),
            "settledBytes": server.peak(),
            "sampledRetirementAndMaintenancePeakBytes": max(
                samples[sample_start:]
                + [end_bytes, report["retirement"]["settledBytes"], server.peak()]
            ),
        }
        server.start()
        assert read_head(server) == [generation(snapshots[1])[1:-1]]
        assert (
            restore(server, snapshots[1], shared)
            == report["generations"][1]["checksum"]
        )
        (args.output / "report.json").write_text(json.dumps(report, indent=2) + "\n")
    finally:
        stop.set()
        sampler.join()
        server.stop()
        server.log.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("engine", choices=["fuseki", "fluree"])
    parser.add_argument("layout", choices=["full", "shared"])
    parser.add_argument("binary", help="Absolute Fuseki standalone JAR or Fluree CLI")
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--batch-bytes", type=int, default=512000)
    args = parser.parse_args()
    if not __debug__:
        parser.error("Validation requires ordinary Python without -O")
    args.binary = str(Path(args.binary).resolve(strict=True))
    args.input = args.input.resolve(strict=True)
    args.output = args.output.resolve()
    benchmark(args)
