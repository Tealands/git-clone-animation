#!/usr/bin/env bash
set -euo pipefail

if (($# != 1)); then
  printf 'Usage: %s <animation-json>\n' "${0##*/}" >&2
  exit 2
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
animation_json=$1
if [[ ! -f $animation_json && $animation_json != /* && -f $script_dir/$animation_json ]]; then
  animation_json="$script_dir/$animation_json"
fi
if [[ ! -f $animation_json ]]; then
  printf 'Animation JSON not found: %s\n' "$animation_json" >&2
  exit 1
fi

if ! command -v c++ >/dev/null 2>&1; then
  printf 'C++ compiler not found. Install g++ to run animations.\n' >&2
  exit 127
fi

animation_bin=$(mktemp)
trap 'rm -f "$animation_bin"' EXIT

c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"
chmod +x "$animation_bin"

animation_pid=

handle_signal() {
  local signal=$1
  local exit_status=130
  if [[ $signal == TERM ]]; then
    exit_status=143
  fi

  trap '' INT TERM
  if [[ -n $animation_pid ]]; then
    kill -TERM "$animation_pid" 2>/dev/null || true
    wait "$animation_pid" 2>/dev/null || true
  fi
  exit "$exit_status"
}
trap 'handle_signal INT' INT
trap 'handle_signal TERM' TERM

"$animation_bin" "$animation_json" &
animation_pid=$!
if wait "$animation_pid"; then
  animation_status=0
else
  animation_status=$?
fi
animation_pid=
exit "$animation_status"