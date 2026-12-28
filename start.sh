#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)}"
PORT="${PORT:-3000}"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker metadata directory}"
export PORT

run() { /usr/bin/time -p "$@"; }
cd "$PROJECT_DIR"
run mkdir -p "$OPENCODE_WEB_DIR"
run npm install --no-audit --no-fund
run npm run build
run test -s "$PROJECT_DIR/dist/index.html"
run /usr/bin/printf '{"project":"%s","directory":"%s/dist"}\n' "$PROJECT_DIR" "$PROJECT_DIR" > "$OPENCODE_WEB_DIR/deployment-output.json"
exec /usr/bin/time -p npm run serve -- --port "$PORT"
