# Linux での使い方

## 必要環境

- Bash
- Git
- Node.js 18以降と npm（README サイト用）
- Python 3（シェルの登録用）
- C++11 コンパイラ（g++ など。アニメーション表示用）
- 音声プレイヤー（BGM 再生用。ffplay など）

改行は LF にしてください。

## README サイト

リポジトリのルートで次を実行します。

```bash
npm install
npm run dev
```

表示されたローカル URL（通常は http://localhost:5173/）をブラウザーで開き、Linux を選択してサイトの案内に従ってください。

## 任意の場所から shell を使う

リポジトリを `~/.local/git-clone-animation` に置き、Bash で一度だけ次を実行します。この手順は Windows の WSL 内でも使用できます。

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
