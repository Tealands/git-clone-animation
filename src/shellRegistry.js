function isLeafName(value, extension) {
  return typeof value === 'string'
    && value.length > extension.length
    && value.endsWith(extension)
    && !value.includes('/')
    && !value.includes('\\')
    && !/[\r\n]/.test(value);
}

export function addShellRegistryEntries(registry, animationFileName, scriptFileName) {
  if (
    !registry
    || typeof registry !== 'object'
    || !Array.isArray(registry.scripts)
    || !Array.isArray(registry.animations)
    || !registry.scripts.every((script) => isLeafName(script, '.sh'))
    || !registry.animations.every((animation) => (
      typeof animation === 'string'
      && animation.startsWith('assets/')
      && isLeafName(animation.slice('assets/'.length), '.json')
    ))
  ) {
    throw new Error('sh/sh.json の形式を確認してください。');
  }
  if (!isLeafName(animationFileName, '.json')) {
    throw new Error('アニメーション JSON のファイル名が正しくありません。');
  }
  if (scriptFileName && !isLeafName(scriptFileName, '.sh')) {
    throw new Error('シェルスクリプトのファイル名が正しくありません。');
  }

  const scripts = new Set(registry.scripts);
  const animations = new Set(registry.animations);
  if (scriptFileName) scripts.add(scriptFileName);
  animations.add(`assets/${animationFileName}`);

  return {
    ...registry,
    scripts: [...scripts],
    animations: [...animations],
  };
}
