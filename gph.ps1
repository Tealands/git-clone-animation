[CmdletBinding()]
param(
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)]
    [string[]]$CommitMessage,

    [string]$Animation = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ($null -eq $CommitMessage -or $CommitMessage.Length -eq 0) {
    throw "Usage: .\gph.ps1 [-Animation <json-file>] <commit message>"
}

$wslCommand = Get-Command wsl.exe -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($null -eq $wslCommand) {
    throw "wsl.exe was not found on PATH."
}

$windowsGitCommand = Get-Command git.exe -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($null -eq $windowsGitCommand) {
    throw "Windows git.exe was not found on PATH."
}

$gphScriptPath = Join-Path $PSScriptRoot "sh/gph.sh"
if (-not (Test-Path -LiteralPath $gphScriptPath -PathType Leaf)) {
    throw "gph.sh was not found: $gphScriptPath"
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

$repoPath = (Get-Location).Path
$wslRepoPath = ConvertTo-WslPath $repoPath
$wslScriptDir = ConvertTo-WslPath $PSScriptRoot
$wslGitPath = ConvertTo-WslPath $windowsGitCommand.Source

function ConvertTo-BashLiteral {
    param([Parameter(Mandatory = $true)][string]$Value)

    return "'" + $Value.Replace("'", "'\''") + "'"
}

$scriptContent = [System.IO.File]::ReadAllText($gphScriptPath)
$scriptContent = $scriptContent.Replace("`r`n", "`n").Replace("`r", "`n")
$scriptDirAssignment = 'script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)'
if (-not $scriptContent.Contains($scriptDirAssignment)) {
    throw "Could not locate gph.sh script directory assignment."
}
$scriptContent = $scriptContent.Replace(
    $scriptDirAssignment,
    "script_dir=$(ConvertTo-BashLiteral $wslScriptDir)"
)
$scriptContent = "export GP_PUSH_COMMAND=$(ConvertTo-BashLiteral $wslGitPath)`n$scriptContent"
$scriptContent = "export GP_PUSH_REPO_PATH=$(ConvertTo-BashLiteral $repoPath)`n$scriptContent"
$scriptContent = "export GP_GIT_REPO_PATH=$(ConvertTo-BashLiteral $wslRepoPath)`n$scriptContent"

$scriptArguments = @()
if (-not [string]::IsNullOrWhiteSpace($Animation)) {
    $animationPath = Resolve-Path -LiteralPath $Animation -ErrorAction Stop
    $wslAnimationPath = ConvertTo-WslPath $animationPath.Path
    $scriptArguments += @("--animation", $wslAnimationPath)
}
$scriptArguments += ($CommitMessage -join " ")
$bashArguments = @($scriptArguments | ForEach-Object {
    ConvertTo-BashLiteral ([string]$_)
})
$scriptContent = "set -- $($bashArguments -join ' ')`n$scriptContent"
$scriptBase64 = [Convert]::ToBase64String(
    [System.Text.Encoding]::UTF8.GetBytes($scriptContent)
)
$bashCommand = "printf %s $scriptBase64 | base64 -d | bash"
$wslArguments = @("--cd", $wslRepoPath, "--exec", "bash", "-c", $bashCommand)

& $wslCommand.Source @wslArguments
exit $LASTEXITCODE
