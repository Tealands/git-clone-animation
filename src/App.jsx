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
    command: './sh/gc1.sh https://github.com/user/repo.git',
    windowsCommand: '.\\gc1.ps1 https://github.com/user/repo.git',
    animation: cloneAnimation,
    status: "Cloning into 'repo'...",
  },
  pull: {
    label: 'PULL',
    command: './assets/animation assets/pull_animation.json',
    windowsCommand: '.\\ca.ps1 .\\assets\\pull_animation.json',
    animation: pullAnimation,
    status: 'Fetching origin... ',
  },
  npm: {
    label: 'NPM',
    command: './assets/animation assets/npm_animation.json',
    windowsCommand: '.\\ca.ps1 .\\assets\\npm_animation.json',
    animation: npmAnimation,
    status: 'Installing packages... ',
  },
  push: {
    label: 'PUSH',
    command: './sh/gph.sh "feat: update"',
    windowsCommand: '.\\gph.ps1 "feat: update"',
    animation: pushAnimation,
    status: 'Pushing to origin... ',
  },
};

const commandDetails = {
  gc1: {
    title: 'その場所に clone',
    description: '作業中のディレクトリにリポジトリを取得。ワークスペース設定は変更しません。',
    linuxCommand: './sh/gc1.sh <リポジトリのURL> [保存先]',
    windowsCommand: '.\\gc1.ps1 <リポジトリのURL> [-TargetDir <保存先>]',
    number: '01',
    linuxDetails: [
      'カレントディレクトリに clone します。保存先を指定すると、その名前のフォルダーに取得します。workspace への登録は行いません。',
    ],
    windowsDetails: [
      'カレントディレクトリに clone します。保存先は -TargetDir で指定できます。workspace への登録は行いません。',
      '既定で assets/clone_animation.json を使い、PowerShell でアニメーションを表示します。-AnimCmd で独自のアニメーション実行ファイルを指定できます。BGM は再生しません。',
    ],
    linuxExamples: [
      { label: 'Bash', description: '現在のディレクトリに clone', command: './sh/gc1.sh https://github.com/ユーザー名/リポジトリ名.git' },
      { label: '保存先を指定', description: 'カレントディレクトリ内の my-project へ取得', command: './sh/gc1.sh https://github.com/ユーザー名/リポジトリ名.git my-project' },
    ],
    windowsExamples: [
      { label: 'PowerShell', description: '現在のディレクトリに clone', command: '.\\gc1.ps1 https://github.com/ユーザー名/リポジトリ名.git' },
      { label: '保存先とアニメーションを指定', description: '-TargetDir と -AnimCmd を使用', command: '.\\gc1.ps1 <リポジトリのURL> [-TargetDir <保存先>] [-AnimCmd <実行ファイル>]' },
    ],
  },
  gc2: {
    title: 'clone して workspace に追加',
    description: 'リポジトリのルートに clone し、VS Code のマルチルート workspace に登録します。',
    linuxCommand: './sh/gc2.sh <リポジトリのURL> [ワークスペース名]',
    windowsCommand: '.\\gc2.ps1 <リポジトリのURL> [-TargetDir <ワークスペース名>]',
    number: '02',
    linuxDetails: [
      'clone 先はリポジトリのルートです。名前を省略するとリポジトリ名を使い、git-clone-animation.code-workspace と .vscode/settings.json を更新します。',
      '登録時に存在しないフォルダーの workspace 登録と対応する files.exclude 設定を整理します。',
    ],
    windowsDetails: [
      'clone 先はリポジトリのルートです。名前を省略するとリポジトリ名を使い、git-clone-animation.code-workspace と .vscode/settings.json を更新します。',
      '登録時に存在しないフォルダーの workspace 登録と対応する files.exclude 設定を整理します。既定の JSON アニメーションは PowerShell で表示し、BGM は再生しません。',
    ],
    linuxExamples: [
      { label: 'Bash', description: 'workspace 名はリポジトリ名から自動設定', command: './sh/gc2.sh https://github.com/ユーザー名/リポジトリ名.git' },
    ],
    windowsExamples: [
      { label: 'PowerShell', description: 'workspace 名はリポジトリ名から自動設定', command: '.\\gc2.ps1 https://github.com/ユーザー名/リポジトリ名.git' },
      { label: 'workspace 名を指定', description: '-TargetDir と -AnimCmd を使用', command: '.\\gc2.ps1 <リポジトリのURL> [-TargetDir <ワークスペース名>] [-AnimCmd <実行ファイル>]' },
    ],
  },
  gp: {
    title: 'commit して push',
    description: '変更を git add . で追加して commit、そのまま push。認証エラーなら push だけ再試行できます。',
    linuxCommand: './sh/gph.sh "コミットメッセージ"',
    windowsCommand: '.\\gph.ps1 <コミットメッセージ>',
    number: '03',
    linuxDetails: [
      '複数の引数は空白でつないでコミットメッセージにします。既定では assets/push_animation.json を使い、push 中にアニメーションを表示します。',
    ],
    windowsDetails: [
      '変更の追加と commit は WSL の Git で行い、push は Windows 版 git.exe で実行します。WSL 側にも Git と user.name / user.email を設定してください。',
      'WSL を使わず PowerShell から Git 操作だけ行う場合は、下の通常の Git コマンドを実行できます。この方法ではアニメーションと BGM は再生されません。',
    ],
    linuxExamples: [
      { label: '複数語のメッセージ', description: '引数を空白でつないで commit', command: './sh/gph.sh commit words' },
      { label: 'アニメーションを指定', description: 'push_animation.json の代わりに別の JSON を使用', command: './sh/gph.sh --animation assets/clone_animation.json commit words' },
      { label: 'push のみ再試行', description: '認証エラーを直した後、commit を重ねず push', command: './sh/gph.sh --push-only' },
    ],
    windowsExamples: [
      { label: '複数語のメッセージ', description: '引数を空白でつないで commit', command: '.\\gph.ps1 commit words' },
      { label: 'アニメーションを指定', description: 'WSL の Git と Windows の Git を併用', command: '.\\gph.ps1 -Animation .\\assets\\clone_animation.json commit words' },
      { label: 'PowerShell の Git のみ', description: 'アニメーションと BGM を使わない場合', command: 'git add .\ngit commit -m "コミットメッセージ"\ngit push' },
    ],
  },
};

