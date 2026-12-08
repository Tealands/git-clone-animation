import { useEffect, useState } from 'react';
import AnimationStudio from './AnimationStudio.jsx';
import AnimationScriptCreator from './AnimationScriptCreator.jsx';
import cloneAnimation from '../assets/clone_animation.json';
import npmAnimation from '../assets/npm_animation.json';
import pullAnimation from '../assets/pull_animation.json';
import pushAnimation from '../assets/push_animation.json';
import { getAnimationLineOffset, getAnimationTravel } from './animationLayout.js';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Copy,
  Github,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Terminal,
  VolumeX,
} from 'lucide-react';

const modes = {
  clone: {
    label: 'CLONE',
    command: './gc1.sh https://github.com/user/repo.git',
    animation: cloneAnimation,
    status: "Cloning into 'repo'...",
  },
  pull: {
    label: 'PULL',
    command: './assets/animation assets/pull_animation.json',
    animation: pullAnimation,
    status: 'Fetching origin... ',
  },
  npm: {
    label: 'NPM',
    command: './assets/animation assets/npm_animation.json',
    animation: npmAnimation,
    status: 'Installing packages... ',
  },
  push: {
    label: 'PUSH',
    command: './gph.sh "feat: update"',
    animation: pushAnimation,
    status: 'Pushing to origin... ',
  },
};

const commandDetails = {
  gc1: {
    title: 'その場所に clone',
    description: '作業中のディレクトリにリポジトリを取得。ワークスペース設定は変更しません。',
    command: './gc1.sh <リポジトリのURL> [保存先]',
    powershell: '.\\gc1.ps1 <リポジトリのURL> [-TargetDir <保存先>]',
    number: '01',
    details: [
      'カレントディレクトリに clone します。保存先を指定すると、その名前のフォルダーに取得します。workspace への登録は行いません。',
      'PowerShell 版は既定で assets/clone_animation.json を使用します。-AnimCmd で独自のアニメーション実行ファイルを指定でき、見つからない場合は既定のアニメーションに切り替わります。',
    ],
    examples: [
      { label: 'Bash', description: '現在のディレクトリに clone', command: './gc1.sh https://github.com/ユーザー名/リポジトリ名.git' },
      { label: '保存先を指定', description: 'カレントディレクトリ内の my-project へ取得', command: './gc1.sh https://github.com/ユーザー名/リポジトリ名.git my-project' },
      { label: 'PowerShell', description: 'オプションを使わない場合', command: '.\\gc1.ps1 https://github.com/ユーザー名/リポジトリ名.git' },
      { label: 'PowerShell のオプション', description: '保存先と独自アニメーションを指定', command: '.\\gc1.ps1 <リポジトリのURL> [-TargetDir <保存先>] [-AnimCmd <実行ファイル>]' },
    ],
  },
  gc2: {
    title: 'clone して workspace に追加',
    description: 'このスクリプトの隣に clone し、VS Code のマルチルート workspace に登録します。',
    command: './gc2.sh <リポジトリのURL> [ワークスペース名]',
    powershell: '.\\gc2.ps1 <リポジトリのURL> [-TargetDir <ワークスペース名>]',
    number: '02',
    details: [
      'clone 先はスクリプトが置かれたディレクトリです。名前を省略するとリポジトリ名を使い、git-clone-animation.code-workspace と .vscode/settings.json を更新します。',
      '登録時に存在しないフォルダーの workspace 登録と対応する files.exclude 設定を整理します。PowerShell 版も gc1.ps1 と同じアニメーション JSON と -AnimCmd オプションに対応します。',
      'すでに clone 済みのリポジトリを登録するスクリプトや workspace.sh は収録されていません。新しいリポジトリの clone と登録には gc2.ps1 を使ってください。',
    ],
    examples: [
      { label: 'Bash', description: 'workspace 名はリポジトリ名から自動設定', command: './gc2.sh https://github.com/ユーザー名/リポジトリ名.git' },
      { label: 'PowerShell', description: 'workspace 名を指定する場合は -TargetDir を追加', command: '.\\gc2.ps1 https://github.com/ユーザー名/リポジトリ名.git' },
      { label: 'PowerShell のオプション', description: 'workspace 名と独自アニメーションを指定', command: '.\\gc2.ps1 <リポジトリのURL> [-TargetDir <ワークスペース名>] [-AnimCmd <実行ファイル>]' },
    ],
  },
  gp: {
    title: 'commit して push',
    description: '変更を git add . で追加して commit、そのまま push。認証エラーなら push だけ再試行できます。',
    command: './gph.sh "コミットメッセージ"',
    powershell: '.\\gph.ps1 <コミットメッセージ>',
    number: '03',
    details: [
      '複数の引数は空白でつないでコミットメッセージにします。既定では assets/push_animation.json を使い、push 中にアニメーションを表示します。',
      'PowerShell 版は変更の追加と commit を WSL の Git で行い、push は Windows 版 git.exe で実行します。WSL 側にも Git と user.name / user.email を設定してください。',
      'WSL を使わず PowerShell から Git 操作だけ行う場合は、下の通常の Git コマンドを実行できます。この方法ではアニメーションと BGM は再生されません。',
    ],
    examples: [
      { label: '複数語のメッセージ', description: '引数を空白でつないで commit', command: './gph.sh commit words' },
      { label: 'アニメーションを指定', description: 'push_animation.json の代わりに別の JSON を使用', command: './gph.sh --animation assets/clone_animation.json commit words' },
      { label: 'push のみ再試行', description: '認証エラーを直した後、commit を重ねず push', command: './gph.sh --push-only' },
      { label: 'PowerShell で JSON を指定', description: 'WSL の Git と Windows の Git を併用', command: '.\\gph.ps1 -Animation .\\assets\\clone_animation.json commit words' },
      { label: 'PowerShell の Git のみ', description: 'アニメーションと BGM を使わない場合', command: 'git add .\ngit commit -m "コミットメッセージ"\ngit push' },
    ],
  },
};

