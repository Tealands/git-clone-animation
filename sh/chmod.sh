#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
repo_dir=$(cd -- "$script_dir/.." && pwd -P)
registry_path="$script_dir/sh.json"
bashrc_path="${HOME:?}/.bashrc"

if ! command -v python3 >/dev/null 2>&1; then
  printf 'Python 3 was not found on PATH.\n' >&2
  exit 127
fi

script_names=$(python3 - "$registry_path" "$script_dir" "$repo_dir" <<'PY'
import json
import os
import sys

registry_path, script_dir, repo_dir = sys.argv[1:]
with open(registry_path, encoding="utf-8") as registry_file:
    registry = json.load(registry_file)

if not isinstance(registry, dict):
    raise SystemExit("sh/sh.json must contain a JSON object.")

scripts = registry.get("scripts")
animations = registry.get("animations")
if not isinstance(scripts, list) or not isinstance(animations, list):
    raise SystemExit("sh/sh.json must contain scripts and animations arrays.")

for script in scripts:
    if (
        not isinstance(script, str)
        or not script.endswith(".sh")
        or os.path.basename(script) != script
        or "\n" in script
        or "\r" in script
    ):
        raise SystemExit(f"Invalid shell script entry in sh/sh.json: {script!r}")
    if not os.path.isfile(os.path.join(script_dir, script)):
        raise SystemExit(f"Registered shell script not found: {script}")

for animation in animations:
    if (
        not isinstance(animation, str)
        or not animation.startswith("assets/")
        or os.path.basename(animation) != animation[len("assets/"):]
        or not animation.endswith(".json")
    ):
        raise SystemExit(f"Invalid animation entry in sh/sh.json: {animation!r}")
    if not os.path.isfile(os.path.join(repo_dir, animation)):
        raise SystemExit(f"Registered animation JSON not found: {animation}")

if len(set(scripts)) != len(scripts):
    raise SystemExit("sh/sh.json contains duplicate shell script entries.")

print("\n".join(scripts))
PY
)

animation_bin=
animation_pid=
cleanup() {
  if [[ -n $animation_pid ]]; then
    kill -TERM "$animation_pid" 2>/dev/null || true
    wait "$animation_pid" || printf 'Animation exited with an error.\n' >&2
  fi
  if [[ -n $animation_bin ]]; then
    rm -f -- "$animation_bin"
  fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ -t 1 ]]; then
  if command -v c++ >/dev/null 2>&1; then
    animation_bin=$(mktemp)
    if c++ -std=c++11 -O2 "$repo_dir/assets/animation.cpp" -o "$animation_bin"; then
      chmod +x "$animation_bin"
      "$animation_bin" "$repo_dir/assets/chmod_animation.json" &
      animation_pid=$!
    else
      printf 'Could not compile animation; continuing registration without it.\n' >&2
    fi
  else
    printf 'C++ compiler not found; continuing registration without animation.\n' >&2
  fi
fi

script_count=0
while IFS= read -r script_name; do
  [[ -n $script_name ]] || continue
  chmod +x "$script_dir/$script_name"
  ((script_count += 1))
done <<< "$script_names"

touch "$bashrc_path"
start_marker='# >>> git-clone-animation PATH >>>'
if ! grep -Fqx -- "$start_marker" "$bashrc_path"; then
  {
    printf '\n%s\n' "$start_marker"
    printf '_GIT_CLONE_ANIMATION_SH_DIR=%q\n' "$script_dir"
    printf 'case ":$PATH:" in\n'
    printf '  *:"$_GIT_CLONE_ANIMATION_SH_DIR":*) ;;\n'
    printf '  *) export PATH="$_GIT_CLONE_ANIMATION_SH_DIR:$PATH" ;;\n'
    printf 'esac\n'
    printf 'unset _GIT_CLONE_ANIMATION_SH_DIR\n'
    printf '%s\n' '# <<< git-clone-animation PATH <<<'
  } >>"$bashrc_path"
fi

if [[ -n $animation_pid ]]; then
  sleep 2.4
  kill -TERM "$animation_pid" 2>/dev/null || true
  if ! wait "$animation_pid"; then
    printf 'Animation exited with an error.\n' >&2
  fi
  animation_pid=
fi

display_dir=$script_dir
if [[ $script_dir == "$HOME"/* ]]; then
  display_dir="~${script_dir#"$HOME"}"
fi

printf 'Registered %d shell scripts in %s.\n' "$script_count" "$script_dir"
printf 'Run "source ~/.bashrc" to use them from any directory:\n'
self_name=${BASH_SOURCE[0]##*/}
while IFS= read -r script_name; do
  [[ -n $script_name && $script_name != "$self_name" ]] || continue
  printf 'bash %s/%s\n' "$display_dir" "$script_name"
done <<< "$script_names"
printf 'source ~/.bashrc\n'
