#!/usr/bin/env bash
set -euo pipefail

image=${1:?Indiquer une image Showcase locale}
project="simulationlabs-showcase-test-$(python3 -c 'import secrets; print(secrets.token_hex(4))')"
compose_file="$(dirname "$0")/compose.yml"
export SHOWCASE_IMAGE="$image"
export SHOWCASE_PORT=${SHOWCASE_TEST_PORT:-18083}

dc() { docker compose --env-file /dev/null -p "$project" -f "$compose_file" "$@"; }
cleanup() { dc down -t 2; }
trap cleanup EXIT

dc up -d --wait --wait-timeout 60 --pull never
container=$(dc ps -q showcase)
docker inspect "$container" | python3 -c '
import json, sys
item = json.load(sys.stdin)[0]
host = item["HostConfig"]
assert item["Config"]["User"] == "101:101"
assert host["ReadonlyRootfs"] and not host["Privileged"] and "ALL" in host["CapDrop"]
assert host["SecurityOpt"] == ["no-new-privileges:true"]
assert not host["Binds"] and not any(m["Type"] in ("bind", "volume") for m in item["Mounts"])
assert len(item["NetworkSettings"]["Networks"]) == 1
assert all(b["HostIp"] == "127.0.0.1" for b in host["PortBindings"]["8080/tcp"])
assert not any("PASSWORD=" in v or "SECRET=" in v or v.startswith("PGHOST=") for v in item["Config"]["Env"])
'
test "$(docker network inspect -f '{{index .Options "com.docker.network.bridge.enable_ip_masquerade"}}' "${project}_showcase")" = false
origin="http://127.0.0.1:$SHOWCASE_PORT"
for route in / /demo/ /etude-de-cas/ /en/ /en/demo/ /en/case-study/ /robots.txt /sitemap.xml /share/showcase.jpg /healthz; do
  curl -fsS -o /dev/null --max-time 5 "$origin$route"
done
test "$(curl -s -o /dev/null -w '%{http_code}' "$origin/demo")" = 308
for route in /api/health /admin /api/progress /s/privée /simulations/private /assets/debug.js.map /inconnu /.env /404.html; do
  test "$(curl -s -o /dev/null -w '%{http_code}' "$origin$route")" = 404
done
curl -fsSI "$origin/" | tr -d '\r' | grep -qi "^Content-Security-Policy: .*frame-ancestors 'none'"
wasm=$(docker exec "$container" sh -c 'ls /srv/showcase/assets/*.wasm')
curl -fsSI "$origin/assets/${wasm##*/}" | tr -d '\r' | grep -qi '^Content-Type: application/wasm$'
printf '%s\n' 'Routes autorisées, refus, santé, type WASM et confinement vérifiés.'
