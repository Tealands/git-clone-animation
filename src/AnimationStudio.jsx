import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FilePlus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import defaultAnimation from '../assets/clone_animation.json';
import defaultShellRegistry from '../sh/sh.json';
import { getAnimationLineOffset, getAnimationTravel } from './animationLayout.js';
import downloadFile from './downloadFile.js';
import { addShellRegistryEntries } from './shellRegistry.js';

function cloneAnimationData(animation) {
  return {
    bgm: animation.bgm,
    frames: animation.frames.map((frame) => ({
      lines: frame.lines.map((line) => ({ ...line })),
    })),
  };
}

function validateAnimation(animation) {
  return Boolean(
    animation
    && typeof animation.bgm === 'string'
    && animation.bgm.trim()
    && Array.isArray(animation.frames)
    && animation.frames.length > 0
    && animation.frames.every((frame) => (
      Array.isArray(frame.lines)
      && frame.lines.length > 0
      && frame.lines.every((line) => (
        typeof line.text === 'string'
        && typeof line.color === 'string'
        && /^#[0-9a-f]{6}$/i.test(line.color)
      ))
    ))
  );
}

function getAnimationFileName(name) {
  const baseName = name.trim().replace(/\.json$/i, '');
  const hasInvalidCharacters = /[<>:"|?*\u0000-\u001f]/.test(baseName)
    || baseName.includes('/')
    || baseName.includes('\\');
  const isReservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(baseName);

  if (!baseName || hasInvalidCharacters || /[. ]$/.test(baseName) || isReservedName) {
    return null;
  }
  return `${baseName}.json`;
}

export default function AnimationStudio({ onCreateScripts }) {
  const [animation, setAnimation] = useState(() => cloneAnimationData(defaultAnimation));
  const [animationName, setAnimationName] = useState('custom_animation');
  const [activeFrame, setActiveFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState('');
  const fileInputRef = useRef(null);
  const frame = animation.frames[activeFrame] ?? animation.frames[0];
  const totalTravel = getAnimationTravel(animation);
  const jsonOutput = `${JSON.stringify(animation, null, 2)}\n`;

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setActiveFrame((current) => (current + 1) % animation.frames.length);
    }, 300);
    return () => window.clearInterval(timer);
  }, [animation.frames.length, playing]);

  function updateLine(lineIndex, field, value) {
    setAnimation((current) => ({
      ...current,
      frames: current.frames.map((item, index) => (
        index === activeFrame
          ? { ...item, lines: item.lines.map((line, currentLine) => (
            currentLine === lineIndex ? { ...line, [field]: value } : line
          )) }
          : item
      )),
    }));
  }

  function addFrame() {
    const nextIndex = animation.frames.length;
    setAnimation((current) => ({
      ...current,
      frames: [...current.frames, { lines: [{ text: 'NEW FRAME', color: '#41D6E8' }] }],
    }));
    setActiveFrame(nextIndex);
    setPlaying(false);
    setNotice('');
  }

  function removeFrame() {
    if (animation.frames.length <= 1) return;
    const nextFrames = animation.frames.filter((_, index) => index !== activeFrame);
    setAnimation((current) => ({ ...current, frames: nextFrames }));
    setActiveFrame(Math.min(activeFrame, nextFrames.length - 1));
    setPlaying(false);
    setNotice('');
  }

  function addLine() {
    setAnimation((current) => ({
      ...current,
      frames: current.frames.map((item, index) => (
        index === activeFrame
          ? { ...item, lines: [...item.lines, { text: '', color: '#41D6E8' }] }
          : item
      )),
    }));
    setNotice('');
  }

  function removeLine(lineIndex) {
    if (frame.lines.length <= 1) return;
    setAnimation((current) => ({
      ...current,
      frames: current.frames.map((item, index) => (
        index === activeFrame
          ? { ...item, lines: item.lines.filter((_, currentLine) => currentLine !== lineIndex) }
          : item
      )),
    }));
    setNotice('');
  }

  function downloadJson() {
    if (!validateAnimation(animation)) {
      setNotice('BGM パスと各行の色を確認してください。');
      return;
    }
    const fileName = getAnimationFileName(animationName);
    if (!fileName) {
      setNotice('ファイル名を確認してください。');
      return;
    }
    const updatedRegistry = addShellRegistryEntries(defaultShellRegistry, fileName);
    downloadFile(fileName, jsonOutput, 'application/json');
    downloadFile('sh.json', `${JSON.stringify(updatedRegistry, null, 2)}\n`, 'application/json');
    setNotice(`${fileName} と sh.json を保存しました。JSONはassets/、sh.jsonはsh/へ配置してください。`);
  }

  function createScripts() {
    if (!validateAnimation(animation)) {
      setNotice('BGM パスと各行の色を確認してください。');
      return;
    }
    const fileName = getAnimationFileName(animationName);
    if (!fileName) {
      setNotice('ファイル名を確認してください。');
      return;
    }
    onCreateScripts({ animationFileName: fileName, animationJson: jsonOutput });
  }

  async function copyJson() {
    try {
      await navigator.clipboard.writeText(jsonOutput);
      setNotice('JSON をコピーしました。');
    } catch {
      setNotice('クリップボードへアクセスできませんでした。');
    }
  }

  async function importJson(event) {
    const [file] = event.target.files ?? [];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      if (!validateAnimation(imported)) {
        throw new Error('JSON の形式を確認してください。');
      }
      setAnimation(cloneAnimationData(imported));
      setAnimationName(file.name.replace(/\.json$/i, ''));
      setActiveFrame(0);
      setPlaying(false);
      setNotice(`${file.name} を読み込みました。`);
    } catch (error) {
      setNotice(error instanceof SyntaxError ? 'JSON を読み取れませんでした。' : error.message);
    } finally {
      event.target.value = '';
    }
  }

  function resetAnimation() {
    setAnimation(cloneAnimationData(defaultAnimation));
    setAnimationName('custom_animation');
    setActiveFrame(0);
    setPlaying(false);
    setNotice('');
  }

  return (
    <section className="studio-section section-wrap" id="animation-studio">
      <div className="studio-heading">
        <div>
          <p className="eyebrow section-eyebrow">03 / ANIMATION STUDIO</p>
          <h2>フレームを組み立てる。</h2>
        </div>
        <div className="studio-actions">
          <input ref={fileInputRef} className="file-input-hidden" type="file" accept="application/json,.json" onChange={importJson} />
          <button className="studio-button studio-button-light" onClick={() => fileInputRef.current?.click()}><Upload size={15} /> JSON を開く</button>
          <button className="studio-button studio-button-primary" onClick={downloadJson}><Download size={15} /> JSON を保存</button>
          <button className="studio-button studio-button-light" onClick={createScripts}><FilePlus size={15} /> JSON を追加</button>
        </div>
      </div>

      <div className="studio-grid">
        <div className="studio-editor">
          <div className="studio-panel-label"><span>FRAME EDITOR</span><span>{String(animation.frames.length).padStart(2, '0')} FRAMES</span></div>
          <label className="studio-bgm-field">
            <span>BGM PATH</span>
            <input value={animation.bgm} onChange={(event) => setAnimation((current) => ({ ...current, bgm: event.target.value }))} placeholder="sound/track.mp3" />
          </label>
          <label className="studio-name-field">
            <span>FILE NAME</span>
            <input value={animationName} onChange={(event) => { setAnimationName(event.target.value); setNotice(''); }} aria-label="アニメーション名" placeholder="my_animation" />
            <small>JSON を保存すると sh/sh.json にも登録します。</small>
          </label>

          <div className="frame-strip" role="tablist" aria-label="アニメーションフレーム">
            {animation.frames.map((item, index) => (
              <button
                className={index === activeFrame ? 'frame-tab active' : 'frame-tab'}
                key={index}
                onClick={() => { setActiveFrame(index); setPlaying(false); }}
                role="tab"
                aria-selected={index === activeFrame}
              >
                {String(index + 1).padStart(2, '0')}
              </button>
            ))}
            <button className="frame-add" onClick={addFrame} aria-label="フレームを追加" title="フレームを追加"><Plus size={16} /></button>
          </div>

          <div className="line-editor-head"><span>FRAME {String(activeFrame + 1).padStart(2, '0')} / LINES</span>
            <button className="icon-button danger-button" onClick={removeFrame} disabled={animation.frames.length <= 1} aria-label="フレームを削除" title="フレームを削除"><Trash2 size={15} /></button>
          </div>
          <div className="line-editor-list">
            {frame.lines.map((line, index) => (
              <div className="line-editor" key={`${activeFrame}-${index}`}>
                <span className="line-index">{String(index + 1).padStart(2, '0')}</span>
                <input className="line-text-input" value={line.text} onChange={(event) => updateLine(index, 'text', event.target.value)} aria-label={`行 ${index + 1} のテキスト`} placeholder="テキスト" />
                <label className="color-control" title={`行 ${index + 1} の色`}>
                  <input type="color" value={line.color} onChange={(event) => updateLine(index, 'color', event.target.value.toUpperCase())} aria-label={`行 ${index + 1} の色`} />
                </label>
                <code className="color-value">{line.color}</code>
                <button className="icon-button danger-button" onClick={() => removeLine(index)} disabled={frame.lines.length <= 1} aria-label={`行 ${index + 1} を削除`} title="行を削除"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <button className="add-line-button" onClick={addLine}><Plus size={15} /> 行を追加</button>
          <div className="studio-editor-footer"><span>文字列と色は行ごとに設定できます</span><button className="reset-button" onClick={resetAnimation}><RotateCcw size={13} /> 初期状態に戻す</button></div>
        </div>

        <div className="studio-preview-column">
          <div className="studio-preview terminal-window">
            <div className="terminal-topbar">
              <div className="window-dots" aria-hidden="true"><i /><i /><i /></div>
              <div className="terminal-tab">animation preview</div>
              <span className="terminal-live"><span /> {playing ? 'PLAYING' : 'READY'}</span>
            </div>
            <div className="studio-preview-body">
              <div className="studio-preview-toolbar">
                <span>FRAME {String(activeFrame + 1).padStart(2, '0')} <i /> {String(animation.frames.length).padStart(2, '0')}</span>
                <button onClick={() => setPlaying((current) => !current)} aria-label={playing ? 'プレビューを一時停止' : 'プレビューを再生'} title={playing ? '一時停止' : '再生'}>
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                </button>
              </div>
              <div className="animation-stage studio-stage">
                <div className="stage-label">CUSTOM ANIMATION</div>
                <div className="animation-word studio-word" key={`${activeFrame}-${playing}`}>
                  {frame.lines.map((line, index) => (
                    <span
                      className="animation-line"
                      key={index}
                      style={{ transform: `translateX(${getAnimationLineOffset(line.text, totalTravel)}ch)` }}
                    >
                      <span style={{ color: line.color }}>{line.text.trimStart() || ' '}</span>
                    </span>
                  ))}
                </div>
                <div className="stage-caption">{animation.bgm || 'BGM path is required'}</div>
              </div>
              <div className="studio-preview-footer"><span>{frame.lines.length} LINES</span><span>JSON COMPATIBLE</span></div>
            </div>
          </div>
          <details className="studio-json-output">
            <summary><span>GENERATED JSON</span><span>{animation.frames.length} frames</span></summary>
            <pre>{jsonOutput}</pre>
          </details>
          <div className="studio-output-actions">
            <button className="studio-button studio-button-light" onClick={copyJson}><Copy size={14} /> JSON をコピー</button>
            {notice && <span className={notice.includes('確認') || notice.includes('ません') ? 'studio-notice error' : 'studio-notice'} role="status">{notice.includes('保存しました') || notice.includes('コピーしました') ? <Check size={13} /> : null}{notice}</span>}
          </div>
        </div>
      </div>
    </section>
  );
}