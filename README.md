# git-clone-animation
リポジトリをクローンする際に、ターミナルで簡単なアニメーションを表示するシェルスクリプトです。

## gc1: リポジトリをクローン

```bash
./gc1.sh <リポジトリのURL> [保存先]
```

`gc1`は、実行したカレントディレクトリにリポジトリをクローンします。保存先を指定すると、そのディレクトリ名が使われます。Gitのクローンとアニメーションを実行しますが、ワークスペース設定への登録は行いません。

PowerShellでは`gc1.ps1`を使います。既定では`assets/clone_animation.json`のコマを使ってコンソールにアニメーションを表示します。独自のアニメーション実行ファイルを使う場合は`-AnimCmd`で指定できます。指定した実行ファイルが見つからない場合は、既定のアニメーションに切り替えます。

```powershell
.\gc1.ps1 <リポジトリのURL> [-TargetDir <保存先>] [-AnimCmd <実行ファイル>]
```

**想定する使い方:** ワークスペースへの登録は不要で、通常の`git clone`と同じ場所にリポジトリだけを取得したい場合に使います。

## gc2: クローンしてワークスペースに登録

```bash
./gc2.sh <リポジトリのURL> [ワークスペース名]
```

`gc2`はこのスクリプトが置かれたディレクトリにクローンし、`git-clone-animation.code-workspace`と`.vscode/settings.json`にも登録します。ワークスペース名を省略するとリポジトリ名が使われます。

PowerShellでは`gc2.ps1`を使います。`-TargetDir`でワークスペース名を指定できます。アニメーションは`gc1.ps1`と同様に`assets/clone_animation.json`のコマを使い、独自の実行ファイルを使う場合は`-AnimCmd`で指定できます。

```powershell
.\gc2.ps1 <リポジトリのURL> [-TargetDir <ワークスペース名>] [-AnimCmd <実行ファイル>]
```

**想定する使い方:** このプロジェクトの隣に複数のリポジトリを配置し、VS Codeのマルチルートワークスペースでまとめて扱いたい場合に使います。登録スクリプトの実行時に、存在しないフォルダの登録と対応する`files.exclude`設定も整理されます。

すでにクローン済みのリポジトリを登録する場合は、次のコマンドを使います。リポジトリをこのプロジェクト直下へ移動し、ワークスペースとファイル除外設定に追加します。

```bash
./workspace.sh <クローン済みリポジトリのパス> [ワークスペース名]
```

## push.sh: コミットしてpush

```bash
./push.sh <コミットメッセージ>
```

複数の引数は空白でつないでコミットメッセージにします（例: `./push.sh commit words`）。変更を`git add .`でステージし、コミットしてからpushします。ターミナルで実行すると、push中に既定の`assets/push_animation.json`を使ったアニメーションを表示します。別のJSONを使う場合は、コミットメッセージの前に指定します。

```bash
./push.sh --animation assets/clone_animation.json commit words
```

## アニメーションの仕様

`assets/animation.cpp`を実行時にコンパイルし、アニメーションは`assets/clone_animation.json`と`assets/push_animation.json`で管理します。JSONの`bgm`にはBGMファイルを指定し、相対パスはJSONファイルのあるディレクトリから解決します。`frames`にコマを並べ、各コマの`lines`に表示行を記述します。各行は`text`（表示文字列）と`color`（`#RRGGBB`形式の色）を持ちます。1コマに複数行を指定でき、文字列と色は行ごとに設定できます。例えば次のように記述します。

```json
{
  "bgm": "sound/maou_se_magical01.mp3",
  "frames": [
    {
      "lines": [
        { "text": "CLONING", "color": "#00FFFF" },
        { "text": "repository...", "color": "#FFFFFF" }
      ]
    }
  ]
}
```

ターミナル上ではクローン中にコマを表示し、JSONで指定したBGMを同時に再生します。実行にはC++11対応の`c++`コンパイラと、`ffplay`、`mpg123`、`mpv`、`cvlc`のいずれかが必要です。Ctrl+Cで中断すると、クローン・アニメーション・BGMを停止します。

WindowsのPowerShell版も同じJSON形式で複数行と行ごとの色を表示します（BGMは再生しません）。

assetsに移動して、`animation.cpp`をコンパイルします。
```bash
cd assets
g++ -std=c++11 -o animation animation.cpp
./animation clone_animation.json
cd ..
```

## 参考
- https://azisava.sakura.ne.jp/programming/0013.html
- https://daeudaeu.com/c-printf-color/


