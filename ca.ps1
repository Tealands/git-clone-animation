[CmdletBinding()]
param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$AnimationJson
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$animationPath = $AnimationJson
if (
    -not [System.IO.Path]::IsPathRooted($animationPath)
    -and -not (Test-Path -LiteralPath $animationPath -PathType Leaf)
) {
    $repoAnimationPath = Join-Path $PSScriptRoot $animationPath
    if (Test-Path -LiteralPath $repoAnimationPath -PathType Leaf) {
        $animationPath = $repoAnimationPath
    }
}
$animationPath = Resolve-Path -LiteralPath $animationPath -PathType Leaf -ErrorAction Stop

$wslCommand = Get-Command wsl.exe -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($null -eq $wslCommand) {
    throw "wsl.exe was not found on PATH."
}

function ConvertTo-WslPath {
    param([Parameter(Mandatory = $true)][string]$Path)

    $convertedPath = & $wslCommand.Source --exec wslpath -a "$Path"
    if ($LASTEXITCODE -ne 0) {
        throw "Could not convert path to WSL format: $Path"
    }

    $convertedPath = (@($convertedPath) -join [Environment]::NewLine).Trim()
    if ([string]::IsNullOrWhiteSpace($convertedPath)) {
        throw "wslpath returned an empty path for: $Path"
    }
    return $convertedPath
}

$wslProjectPath = ConvertTo-WslPath $PSScriptRoot
$wslScriptPath = "$($wslProjectPath.TrimEnd('/'))/sh/ca.sh"
$wslAnimationPath = ConvertTo-WslPath $animationPath.Path
$wslArguments = @(
    "--cd", $wslProjectPath,
    "--exec", "bash", $wslScriptPath, $wslAnimationPath
)

& $wslCommand.Source @wslArguments
if ($LASTEXITCODE -ne 0) {
    throw "ca.sh failed with exit code $LASTEXITCODE."
}