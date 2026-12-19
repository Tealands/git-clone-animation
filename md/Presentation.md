---
marp: true
theme: default
paginate: true
header: terminal-animation
footer: Repository Presentation
---

# terminal-animation

**ターミナル操作にアニメーションと音を添えるツール**

- Linux / WSL / Windows に対応
- CLI とブラウザーを組み合わせた開発体験
- アニメーションは JSON と C++ / PowerShell で実行

**発表者：Maximum しげる**

---

## サークル紹介：Maximum 

<style scoped>
img[alt="Maximum"] {
  float: right;
  width: 320px;
  margin-left: 24px;
}
</style>

![Maximum](maximum.png)

**埼玉大学でいろいろやっているサークルです**

- 競技プログラミング、Web研、CTF、インフラ
- ゲーム開発、アニメーション（Blender）、広義AIなど幅広く活動
- もとは競技プログラミング専門のサークルで、全国でも上位に進出した実績がある
- 私は主にWeb、ゲーム開発、アニメーションに参加しています。

Maximum: https://maximum.vc/

---

## 発表のテーマ

> 日常的な Git 操作を、  
> 視覚的で分かりやすい体験に変える

このリポジトリでは、`git clone`・`git pull`・`npm install`・`git push`・登録スクリプトなどの処理中に、端末へアニメーションを表示します。

---

## できること：待機時間にターミナルでアニメーションを見れる

(例)
- `clone`
- `pull`
- `push`
- 処理中にアニメーションを表示し、終了後に実行結果を表示

後ほど実際に動かしてみます。

---

## できること：アニメーションを編集

- フレームと行をブラウザーで編集
- 行ごとに色を変更
- BGM パスを設定
- JSON を保存・インポート

後ほど実際に動かしてみます。

---

## 主要な画面とワークフロー

```text
README サイト
  ├─ 操作モードを選択
  ├─ 端末アニメーションをプレビュー
  ├─ Animation StudioでJSONを編集
  └─ 実行コマンドからスクリプトを生成
        ├─ sh/<name>.sh
        ├─ <name>.ps1
        └─ assets/<name>.json
```

React + Vite によるブラウザー画面から、実際のシェルスクリプトや設定ファイルを生成できます。

---

## リポジトリ構成

| 項目 | 役割 |
|---|---|
| `src/` | React / Vite のUI、プレビュー、スクリプト生成 |
| `assets/` | アニメーションJSON・C++実行処理・音声 |
| `sh/` | Bashスクリプトとスクリプト登録情報 |
| `*.ps1` | Windows向けPowerShellスクリプト |
| `md/` | Windows / Linux の利用ガイド |
| `index.html` | READMEサイトの入口 |

---

## 実行例：clone

### Linux / WSL

```bash
./sh/gc1.sh https://github.com/user/repo.git
```

### Windows

```powershell
.\gc1.ps1 https://github.com/user/repo.git
```

- `gc1`：現在のディレクトリにclone
- `gc2`：cloneしてVS Code workspaceへ登録
- 処理中にアニメーション、完了後にGitのログを表示

---

## Linux / WSLでの動作

```bash
gc1.sh
  ├─ C++コンパイラで animation.cpp をビルド
  ├─ アニメーションを並行表示
  ├─ Git clone をバックグラウンドで実行  
  └─ 終了後にcloneログを出力
```

主な特徴：

- `set -euo pipefail`で堅牢に実行
- Ctrl-Cなどのシグナルを捕捉
- 実行プロセスとアニメーションをクリーンアップ
- 対話端末以外ではアニメーションを省略可能

---

## Windowsでの動作

- `gc1.ps1` / `gc2.ps1`：PowerShellでクローン
  - アニメーションと処理ログを表示（BGMなし）
- `gph.ps1`：WSL側のGitで `add` / `commit`
  - Windows側の `git.exe` で `push`
- `ca.ps1`：指定したJSONアニメーションをWSLで表示

---

## アニメーションはJSONで表現

```json
{
  "bgm": "sound/maou_se_magical01.mp3",
  "frames": [
    { "lines": [{ "text": "CLONING", "color": "#00CFFF" }] }
  ]
}
```

