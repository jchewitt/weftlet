#!/usr/bin/env bash
# Run against an operation-owned, disposable TDB2 database. Execute from the repository root.
set -euo pipefail
jar=$(realpath "${FUSEKI_JAR:?Set FUSEKI_JAR to the Fuseki 5.6.0 server jar}")
dir=$(mktemp -d)
port=$(python3 -c "import socket; s=socket.socket(); s.bind(('127.0.0.1',0)); print(s.getsockname()[1]); s.close()")
mkdir "$dir/tdb"
(cd "$dir" && exec java -Xmx3g -jar "$jar" --localhost --tdb2 --update --loc="$dir/tdb" --port "$port" /study) >"$dir/server.log" 2>&1 &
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
  if python3 -c 'from http.client import HTTPConnection; import sys; c=HTTPConnection("127.0.0.1",int(sys.argv[1]),timeout=1); c.request("GET","/$/ping"); sys.exit(c.getresponse().status!=200)' "$port" 2>/dev/null; then
    pnpm exec tsx scripts/agent-read-study/qualify.ts "http://127.0.0.1:$port/study" "$@"
    exit
  fi
  sleep 1
done
echo 'Local Fuseki did not become ready' >&2
exit 1
