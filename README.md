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

リポジトリのルートで実行します。たとえば、次のコマンドは現在のディレクトリにクローンします。

```powershell
.\gc1.ps1 https://github.com/ユーザー名/リポジトリ名.git
```

`-TargetDir`を指定すると、現在のディレクトリ内の指定したフォルダーにクローンします。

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

リポジトリのルートで実行します。クローン先はこのスクリプトがあるディレクトリです。たとえば、次のコマンドはリポジトリ名をワークスペース名として使います。

```powershell
.\gc2.ps1 https://github.com/ユーザー名/リポジトリ名.git
```

`-TargetDir`でワークスペース名を指定できます。実行後、ワークスペースと`.vscode/settings.json`が更新されます。

**想定する使い方:** このプロジェクトの隣に複数のリポジトリを配置し、VS Codeのマルチルートワークスペースでまとめて扱いたい場合に使います。登録スクリプトの実行時に、存在しないフォルダの登録と対応する`files.exclude`設定も整理されます。

すでにクローン済みのリポジトリを登録するPowerShellスクリプトは、現在このリポジトリにはありません。また、上記の`workspace.sh`も収録されていないため実行できません。新しいリポジトリをクローンして登録する場合は`gc2.ps1`を使ってください。

## gp.sh / gp.ps1: コミットしてpush

```bash
./gp.sh <コミットメッセージ>
```

複数の引数は空白でつないでコミットメッセージにします（例: `./gp.sh commit words`）。変更を`git add .`でステージし、コミットしてからpushします。ターミナルで実行すると、push中に既定の`assets/push_animation.json`を使ったアニメーションを表示します。別のJSONを使う場合は、コミットメッセージの前に指定します。

```bash
./gp.sh --animation assets/clone_animation.json commit words
```

PowerShellでは`gp.ps1`を使います。変更の追加とコミットはWSLのGitで行い、pushだけWindows版Git（`git.exe`）で実行します。これにより、push時はWindows側の認証情報が使われます。WSLにはC++11対応コンパイラ、`ffplay`、`mpg123`、`mpv`、`cvlc`のいずれか、およびGitが必要です。コミット用の`user.name`と`user.email`はWSL側のGitにも設定してください。PowerShellで対象リポジトリのルートに移動して実行します。

```powershell
.\gp.ps1 <コミットメッセージ>
```

複数の単語をコミットメッセージにする場合は、空白区切りで指定できます。

```powershell
.\gp.ps1 commit words
```

別のJSONを使う場合は`-Animation`で指定します。

```powershell
.\gp.ps1 -Animation .\assets\clone_animation.json commit words
```

WSLを使わずにPowerShellからGit操作だけ行う場合は、対象リポジトリのルートで次を実行してください（アニメーションとBGMは再生されません）。

```powershell
git add .
git commit -m "コミットメッセージ"
git push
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

ターミナル上ではクローン中にコマを表示し、JSONで指定したBGMを同時に再生します。アニメーションの実行にはC++11対応の`c++`コンパイラが必要です。コンパイラがない場合はアニメーションを省略してクローン、コミット、pushを続行します。アニメーションを有効にするには、Ubuntuなどでは`sudo apt install g++`でコンパイラをインストールしてください。BGMの再生には`ffplay`、`mpg123`、`mpv`、`cvlc`のいずれかが必要です。Ctrl+Cで中断すると、クローン・アニメーション・BGMを停止します。

Windowsの`gc1.ps1`と`gc2.ps1`も同じJSON形式で複数行と行ごとの色を表示します（これらのクローンアニメーションではBGMは再生しません）。`gp.ps1`はWSL経由で実行し、BGMを再生します。

PowerShellからは`gc1.ps1`または`gc2.ps1`を実行してください。これらのスクリプトはC++版を使わず、PowerShellでクローン中のアニメーションを表示します。スクリプトの実行が実行ポリシーでブロックされた場合は、現在のPowerShellプロセスだけ一時的に許可できます。

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

`animation.cpp`はLinux/POSIX向けのため、PowerShell上で直接コンパイル・実行できません。WindowsでC++版を使う場合は、WSLのUbuntuで実行します。WSLとC++11対応コンパイラが必要です。リポジトリのルートで次を実行してください。

```bash
cd assets
g++ -std=c++11 -o animation animation.cpp
./animation clone_animation.json
cd ..
```

```powershell
$assetsPath = (Resolve-Path .\assets).Path
$wslAssetsPath = wsl --exec wslpath -a "$assetsPath"
wsl bash -lc "cd `"$wslAssetsPath`" && g++ -std=c++11 -o animation animation.cpp && ./animation clone_animation.json"
```

この方法では、WSL内でアニメーションとBGMを再生します。終了するにはCtrl+Cを押してください。

## 参考
- https://azisava.sakura.ne.jp/programming/0013.html
- https://daeudaeu.com/c-printf-color/