- `bgm`：音声ファイルのパス
- `frames`：フレームの配列
- `lines`：各フレームの表示行
- `text` / `color`：文字列と表示色

---

## Animation Studio

ブラウザー上で次の操作ができます。

1. フレームを追加・削除
2. 行を追加・削除
3. テキストとカラーを編集
4. 300ms間隔でプレビュー再生
5. JSONをインポート、コピー、保存

保存時には、アニメーション名と対応する`shell`登録情報が生成されます。

---

## スクリプトジェネレーター

Studioで作成したアニメーションに対して、実行コマンドを設定できます。

```text
実行コマンド：npm install
```

生成されるファイル：

- `sh/<name>.sh`
- `<name>.ps1`
- `assets/<name>.json`
- `sh/sh.json`への登録

コマンドの出力は終了後に表示し、終了コードも引き継ぎます。

---

## コマンド一覧

| コマンド | 概要 |
|---|---|
| `gc1.sh` / `gc1.ps1` | 指定先へclone |
| `gc2.sh` / `gc2.ps1` | cloneしてworkspaceへ登録 |
| `gph.sh` / `gph.ps1` | add / commit / push |
| `gpl.sh` | pull |
| `nrd.sh` | npm run dev |
| `ca.sh` / `ca.ps1` | JSONアニメーションを再生 |

---

## Bashスクリプトをどこからでも使う

リポジトリを `~/.local/terminal-animation` に置きます。

```bash
bash ~/.local/terminal-animation/chmod.sh
source ~/.bashrc
```

- `chmod +x <ファイル>`は、シェルスクリプトに実行権限を付与するコマンド
- `chmod.sh`は`sh/sh.json`に登録されたスクリプトへ実行権限を付与
- 最初に実行権限がなくても、`bash chmod.sh`なら実行できる
- `sh/` をPATHへ追加
- `sh/sh.json`から登録一覧を管理
- 新しいスクリプト追加後は再登録

---

## セットアップ：Linux / WSL

- Bash
- Git
- Python 3
- C++11コンパイラ
- Node.js 18以降 / npm
- ffplayなどの音声プレイヤー

---

## セットアップ：Windows

- PowerShell
- Git for Windows
- WSL
- WSL内のGitとC++11コンパイラ
- Node.js 18以降 / npm

---

## READMEサイトの起動(ここから実演)

```bash
npm install
npm run dev
```

ブラウザーで表示されたローカルURLを開きます。

- Linux / Windowsの案内を切り替え
- コマンドとアニメーションをプレビュー
- JSONを編集
- Bash / PowerShellスクリプトを生成

---

## 設計上の工夫

- JSONを単一のアニメーションデータ形式として利用
- Git操作とアニメーション表示を並行実行
- コマンド終了後にログを表示
- 異常終了時は終了コードを維持

---

## 利点

- 処理の進行が視覚的に分かる
- 従来のGitコマンドと組み合わせやすい
- アニメーションをコード変更なしにJSONで管理
- WindowsとLinux両方で利用可能
- VS Code workspaceへの登録にも対応

---

## 今後の拡張案

- アニメーションのテンプレートギャラリー(複数行のアスキーアートなど)
- ターミナル以外での活用

---

# まとめ

`terminal-animation` は、

**Terminal操作にアニメーションをつける**

- CLIでの実行
- ブラウザーでの編集
- JSONによるデータ管理
- Windows / Linux の両対応

---

## インターン紹介：アイフラッグ

**HPソリューション事業を展開する企業でインターン中**


<style scoped>
img[alt="EPARK"] {
  float: right;
  width: 240px;
  margin-left: 24px;
}
</style>

![EPARK](epark.png)

<style scoped>
img[alt="Iflag"] {
  float: right;
  width: 240px;
  margin-left: 24px;
}
</style>

![Iflag](iflag.png)

- エンジニアとして、GCP / AWSを使った社内ツールを開発
- 要件定義から実装、動作テストまで一貫して担当
- 01インターンではエンジニアを募集しています

アイフラッグ: https://www.iflag.co.jp/