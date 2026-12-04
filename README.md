# git-clone-animation
リポジトリをクローンする際に、ターミナルで簡単なアニメーションを表示するシェルスクリプトです。

## 使い方

```bash
./clone.sh <リポジトリのURL> [保存先]
```

`assets/animation.cpp`を実行時にコンパイルし、アニメーションのコマは`assets/animation.json`で管理します。このファイルには1コマごとの1行テキストをJSON配列で記述します。ターミナル上ではクローン中にそのコマを表示し、`assets/sound/maou_se_magical01.mp3`を同時に再生します。色相は赤、黄、緑、シアン、青、マゼンタの順に15度ずつ変化し、赤に戻って繰り返します。8コマのアニメーションが一巡する約2.4秒ごとに表示行を消し、BGMを再生し直します。実行にはC++11対応の`c++`コンパイラと、`ffplay`、`mpg123`、`mpv`、`cvlc`のいずれかが必要です。Ctrl+Cで中断すると、クローン・アニメーション・BGMを停止します。完了後にGitの出力が表示され、クローンに失敗した場合はGitのエラーと終了ステータスを返します。

## 参考
- https://azisava.sakura.ne.jp/programming/0013.html
- https://daeudaeu.com/c-printf-color/
