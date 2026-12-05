param(
    [Parameter(Mandatory = $true, Position = 0)]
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

function Clear-AnimationFrame {
    param([int]$Height)

    $escape = [char]27
    for ($line = 0; $line -lt $Height; $line++) {
        [Console]::Write("$escape[2K")
        if ($line + 1 -lt $Height) {
            [Console]::Write("$escape[1B`r")
        }
    }
    if ($Height -gt 1) {
        [Console]::Write("$escape[$($Height - 1)A")
    }
    [Console]::Write("`r")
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
        [Console]::Write("$escape[38;2;$red;$green;${blue}m")
        [Console]::Write([string]$line.text)
        [Console]::Write("$escape[0m`n")
    }
    [Console]::Write("$escape[$($Frame.lines.Count)A`r")
}

$scriptDir = $PSScriptRoot
$workspacePath = Join-Path $scriptDir "git-clone-animation.code-workspace"
$settingsPath = Join-Path $scriptDir ".vscode/settings.json"

if ([string]::IsNullOrWhiteSpace($TargetDir)) {
    $workspaceName = ($RepoUrl.TrimEnd("/") -split "[/:]")[-1] -replace "\.git$", ""
}
else {
    $workspaceName = $TargetDir
}

if ([string]::IsNullOrWhiteSpace($workspaceName) -or $workspaceName -match '^[. ]+$' -or $workspaceName -match '[\\/:*?"<>|]') {
    throw "Workspace name must be a single valid directory name."
}

$destination = Join-Path $scriptDir $workspaceName
if (Test-Path -LiteralPath $destination) {
    throw "Destination already exists: $destination"
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    throw "git was not found on PATH."
}

$workspace = Get-Content -LiteralPath $workspacePath -Raw | ConvertFrom-Json
$settings = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
$foldersProperty = $workspace.PSObject.Properties["folders"]
$excludesProperty = $settings.PSObject.Properties["files.exclude"]
if ($null -eq $foldersProperty -or $foldersProperty.Value -isnot [System.Array]) {
    throw "Workspace folders has an invalid format."
}
if ($null -ne $excludesProperty -and $excludesProperty.Value -isnot [System.Management.Automation.PSCustomObject]) {
    throw "files.exclude has an invalid format."
}

$stdoutLog = [System.IO.Path]::GetTempFileName()
$stderrLog = [System.IO.Path]::GetTempFileName()
$cloneProcess = $null
$animationProcess = $null
$cloneExitCode = 1
$animationFrames = @()
$displayedHeight = 0
$frameDisplayed = $false

try {
    if (-not [Console]::IsOutputRedirected) {
        try {
            $animationConfig = Get-Content -LiteralPath (Join-Path $scriptDir "assets/clone_animation.json") -Raw | ConvertFrom-Json -ErrorAction Stop
            $animationFrames = @($animationConfig.frames)
            if ($animationFrames.Count -eq 0) {
                throw "Animation frame list is missing or empty."
            }
            foreach ($frame in $animationFrames) {
                if ($null -eq $frame.lines -or @($frame.lines).Count -eq 0) {
                    throw "Animation frame lines are missing or empty."
                }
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

    $cloneArgs = @("clone", "--", $RepoUrl, $destination)
    $argumentString = ($cloneArgs | ForEach-Object {
        ConvertTo-QuotedArgument ([string]$_)
    }) -join " "
    $gitCommand = Get-Command git -CommandType Application -ErrorAction SilentlyContinue |
        Select-Object -First 1
    if ($null -eq $gitCommand) {
        throw "git was not found on PATH."
    }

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
            Clear-AnimationFrame $displayedHeight
            $frame = $animationFrames[$frameIndex]
            Write-AnimationFrame $frame
            $displayedHeight = @($frame.lines).Count
            $frameDisplayed = $true
            $frameIndex = ($frameIndex + 1) % $animationFrames.Count
        }
        Start-Sleep -Milliseconds 300
        $cloneProcess.Refresh()
    }

    $cloneProcess.Refresh()
    $cloneExitCode = $cloneProcess.ExitCode
    if ($frameDisplayed) {
        Clear-AnimationFrame $displayedHeight
        [Console]::WriteLine()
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
        Clear-AnimationFrame $displayedHeight
        [Console]::WriteLine()
    }
    Remove-Item -LiteralPath $stdoutLog, $stderrLog -Force -ErrorAction SilentlyContinue
}

if ($cloneExitCode -ne 0) {
    exit $cloneExitCode
}

$workspace = Get-Content -LiteralPath $workspacePath -Raw | ConvertFrom-Json
$settings = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
$folders = @($workspace.folders)
$existingFolders = @()
$removedPaths = @()
foreach ($folder in $folders) {
    $folderPath = [string]$folder.path
    if ([string]::IsNullOrWhiteSpace($folderPath)) {
        throw "Workspace folder path has an invalid format."
    }

    $folderTarget = if ([System.IO.Path]::IsPathRooted($folderPath)) {
        $folderPath
    }
    else {
        Join-Path $scriptDir $folderPath
    }
    if (Test-Path -LiteralPath $folderTarget) {
        $existingFolders += $folder
    }
    else {
        $removedPaths += $folderPath
    }
}
$workspace.folders = $existingFolders
$folders = @($workspace.folders)
$excludes = $settings."files.exclude"
if ($null -ne $excludes) {
    foreach ($removedPath in $removedPaths) {
        $excludes.PSObject.Properties.Remove($removedPath)
    }
}
if (-not ($folders | Where-Object { $_.path -eq $workspaceName })) {
    $sequence = 89
    foreach ($folder in $folders) {
        if ($folder.name -match "^(\d+) - Ignored - ") {
            $sequence = [Math]::Max($sequence, [int]$Matches[1])
        }
    }
    $workspace.folders = $folders + [PSCustomObject]@{
        path = $workspaceName
        name = ("{0:D2} - Ignored - {1}" -f ($sequence + 1), $workspaceName)
    }
}

$excludesProperty = $settings.PSObject.Properties["files.exclude"]
if ($null -eq $excludesProperty) {
    $settings | Add-Member -MemberType NoteProperty -Name "files.exclude" -Value ([PSCustomObject]@{})
}
$excludes = $settings."files.exclude"
$excludes | Add-Member -MemberType NoteProperty -Name $workspaceName -Value $true -Force

$utf8WithoutBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText(
    $workspacePath,
    (($workspace | ConvertTo-Json -Depth 100) + [Environment]::NewLine),
    $utf8WithoutBom
)
[System.IO.File]::WriteAllText(
    $settingsPath,
    (($settings | ConvertTo-Json -Depth 100) + [Environment]::NewLine),
    $utf8WithoutBom
)

Write-Host "Cloned $RepoUrl to $destination and updated workspace settings."