function CopyButton({ value, label = 'コピー' }) {
  const [copied, setCopied] = useState(false);
  const buttonLabel = label === 'コピー' ? 'コマンドをコピー' : `${label}をコピー`;

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button className="copy-button" onClick={copyValue} aria-label={copied ? 'コピーしました' : buttonLabel} title={buttonLabel}>
      {copied ? <Check size={16} /> : <Copy size={16} />}
      <span>{copied ? 'コピー済み' : label}</span>
    </button>
  );
}

function TerminalDemo() {
  const [mode, setMode] = useState('clone');
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const demo = modes[mode];
  const frameCount = demo.animation.frames.length;
  const totalTravel = getAnimationTravel(demo.animation);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setFrame((current) => (current + 1) % frameCount);
    }, 190);
    return () => window.clearInterval(timer);
  }, [frameCount, playing]);

  function changeMode(nextMode) {
    setMode(nextMode);
    setFrame(0);
    setPlaying(true);
  }

  function replay() {
    setFrame(0);
    setPlaying(true);
  }

  return (
    <div className="terminal-window" aria-label={`${demo.label}アニメーションのデモ`}>
      <div className="terminal-topbar">
        <div className="window-dots" aria-hidden="true"><i /><i /><i /></div>
        <div className="terminal-tab"><Terminal size={14} /> demo — bash</div>
        <span className="terminal-live"><span /> LIVE</span>
      </div>
      <div className="terminal-toolbar">
        <div className="mode-switch" role="group" aria-label="アニメーションの種類">
          {Object.entries(modes).map(([key, value]) => (
            <button
              key={key}
              className={mode === key ? 'mode-button active' : 'mode-button'}
              onClick={() => changeMode(key)}
              aria-pressed={mode === key}
            >
              {value.label}
            </button>
          ))}
        </div>
        <div className="demo-controls">
          <button onClick={() => setPlaying((current) => !current)} aria-label={playing ? '一時停止' : '再生'} title={playing ? '一時停止' : '再生'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button onClick={replay} aria-label="最初から再生" title="最初から再生"><RotateCcw size={15} /></button>
        </div>
      </div>
      <div className="terminal-body">
        <div className="terminal-command"><span className="prompt">$</span> {demo.command}</div>
        <div className={`animation-stage ${mode}`}>
          <div className="stage-label">{demo.label} / ANIMATION PREVIEW</div>
          <div className="animation-word" key={`${mode}-${frame}`}>
            {demo.animation.frames[frame].lines.map((line, index) => (
              <span
                className="animation-line"
                key={index}
                style={{ transform: `translateX(${getAnimationLineOffset(line.text, totalTravel)}ch)` }}
              >
                <span style={{ color: line.color }}>{line.text.trimStart()}</span>
                {index === demo.animation.frames[frame].lines.length - 1 && <span className="cursor-block" />}
              </span>
            ))}
          </div>
          <div className="stage-caption">{demo.status}<span className="loading-dots">...</span></div>
        </div>
        <div className="terminal-footer"><span><i /> {playing ? 'RUNNING' : 'PAUSED'}</span><span>{frameCount} FRAMES</span></div>
      </div>
      <div className="sound-note"><VolumeX size={14} /> デモでは音声を再生しません</div>
    </div>
  );
}

