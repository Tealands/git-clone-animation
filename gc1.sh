#!/usr/bin/env bash
set -euo pipefail

if (($# < 1 || $# > 2)); then
  printf 'Usage: %s <repository-url> [destination]\n' "${0##*/}" >&2
  exit 2
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
animation_bin=$(mktemp)
clone_log=$(mktemp)
trap 'rm -f "$animation_bin" "$clone_log"' EXIT

clone_pid=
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
  fi
  if [[ -n $clone_pid ]]; then
    kill -INT "$clone_pid" 2>/dev/null || true
  fi
  if [[ -n $animation_pid ]]; then
    wait "$animation_pid" 2>/dev/null || true
  fi
  if [[ -n $clone_pid ]]; then
    wait "$clone_pid" 2>/dev/null || true
  fi
  exit "$exit_status"
}
trap 'handle_signal INT' INT
trap 'handle_signal TERM' TERM

animation_available=0
if command -v c++ >/dev/null 2>&1; then
  c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"
  chmod +x "$animation_bin"
  animation_available=1
else
  printf 'C++ compiler not found; cloning without animation. Install g++ to enable animation.\n' >&2
fi

git clone "$@" >"$clone_log" 2>&1 &
clone_pid=$!
animation_status=0

if [[ -t 1 && $animation_available -eq 1 ]]; then
  "$animation_bin" "$script_dir/assets/clone_animation.json" &
  animation_pid=$!

  while kill -0 "$clone_pid" 2>/dev/null; do
    sleep 0.1
  done

  if kill -0 "$animation_pid" 2>/dev/null; then
    kill -TERM "$animation_pid"
  fi
  if wait "$animation_pid"; then
    animation_status=0
  else
    animation_status=$?
  fi
fi

if wait "$clone_pid"; then
  clone_status=0
else
  clone_status=$?
fi

cat "$clone_log"
if ((animation_status != 0)); then
  printf 'Animation exited with status %d\n' "$animation_status" >&2
fi

if ((clone_status != 0)); then
  exit "$clone_status"
fi
exit "$animation_status"
