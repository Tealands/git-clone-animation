# git-clone-animation

Git 操作などにアニメーションを添えるためのスクリプトと、アニメーションを編集できる README サイトです。

環境ごとの必要なものと使い方は、以下を参照してください。

- [Windows の使い方](md/Windows.md)
- [Linux の使い方](md/Linux.md)

## gc1 と gc2 の違い

| | gc1 | gc2 |
|---|---|---|
| clone 先 | コマンドを実行したディレクトリ（保存先を指定可能） | このリポジトリのルート直下 |
| VS Code ワークスペース | 変更しない | clone したフォルダーをマルチルートワークスペースに登録 |
| 主な用途 | 任意の場所に clone したいとき | このリポジトリのワークスペースでまとめて作業したいとき |

`gc2` は `git-clone-animation.code-workspace` と `.vscode/settings.json` を更新し、存在しないフォルダーの登録と対応する `files.exclude` 設定も整理します。Windows 版では、これらの設定ファイルが事前に必要です。保存先名は省略するとリポジトリ名になり、既に同名の保存先がある場合はエラーになります。

リポジトリのルートから実行する例：

**Windows（PowerShell）**

```powershell
.\gc1.ps1 https://github.com/user/repo.git -TargetDir my-project
.\gc2.ps1 https://github.com/user/another-repo.git -TargetDir another-project
```

**Linux / WSL（Bash）**

```bash
bash sh/gc1.sh https://github.com/user/repo.git my-project
bash sh/gc2.sh https://github.com/user/another-repo.git another-project
```

## TODO

- UTFで認められる絵文字コード例を追加
- 実行権限の更新手順を明記


## Marp

このリポジトリのプレゼンテーション資料は、[Marp](https://marp.app/) を使用して作成されています。

資料は `md/Presentation.md` にあり、Marp を使ってスライド形式で閲覧できます。

PowerShell または Bash でリポジトリのルートから実行します。

```powershell
npx @marp-team/marp-cli md/Presentation.md --preview
```

PDF に変換する場合は次を実行します。

```powershell
npx @marp-team/marp-cli md/Presentation.md --pdf
```