'use strict';

// Cocos Creator Web Mobile 构建完成钩子：
// 自动把 build/web-mobile 打成巨量/穿山甲 Playable 单文件 zip 并校验。
// 构建按钮点一次，产物：build/playable/playable-douyin.zip（同时生成调试用 build/playable/index.html）
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

exports.throwError = true;

exports.load = async function () {
  console.log('[playable-builder] hooks load');
};

exports.unload = async function () {
  console.log('[playable-builder] hooks unload');
};

function resolveNode() {
  if (process.env.PLAYABLE_NODE && fs.existsSync(process.env.PLAYABLE_NODE)) return process.env.PLAYABLE_NODE;
  const exe = process.platform === 'win32' ? 'node.exe' : 'node';
  const dirs = String(process.env.PATH || '').split(path.delimiter);
  for (let i = 0; i < dirs.length; i++) {
    const cand = path.join(dirs[i], exe);
    try {
      if (dirs[i] && fs.existsSync(cand)) return cand;
    } catch (e) {}
  }
  return exe;
}

function findBuildDir(projectPath, options, result) {
  const platform = (options && options.platform) || 'web-mobile';
  const candidates = [];
  const opt = options || {};
  if (opt.buildPath) {
    let bp = String(opt.buildPath);
    if (bp.indexOf('project://') === 0) bp = path.join(projectPath, bp.slice('project://'.length));
    candidates.push(path.join(bp, platform));
    if (opt.outputName) candidates.push(path.join(bp, opt.outputName));
    candidates.push(bp);
  }
  if (result) {
    ['dest', 'destPath', 'buildPath', 'outputPath'].forEach((k) => {
      if (typeof result[k] === 'string') candidates.push(result[k]);
    });
  }
  candidates.push(path.join(projectPath, 'build', platform));
  if (opt.outputName) candidates.push(path.join(projectPath, 'build', opt.outputName));
  for (let i = 0; i < candidates.length; i++) {
    const p = candidates[i];
    try {
      if (fs.existsSync(path.join(p, 'index.html')) && fs.existsSync(path.join(p, 'assets/main/config.json'))) {
        return p;
      }
    } catch (e) {}
  }
  throw new Error('未找到 web-mobile 构建目录，候选：' + candidates.join(' | '));
}

exports.onAfterBuild = async function (options, result) {
  const platform = (options && options.platform) || 'web-mobile';
  if (platform !== 'web-mobile') return;

  const projectPath = path.resolve(__dirname, '../..');
  const buildDir = findBuildDir(projectPath, options, result);
  const packScript = path.join(projectPath, 'tools/playable/pack-playable.mjs');
  const validateScript = path.join(projectPath, 'tools/playable/validate-playable.mjs');
  const out = path.join(projectPath, 'build/playable/playable-douyin.zip');
  const htmlOut = path.join(projectPath, 'build/playable/index.html');
  const nodeBin = resolveNode();

  console.log('[playable-builder] 开始生成 Playable：' + buildDir);
  const pack = cp.spawnSync(
    nodeBin,
    [packScript, '--in', buildDir, '--out', out, '--html-out', htmlOut, '--orientation', '1', '--max-mb', '3'],
    { cwd: projectPath, encoding: 'utf8', windowsHide: true }
  );
  if (pack.stdout) console.log(pack.stdout);
  if (pack.stderr) console.error(pack.stderr);
  if (pack.error || pack.status !== 0) {
    throw new Error('pack-playable 失败: ' + (pack.error ? pack.error.message : 'exit ' + pack.status));
  }

  const val = cp.spawnSync(
    nodeBin,
    [validateScript, out, '--max-mb', '3'],
    { cwd: projectPath, encoding: 'utf8', windowsHide: true }
  );
  if (val.stdout) console.log(val.stdout);
  if (val.stderr) console.error(val.stderr);
  if (val.error || val.status !== 0) {
    throw new Error('Playable 校验失败: ' + (val.error ? val.error.message : 'exit ' + val.status));
  }
  console.log('[playable-builder] Playable 已生成并通过校验: ' + out);
};
