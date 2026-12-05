#!/usr/bin/env bash
set -euo pipefail

if (($# < 1 || $# > 2)); then
  printf 'Usage: %s <repository-url> [workspace-name]\n' "${0##*/}" >&2
  exit 2
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
repo_url=$1

workspace_name=${2:-}
if [[ -z $workspace_name ]]; then
  repo_name=${repo_url%/}
  repo_name=${repo_name##*/}
  workspace_name=${repo_name%.git}
fi
if [[ -z $workspace_name || $workspace_name == "." || $workspace_name == ".." || $workspace_name == */* || $workspace_name == *\\* ]]; then
  printf 'Workspace name must be a single directory name.\n' >&2
  exit 2
fi

destination="$script_dir/$workspace_name"
if [[ -e $destination ]]; then
  printf 'Destination already exists: %s\n' "$destination" >&2
  exit 1
fi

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

c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"
chmod +x "$animation_bin"

git clone -- "$repo_url" "$destination" >"$clone_log" 2>&1 &
clone_pid=$!
animation_status=0

if [[ -t 1 ]]; then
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
if ((clone_status != 0)); then
  exit "$clone_status"
fi

"$script_dir/workspace.sh" "$destination" "$workspace_name"

if ((animation_status != 0)); then
  printf 'Animation exited with status %d\n' "$animation_status" >&2
fi
exit "$animation_status"
