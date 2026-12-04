#!/usr/bin/env bash
set -euo pipefail

if (($# == 0)); then
  printf 'Usage: %s <commit message>\n' "${0##*/}" >&2
  exit 2
fi

git add .
git commit -m "$*"
git push