param(
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$RepoUrl,

    [string]$TargetDir = "",

    [string]$AnimCmd = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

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

$cloneLog = [System.IO.Path]::GetTempFileName()
$animationProcess = $null
$cloneExitCode = 1
$animationPath = if ([string]::IsNullOrWhiteSpace($AnimCmd)) {
    Join-Path $scriptDir "anim_player.exe"
}
else {
    $AnimCmd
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
                $animationProcess = Start-Process -FilePath $animationPath -NoNewWindow -PassThru
            }
            catch {
                Write-Warning "Could not start the animation executable; continuing without animation. $($_.Exception.Message)"
            }
        }
    }

    $previousErrorActionPreference = $ErrorActionPreference
    try {
        $ErrorActionPreference = "Continue"
        & git clone -- $RepoUrl $destination *> $cloneLog
        $cloneExitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }

    $cloneOutput = Get-Content -LiteralPath $cloneLog -Raw
    if (-not [string]::IsNullOrEmpty($cloneOutput)) {
        Write-Host -NoNewline $cloneOutput
    }
}
finally {
    if ($null -ne $animationProcess) {
        $animationProcess.Refresh()
        if (-not $animationProcess.HasExited) {
            Stop-Process -Id $animationProcess.Id -Force -ErrorAction SilentlyContinue
        }
    }
    Remove-Item -LiteralPath $cloneLog -Force -ErrorAction SilentlyContinue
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
