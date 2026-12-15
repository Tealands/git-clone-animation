# Windows での使い方

## 必要環境

- PowerShell
- Git for Windows
- Node.js 18以降と npm（README サイト用）
- WSL（`gph.ps1` と `ca.ps1` の実行用）
- WSL 内の Git（`gph.ps1` の実行用。`user.name` と `user.email` も設定してください）
- WSL 内の C++11 コンパイラ（`ca.ps1` とアニメーション表示用）
- WSL 内の音声プレイヤー（BGM 再生用。ffplay など）

改行は LF にしてください。

## README サイト

リポジトリのルートで次を実行します。

```powershell
npm install
npm run dev
```

表示されたローカル URL（通常は http://localhost:5173/）をブラウザーで開き、Windows を選択してサイトの案内に従ってください。

## PowerShell スクリプト

リポジトリのルートで実行します。例えば `gc1.ps1` は PowerShell と Git for Windows で clone し、アニメーションを表示します。

```powershell
.\gc1.ps1 https://github.com/ユーザー名/リポジトリ名.git
```

`gc1.ps1` と `gc2.ps1` の実行に WSL は不要で、BGM は再生されません。`gph.ps1` は WSL の Git で commit し、Windows の Git で push します。`ca.ps1` は WSL でアニメーションを実行します。

WSL 内の任意の場所から Bash スクリプトを使う場合は、[Linux の登録手順](Linux.md#任意の場所から-shell-を使う)を参照してください。登録には WSL 内の Python 3 が必要です。
