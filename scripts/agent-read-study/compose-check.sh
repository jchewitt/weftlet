#!/usr/bin/env bash
# Build reviewed archives, publish, restart the example stack and read its original proof.
set -euo pipefail
umask 077
work=$(mktemp -d)
project="weftlet-test-$(basename "$work" | tr -cd 'a-z0-9')"
compose() { docker compose -p "$project" --project-directory "$work" -f "$work/compose.yaml" "$@"; }
# Substituting 0 makes Docker allocate a free local port for this test.
export WEFTLET_PORT=0 WEFTLET_PUBLIC_ORIGIN=https://graph.example.org
WEFTLET_VIEWER_TOKEN=$(openssl rand -hex 32)
export WEFTLET_VIEWER_TOKEN
cleanup() {
  if [[ -f "$work/settings.json" ]]; then
    compose --profile operator down --volumes --rmi local >/dev/null || true
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT
cp docs/examples/hosted-fuseki/{compose.yaml,*Dockerfile,.dockerignore} "$work"
cp "${FUSEKI_JAR:?Set FUSEKI_JAR to the pinned 5.6.0 server jar}" "$work/jena-fuseki-server.jar"
mkdir "$work/archives" "$work/bundles"
(cd packages/core && pnpm pack --pack-destination "$work/archives" >/dev/null)
pnpm pack --pack-destination "$work/archives" >/dev/null
printf '%s\n' '{"endpoint":"http://127.0.0.1:3030/weftlet","repository":"public/compose","scope":"ci","volume":"/data/tdb","minimumAvailableBytes":10485760}' >"$work/settings.json"
digest=$(node --import tsx --input-type=module -e 'import {volumeBundle} from "./scripts/agent-read-study/volume-bundle.ts"; console.log((await volumeBundle(process.argv[1],"public/compose","A")).hash)' "$work/bundles")
# Docker bind mounts retain native permissions. The fixture contains only synthetic public evidence.
chmod 755 "$work/bundles" "$work/bundles/A"
chmod 644 "$work/settings.json" "$work/bundles/A/"*.json
compose --profile operator build
compose up -d --wait fuseki
receipt=$(compose --profile operator run --rm -T publisher hosted publish --settings /etc/weftlet.json --bundle /bundles/A --expect-digest "$digest" --expect-head new)
revision=$(jq -er '.revision' <<<"$receipt")
check_read() {
  local base status
  base="http://$(compose port fuseki 4173)"
  for i in {1..90}; do
    status=$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: graph.example.org' "$base/explorer.json" || true)
    [[ "$status" == 401 ]] && break
    sleep 1
  done
  test "$status" = 401
  curl -fsS -H 'Host: graph.example.org' -H "Authorization: Bearer $WEFTLET_VIEWER_TOKEN" \
    -H 'Content-Type: application/json' -d '{"method":"graph.fact","params":{"snapshotId":"A","factId":"policy-reserve"}}' \
    "$base/api/v1/query" | jq -e '.fact.id=="policy-reserve" and .fact.provenance.path=="docs/order-policy.md" and .fact.extractionReview=="approved"' >/dev/null
}
compose up -d --wait --wait-timeout 120 api
check_read
compose down
compose up -d --wait fuseki
status=$(compose --profile operator run --rm -T publisher hosted status --settings /etc/weftlet.json)
test "$(jq -r '.revision' <<<"$status")" = "$revision"
compose up -d --wait --wait-timeout 120 api
check_read
echo 'Compose service recreation preserved the exact public scope revision and cited proof behind authenticated API access.'
