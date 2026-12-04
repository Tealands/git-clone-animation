param(
    [Parameter(Mandatory = $true)]
    [string]$RepoUrl,

    [string]$TargetDir = "",

    [string]$AnimCmd = ".\anim_player.exe"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# git clone の引数組み立て
$cloneArgs = @("clone", $RepoUrl)
if (-not [string]::IsNullOrWhiteSpace($TargetDir)) {
    $cloneArgs += $TargetDir
}

$animProc = $null
$cloneProc = $null

try {
    # 1. git clone を別プロセスで開始
    $cloneProc = Start-Process -FilePath "git" -ArgumentList $cloneArgs -NoNewWindow -PassThru

    # 2. アニメーション実行ファイルを開始
    $animProc = Start-Process -FilePath $AnimCmd -NoNewWindow -PassThru

    # 3. git clone の終了を待機
    while (-not $cloneProc.HasExited) {
        if ($animProc.HasExited) {
            # アニメーション側が先に終了した場合もそのまま待機継続
        }
        Start-Sleep -Milliseconds 100
    }
}
finally {
    # アニメーションプロセスが生きていれば停止
    if ($null -ne $animProc -and -not $animProc.HasExited) {
        Stop-Process -Id $animProc.Id -Force -ErrorAction SilentlyContinue
    }
}

# git clone の終了コードを返す
if ($null -ne $cloneProc) {
    exit $cloneProc.ExitCode
}