#!/usr/bin/env bash
# Run against an operation-owned, disposable TDB2 database. Execute from the repository root.
set -euo pipefail
jar=$(realpath "${FUSEKI_JAR:?Set FUSEKI_JAR to the Fuseki 5.6.0 server jar}")
command -v ss >/dev/null || { echo 'The automatic Linux runner requires iproute2 (ss)' >&2; exit 1; }
dir=$(mktemp -d)
volumeParent=
if [[ "${1:-}" == --low-volume ]]; then
  testMount=${WEFTLET_TEST_MOUNT:?Set a dedicated empty 128 MiB tmpfs mount}
  mountpoint -q "$testMount" && [[ -z "$(ls -A -- "$testMount")" ]] || { echo 'Expected an empty disposable mount' >&2; exit 1; }
  volumeParent=$(mktemp -d -- "$testMount/qualification.XXXXXX")
fi
volume="${volumeParent:-$dir}/tdb"
mkdir "$volume"
pid=
stop_server() {
  if [[ -n "$pid" ]]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" || [[ $? == 143 ]]
    pid=
  fi
}
cleanup() {
  stop_server || true
  rm -rf -- "$dir"
  if [[ -n "$volumeParent" ]]; then rm -rf -- "$volumeParent"; fi
}
trap cleanup EXIT
start_server() {
  (cd "$dir" && exec java -Djava.net.preferIPv4Stack=true -Xmx3g -jar "$jar" --localhost --tdb2 --update --loc="$volume" --port 0 /study) >"$dir/server.log" 2>&1 &
  pid=$!
  # Confirm the process we started is alive before sending the qualification its endpoint.
  for i in {1..60}; do
    kill -0 "$pid" || { tail -20 "$dir/server.log" >&2; exit 1; }
    # Let the kernel choose the port, then identify the exact Java PID's loopback listener.
    port=$(ss -H -4 -ltnp | awk -v pid="$pid" '$4 ~ /^127[.]0[.]0[.]1:/ && index($0,"pid="pid",") {sub(/^.*:/,"",$4); print $4}')
    if [[ "$port" =~ ^[0-9]+$ ]] && python3 -c 'from http.client import HTTPConnection; import sys; c=HTTPConnection("127.0.0.1",int(sys.argv[1]),timeout=1); c.request("GET","/$/ping"); sys.exit(c.getresponse().status!=200)' "$port" 2>/dev/null; then
      endpoint="http://127.0.0.1:$port/study"
      return
    fi
    sleep 1
  done
  echo 'Local Fuseki did not become ready' >&2
  exit 1
}
install_host() {
  host="$dir/installed-host"
  mkdir "$host"
  (cd packages/core && pnpm pack --pack-destination "$host" >/dev/null)
  pnpm pack --pack-destination "$host" >/dev/null
  (cd "$host" && npm install --prefer-offline --ignore-scripts --no-audit --no-fund ./*.tgz >/dev/null)
  export WEFTLET_QUALIFIED_CLI="$host/node_modules/@weftlet/toolkit/dist/cli.js"
}
recovery() { FUSEKI_JAR="$jar" python3 scripts/agent-read-study/recovery.py "$@"; }
start_server
if [[ "${1:-}" == --budget-volume && $# == 1 ]]; then
  phase() { pnpm exec tsx scripts/agent-read-study/budget-volume.ts "$endpoint" "$1" "$dir/state.json"; }
  measure() {
    allocated=$(du -s -B1 "$dir/tdb" | cut -f1)
    apparent=$(du -s --apparent-size -B1 "$dir/tdb" | cut -f1)
    echo "$1 allocatedBytes=$allocated apparentBytes=$apparent"
  }
  phase stage
  stop_server
  measure before
  start_server
  phase retire
  stop_server
  measure retired
  java -Xmx3g -cp "$jar" tdb2.tdbcompact --loc="$volume" --deleteOld
  measure compacted
  start_server
  phase verify
  if recovery backup "$volume" "$dir/live"; then exit 1; fi
  test ! -e "$dir/live/dataset.nq.gz"
  stop_server
  digest=$(recovery backup "$volume" "$dir/backup")
  archive="$dir/backup/dataset.nq.gz"
  # A failed restore or an occupied destination cannot replace the original.
  if recovery restore "$archive" "$volume" "$digest"; then exit 1; fi
  wrong=$(printf '%064d' 0)
  if recovery restore "$archive" "$dir/rejected" "$wrong"; then exit 1; fi
  test ! -e "$dir/rejected"
  restored=$(recovery restore "$archive" "$dir/recovered" "$digest")
  test "$digest" = "$restored"
  if recovery restore "$archive" "$volume/Data-9999" "$digest"; then exit 1; fi
  if recovery backup "$volume" "$dir/recovered/tdb/Data-9999"; then exit 1; fi
  test ! -e "$volume/Data-9999"
  test ! -e "$dir/recovered/tdb/Data-9999"
  volume="$dir/recovered/tdb"
  recovery backup "$volume" "$dir/roundtrip" >/dev/null
  # Compare every quad for this public fixture (no blank nodes). TDB iteration order may change.
  sorted_quads() { gzip -dc -- "$1" | LC_ALL=C sort -T "$dir" | sha256sum; }
  original_quads=$(sorted_quads "$archive")
  restored_quads=$(sorted_quads "$dir/roundtrip/dataset.nq.gz")
  test "$original_quads" = "$restored_quads"
  echo "Restored all $(gzip -dc -- "$archive" | wc -l) public quads from $(stat -c %s "$archive") archive bytes"
  install_host
  start_server
  phase verify-restored
elif [[ "${1:-}" == --single-volume && $# == 1 ]]; then
  measure_one() {
    echo "$1 allocatedBytes=$(du -s -B1 "$volume" | cut -f1) apparentBytes=$(du -s --apparent-size -B1 "$volume" | cut -f1)"
    # GNU find reports 512-byte allocated blocks; show the largest files across the whole TDB2 root.
    find "$volume" -type f -printf '%b %P\n' | sort -rn | sed -n '1,12p'
  }
  measure_one empty
  pnpm exec tsx scripts/agent-read-study/one-generation.ts "$endpoint" "$dir" publish
  stop_server
  du -sb "$dir/bundle"
  measure_one published
  java -Xmx3g -cp "$jar" tdb2.tdbcompact --loc="$volume" --deleteOld
  measure_one compacted
  start_server
  pnpm exec tsx scripts/agent-read-study/one-generation.ts "$endpoint" "$dir" verify
elif [[ "${1:-}" == --low-volume && $# == 1 ]]; then
  test "$(stat -c %d "$volume")" != "$(stat -c %d "$dir")"
  install_host
  pressure_phase() { pnpm exec tsx scripts/agent-read-study/low-volume.ts "$endpoint" "$volume" "$dir" "$1"; }
  pressure_phase pressure
  stop_server
  digest=$(recovery backup "$volume" "$dir/backup")
  recovery restore "$dir/backup/dataset.nq.gz" "$dir/recovered" "$digest"
  volume="$dir/recovered/tdb"
  start_server
  pressure_phase verify-restored
else
  pnpm exec tsx scripts/agent-read-study/qualify.ts "$endpoint" "$@"
fi
