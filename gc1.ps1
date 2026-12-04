param(
    [Parameter(Mandatory = $true)]
    [string]$RepoUrl,

    [string]$TargetDir = "",

    [string]$AnimCmd = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

function ConvertTo-QuotedArgument {
    param([string]$Value)

    $escapedValue = [System.Text.RegularExpressions.Regex]::Replace($Value, '(\\*)"', '$1$1\"')
    $escapedValue = [System.Text.RegularExpressions.Regex]::Replace($escapedValue, '(\\+)$', '$1$1')
    return '"' + $escapedValue + '"'
}

$scriptDir = $PSScriptRoot
$cloneArgs = @("clone", "--", $RepoUrl)
if (-not [string]::IsNullOrWhiteSpace($TargetDir)) {
    $cloneArgs += $TargetDir
}

$gitCommand = Get-Command git -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1
if ($null -eq $gitCommand) {
    throw "git was not found on PATH."
}

$stdoutLog = [System.IO.Path]::GetTempFileName()
$stderrLog = [System.IO.Path]::GetTempFileName()
$cloneProcess = $null
$animationProcess = $null
$cloneExitCode = 1
$animationFrames = @()
$frameWidth = 0
$frameDisplayed = $false

try {
    if (-not [Console]::IsOutputRedirected) {
        try {
            $animationFrames = @(Get-Content -LiteralPath (Join-Path $scriptDir "assets/clone_animation.json") -Raw | ConvertFrom-Json -ErrorAction Stop)
            if ($animationFrames.Count -eq 0) {
                throw "Animation frame list is empty."
            }
            foreach ($frame in $animationFrames) {
                $frameWidth = [Math]::Max($frameWidth, ([string]$frame).Length)
            }
        }
        catch {
            $animationFrames = @()
            Write-Warning "Could not load clone animation frames; continuing without animation. $($_.Exception.Message)"
        }

        if (-not [string]::IsNullOrWhiteSpace($AnimCmd)) {
            $animationPath = $AnimCmd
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
                Write-Warning "Animation executable was not found; using the built-in animation instead."
            }
            else {
                try {
                    $animationProcess = Start-Process -FilePath $animationPath -NoNewWindow -PassThru
                    $animationFrames = @()
                }
                catch {
                    Write-Warning "Could not start the animation executable; using the built-in animation instead. $($_.Exception.Message)"
                }
            }
        }
    }

    $argumentString = ($cloneArgs | ForEach-Object {
        ConvertTo-QuotedArgument ([string]$_)
    }) -join " "
    $cloneProcess = Start-Process `
        -FilePath $gitCommand.Source `
        -ArgumentList $argumentString `
        -NoNewWindow `
        -PassThru `
        -RedirectStandardOutput $stdoutLog `
        -RedirectStandardError $stderrLog

    $frameIndex = 0
    while (-not $cloneProcess.HasExited) {
        if ($animationFrames.Count -gt 0) {
            $frame = [string]$animationFrames[$frameIndex]
            Write-Host -NoNewline -ForegroundColor Cyan ("`r" + $frame.PadRight($frameWidth))
            $frameDisplayed = $true
            $frameIndex = ($frameIndex + 1) % $animationFrames.Count
        }
        Start-Sleep -Milliseconds 300
        $cloneProcess.Refresh()
    }

    $cloneProcess.Refresh()
    $cloneExitCode = $cloneProcess.ExitCode
    if ($frameDisplayed) {
        Write-Host -NoNewline ("`r" + (" " * $frameWidth) + "`r")
        $frameDisplayed = $false
    }

    $cloneOutput = Get-Content -LiteralPath $stdoutLog -Raw
    if (-not [string]::IsNullOrEmpty($cloneOutput)) {
        [Console]::Out.Write($cloneOutput)
    }
    $cloneError = Get-Content -LiteralPath $stderrLog -Raw
    if (-not [string]::IsNullOrEmpty($cloneError)) {
        [Console]::Error.Write($cloneError)
    }
}
finally {
    if ($null -ne $cloneProcess) {
        $cloneProcess.Refresh()
        if (-not $cloneProcess.HasExited) {
            Stop-Process -Id $cloneProcess.Id -Force -ErrorAction SilentlyContinue
        }
    }
    if ($null -ne $animationProcess) {
        $animationProcess.Refresh()
        if (-not $animationProcess.HasExited) {
            Stop-Process -Id $animationProcess.Id -Force -ErrorAction SilentlyContinue
        }
    }
    if ($frameDisplayed) {
        Write-Host -NoNewline ("`r" + (" " * $frameWidth) + "`r")
    }
    Remove-Item -LiteralPath $stdoutLog, $stderrLog -Force -ErrorAction SilentlyContinue
}

exit $cloneExitCode
