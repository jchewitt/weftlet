"""Export the surviving generation through the database, then restore it in an empty database."""

import argparse
import gzip
import hashlib
import json
from pathlib import Path
import time

from layout import digest, canonical, generation, rows
from run import Server, batches, restore, read_head, check_page, ms


def recover(args):
    args.output.mkdir()
    current = json.loads((args.input / "b.json").read_bytes())
    snapshot = (
        json.loads((args.input / "a.json").read_bytes())
        if args.temporal_pin
        else current
    )
    expected = json.loads((args.source / "report.json").read_bytes())
    assert expected["engine"] == args.engine and expected["layout"] == "shared"
    expected_digest = expected["generations"][0 if args.temporal_pin else 1]["checksum"]
    saved = args.output / "pinned.json.gz"
    origin_args = argparse.Namespace(**{**vars(args), "output": args.source})
    origin = Server(origin_args, existing=True)
    try:
        origin.start()
        assert read_head(origin) == [generation(current)[1:-1]]
        if args.temporal_pin:
            origin.read_url += "@t:" + str(args.temporal_pin)
            assert read_head(origin) == [generation(snapshot)[1:-1]]
        start = time.monotonic()
        assert restore(origin, snapshot, True, saved) == expected_digest
        export_ms = ms(start)
    finally:
        origin.stop()
        origin.log.close()
    with saved.open("rb") as archive_file:
        archive_hash = hashlib.file_digest(archive_file, "sha256").hexdigest()
    with gzip.open(saved, "rt") as compressed:
        recovered = json.load(compressed)
    assert digest(canonical(recovered)) == expected_digest
    target = Server(args)
    try:
        start = time.monotonic()
        target.start()
        assert not read_head(target)
        for statement in batches(rows(recovered, True, set()), 512000):
            target.write(statement)
        target.index()
        target.stop()
        target.start()
        assert restore(target, snapshot, True) == expected_digest
        check_page(target, snapshot, True)
        assert not read_head(target)
        result = dict(
            archiveBytes=saved.stat().st_size,
            archiveSha256=archive_hash,
            restoredDigest=expected_digest,
            exportMs=export_ms,
            restoreMs=ms(start),
            promotedToHead=False,
            sourceTransaction=args.temporal_pin,
        )
        (args.output / "recovery.json").write_text(json.dumps(result, indent=2) + "\n")
        print(json.dumps(result))
    finally:
        target.stop()
        target.log.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("engine", choices=["fuseki", "fluree"])
    parser.add_argument("binary", type=lambda p: str(Path(p).resolve(strict=True)))
    for name in ("input", "source", "output"):
        parser.add_argument(name, type=lambda p: Path(p).resolve())
    parser.add_argument(
        "--temporal-pin",
        type=int,
        help="Fluree transaction with generation A as head, after its retirement from current views",
    )
    if not __debug__:
        parser.error("Validation requires ordinary Python without -O")
    args = parser.parse_args()
    if args.temporal_pin is not None and (
        args.engine != "fluree" or args.temporal_pin < 1
    ):
        parser.error("The historical transaction must be positive and requires Fluree")
    recover(args)
