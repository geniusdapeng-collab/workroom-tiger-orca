#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

command -v node >/dev/null
command -v pnpm >/dev/null
if [ ! -f .env ]; then
  (umask 077 && cp .env.example .env)
fi
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  docker compose up -d --wait postgres
fi
if [ ! -d node_modules ]; then
  pnpm install --frozen-lockfile
fi
exec bash scripts/preview-all.sh
