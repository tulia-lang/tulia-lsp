#!/bin/bash
# Fetches the version of Tulia that this repository follows, and prints its folder.
#
# Usage: scripts/get-tulia.sh
#   TULIA_REPO=<folder>   use this checkout of Tulia, and fetch nothing
#   TULIA_VERSION=<name>  a tag, branch or full commit in place of the file TULIA_VERSION,
#                         for example `main`, to see what a coming release needs
# Only the parts that the checks read are fetched, into .tulia/, which git ignores.
set -euo pipefail
cd "$(dirname "$0")/.."

parts=(docs std tests/lang benchmarks/kernels)

if [[ -n "${TULIA_REPO:-}" ]]; then
  folder="$(cd "$TULIA_REPO" && pwd)"
else
  version="${TULIA_VERSION:-$(< TULIA_VERSION)}"
  if [[ ! "$version" =~ ^[A-Za-z0-9][A-Za-z0-9._/-]*$ ]]; then
    echo "get-tulia.sh: '$version' is not the name of a version" >&2
    exit 1
  fi
  folder="$PWD/.tulia/${version//\//_}"
  # A tag and a commit stay what they are, but a branch moves on
  if [[ ! "$version" =~ ^([0-9a-f]{40}|v[0-9].*)$ ]]; then rm -rf "$folder"; fi
  if [[ ! -d "$folder" ]]; then
    mkdir -p .tulia
    # Under another name until it is complete, so that a broken download is never used
    partial="$(mktemp -d .tulia/partial.XXXXXX)"
    trap 'rm -rf "$partial"' EXIT
    git init --quiet "$partial"
    git -C "$partial" remote add origin https://github.com/tulia-lang/Tulia.git
    git -C "$partial" sparse-checkout set "${parts[@]}"
    git -C "$partial" fetch --quiet --depth 1 --filter=blob:none origin "$version" >&2
    git -C "$partial" -c advice.detachedHead=false checkout --quiet FETCH_HEAD >&2
    mv "$partial" "$folder"
  fi
fi

for part in "${parts[@]}"; do
  if [[ ! -d "$folder/$part" ]]; then
    echo "get-tulia.sh: there is no folder '$part' in $folder" >&2
    exit 1
  fi
done
echo "$folder"
