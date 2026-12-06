#!/usr/bin/env bash
# Run against an operation-owned, disposable TDB2 database. Execute from the repository root.
set -euo pipefail
jar=$(realpath "${FUSEKI_JAR:?Set FUSEKI_JAR to the Fuseki 5.6.0 server jar}")
command -v ss >/dev/null || { echo 'The automatic Linux runner requires iproute2 (ss)' >&2; exit 1; }
dir=$(mktemp -d)
mkdir "$dir/tdb"
(cd "$dir" && exec java -Djava.net.preferIPv4Stack=true -Xmx3g -jar "$jar" --localhost --tdb2 --update --loc="$dir/tdb" --port 0 /study) >"$dir/server.log" 2>&1 &
pid=$!
cleanup() {
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  rm -rf -- "$dir"
}
trap cleanup EXIT
# Confirm the process we started is alive before sending the qualification its endpoint.
for i in {1..60}; do
  kill -0 "$pid" || { tail -20 "$dir/server.log" >&2; exit 1; }
  # Let the kernel choose the port, then identify the exact Java PID's loopback listener.
  port=$(ss -H -4 -ltnp | awk -v pid="$pid" '$4 ~ /^127[.]0[.]0[.]1:/ && index($0,"pid="pid",") {sub(/^.*:/,"",$4); print $4}')
  if [[ "$port" =~ ^[0-9]+$ ]] && python3 -c 'from http.client import HTTPConnection; import sys; c=HTTPConnection("127.0.0.1",int(sys.argv[1]),timeout=1); c.request("GET","/$/ping"); sys.exit(c.getresponse().status!=200)' "$port" 2>/dev/null; then
    pnpm exec tsx scripts/agent-read-study/qualify.ts "http://127.0.0.1:$port/study" "$@"
    exit
  fi
  sleep 1
done
echo 'Local Fuseki did not become ready' >&2
exit 1
