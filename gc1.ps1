param(
    [Parameter(Mandatory = $true)]
    [string]$RepoUrl,

    [string]$TargetDir = "",

    [string]$AnimCmd = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = $PSScriptRoot
$animProc = $null
$cloneExitCode = 1
$cloneArgs = @("clone", "--", $RepoUrl)
if (-not [string]::IsNullOrWhiteSpace($TargetDir)) {
    $cloneArgs += $TargetDir
}

$animationPath = if ([string]::IsNullOrWhiteSpace($AnimCmd)) {
    Join-Path $scriptDir "anim_player.exe"
}
else {
    $AnimCmd
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "git was not found on PATH."
}

try {
    if (-not [Console]::IsOutputRedirected) {
        if (Test-Path -LiteralPath $animationPath -PathType Leaf) {
            $animationPath = (Resolve-Path -LiteralPath $animationPath).Path
        }
        elseif (-not [System.IO.Path]::IsPathRooted($animationPath)) {
            $animationCommand = Get-Command -Name $animationPath -CommandType Application -ErrorAction SilentlyContinue |
                Select-Object -First 1
            if ($null -ne $animationCommand) {
                $animationPath = $animationCommand.Source
            }
            else {
                $animationPath = $null
            }
        }
        else {
            $animationPath = $null
        }

        if ($null -eq $animationPath) {
            Write-Warning "Animation executable was not found; continuing without animation."
        }
        else {
            try {
                $animProc = Start-Process -FilePath $animationPath -NoNewWindow -PassThru
            }
            catch {
                Write-Warning "Could not start the animation executable; continuing without animation. $($_.Exception.Message)"
            }
        }
    }

    $previousErrorActionPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        & git @cloneArgs
        $cloneExitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }
}
finally {
    if ($null -ne $animProc) {
        $animProc.Refresh()
        if (-not $animProc.HasExited) {
            Stop-Process -Id $animProc.Id -Force -ErrorAction SilentlyContinue
        }
    }
}

exit $cloneExitCode