const workspaceSetup = `New-Item -ItemType Directory -Force -Path .vscode | Out-Null
if (-not (Test-Path -LiteralPath 'git-clone-animation.code-workspace')) {
  Set-Content -LiteralPath 'git-clone-animation.code-workspace' -Value '{"folders":[]}' -Encoding UTF8
}
if (-not (Test-Path -LiteralPath '.vscode/settings.json')) {
  Set-Content -LiteralPath '.vscode/settings.json' -Value '{}' -Encoding UTF8
}`;
const workspaceClone = '.\\gc2.ps1 https://github.com/user/repo.git -TargetDir my-project';

function getDefaultPlatform() {
  return typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent)
    ? 'windows'
    : 'linux';
}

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

function TerminalDemo({ platform }) {
  const [mode, setMode] = useState('clone');
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const demo = modes[mode];
  const isWindows = platform === 'windows';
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
        <div className="terminal-tab"><Terminal size={14} /> demo — {isWindows ? 'PowerShell' : 'bash'}</div>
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
        <div className="terminal-command"><span className="prompt">{isWindows ? 'PS>' : '$'}</span> {isWindows ? demo.windowsCommand : demo.command}</div>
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
  const [platform, setPlatform] = useState(getDefaultPlatform);
  const [scriptDraft, setScriptDraft] = useState(null);
  const command = commandDetails[selectedCommand];
  const isWindows = platform === 'windows';
  const activeCommand = isWindows ? command.windowsCommand : command.linuxCommand;
  const commandExamples = isWindows ? command.windowsExamples : command.linuxExamples;
  const commandNotes = isWindows ? command.windowsDetails : command.linuxDetails;
  const commandEnvironment = isWindows
    ? (selectedCommand === 'gp' ? 'PowerShell + WSL + Git for Windows' : 'PowerShell + Git for Windows')
    : 'bash ./sh/chmod.sh && source ~/.bashrc';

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
            <div className="platform-switch" role="group" aria-label="表示するOS">
              <button type="button" className={!isWindows ? 'platform-button active' : 'platform-button'} onClick={() => setPlatform('linux')} aria-pressed={!isWindows}>Linux</button>
              <button type="button" className={isWindows ? 'platform-button active' : 'platform-button'} onClick={() => setPlatform('windows')} aria-pressed={isWindows}>Windows</button>
            </div>
            <div className="eyebrow"><span className="eyebrow-dot" /> A TINY SHOW FOR YOUR TERMINAL</div>
            <h1>git-clone-<br /><span>animation</span><b>.</b></h1>
            <p className="hero-lead">待ち時間に、<em>動き</em>を。</p>
            <p className="hero-description">{isWindows
              ? 'PowerShell で clone や workspace 登録を行い、commit と push は WSL と連携。いつもの Git 操作に、ほんの少しの楽しさを足します。'
              : 'clone や push のあいだ、ターミナルに小さなアニメーションと BGM を。いつもの Git 操作に、ほんの少しの楽しさを足すシェルスクリプトです。'}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#commands">コマンドを見る <ArrowDown size={16} /></a>
              <a className="text-link" href="#animation-studio">アニメーションを作る <ArrowRight size={15} /></a>
              <a className="text-link" href="#features">仕組みを知る <ArrowRight size={15} /></a>
            </div>
            <div className="hero-meta"><span><i /> {isWindows ? 'Windows / PowerShell + WSL' : 'Linux / Bash'}</span><span>{isWindows ? 'clone は PowerShell、commit / push は WSL と連携' : 'アニメーションは C++11 で実行'}</span></div>
          </div>
          <div className="hero-visual">
            <div className="visual-index">FIG. 01 <span>TERMINAL PREVIEW</span></div>
            <TerminalDemo platform={platform} />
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
              <h3>clone を見守る</h3><p>{isWindows ? 'PowerShell で git clone と同時に JSON アニメーションを表示。完了すると Git の結果をそのまま表示します。' : 'git clone と同時にアニメーションを開始。完了すると演出を止め、Git の結果をそのまま表示します。'}</p>
              <code>{isWindows ? 'gc1.ps1 · gc2.ps1' : 'gc1.sh · gc2.sh'}</code>
            </article>
            <article className="feature-item">
              <span className="feature-number">02</span><div className="feature-icon icon-coral"><ArrowRight size={21} /></div>
              <h3>commit して push</h3><p>{isWindows ? 'PowerShell から WSL の Git で commit し、Windows の Git で push。認証エラーのあとも push だけ再試行できます。' : '変更の追加から push までをひとまとめに。認証エラーのあとも、コミットを重ねず push だけ再試行できます。'}</p>
              <code>{isWindows ? 'gph.ps1' : 'gph.sh'}</code>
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
              <p>{isWindows ? 'PowerShell をリポジトリのルートで実行します。使いたい操作を選んでコマンドを確認。' : 'Bash スクリプトをリポジトリのルートで実行します。使いたい操作を選んでコマンドを確認。'}</p>
              <div className="command-tabs" role="tablist" aria-label="コマンドを選択">
                {Object.keys(commandDetails).map((key) => (
                  <button key={key} className={selectedCommand === key ? 'command-tab selected' : 'command-tab'} onClick={() => setSelectedCommand(key)} role="tab" aria-selected={selectedCommand === key}>{key}</button>
                ))}
              </div>
            </div>
            <div className="command-panel" role="tabpanel">
              <div className="command-panel-head"><span>COMMAND / {command.number}</span><span>{isWindows ? 'PowerShell' : 'Bash'}</span></div>
              <h3>{command.title}</h3><p>{command.description}</p>
              <div className="code-row"><code>{activeCommand}</code><CopyButton value={activeCommand} label="コピー" /></div>
              {selectedCommand === 'gp' && !isWindows && <div className="retry-note"><span>?</span><code>./sh/gph.sh --push-only</code><span>認証エラーの後に push だけ再試行</span></div>}
              <details className="command-extra">
                <summary>詳しい動作と実行例</summary>
                <div className="command-details">
                  {commandNotes.map((detail) => <p key={detail}>{detail}</p>)}
                </div>
                <div className="command-examples">
                  {commandExamples.map((example) => (
                    <div className="command-example" key={example.label}>
                      <div className="example-heading"><strong>{example.label}</strong><span>{example.description}</span></div>
                      <div className={`code-row example-code${example.command.includes('\n') ? ' multiline' : ''}`}><code>{example.command}</code><CopyButton value={example.command} /></div>
                    </div>
                  ))}
                </div>
              </details>
              <div className="command-foot">
                <span>{isWindows ? '実行環境' : 'WSLからどこでも使うため一度登録'}</span>
                <code>{commandEnvironment}</code>
              </div>
              {isWindows && selectedCommand === 'gc2' && <a className="workspace-link" href="#windows-workspace">workspace の使い方 <ArrowRight size={13} /></a>}
            </div>
          </div>
        </section>

        {isWindows && (
          <section className="workspace-section section-wrap" id="windows-workspace">
            <p className="eyebrow section-eyebrow">WINDOWS / VS CODE WORKSPACE</p>
            <h2>workspace の使い方</h2>
            <p className="workspace-intro">VS Code のマルチルート workspace で、clone した複数のリポジトリを一つのウィンドウにまとめます。VS Code と Git for Windows を用意し、PowerShell でこのリポジトリのルートを開いてください。<code>gc2.ps1</code> の実行に WSL は必要ありません。</p>
            <ol className="workspace-steps">
              <li>
                <h3>設定ファイルを準備する</h3>
                <p>初回は次のコマンドで必要なファイルを作成します。既存のファイルは上書きしません。</p>
                <div className="code-row workspace-code"><code>{workspaceSetup}</code><CopyButton value={workspaceSetup} /></div>
              </li>
              <li>
                <h3>リポジトリを clone して追加する</h3>
                <p>URL を取得したいリポジトリの URL に置き換えて実行します。<code>-TargetDir</code> は保存するフォルダー名で、省略するとリポジトリ名になります。</p>
                <div className="code-row workspace-code"><code>{workspaceClone}</code><CopyButton value={workspaceClone} /></div>
                <p>clone 先はこのリポジトリのルートです。成功すると workspace と <code>.vscode/settings.json</code> が更新されます。登録時には存在しないフォルダーの登録と対応する除外設定が整理されます。</p>
                <p>実行ポリシーによりスクリプトがブロックされた場合は、<a className="workspace-link" href="#requirements">仕様と環境の「アニメーションを単体で実行する」</a>にある一時的な設定を参照してください。</p>
              </li>
              <li>
                <h3>VS Code で workspace を開く</h3>
                <p>VS Code の「ファイル」→「ファイルからワークスペースを開く...」から <code>git-clone-animation.code-workspace</code> を選択します。エクスプローラーに追加したリポジトリが表示されます。別のリポジトリを追加するには手順 2 を繰り返します。</p>
              </li>
            </ol>
            <p className="workspace-note"><code>gc2.ps1</code> は新規 clone 用です。同名のフォルダーがすでにある場合は失敗します。既存フォルダーを追加する場合は、VS Code の「ファイル」→「フォルダーをワークスペースに追加...」を使い、ワークスペースを保存してください。</p>
          </section>
        )}

        <AnimationStudio onCreateScripts={setScriptDraft} />

        <section className="details-section section-wrap" id="requirements">
          <div className="details-top">
            <div><p className="eyebrow section-eyebrow">03 / UNDER THE HOOD</p><h2>軽く、わかりやすく。</h2></div>
            <p>{isWindows
              ? 'clone のアニメーションは PowerShell で表示し、単体実行や push のアニメーションは WSL の C++ プログラムで実行します。表示内容は JSON で管理します。'
              : 'アニメーションは C++ プログラムで実行し、表示内容は JSON で管理します。必要なツールがない環境では演出だけを省略し、Git 操作を続けます。'}</p>
          </div>
          <div className="details-grid">
            <article className="detail-block">
              <div className="detail-label"><span className="detail-symbol">A</span> ANIMATION</div>
              <h3>フレームも色も、JSON に。</h3>
              <p>{isWindows
                ? <><code>gc1.ps1</code> と <code>gc2.ps1</code> は PowerShell で JSON の内容を表示します。<code>gph.ps1</code> と <code>ca.ps1</code> は WSL で <code>assets/animation.cpp</code> を実行します。JSON の bgm は JSON ファイルからの相対パスです。</>
                : <><code>assets/animation.cpp</code> を実行時にコンパイルし、JSON の内容を表示します。WSLで使うシェルは <code>sh/sh.json</code> に登録します。JSON の bgm は JSON ファイルからの相対パスです。</>}
                {' '}frames にコマを並べ、各 lines に複数行を指定できます。行ごとに text と #RRGGBB 形式の color を設定します。</p>
              <pre className="json-sample"><span>{'{\n  "bgm": "sound/maou_se_magical01.mp3",\n  "frames": [\n    { "lines": [\n      { "text": "CLONING", "color": "#00FFFF" },\n      { "text": "repository...", "color": "#FFFFFF" }\n    ] }\n  ]\n}'}</span></pre>
            </article>
            <article className="detail-block requirements-block">
              <div className="detail-label"><span className="detail-symbol symbol-yellow"><Check size={15} /></span> REQUIREMENTS</div>
              <h3>必要なもの</h3>
              {isWindows
                ? <ul className="requirements-list">
                    <li><span>PowerShell</span><span>スクリプト実行用</span></li>
                    <li><span>Git for Windows</span><span>clone / push 用</span></li>
                    <li><span>WSL + Ubuntu</span><span>gph.ps1 / ca.ps1 用</span></li>
                    <li><span>WSL 内の Git・C++11・音声プレイヤー</span><span>commit / アニメーション / BGM</span></li>
                  </ul>
                : <ul className="requirements-list">
                    <li><span>Git</span><span>clone / commit / push 用</span></li>
                    <li><span>C++11 対応 c++</span><span>アニメーション実行用</span></li>
                    <li><span>Python 3</span><span>シェル登録簿の読み込み用</span></li>
                    <li><span>音声プレイヤー</span><span>ffplay / mpg123 / mpv / cvlc</span></li>
                  </ul>}
              <div className="fallback-note"><span className="fallback-mark">!</span><p>{isWindows
                ? 'ca.ps1 の実行には WSL 内の C++11 コンパイラが必要です。gph.ps1 はコンパイラがなくても commit / push を続行しますが、アニメーションは表示されません。BGM には WSL 内の音声プレイヤーが必要です。'
                : 'コンパイラがない場合はアニメーションを省略して clone / commit / push を続行します。BGM プレイヤーがない場合も Git 操作には影響しません。Ubuntu では sudo apt install g++ で導入できます。'}</p></div>
              {isWindows && <div className="windows-note"><b>Windows</b><p>gc1.ps1 / gc2.ps1 は PowerShell で JSON アニメーションを表示し、BGM は再生しません。gph.ps1 は WSL の Git と Windows 版 git.exe を併用します。WSL の Git には user.name / user.email も設定してください。</p></div>}
              <details className="manual-run">
                <summary>アニメーションを単体で実行する</summary>
                {isWindows
                  ? <>
                      <p>PowerShell スクリプトが実行ポリシーでブロックされた場合は、現在のプロセスだけ一時的に許可できます。</p>
                      <pre><code>{'Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass'}</code></pre>
                      <p><code>ca.ps1</code> は WSL の Ubuntu でアニメーションを実行します。リポジトリのルートで実行してください。</p>
                      <pre><code>{'.\\ca.ps1 .\\assets\\clone_animation.json'}</code></pre>
                      <p>アニメーションを終了するには Ctrl+C を押してください。</p>
                    </>
                  : <>
                      <p>WSL 内のどこからでも使うには、最初にシェルを登録します。</p>
                      <pre><code>{'bash ~/.local/git-clone-animation/sh/chmod.sh\nsource ~/.bashrc\nca.sh assets/clone_animation.json'}</code></pre>
                      <p><code>chmod.sh</code> は <code>sh/sh.json</code> の登録スクリプトを実行可能にし、<code>sh/</code> を PATH に追加します。サイトで JSON を保存するとアニメーションが、JSON を追加すると対応するシェルも登録簿に反映されます。アニメーションを終了するには Ctrl+C を押してください。</p>
                    </>}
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