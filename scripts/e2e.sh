#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
project="simulationlabs-e2e-$(node -p "require('node:crypto').randomBytes(6).toString('hex')")"
export WEB_PORT="${E2E_WEB_PORT:-56173}" API_PORT="${E2E_API_PORT:-56001}"
export POSTGRES_PASSWORD="$(node -p "require('node:crypto').randomBytes(24).toString('hex')")"
export E2E_PASSWORD="$(node -p "require('node:crypto').randomBytes(18).toString('hex')")"
export E2E_BASE_URL="http://127.0.0.1:$WEB_PORT"

dc() { docker compose --env-file .env.example -p "$project" "$@"; }
cleanup() { dc down --volumes </dev/null; }
trap cleanup EXIT

dc config --quiet </dev/null
dc up --build --wait --wait-timeout 120 </dev/null
dc exec -T api pnpm --filter @simulation-academy/api db:migrate </dev/null
dc exec -T api pnpm --filter @simulation-academy/api db:test </dev/null
for actor in a b c; do
  printf '%s' "$E2E_PASSWORD" | dc exec -T api pnpm --filter @simulation-academy/api auth:create-account "e2e-$actor@example.invalid" "Compte fictif E2E $actor"
done
pnpm exec playwright test "$@"
