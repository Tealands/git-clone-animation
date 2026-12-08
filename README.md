# git-clone-animation
READMEサイトを表示するには、Node.js 18以降とnpmを用意し、リポジトリのルートで次を実行します。

```bash
npm install
npm run dev
```

表示されたローカルURL（通常は http://localhost:5173/）をブラウザーで開いてください。

## 必要環境
**WindowsかLinuxであること**
Windowsの場合はWSL（Windows Subsystem for Linux）が必要です。

- Git
- Node.js 18以降
- npm
- WSL（Windows Subsystem for Linux）環境（Windowsの場合）
- C++コンパイラ（g++など）
- Python 3
- ffplay（FFmpegに含まれるメディアプレイヤー）

## WSL内の任意の場所からshellを使う
リポジトリを `~/.local/git-clone-animation` に置き、WSLで一度だけ次を実行します。

```bash
bash ~/.local/git-clone-animation/sh/chmod.sh
source ~/.bashrc
```

`sh/sh.json` に登録されたスクリプトが実行可能になり、`sh/` が PATH に追加されます。以降は `gc1.sh` や `ca.sh assets/clone_animation.json` のように、どのディレクトリからも実行できます。READMEサイトの「JSON を追加」で作成したスクリプトとアニメーションJSONも `sh/sh.json` に登録されます。

端末から実行すると、登録中に `assets/chmod_animation.json` の `CREATING` アニメーションが一巡します。C++コンパイラがない場合や出力が端末でない場合は、アニメーションを省略して登録します。

新しいスクリプトを追加したあとは `bash ~/.local/git-clone-animation/sh/chmod.sh` を再実行して実行権限を更新してください。


## 今後の追加要素
- workspaceの使いかた