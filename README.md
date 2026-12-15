# git-clone-animation

Git 操作などにアニメーションを添えるためのスクリプトと、アニメーションを編集できる README サイトです。

環境ごとの必要なものと使い方は、以下を参照してください。

- [Windows の使い方](md/Windows.md)
- [Linux の使い方](md/Linux.md)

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