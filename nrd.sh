#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)

npm_path=$(command -v npm || true)
if [[ -z $npm_path ]]; then
	printf 'npm was not found on PATH. Install Node.js and npm first.\n' >&2
	exit 127
fi

	windows_script_dir=
	if [[ -n ${WSL_DISTRO_NAME:-} && $npm_path == /mnt/* ]] && command -v cmd.exe >/dev/null 2>&1; then
	windows_script_dir=$(wslpath -w "$script_dir")
fi

	animation_bin=$(mktemp)
	npm_log=$(mktemp)
	trap 'rm -f "$animation_bin" "$npm_log"' EXIT

	npm_pid=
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
		if [[ -n $npm_pid ]]; then
			kill -INT "$npm_pid" 2>/dev/null || true
		fi
		if [[ -n $animation_pid ]]; then
			wait "$animation_pid" 2>/dev/null || true
		fi
		if [[ -n $npm_pid ]]; then
			wait "$npm_pid" 2>/dev/null || true
		fi
		exit "$exit_status"
	}
	trap 'handle_signal INT' INT
	trap 'handle_signal TERM' TERM

	animation_available=0
	animation_status=0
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

	if [[ -n $windows_script_dir ]]; then
		cmd.exe /d /c "pushd $windows_script_dir && npm install" >"$npm_log" 2>&1 &
	else
		cd "$script_dir"
		npm install >"$npm_log" 2>&1 &
	fi
	npm_pid=$!

	if [[ -t 1 && $animation_available -eq 1 ]]; then
		"$animation_bin" "$script_dir/assets/npm_animation.json" &
		animation_pid=$!
	fi

	if wait "$npm_pid"; then
		npm_status=0
	else
		npm_status=$?
	fi
	npm_pid=

	if [[ -n $animation_pid ]]; then
		if kill -0 "$animation_pid" 2>/dev/null; then
			kill -TERM "$animation_pid" 2>/dev/null || true
		fi
		if wait "$animation_pid"; then
			animation_status=0
		else
			animation_status=$?
		fi
		animation_pid=
	fi

	cat "$npm_log"
	if ((npm_status != 0)); then
		exit "$npm_status"
	fi
	if ((animation_status != 0)); then
		printf 'Animation exited with status %d; continuing to start the dev server.\n' "$animation_status" >&2
	fi

	if [[ -n $windows_script_dir ]]; then
		exec cmd.exe /d /c "pushd $windows_script_dir && set VITE_USE_POLLING=1 && set CHOKIDAR_USEPOLLING=1 && npm run dev -- --host 0.0.0.0"
	fi
	cd "$script_dir"
	exec npm run dev -- --host 0.0.0.0 "$@"
