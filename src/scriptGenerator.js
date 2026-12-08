function encodeBase64(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function createBashScript(animationFileName, command) {
  const encodedAnimationFileName = encodeBase64(animationFileName);
  const encodedCommand = encodeBase64(command);

  return `#!/usr/bin/env bash
set -euo pipefail

script_dir=$(cd -- "$(dirname -- "\${BASH_SOURCE[0]}")/.." && pwd -P)
animation_file=$(printf '%s' '${encodedAnimationFileName}' | base64 --decode)
command_text=$(printf '%s' '${encodedCommand}' | base64 --decode)
animation_bin=$(mktemp)
command_log=$(mktemp)
animation_pid=
command_pid=

cleanup() {
  if [[ -n $animation_pid ]]; then
    kill -TERM "$animation_pid" 2>/dev/null || true
    wait "$animation_pid" 2>/dev/null || true
  fi
  if [[ -n $command_pid ]]; then
    kill -TERM "$command_pid" 2>/dev/null || true
    wait "$command_pid" 2>/dev/null || true
  fi
  rm -f "$animation_bin" "$command_log"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cd "$script_dir"
if command -v c++ >/dev/null 2>&1; then
  if c++ -std=c++11 -O2 "$script_dir/assets/animation.cpp" -o "$animation_bin"; then
    chmod +x "$animation_bin"
    if [[ -t 1 ]]; then
      "$animation_bin" "$script_dir/assets/$animation_file" &
      animation_pid=$!
    fi
  else
    printf 'Animation compilation failed; continuing without animation.\\n' >&2
  fi
else
  printf 'C++ compiler not found; continuing without animation. Install g++ to enable animation.\\n' >&2
fi

bash -c "$command_text" >"$command_log" 2>&1 &
command_pid=$!
if wait "$command_pid"; then
  command_status=0
else
  command_status=$?
fi
command_pid=

if [[ -n $animation_pid ]]; then
  if kill -0 "$animation_pid" 2>/dev/null; then
    kill -TERM "$animation_pid" 2>/dev/null || true
  fi
  if wait "$animation_pid"; then
    :
  else
    animation_status=$?
    if ((animation_status != 143)); then
      printf 'Animation exited with status %d.\\n' "$animation_status" >&2
    fi
  fi
  animation_pid=
fi

cat "$command_log"
exit "$command_status"
`;
}

export function createPowerShellScript(animationFileName, command) {
  const encodedAnimationFileName = encodeBase64(animationFileName);
  const encodedCommand = encodeBase64(command);

  return `[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

$animationFileName = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("${encodedAnimationFileName}"))
$commandBase64 = "${encodedCommand}"
$commandTemplate = @'
$ErrorActionPreference = "Stop"
$command = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("COMMAND_BASE64"))
$global:LASTEXITCODE = 0
try {
    Invoke-Expression $command
    if ($global:LASTEXITCODE -ne 0) {
        exit $global:LASTEXITCODE
    }
    exit 0
}
catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
'@
$childScript = $commandTemplate.Replace("COMMAND_BASE64", $commandBase64)
$encodedChildScript = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($childScript))
$powerShellPath = (Get-Process -Id $PID).Path
$animationPath = Join-Path (Join-Path $PSScriptRoot "assets") $animationFileName
$animation = Get-Content -LiteralPath $animationPath -Raw | ConvertFrom-Json
$frames = @($animation.frames)
if ($frames.Count -eq 0) {
    throw "Animation frame list is missing or empty."
}

$stdoutLog = [System.IO.Path]::GetTempFileName()
$stderrLog = [System.IO.Path]::GetTempFileName()
$process = $null
$displayedHeight = 0
$frameIndex = 0
$interactive = -not [Console]::IsOutputRedirected

function Clear-AnimationFrame {
    param([int]$Height)

    $escape = [char]27
    for ($line = 0; $line -lt $Height; $line++) {
        [Console]::Write(("{0}[2K" -f $escape))
        if ($line + 1 -lt $Height) {
            [Console]::Write(("{0}[1B{1}" -f $escape, [char]13))
        }
    }
    if ($Height -gt 1) {
        [Console]::Write(("{0}[{1}A" -f $escape, ($Height - 1)))
    }
    [Console]::Write([char]13)
}

function Write-AnimationFrame {
    param($Frame)

    $escape = [char]27
    foreach ($line in $Frame.lines) {
        $color = [string]$line.color
        if ($color -notmatch '^#[0-9A-Fa-f]{6}$') {
            throw "Animation line color must use the '#RRGGBB' format."
        }
        $red = [Convert]::ToInt32($color.Substring(1, 2), 16)
        $green = [Convert]::ToInt32($color.Substring(3, 2), 16)
        $blue = [Convert]::ToInt32($color.Substring(5, 2), 16)
        [Console]::Write(("{0}[38;2;{1};{2};{3}m" -f $escape, $red, $green, $blue))
        [Console]::Write([string]$line.text)
        [Console]::Write(("{0}[0m{1}" -f $escape, [Environment]::NewLine))
    }
    [Console]::Write(("{0}[{1}A{2}" -f $escape, @($Frame.lines).Count, [char]13))
}

try {
    $process = Start-Process -FilePath $powerShellPath -ArgumentList @("-NoProfile", "-EncodedCommand", $encodedChildScript) -NoNewWindow -PassThru -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog

    while (-not $process.HasExited) {
        if ($interactive) {
            Clear-AnimationFrame $displayedHeight
            $frame = $frames[$frameIndex]
            Write-AnimationFrame $frame
            $displayedHeight = @($frame.lines).Count
            $frameIndex = ($frameIndex + 1) % $frames.Count
        }
        Start-Sleep -Milliseconds 300
        $process.Refresh()
    }
    $process.Refresh()

    if ($interactive -and $displayedHeight -gt 0) {
        Clear-AnimationFrame $displayedHeight
        [Console]::WriteLine()
        $displayedHeight = 0
    }
    $stdout = Get-Content -LiteralPath $stdoutLog -Raw
    if (-not [string]::IsNullOrEmpty($stdout)) {
        [Console]::Out.Write($stdout)
    }
    $stderr = Get-Content -LiteralPath $stderrLog -Raw
    if (-not [string]::IsNullOrEmpty($stderr)) {
        [Console]::Error.Write($stderr)
    }
    exit $process.ExitCode
}
finally {
    if ($null -ne $process) {
        $process.Refresh()
        if (-not $process.HasExited) {
            Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        }
    }
    if ($interactive -and $displayedHeight -gt 0) {
        Clear-AnimationFrame $displayedHeight
        [Console]::WriteLine()
    }
    Remove-Item -LiteralPath $stdoutLog, $stderrLog -Force -ErrorAction SilentlyContinue
}
`;
}