function App() {
  const [selectedCommand, setSelectedCommand] = useState('gc1');
  const [scriptDraft, setScriptDraft] = useState(null);
  const command = commandDetails[selectedCommand];

  return (
    <>
      <header className="site-header">
        <a
          className="brand"
          href="#top"
          aria-label="git-clone-animation ホーム"
          onClick={(event) => {
            if (scriptDraft) {
              event.preventDefault();
              setScriptDraft(null);
            }
          }}
        >
          <span className="brand-mark"><i /><i /><i /></span>
          <span>git-clone<span className="brand-accent">-animation</span></span>
        </a>
        <nav className="main-nav" aria-label="メインナビゲーション" hidden={Boolean(scriptDraft)}>
          <a href="#features">できること</a>
          <a href="#commands">コマンド</a>
          <a href="#animation-studio">アニメーション作成</a>
          <a href="#requirements">仕様と環境</a>
        </nav>
        {scriptDraft
          ? <button className="header-cta" onClick={() => setScriptDraft(null)}>編集に戻る <ArrowRight size={15} /></button>
          : <a className="header-cta" href="#commands">使い方を見る <ArrowRight size={15} /></a>}
      </header>

      <main id="top" hidden={Boolean(scriptDraft)}>
        <section className="hero section-wrap">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> A TINY SHOW FOR YOUR TERMINAL</div>
            <h1>git-clone-<br /><span>animation</span><b>.</b></h1>
            <p className="hero-lead">待ち時間に、<em>動き</em>を。</p>
            <p className="hero-description">clone や push のあいだ、ターミナルに小さなアニメーションと BGM を。いつもの Git 操作に、ほんの少しの楽しさを足すシェルスクリプトです。</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#commands">コマンドを見る <ArrowDown size={16} /></a>
              <a className="text-link" href="#animation-studio">アニメーションを作る <ArrowRight size={15} /></a>
              <a className="text-link" href="#features">仕組みを知る <ArrowRight size={15} /></a>
            </div>
            <div className="hero-meta"><span><i /> Bash / PowerShell</span><span>アニメーションは C++11 で実行</span></div>
          </div>
          <div className="hero-visual">
            <div className="visual-index">FIG. 01 <span>TERMINAL PREVIEW</span></div>
            <TerminalDemo />
            <div className="visual-caption"><span>アニメーションは JSON でカスタマイズ</span><span className="caption-rule" /></div>
          </div>
          <div className="hero-vertical-note">A LITTLE MOTION BETWEEN COMMANDS</div>
        </section>

        <section className="ticker" aria-label="対応コマンド">
          <div className="ticker-inner"><span>CLONE</span><b>✳</b><span>PULL</span><b>✳</b><span>NPM</span><b>✳</b><span>COMMIT</span><b>✳</b><span>PUSH</span><b>✳</b><span>REPEAT</span><b>✳</b><span>CLONE</span></div>
        </section>

        <section className="feature-section section-wrap" id="features">
          <div className="section-heading">
            <div><p className="eyebrow section-eyebrow">01 / THE IDEA</p><h2>Git の流れに、<br />小さなリズムを。</h2></div>
            <p className="section-intro">コマンドはそのまま。処理の裏側でアニメーションを動かし、終わればきちんと片付ける。普段の作業を邪魔せず、ターミナルに表情をつけます。</p>
          </div>
          <div className="feature-grid">
            <article className="feature-item">
              <span className="feature-number">01</span><div className="feature-icon icon-cyan"><Terminal size={21} /></div>
              <h3>clone を見守る</h3><p>git clone と同時にアニメーションを開始。完了すると演出を止め、Git の結果をそのまま表示します。</p>
              <code>gc1.sh · gc2.sh</code>
            </article>
            <article className="feature-item">
              <span className="feature-number">02</span><div className="feature-icon icon-coral"><ArrowRight size={21} /></div>
              <h3>commit して push</h3><p>変更の追加から push までをひとまとめに。認証エラーのあとも、コミットを重ねず push だけ再試行できます。</p>
              <code>gph.sh · gph.ps1</code>
            </article>
            <article className="feature-item">
              <span className="feature-number">03</span><div className="feature-icon icon-yellow"><Music2 size={21} /></div>
              <h3>JSON でカスタム</h3><p>フレームごとの文字列や色、BGM を JSON に記述。アニメーションの中身を気軽に差し替えられます。</p>
              <code>assets/*.json</code>
            </article>
          </div>
        </section>

        <section className="commands-section" id="commands">
          <div className="section-wrap commands-inner">
            <div className="commands-heading">
              <p className="eyebrow section-eyebrow">02 / QUICK START</p><h2>いつものコマンドに、<br /><span>ひとさじの演出。</span></h2>
              <p>シェルスクリプトをリポジトリのルートで実行します。使いたい操作を選んでコマンドを確認。</p>
              <div className="command-tabs" role="tablist" aria-label="コマンドを選択">
                {Object.keys(commandDetails).map((key) => (
                  <button key={key} className={selectedCommand === key ? 'command-tab selected' : 'command-tab'} onClick={() => setSelectedCommand(key)} role="tab" aria-selected={selectedCommand === key}>{key}</button>
                ))}
              </div>
            </div>
            <div className="command-panel" role="tabpanel">
              <div className="command-panel-head"><span>COMMAND / {command.number}</span><span>bash</span></div>
              <h3>{command.title}</h3><p>{command.description}</p>
              <div className="code-row"><code>{command.command}</code><CopyButton value={command.command} label="コピー" /></div>
              <div className="powershell-label">POWERSHELL</div>
              <div className="code-row powershell-row"><code>{command.powershell}</code><CopyButton value={command.powershell} label="コピー" /></div>
              {selectedCommand === 'gp' && <div className="retry-note"><span>?</span><code>./gph.sh --push-only</code><span>認証エラーの後に push だけ再試行</span></div>}
              <details className="command-extra">
                <summary>詳しい動作と実行例</summary>
                <div className="command-details">
                  {command.details.map((detail) => <p key={detail}>{detail}</p>)}
                </div>
                <div className="command-examples">
                  {command.examples.map((example) => (
                    <div className="command-example" key={example.label}>
                      <div className="example-heading"><strong>{example.label}</strong><span>{example.description}</span></div>
                      <div className={`code-row example-code${example.command.includes('\n') ? ' multiline' : ''}`}><code>{example.command}</code><CopyButton value={example.command} /></div>
                    </div>
                  ))}
                </div>
              </details>
              <div className="command-foot"><span>実行前にスクリプトへ実行権限を付与</span><code>chmod +x ./*.sh</code></div>
            </div>
          </div>
        </section>

        <AnimationStudio onCreateScripts={setScriptDraft} />

        <section className="details-section section-wrap" id="requirements">
          <div className="details-top">
            <div><p className="eyebrow section-eyebrow">03 / UNDER THE HOOD</p><h2>軽く、わかりやすく。</h2></div>
            <p>アニメーションは C++ プログラムで実行し、表示内容は JSON で管理します。必要なツールがない環境では演出だけを省略し、Git 操作を続けます。</p>
          </div>
          <div className="details-grid">
            <article className="detail-block">
              <div className="detail-label"><span className="detail-symbol">A</span> ANIMATION</div>
              <h3>フレームも色も、JSON に。</h3>
              <p><code>assets/animation.cpp</code> を実行時にコンパイルし、<code>assets/clone_animation.json</code> と <code>assets/push_animation.json</code> の内容を表示します。JSON の bgm は JSON ファイルからの相対パスです。frames にコマを並べ、各 lines に複数行を指定できます。行ごとに text と #RRGGBB 形式の color を設定します。</p>
              <pre className="json-sample"><span>{'{\n  "bgm": "sound/maou_se_magical01.mp3",\n  "frames": [\n    { "lines": [\n      { "text": "CLONING", "color": "#00FFFF" },\n      { "text": "repository...", "color": "#FFFFFF" }\n    ] }\n  ]\n}'}</span></pre>
            </article>
            <article className="detail-block requirements-block">
              <div className="detail-label"><span className="detail-symbol symbol-yellow"><Check size={15} /></span> REQUIREMENTS</div>
              <h3>必要なもの</h3>
              <ul className="requirements-list">
                <li><span>Git</span><span>clone / commit / push 用</span></li>
                <li><span>C++11 対応 c++</span><span>アニメーション実行用</span></li>
                <li><span>音声プレイヤー</span><span>ffplay / mpg123 / mpv / cvlc</span></li>
              </ul>
              <div className="fallback-note"><span className="fallback-mark">!</span><p>コンパイラがない場合はアニメーションを省略して clone / commit / push を続行します。BGM プレイヤーがない場合も Git 操作には影響しません。Ubuntu では sudo apt install g++ で導入できます。Ctrl+C で中断すると Git 操作・アニメーション・BGM を停止します。</p></div>
              <div className="windows-note"><b>Windows</b><p>gc1.ps1 / gc2.ps1 は PowerShell で同じ JSON の複数行・行ごとの色を表示し、クローン時は BGM を再生しません。gph.ps1 は WSL 経由で実行し、BGM を再生します。WSL には Git、C++11 コンパイラ、音声プレイヤーが必要です。</p></div>
              <details className="manual-run">
                <summary>アニメーションを単体で実行する</summary>
                <p>PowerShell スクリプトが実行ポリシーでブロックされた場合は、現在のプロセスだけ一時的に許可できます。</p>
                <pre><code>{'Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass'}</code></pre>
                <p>animation.cpp は Linux / POSIX 向けです。Windows では WSL の Ubuntu で実行します。</p>
                <div className="manual-run-grid">
                  <div><strong>Linux / WSL</strong><pre><code>{'cd assets\ng++ -std=c++11 -o animation animation.cpp\n./animation clone_animation.json'}</code></pre></div>
                  <div><strong>PowerShell から WSL</strong><pre><code>{'$assetsPath = (Resolve-Path .\\assets).Path\n$wslAssetsPath = wsl --exec wslpath -a "$assetsPath"\nwsl bash -lc "cd `"$wslAssetsPath`" && g++ -std=c++11 -o animation animation.cpp && ./animation clone_animation.json"'}</code></pre></div>
                </div>
                <p>この方法では WSL 内でアニメーションと BGM を再生します。終了するには Ctrl+C を押してください。</p>
              </details>
            </article>
          </div>
          <div className="reference-links"><span>参考資料</span><a href="https://azisava.sakura.ne.jp/programming/0013.html" target="_blank" rel="noreferrer">C++ の参考記事 <ArrowRight size={13} /></a><a href="https://daeudaeu.com/c-printf-color/" target="_blank" rel="noreferrer">コンソール色指定の参考記事 <ArrowRight size={13} /></a></div>
        </section>

        <section className="closing-band">
          <div className="section-wrap closing-inner"><div className="closing-mark"><span /><span /><span /><span /></div><div><p className="eyebrow">READY WHEN YOU ARE</p><h2>次の clone に、少しの彩りを。</h2></div><a href="#top" className="back-top" aria-label="ページの先頭へ"><ArrowRight size={19} /></a></div>
        </section>
      </main>

      {scriptDraft && (
        <AnimationScriptCreator
          animationFileName={scriptDraft.animationFileName}
          animationJson={scriptDraft.animationJson}
          onBack={() => setScriptDraft(null)}
        />
      )}

      <footer className="site-footer section-wrap" hidden={Boolean(scriptDraft)}>
        <a className="brand footer-brand" href="#top"><span className="brand-mark"><i /><i /><i /></span><span>git-clone<span className="brand-accent">-animation</span></span></a>
        <span>Terminal, with a little motion.</span>
        <a className="footer-link" href="#commands"><Github size={15} /> コマンドと仕様 <ArrowRight size={14} /></a>
      </footer>
    </>
  );
}

export default App;