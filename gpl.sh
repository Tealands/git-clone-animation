#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
animation_json="$script_dir/assets/pull_animation.json"
pull_command=${GPL_PULL_COMMAND:-git}
pull_repo=${GPL_PULL_REPO_PATH:-}

animation_bin=$(mktemp)
pull_log=$(mktemp)
trap 'rm -f "$animation_bin" "$pull_log"' EXIT

pull_pid=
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
	if [[ -n $pull_pid ]]; then
		kill -INT "$pull_pid" 2>/dev/null || true
	fi
	if [[ -n $animation_pid ]]; then
		wait "$animation_pid" 2>/dev/null || true
	fi
	if [[ -n $pull_pid ]]; then
		wait "$pull_pid" 2>/dev/null || true
	fi
	exit "$exit_status"
}
trap 'handle_signal INT' INT
trap 'handle_signal TERM' TERM

animation_available=0
if command -v c++ >/dev/null 2>&1; then
	if c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"; then
		chmod +x "$animation_bin"
		animation_available=1
	else
		printf 'Animation compilation failed; continuing without animation.\n' >&2
	fi
else
	printf 'C++ compiler not found; continuing without animation. Install g++ to enable animation.\n' >&2
fi

if [[ -n $pull_repo ]]; then
	"$pull_command" -C "$pull_repo" pull "$@" >"$pull_log" 2>&1 &
else
	"$pull_command" pull "$@" >"$pull_log" 2>&1 &
fi
pull_pid=$!
animation_status=0

if [[ -t 1 && $animation_available -eq 1 ]]; then
	"$animation_bin" "$animation_json" &
	animation_pid=$!

	if wait "$pull_pid"; then
		pull_status=0
	else
		pull_status=$?
	fi
	pull_pid=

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
	if wait "$pull_pid"; then
		pull_status=0
	else
		pull_status=$?
	fi
	pull_pid=
fi

cat "$pull_log"
if ((pull_status != 0)); then
	printf 'Pull failed. Check the remote and working tree, then run %s again.\n' "${0##*/}" >&2
	exit "$pull_status"
fi
if ((animation_status != 0)); then
	printf 'Animation exited with status %d\n' "$animation_status" >&2
fi
exit "$animation_status"
