#!/usr/bin/env node
// 一键构建 Playable：
//   1. 拷贝一份精简工程到 build/playable-stage（不改动源工程资源与测试）
//   2. 在副本里移除试玩不需要的 UI prefab / BGM / 完整关卡数据
//   3. 调 Cocos Creator CLI 构建 web-mobile
//   4. 调用 pack-playable.mjs 打单文件 zip，再调用 validate-playable.mjs 校验
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const DEFAULT_COCOS =
  process.env.COCOS_CREATOR || 'C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe';

function parseArgs(argv) {
  const args = {
    cocos: DEFAULT_COCOS,
    stage: path.join(ROOT, 'build/playable-stage'),
    out: path.join(ROOT, 'build/playable/playable-douyin.zip'),
    htmlOut: path.join(ROOT, 'build/playable/index.html'),
    skipBuild: false,
    orientation: 1,
    maxMb: 3,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--cocos') args.cocos = argv[++i];
    else if (a === '--stage') args.stage = path.resolve(argv[++i]);
    else if (a === '--out') args.out = path.resolve(argv[++i]);
    else if (a === '--html-out') args.htmlOut = path.resolve(argv[++i]);
    else if (a === '--skip-build') args.skipBuild = true;
    else if (a === '--orientation') args.orientation = Number(argv[++i]);
    else if (a === '--max-mb') args.maxMb = Number(argv[++i]) || 3;
    else if (a === '-h' || a === '--help') args.help = true;
  }
  return args;
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    const s = path.join(src, name);
    const d = path.join(dst, name);
    const st = fs.statSync(s);
    if (st.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function prepareStage(stage) {
  const stageRoot = path.resolve(stage);
  const buildRoot = path.resolve(ROOT, 'build');
  if (stageRoot !== buildRoot && stageRoot.indexOf(buildRoot + path.sep) !== 0) {
    throw new Error(`stage 必须位于项目 build/ 下，避免误删：${stageRoot}`);
  }
  fs.rmSync(stageRoot, { recursive: true, force: true });
  fs.mkdirSync(stageRoot, { recursive: true });

  for (const item of ['assets', 'settings', 'profiles']) {
    const src = path.join(ROOT, item);
    if (fs.existsSync(src)) copyDir(src, path.join(stageRoot, item));
  }
  for (const file of ['package.json', 'tsconfig.json', 'tt.d.ts']) {
    const src = path.join(ROOT, file);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(stageRoot, file));
  }

  const removed = [];
  const uiDir = path.join(stageRoot, 'assets/CarColorsGame/Bundles/UI');
  const keepUi = 'GamePage.prefab';
  if (fs.existsSync(uiDir)) {
    for (const name of fs.readdirSync(uiDir)) {
      if (name === keepUi || name === keepUi + '.meta') continue;
      const p = path.join(uiDir, name);
      fs.rmSync(p, { recursive: true, force: true });
      removed.push(path.relative(stageRoot, p));
    }
  }
  const bgm = path.join(stageRoot, 'assets/CarColorsGame/Bundles/Audio/bgm.wav');
  if (fs.existsSync(bgm)) {
    fs.rmSync(bgm, { force: true });
    fs.rmSync(bgm + '.meta', { force: true });
    removed.push('assets/CarColorsGame/Bundles/Audio/bgm.wav');
  }
  // 试玩只需要 playable-levels；把完整 100 关数据替换为单关副本，避免打进大 JSON
  const playableLevels = path.join(stageRoot, 'assets/resources/config/playable-levels.json');
  const fullLevels = path.join(stageRoot, 'assets/resources/config/levels.json');
  if (fs.existsSync(playableLevels) && fs.existsSync(fullLevels)) {
    fs.copyFileSync(playableLevels, fullLevels);
  }
  console.log(`[build-playable] 精简副本已准备: ${stageRoot}（移除 ${removed.length} 项）`);
}

function runCocos(args) {
  const stageBuild = path.join(args.stage, 'build/web-mobile');
  fs.rmSync(path.join(args.stage, 'build'), { recursive: true, force: true });
  const logPath = path.join(args.stage, 'build-cli.log');
  fs.mkdirSync(args.stage, { recursive: true });
  const logFd = fs.openSync(logPath, 'w');
  const started = Date.now();
  console.log(`[build-playable] 开始 Cocos CLI 构建 web-mobile ...`);
  const res = spawnSync(
    args.cocos,
    ['--project', args.stage, '--build', 'platform=web-mobile;debug=false;md5Cache=false;buildPath=project://build'],
    { stdio: ['ignore', logFd, logFd], timeout: 600000, windowsHide: true }
  );
  fs.closeSync(logFd);
  const ok = fs.existsSync(path.join(stageBuild, 'index.html')) && fs.existsSync(path.join(stageBuild, 'assets/main/config.json'));
  if (!ok) {
    const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : '';
    console.error(`[build-playable] Cocos 构建失败（exit=${res.status}, ${Date.now() - started}ms），日志尾部：`);
    console.error(log.slice(-2500));
    throw new Error('Cocos CLI 构建失败');
  }
  console.log(
    `[build-playable] Cocos 构建完成（exit=${res.status}, ${((Date.now() - started) / 1000).toFixed(1)}s）: ${stageBuild}`
  );
}

function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    console.log(
      '用法: node tools/playable/build-playable.mjs [--cocos <CocosCreator.exe>] [--skip-build] [--orientation 1] [--max-mb 3] [--out build/playable/playable-douyin.zip]'
    );
    process.exit(0);
  }
  if (!args.skipBuild) {
    prepareStage(args.stage);
    runCocos(args);
  } else if (!fs.existsSync(path.join(args.stage, 'build/web-mobile/index.html'))) {
    throw new Error(`--skip-build 但未找到 ${path.join(args.stage, 'build/web-mobile/index.html')}`);
  }

  const pack = spawnSync(
    process.execPath,
    [
      path.join(HERE, 'pack-playable.mjs'),
      '--in',
      path.join(args.stage, 'build/web-mobile'),
      '--out',
      args.out,
      '--html-out',
      args.htmlOut,
      '--orientation',
      String(args.orientation),
      '--max-mb',
      String(args.maxMb),
    ],
    { stdio: 'inherit', windowsHide: true }
  );
  if (pack.status !== 0) throw new Error('打包失败');

  const validate = spawnSync(
    process.execPath,
    [path.join(HERE, 'validate-playable.mjs'), args.out, '--max-mb', String(args.maxMb)],
    { stdio: 'inherit', windowsHide: true }
  );
  process.exit(validate.status === 0 ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (e) {
    console.error(`[build-playable] ${e.message}`);
    process.exit(1);
  }
}
