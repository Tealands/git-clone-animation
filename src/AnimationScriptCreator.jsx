import { useState } from 'react';
import { ArrowLeft, Check, Download, FolderPlus } from 'lucide-react';
import { createBashScript, createPowerShellScript } from './scriptGenerator.js';

async function fileExists(directory, name) {
  try {
    await directory.getFileHandle(name);
    return true;
  } catch (error) {
    if (error.name === 'NotFoundError') return false;
    throw error;
  }
}

async function writeFile(directory, name, content, type) {
  const fileHandle = await directory.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(new Blob([content], { type }));
    await writable.close();
  } catch (error) {
    await writable.abort();
    throw error;
  }
}

function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AnimationScriptCreator({
  animationFileName,
  animationJson,
  onBack,
}) {
  const [command, setCommand] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const baseName = animationFileName.replace(/\.json$/i, '');
  const shellScript = createBashScript(animationFileName, command.trim());
  const powerShellScript = createPowerShellScript(animationFileName, command.trim());
  const files = [
    { name: `${baseName}.sh`, content: shellScript, type: 'text/x-shellscript' },
    { name: `${baseName}.ps1`, content: powerShellScript, type: 'text/plain' },
    { name: animationFileName, content: animationJson, type: 'application/json' },
  ];

  async function saveToRepository() {
    if (!command.trim() || /[\r\n]/.test(command)) {
      setNotice('実行するコマンドを1行で入力してください。');
      return;
    }
    if (typeof window.showDirectoryPicker !== 'function') {
      downloadFiles();
      setNotice('このブラウザーはフォルダーへの直接保存に対応していないため、3ファイルをダウンロードしました。JSONをassetsフォルダーへ移動してください。');
      return;
    }

    setSaving(true);
    setNotice('');
    try {
      const repository = await window.showDirectoryPicker({ mode: 'readwrite' });
      let existingAssets = null;
      try {
        existingAssets = await repository.getDirectoryHandle('assets');
      } catch (error) {
        if (error.name !== 'NotFoundError') throw error;
      }

      const existingNames = [];
      for (const file of files.slice(0, 2)) {
        if (await fileExists(repository, file.name)) existingNames.push(file.name);
      }
      if (existingAssets && await fileExists(existingAssets, animationFileName)) {
        existingNames.push(`assets/${animationFileName}`);
      }
      if (
        existingNames.length > 0
        && !window.confirm(`次のファイルは既にあります。上書きしますか？\n${existingNames.join('\n')}`)
      ) {
        setSaving(false);
        return;
      }

      const assets = existingAssets ?? await repository.getDirectoryHandle('assets', { create: true });
      await writeFile(repository, files[0].name, files[0].content, files[0].type);
      await writeFile(repository, files[1].name, files[1].content, files[1].type);
      await writeFile(assets, files[2].name, files[2].content, files[2].type);
      setNotice(`${files[0].name}、${files[1].name}、assets/${files[2].name} をリポジトリに保存しました。Linuxで実行する場合は chmod +x ./${files[0].name} を実行してください。`);
    } catch (error) {
      if (error.name !== 'AbortError') {
        setNotice(`保存に失敗しました: ${error.message} 必要に応じて追加されたファイルを確認してください。`);
      }
    } finally {
      setSaving(false);
    }
  }

  function downloadFiles() {
    if (!command.trim() || /[\r\n]/.test(command)) {
      setNotice('実行するコマンドを1行で入力してください。');
      return;
    }
    files.forEach((file) => downloadFile(file.name, file.content, file.type));
    setNotice('3ファイルをダウンロードしました。JSONをassetsフォルダーへ移動してください。');
  }

  function submit(event) {
    event.preventDefault();
    saveToRepository();
  }

  return (
    <main className="script-creator-page">
      <section className="script-creator section-wrap">
        <button className="studio-button studio-button-light script-back" onClick={onBack}>
          <ArrowLeft size={15} /> アニメーション編集へ戻る
        </button>
        <div className="script-creator-heading">
          <p className="eyebrow section-eyebrow">04 / ADD RUNNER SCRIPTS</p>
          <h1>コマンドに、アニメーションを添える。</h1>
          <p><code>assets/{animationFileName}</code> を表示しながら、登録したコマンドを実行する Bash と PowerShell のスクリプトを作成します。保存時はリポジトリのルートフォルダーを選択してください。</p>
        </div>

        <div className="script-creator-grid">
          <form className="script-command-form" onSubmit={submit}>
            <label htmlFor="runner-command">実行するコマンド</label>
            <input
              id="runner-command"
              value={command}
              onChange={(event) => { setCommand(event.target.value); setNotice(''); }}
              placeholder="npm install"
              autoComplete="off"
              required
            />
            <small>Bash と PowerShell の両方で実行できる1行のコマンドを入力してください。例: npm install、git pull。コマンドの出力は終了後に表示します。</small>

            <div className="script-file-list">
              <span>追加されるファイル</span>
              <code>{baseName}.sh</code>
              <code>{baseName}.ps1</code>
              <code>assets/{animationFileName}</code>
            </div>

            <div className="script-save-actions">
              <button className="studio-button studio-button-primary" type="submit" disabled={!command.trim() || saving}>
                <FolderPlus size={15} /> {saving ? '保存中...' : 'リポジトリに追加'}
              </button>
              <button className="studio-button studio-button-light" type="button" onClick={downloadFiles} disabled={!command.trim()}>
                <Download size={15} /> 3ファイルをダウンロード
              </button>
            </div>
            {notice && (
              <p className={notice.includes('失敗') || notice.includes('入力') ? 'script-notice error' : 'script-notice'} role="status">
                {notice.startsWith('assets/') || notice.includes('リポジトリに保存') ? <Check size={14} /> : null}
                {notice}
              </p>
            )}
          </form>

          <aside className="script-preview">
            <div className="script-preview-heading"><span>GENERATED FILES</span><span>3 FILES</span></div>
            <p>コマンドの出力と終了コードは処理後に表示します。PowerShell 版はアニメーションを表示しますが、BGM は再生しません。</p>
            <details>
              <summary>{baseName}.sh をプレビュー</summary>
              <pre>{shellScript}</pre>
            </details>
            <details>
              <summary>{baseName}.ps1 をプレビュー</summary>
              <pre>{powerShellScript}</pre>
            </details>
            <div className="script-run-note">
              <strong>実行例</strong>
              <code>./{baseName}.sh</code>
              <code>.\\{baseName}.ps1</code>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
