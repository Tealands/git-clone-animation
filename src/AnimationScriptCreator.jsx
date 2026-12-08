import { useState } from 'react';
import { ArrowLeft, Check, Download, FolderPlus } from 'lucide-react';
import defaultShellRegistry from '../sh/sh.json';
import downloadFile from './downloadFile.js';
import { createBashScript, createPowerShellScript } from './scriptGenerator.js';
import { addShellRegistryEntries } from './shellRegistry.js';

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

function quoteShellCommand(command) {
  return `'${command.replace(/'/g, "'\\''")}'`;
}

async function readShellRegistry(directory) {
  try {
    const fileHandle = await directory.getFileHandle('sh.json');
    const file = await fileHandle.getFile();
    return JSON.parse(await file.text());
  } catch (error) {
    if (error.name === 'NotFoundError') return defaultShellRegistry;
    throw error;
  }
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
  const updatedDownloadRegistry = addShellRegistryEntries(
    defaultShellRegistry,
    animationFileName,
    `${baseName}.sh`,
  );
  const registryContent = `${JSON.stringify(updatedDownloadRegistry, null, 2)}\n`;
  const files = [
    { path: `sh/${baseName}.sh`, name: `${baseName}.sh`, content: shellScript, type: 'text/x-shellscript' },
    { path: `${baseName}.ps1`, name: `${baseName}.ps1`, content: powerShellScript, type: 'text/plain' },
    { path: `assets/${animationFileName}`, name: animationFileName, content: animationJson, type: 'application/json' },
  ];

  async function saveToRepository() {
    if (!command.trim() || /[\r\n]/.test(command)) {
      setNotice('実行するコマンドを1行で入力してください。');
      return;
    }
    if (typeof window.showDirectoryPicker !== 'function') {
      downloadFiles();
      return;
    }

    setSaving(true);
    setNotice('');
    try {
      const repository = await window.showDirectoryPicker({ mode: 'readwrite' });
      const shellDirectory = await repository.getDirectoryHandle('sh', { create: true });
      let existingAssets = null;
      try {
        existingAssets = await repository.getDirectoryHandle('assets');
      } catch (error) {
        if (error.name !== 'NotFoundError') throw error;
      }

      const existingNames = [];
      if (await fileExists(shellDirectory, files[0].name)) {
        existingNames.push(files[0].path);
      }
      if (await fileExists(repository, files[1].name)) {
        existingNames.push(files[1].path);
      }
      if (existingAssets && await fileExists(existingAssets, animationFileName)) {
        existingNames.push(files[2].path);
      }
      if (
        existingNames.length > 0
        && !window.confirm(`次のファイルは既にあります。上書きしますか？\n${existingNames.join('\n')}`)
      ) {
        setSaving(false);
        return;
      }

      const existingRegistry = await readShellRegistry(shellDirectory);
      const updatedRegistry = addShellRegistryEntries(
        existingRegistry,
        animationFileName,
        files[0].name,
      );
      const assets = existingAssets ?? await repository.getDirectoryHandle('assets', { create: true });
      await writeFile(shellDirectory, files[0].name, files[0].content, files[0].type);
      await writeFile(repository, files[1].name, files[1].content, files[1].type);
      await writeFile(assets, files[2].name, files[2].content, files[2].type);
      await writeFile(
        shellDirectory,
        'sh.json',
        `${JSON.stringify(updatedRegistry, null, 2)}\n`,
        'application/json',
      );
      setNotice(`${files[0].path}、${files[1].path}、${files[2].path}、sh/sh.json をリポジトリに保存しました。WSLから使うには bash sh/chmod.sh を実行し、source ~/.bashrc を実行してください。`);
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
    downloadFile('sh.json', registryContent, 'application/json');
    setNotice('4ファイルをダウンロードしました。表示されたパスに配置後、bash sh/chmod.sh と source ~/.bashrc を実行してください。');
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
          <p><code>assets/{animationFileName}</code> を表示しながら、登録したコマンドを実行する Bash と PowerShell のスクリプトを作成します。保存先にはリポジトリのルートフォルダーを選択してください。Bash スクリプトは sh/sh.json に登録され、WSL内のどこからでも実行できるようになります。</p>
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
              <code>sh/{baseName}.sh</code>
              <code>{baseName}.ps1</code>
              <code>assets/{animationFileName}</code>
              <code>sh/sh.json</code>
            </div>

            <div className="script-save-actions">
              <button className="studio-button studio-button-primary" type="submit" disabled={!command.trim() || saving}>
                <FolderPlus size={15} /> {saving ? '保存中...' : 'リポジトリに追加'}
              </button>
              <button className="studio-button studio-button-light" type="button" onClick={downloadFiles} disabled={!command.trim()}>
                <Download size={15} /> 4ファイルをダウンロード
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
            <div className="script-preview-heading"><span>GENERATED FILES</span><span>4 FILES</span></div>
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
              <strong>WSLで初回登録</strong>
              <code>bash sh/chmod.sh</code>
              <code>source ~/.bashrc</code>
              <strong>実行例</strong>
              <code>{quoteShellCommand(`${baseName}.sh`)}</code>
              <code>.\\{baseName}.ps1</code>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
