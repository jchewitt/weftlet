# Two-generation RDF storage study

Maintainer experiment for the [hosted storage decision](../../docs/GENERATION-STORAGE-STUDY.md). It runs disposable loopback databases. Start with Linux, Python 3.11+, JDK 21, Node 24, the repository’s pinned pnpm, the Apache Jena Fuseki 5.6.0 standalone JAR and Fluree CLI 4.2.9. Use a new scratch parent with several GiB free. Set `FUSEKI_JAR` and `FLUREE_BIN` to the verified binaries and `STUDY` to the absolute scratch path.

```sh
pnpm install --frozen-lockfile
pnpm build
python3 -m unittest discover -s scripts/generation-study
pnpm exec tsx scripts/generation-study/corpus.ts "$STUDY/input" 16 80
for engine in fuseki fluree; do
  case "$engine" in
    fuseki) binary=$FUSEKI_JAR ;;
    fluree) binary=$FLUREE_BIN ;;
  esac
  for layout in full shared; do
    python3 scripts/generation-study/run.py "$engine" "$layout" "$binary" \
      "$STUDY/input" "$STUDY/$engine-$layout"
  done
  python3 scripts/generation-study/recovery.py "$engine" "$binary" \
    "$STUDY/input" "$STUDY/$engine-shared" "$STUDY/restore-$engine"
done
```

Each arm requires a new output directory. It starts and stops its own engine, kills it during a staged update, deletes the older generation, and runs native maintenance **inside that disposable database**. Run sequentially for timing comparisons. The compact tracked [observation file](observations.json) includes corpus digests, per-phase allocated and request bytes, timings and verified archive checksums. Compare each arm’s reconstruction checksum to the corresponding digest printed by the corpus generator. Git commit times and generated identities can differ on a new run.

For an additional Fluree historical restore after retirement, use the same recovery command with a fresh destination and `--temporal-pin N`. Use the original transaction with A as head in that ledger. The recorded shared run used 84 initial staging transactions and published A in transaction 85. Recovery verifies A's head and complete contents at the supplied pin.

`layout.py` defines the two RDF projections, bounded neighborhood query and reversible record mapping. `run.py` measures single-writer publication, complete reconstruction, four-record neighborhood reads and retirement. `recovery.py` exports an independently read database generation, restores it to empty storage, restarts it and verifies the original digest and page without creating a current head. The archive contains the saved graph envelope and facts. Reproducing the upstream extraction toolchain or backing up credentials and database configuration is outside this exercise.
