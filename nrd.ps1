[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$wslCommand = Get-Command wsl.exe -CommandType Application -ErrorAction SilentlyContinue |
	Select-Object -First 1
if ($null -eq $wslCommand) {
	throw "wsl.exe was not found on PATH."
}

$wslProjectPath = & $wslCommand.Source --exec wslpath -a "$PSScriptRoot"
if ($LASTEXITCODE -ne 0) {
	throw "Could not convert the project path to WSL format."
}
$wslProjectPath = (@($wslProjectPath) -join [Environment]::NewLine).Trim()
if ([string]::IsNullOrWhiteSpace($wslProjectPath)) {
	throw "wslpath returned an empty project path."
}

$wslScriptPath = "$($wslProjectPath.TrimEnd('/'))/sh/nrd.sh"
& $wslCommand.Source --cd $wslProjectPath --exec bash $wslScriptPath
if ($LASTEXITCODE -ne 0) {
	throw "nrd.sh failed with exit code $LASTEXITCODE."
}
