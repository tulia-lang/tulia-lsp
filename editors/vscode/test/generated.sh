#!/bin/bash
# Fails when the grammar is not what `pnpm run build` makes from src/tokens.json.
set -euo pipefail
cd "$(dirname "$0")/.."

grammar=syntaxes/tulia.tmLanguage.json
mkdir -p build
cp "$grammar" build/committed.json
node src/build-grammar.mjs > /dev/null
if ! cmp "$grammar" build/committed.json; then
  echo "$grammar did not fit src/; it does now, so commit it" >&2
  exit 1
fi
echo "ok: $grammar is up to date"
