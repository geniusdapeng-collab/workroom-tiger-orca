#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-}" in
  --pg) docker compose stop postgres ;;
  "") printf '%s\n' '在启动预览或源码服务的终端按 Ctrl+C 结束本次进程。' ;;
  *) printf '%s\n' '用法：scripts/stop.sh [--pg]' >&2; exit 2 ;;
esac
