"""Offline Weftlet dataset backup/restore. Run on the private TDB2 host."""
import argparse
import gzip
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys


def copy_digest(source, destination=None):
    digest = hashlib.sha256()
    while chunk := source.read(1024 * 1024):
        if destination is not None:
            destination.write(chunk)
        digest.update(chunk)
    return digest.hexdigest()


def reserve_output(output):
    # Jena interprets Data-N directories as generations. Even an empty directory
    # created inside a different dataset could change which generation it opens.
    for parent in output.resolve().parents:
        with os.scandir(parent) as entries:
            has_generation = any(re.fullmatch(r"Data-[0-9]+", entry.name) and entry.is_dir() for entry in entries)
        if (parent / "tdb.lock").exists() or has_generation:
            raise ValueError("Choose a new destination outside all TDB2 databases")
    output.mkdir(mode=0o700)


def backup(jar, volume, output):
    # A typo in --loc can make Jena initialize a new, empty database.
    generations = [path for path in volume.iterdir() if re.fullmatch(r"Data-[0-9]+", path.name)]
    latest = max(generations, key=lambda path: int(path.name[5:]), default=None)
    if latest is None or not (latest / "nodes-data.bdf").is_file():
        raise ValueError("Expected an existing TDB2 volume with a node table")
    if output.resolve().is_relative_to(volume.resolve()):
        raise ValueError("Choose a new backup directory outside the source database")
    reserve_output(output)
    partial = output / "dataset.partial"
    with gzip.open(partial, "xb") as archive:
        with subprocess.Popen(["java", "-cp", jar, "tdb2.tdbdump", "--loc=" + str(volume),
                               "--stream=NQUADS"], stdout=subprocess.PIPE) as dump:
            try:
                digest = copy_digest(dump.stdout, archive)
            finally:
                dump.stdout.close()
            if dump.wait():
                raise ValueError("TDB2 dump failed")
    partial.rename(output / "dataset.nq.gz")
    return digest


def restore(jar, archive, output, expected):
    if not re.fullmatch(r"[0-9a-f]{64}", expected):
        raise ValueError("Expected the backup's lowercase N-Quads SHA-256")
    # Exclusive parent creation leaves existing databases and competing restores alone.
    # A failed or interrupted load has no 'tdb' path that an operator could cut over to.
    with gzip.open(archive, "rb") as source:
        if copy_digest(source) != expected:
            raise ValueError("Backup N-Quads SHA-256 differs from the operator's pinned digest")
        source.seek(0)
        reserve_output(output)
        staging = output / "incomplete"
        staging.mkdir()
        with subprocess.Popen(["java", "-cp", jar, "tdb2.tdbloader", "--loc=" + str(staging),
                               "--loader=basic", "--syntax=NQUADS", "-"], stdin=subprocess.PIPE,
                              stdout=sys.stderr) as loader:
            try:
                digest = copy_digest(source, loader.stdin)
            finally:
                loader.stdin.close()
            if loader.wait():
                raise ValueError("TDB2 load failed")
    if digest != expected:
        raise ValueError("Restored N-Quads SHA-256 differs from the operator's pinned digest")
    staging.rename(output / "tdb")
    return digest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    dump = commands.add_parser("backup")
    dump.add_argument("volume", type=Path)
    dump.add_argument("new_backup_dir", type=Path)
    load = commands.add_parser("restore")
    load.add_argument("archive", type=Path)
    load.add_argument("new_restore_dir", type=Path)
    load.add_argument("expected_nquads_sha256")
    args = parser.parse_args()
    jar = Path(os.environ["FUSEKI_JAR"]).resolve(strict=True)
    if args.command == "backup":
        print(backup(jar, args.volume, args.new_backup_dir))
    else:
        print(restore(jar, args.archive, args.new_restore_dir, args.expected_nquads_sha256))


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, EOFError, KeyError) as error:
        sys.exit(str(error))
