[CmdletBinding()]
param(
	[Parameter(Position = 0, ValueFromRemainingArguments = $true)]
	[string[]]$PullArguments
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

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

$gplScriptPath = Join-Path $PSScriptRoot "sh/gpl.sh"
if (-not (Test-Path -LiteralPath $gplScriptPath -PathType Leaf)) {
	throw "gpl.sh was not found: $gplScriptPath"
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

$scriptContent = [System.IO.File]::ReadAllText($gplScriptPath)
$scriptContent = $scriptContent.Replace("`r`n", "`n").Replace("`r", "`n")
$scriptDirAssignment = 'script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)'
if (-not $scriptContent.Contains($scriptDirAssignment)) {
	throw "Could not locate gpl.sh script directory assignment."
}
$scriptContent = $scriptContent.Replace(
	$scriptDirAssignment,
	"script_dir=$(ConvertTo-BashLiteral $wslScriptDir)"
)
$scriptContent = "export GPL_PULL_COMMAND=$(ConvertTo-BashLiteral $wslGitPath)`n$scriptContent"
$scriptContent = "export GPL_PULL_REPO_PATH=$(ConvertTo-BashLiteral $repoPath)`n$scriptContent"

$bashArguments = @($PullArguments | ForEach-Object {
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
