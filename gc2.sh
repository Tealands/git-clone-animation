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

animation_available=0
if command -v c++ >/dev/null 2>&1; then
  c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"
  chmod +x "$animation_bin"
  animation_available=1
else
  printf 'C++ compiler not found; cloning without animation. Install g++ to enable animation.\n' >&2
fi

git clone -- "$repo_url" "$destination" >"$clone_log" 2>&1 &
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
if ((clone_status != 0)); then
  exit "$clone_status"
fi

workspace_path="$script_dir/git-clone-animation.code-workspace"
settings_path="$script_dir/.vscode/settings.json"
mkdir -p "$(dirname -- "$settings_path")"

if [[ ! -f $workspace_path ]]; then
  if [[ -f $script_dir/git-clone-animation-example.code-workspace ]]; then
    cp "$script_dir/git-clone-animation-example.code-workspace" "$workspace_path"
  else
    printf '{\n    "folders": [\n        { "path": ".", "name": "01 - git-clone-animation (repo root)" }\n    ]\n}\n' >"$workspace_path"
  fi
fi
if [[ ! -f $settings_path ]]; then
  if [[ -f $script_dir/.vscode/settings-example.json ]]; then
    cp "$script_dir/.vscode/settings-example.json" "$settings_path"
  else
    printf '{\n    "files.exclude": {}\n}\n' >"$settings_path"
  fi
fi

python3 - "$workspace_path" "$settings_path" "$workspace_name" <<'PY'
import json
import sys

workspace_path, settings_path, workspace_name = sys.argv[1:]

with open(workspace_path, "r", encoding="utf-8") as f:
    workspace = json.load(f)
with open(settings_path, "r", encoding="utf-8") as f:
    settings = json.load(f)

folders = workspace.setdefault("folders", [])
workspace_dir = __import__("os").path.dirname(workspace_path)
removed_paths = []
existing_folders = []
for folder in folders:
    path = folder.get("path")
    if not isinstance(path, str) or not path:
        continue
    target = path if __import__("os").path.isabs(path) else __import__("os").path.join(workspace_dir, path)
    if path == "." or __import__("os").path.isdir(target):
        existing_folders.append(folder)
    else:
        removed_paths.append(path)
folders[:] = existing_folders

excludes = settings.setdefault("files.exclude", {})
for removed_path in removed_paths:
    excludes.pop(removed_path, None)

if not any(folder.get("path") == workspace_name for folder in folders):
    sequence = 89
    for folder in folders:
        name = folder.get("name", "")
        if name[:2].isdigit():
            try:
                sequence = max(sequence, int(name.split(" ", 1)[0]))
            except ValueError:
                pass
    folders.append({
        "path": workspace_name,
        "name": f"{sequence + 1:02d} - Ignored - {workspace_name}",
    })

excludes = settings.setdefault("files.exclude", {})
excludes[workspace_name] = True

with open(workspace_path, "w", encoding="utf-8", newline="\n") as f:
    json.dump(workspace, f, ensure_ascii=False, indent=4)
    f.write("\n")
with open(settings_path, "w", encoding="utf-8", newline="\n") as f:
    json.dump(settings, f, ensure_ascii=False, indent=4)
    f.write("\n")
PY

if ((animation_status != 0)); then
  printf 'Animation exited with status %d\n' "$animation_status" >&2
fi
exit "$animation_status"
