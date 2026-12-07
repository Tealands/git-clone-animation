#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
animation_json="$script_dir/assets/push_animation.json"
push_command=${GP_PUSH_COMMAND:-git}
push_repo=${GP_PUSH_REPO_PATH:-}
git_repo=${GP_GIT_REPO_PATH:-$push_repo}

run_push() {
  if [[ -n $push_repo ]]; then
    "$push_command" -C "$push_repo" push
  else
    "$push_command" push
  fi
}

git_in_repo() {
  if [[ -n $git_repo ]]; then
    git -C "$git_repo" "$@"
  else
    git "$@"
  fi
}

if (($# > 0)) && [[ $1 == "--push-only" ]]; then
  if (($# != 1)); then
    printf 'Usage: %s --push-only\n' "${0##*/}" >&2
    exit 2
  fi
  if run_push; then
    exit 0
  else
    push_status=$?
    printf 'Push failed. After fixing GitHub authentication, retry with: %s --push-only\n' "${0##*/}" >&2
    exit "$push_status"
  fi
fi

if (($# > 0)) && [[ $1 == "--animation" ]]; then
  if (($# < 2)); then
    printf 'Usage: %s [--animation <json-file>] <commit message>\n       %s --push-only\n' "${0##*/}" "${0##*/}" >&2
    exit 2
  fi
  animation_json=$2
  shift 2
fi

if (($# == 0)); then
  printf 'Usage: %s [--animation <json-file>] <commit message>\n       %s --push-only\n' "${0##*/}" "${0##*/}" >&2
  exit 2
fi

if [[ ! -f $animation_json ]]; then
  printf 'Animation JSON not found: %s\n' "$animation_json" >&2
  exit 1
fi

animation_bin=$(mktemp)
push_log=$(mktemp)
trap 'rm -f "$animation_bin" "$push_log"' EXIT

push_pid=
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
  if [[ -n $push_pid ]]; then
    kill -INT "$push_pid" 2>/dev/null || true
  fi
  if [[ -n $animation_pid ]]; then
    wait "$animation_pid" 2>/dev/null || true
  fi
  if [[ -n $push_pid ]]; then
    wait "$push_pid" 2>/dev/null || true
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
  printf 'C++ compiler not found; continuing without animation. Install g++ to enable animation.\n' >&2
fi

git_in_repo add .
git_in_repo commit -m "$*"

animation_status=0
if [[ -t 1 && $animation_available -eq 1 ]]; then
  run_push >"$push_log" 2>&1 &
  push_pid=$!
  "$animation_bin" "$animation_json" &
  animation_pid=$!

  if wait "$push_pid"; then
    push_status=0
  else
    push_status=$?
  fi
  push_pid=

  if kill -0 "$animation_pid" 2>/dev/null; then
    kill -TERM "$animation_pid" 2>/dev/null || true
  fi
  if wait "$animation_pid"; then
    animation_status=0
  else
    animation_status=$?
  fi
  animation_pid=
else
  if run_push >"$push_log" 2>&1; then
    push_status=0
  else
    push_status=$?
  fi
fi

cat "$push_log"
if ((push_status != 0)); then
  printf 'Push failed. The commit remains local; after fixing GitHub authentication, retry with: %s --push-only\n' "${0##*/}" >&2
  exit "$push_status"
fi
if ((animation_status != 0)); then
  printf 'Animation exited with status %d\n' "$animation_status" >&2
fi
exit "$animation_status"
