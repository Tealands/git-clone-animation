# git-clone-animation

READMEサイトを表示するには、Node.js 18以降とnpmを用意し、リポジトリのルートで次を実行します。下の必要環境を満たしていることを確認してください。

```bash
npm install
npm run dev
```

表示されたローカルURL（通常は http://localhost:5173/）をブラウザーで開いてください。

## 必要環境

**WindowsかLinuxであること**
Windowsの場合はWSL（Windows Subsystem for Linux）が必要です。

**改行はLFであること**

- Git
- Node.js 18以降
- npm
- WSL（Windows Subsystem for Linux）環境（Windowsの場合）
- C++コンパイラ（g++など）
- Python 3
- ffplay（FFmpegに含まれるメディアプレイヤー）

---

これ以降はREADMEサイトの内容に従って操作してください。

## WSL内の任意の場所からshellを使う

リポジトリを `~/.local/git-clone-animation` に置き、WSLで一度だけ次を実行します。

```bash
bash ~/.local/git-clone-animation/chmod.sh
source ~/.bashrc
```

`sh/sh.json` に登録されたスクリプトが実行可能になり、`sh/` が PATH に追加されます。以降は `gc1.sh` や `ca.sh assets/clone_animation.json` のように、どのディレクトリからも実行できます。READMEサイトの「JSON を追加」で作成したスクリプトとアニメーションJSONも `sh/sh.json` に登録されます。

登録が完了すると、`sh/sh.json` に登録されたスクリプトの実行コマンド一覧を表示します。

```
Registered 6 shell scripts in /home/ユーザー名/.local/git-clone-animation/sh.
Run "source ~/.bashrc" to use them from any directory:
bash ~/.local/git-clone-animation/sh/ca.sh
bash ~/.local/git-clone-animation/sh/gc1.sh
bash ~/.local/git-clone-animation/sh/gc2.sh
bash ~/.local/git-clone-animation/sh/gph.sh
bash ~/.local/git-clone-animation/sh/gpl.sh
bash ~/.local/git-clone-animation/sh/nrd.sh
source ~/.bashrc
```

一覧は `sh/sh.json` から生成されるため、新しいスクリプトを登録すると自動で反映されます。`source ~/.bashrc` を実行した後は、`bash` やパスを付けずに `gc1.sh` のようにそのまま実行できます。

端末から実行すると、登録中に `assets/chmod_animation.json` の `CREATING` アニメーションが一巡します。C++コンパイラがない場合や出力が端末でない場合は、アニメーションを省略して登録します。

新しいスクリプトを追加したあとは `bash ~/.local/git-clone-animation/chmod.sh` を再実行して実行権限を更新してください。

## TODO

- UTFで認められる絵文字コード例を追加
- 実行権限の更新手順を明記
