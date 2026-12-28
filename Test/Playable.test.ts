// Playable 试玩模式：配置 / 桥接 / 引导 / 结束页 / 试玩启动链 / 试玩流程
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { find, Label, Node } from 'cc';
import { AssetsManager } from '../assets/scripts/core/AssetsManager';
import { AudioManager } from '../assets/scripts/core/AudioManager';
import { ConfigLoader } from '../assets/scripts/core/ConfigLoader';
import { EventManager } from '../assets/scripts/core/EventManager';
import { Root } from '../assets/scripts/core/Root';
import { UserData } from '../assets/scripts/core/UserData';
import { BoardView } from '../assets/scripts/game/BoardView';
import { resetQualityForTest } from '../assets/scripts/game/PerfConfig';
import { RoleView } from '../assets/scripts/game/RoleView';
import { GamePage } from '../assets/scripts/layers/GamePage';
import { PlayableBridge } from '../assets/scripts/playable/PlayableBridge';
import {
  PLAYABLE_SETTINGS,
  isPlayableEnabled,
  isPlayableRuntimeActive,
  resetPlayableForTest,
  setPlayableEnabledForTest,
  setPlayableRuntimeActive,
} from '../assets/scripts/playable/PlayableConfig';
import { PlayableEndCard } from '../assets/scripts/playable/PlayableEndCard';
import { PlayableHint } from '../assets/scripts/playable/PlayableHint';
import { PlatformManager } from '../assets/scripts/platform/PlatformManager';
import { LayerType, UIID } from '../assets/scripts/ui/GameUIConfig';
import { LayerManager } from '../assets/scripts/ui/LayerManager';
import {
  flushPromises,
  getMock,
  installDefaultBundleLoader,
  makeScene,
  makeSmallLevel,
  resetMock,
  tapButton,
  waitFor,
} from './helpers';

function resetAll(): void {
  resetMock();
  AssetsManager.resetForTest();
  ConfigLoader.resetForTest();
  AudioManager.resetForTest();
  LayerManager.resetForTest();
  UserData.resetForTest();
  EventManager.clear();
  GamePage.current = null;
  PlatformManager.resetForTest();
  PlayableBridge.resetForTest();
  PlayableHint.resetForTest();
  PlayableEndCard.resetForTest();
  RoleView.resetForTest();
  resetPlayableForTest();
  resetQualityForTest();
  delete (globalThis as any).openAppStore;
  delete (globalThis as any).wx;
  delete (globalThis as any).tt;
  delete (globalThis as any).location;
}

async function bootPlayable(level?: any): Promise<{ root: Root; gp: GamePage }> {
  installDefaultBundleLoader({ levels: [level || makeSmallLevel(1)], playableLevels: [level || makeSmallLevel(1)] });
  const root = makeSceneRoot();
  root.start();
  await waitFor(() => !!GamePage.current && find('Scene/Levels')!.children.length > 0, 3000);
  return { root, gp: GamePage.current! };
}

function makeSceneRoot(): Root {
  const scene = makeScene();
  return scene.getChildByName('Scene').addComponent(Root) as Root;
}

async function openPlayableGamePage(): Promise<GamePage> {
  installDefaultBundleLoader({ levels: [makeSmallLevel(1)], playableLevels: [makeSmallLevel(1)] });
  makeScene();
  LayerManager.init(find('UI'));
  await ConfigLoader.loadPlayable();
  setPlayableRuntimeActive(true);
  const gp = (await LayerManager.open(UIID.GamePage, { level: 1 })) as GamePage;
  await waitFor(() => find('Scene/Levels')!.children.length > 0, 2000);
  return gp;
}

beforeEach(() => {
  resetAll();
});

afterEach(() => {
  PlayableHint.resetForTest();
  PlayableEndCard.resetForTest();
  PlayableBridge.resetForTest();
  resetPlayableForTest();
});

// ===========================================================================
// 配置 / 桥接 / 关卡数据
// ===========================================================================
test('PlayableConfig：默认启用试玩模式，测试可临时切换启动模式与运行时状态', () => {
  assert.equal(PLAYABLE_SETTINGS.enabled, true);
  assert.equal(isPlayableEnabled(), true);
  setPlayableEnabledForTest(false);
  assert.equal(isPlayableEnabled(), false);
  setPlayableEnabledForTest(null);
  assert.equal(isPlayableEnabled(), true);
  assert.equal(isPlayableRuntimeActive(), false);
  setPlayableRuntimeActive(true);
  assert.equal(isPlayableRuntimeActive(), true);
  resetPlayableForTest();
  assert.equal(isPlayableRuntimeActive(), false);
});

test('PlayableBridge：优先调用宿主 window.openAppStore，可直接返回 Mock 结果', () => {
  let opened = 0;
  (globalThis as any).openAppStore = () => {
    opened++;
  };
  assert.equal(PlayableBridge.openStore(), true);
  assert.equal(opened, 1);
  assert.equal(PlayableBridge.openCalls, 1);

  delete (globalThis as any).openAppStore;
  assert.equal(PlayableBridge.openStore(), false);
  assert.equal(PlayableBridge.openCalls, 2);
});

test('ConfigLoader.loadPlayable：只加载试玩关卡，且不影响 loadAll', async () => {
  installDefaultBundleLoader({ levels: [makeSmallLevel(1), makeSmallLevel(2)], playableLevels: [makeSmallLevel(1)] });
  await ConfigLoader.loadPlayable();
  assert.equal(ConfigLoader.isLoaded, true);
  assert.equal(ConfigLoader.levelCount, 1);
  assert.ok(ConfigLoader.getLevel(1));
  assert.equal(ConfigLoader.getLevel(2), null);

  ConfigLoader.resetForTest();
  await ConfigLoader.loadAll();
  assert.equal(ConfigLoader.levelCount, 2);
});

// ===========================================================================
// 引导与结束页
// ===========================================================================
test('PlayableHint：挂到 Dialog 层显示文案，可隐藏销毁', () => {
  installDefaultBundleLoader();
  makeScene();
  LayerManager.init(find('UI'));
  const node = PlayableHint.show('测试提示');
  assert.ok(node);
  assert.equal(PlayableHint.isVisible(), true);
  assert.equal(node!.name, 'PlayableHint');
  assert.equal(node!.parent, LayerManager.getLayer(LayerType.Dialog));
  assert.equal(PlayableHint.text, '测试提示');
  const label = node!.getChildByName('Label') as Node;
  assert.equal(label.getComponent(Label)!.string, '测试提示');

  PlayableHint.hide();
  assert.equal(PlayableHint.isVisible(), false);
  assert.equal(node!.isValid, false);
});

test('PlayableEndCard：显示结果与副标题，CTA 走桥接且防重复点击，重试关闭并回调', () => {
  installDefaultBundleLoader();
  makeScene();
  LayerManager.init(find('UI'));
  let opened = 0;
  let retried = 0;
  (globalThis as any).openAppStore = () => {
    opened++;
  };

  const node = PlayableEndCard.show('win', () => {
    retried++;
  });
  assert.ok(node);
  assert.equal(PlayableEndCard.isVisible(), true);
  assert.equal(node!.parent, LayerManager.getLayer(LayerType.Dialog));
  assert.equal(PlayableEndCard.titleText, PLAYABLE_SETTINGS.endTitle);
  assert.equal(PlayableEndCard.subtitleText, PLAYABLE_SETTINGS.endWinSubtitle);
  assert.ok(PlayableEndCard.ctaButton);
  assert.ok(PlayableEndCard.retryButton);

  tapButton(PlayableEndCard.ctaButton);
  tapButton(PlayableEndCard.ctaButton);
  assert.equal(opened, 1, '同一张结束页 CTA 只应打开一次商店');

  tapButton(PlayableEndCard.retryButton);
  assert.equal(retried, 1);
  assert.equal(PlayableEndCard.isVisible(), false);
  assert.equal(node!.isValid, false);

  PlayableEndCard.show('fail');
  assert.equal(PlayableEndCard.subtitleText, PLAYABLE_SETTINGS.endFailSubtitle);
  PlayableEndCard.hide();
  assert.equal(PlayableEndCard.isVisible(), false);
});

// ===========================================================================
// 试玩启动链
// ===========================================================================
test('Root Playable 启动：跳过首页/音频/广告，只加载必要 bundle 与 GamePage，直接进入第 1 关', async () => {
  const { gp } = await bootPlayable();

  assert.equal(isPlayableRuntimeActive(), true);
  assert.equal(LayerManager.isOpen(UIID.HomePage), false);
  assert.equal(gp.getLevelId(), PLAYABLE_SETTINGS.levelId);
  assert.equal(ConfigLoader.levelCount, 1);
  assert.equal(AudioManager.silent, true);
  assert.equal(find('UI/BundleLoading')!.active, false);

  // 只加载试玩需要的 bundle，且不加载 Audio / 其它 UI 弹窗
  assert.deepEqual(getMock().loadBundleCalls, ['UI', 'CarColorsCharacter', 'CarColorsCars']);
  assert.deepEqual(
    getMock().bundles.get('UI').loads.map((l: any) => l.path),
    ['GamePage']
  );
  assert.equal((getMock().bundles.get('Audio').loads || []).length, 0);
  assert.equal(LayerManager.isOpen(UIID.SettingPage), false);
  assert.equal(LayerManager.isOpen(UIID.SuccessPage), false);

  // 完整版工具按钮全部隐藏，引导显示
  for (const path of ['btn_setting', 'btn_shuaxin', 'btn_paixu', 'btn_xiaochu']) {
    assert.equal(gp.node.getChildByPath(path)!.active, false, `${path} 应隐藏`);
  }
  assert.equal(PlayableHint.isVisible(), true);
  assert.equal(PlayableHint.text, PLAYABLE_SETTINGS.hintText);
});

test('Root Playable 启动失败：不进入游戏页，加载层保留错误提示', async () => {
  installDefaultBundleLoader({
    levels: [makeSmallLevel(1)],
    playableLevels: [makeSmallLevel(1)],
    overrides: { 'resources:config/playable-levels': { __error: 'boom' } },
  });
  makeScene();
  const root = makeSceneRoot();
  root.start();
  const textNode = find('UI/BundleLoading/Text');
  await waitFor(() => textNode.getComponent(Label)!.string === '资源加载失败', 3000);
  assert.equal(GamePage.current, null);
  assert.equal(isPlayableRuntimeActive(), false);
  assert.equal(find('UI/BundleLoading')!.active, true);
});

// ===========================================================================
// 试玩流程
// ===========================================================================
test('GamePage Playable：首次点车隐藏引导，点锁定车位不触发分享/广告', async () => {
  const gp = await openPlayableGamePage();
  assert.equal(PlayableHint.isVisible(), true);

  const model = gp.getModel();
  const carId = model.cars[0].id;
  const board = gp.getBoard()!;

  // 直接触发点车回调（与 BoardView 点击后的调用链一致）
  const deps: any = (board as any)._callbacks;
  deps.onCarTap(carId);
  assert.equal(PlayableHint.isVisible(), false, '首次点车后引导应隐藏');

  // 点锁定车位（4/5/6）在试玩模式直接忽略，不触发分享/广告
  PlayableHint.show();
  const logs: string[] = [];
  const origLog = console.log;
  console.log = (...args: any[]) => logs.push(args.join(' '));
  try {
    (gp as any).onParkingTap(4);
    (gp as any).onParkingTap(5);
    (gp as any).onParkingTap(6);
  } finally {
    console.log = origLog;
  }
  assert.equal(PlayableHint.isVisible(), false);
  assert.ok(!logs.some((l) => l.indexOf('PlatformManager:Mock') >= 0), '不应触发分享或广告 Mock');
  assert.ok(!logs.some((l) => l.indexOf('share_') >= 0 || l.indexOf('ad_click') >= 0));
});

test('GamePage Playable：胜利后进试玩结束页，不弹 SuccessPage / 不推进存档', async () => {
  const gp = await openPlayableGamePage();
  let opened = 0;
  (globalThis as any).openAppStore = () => {
    opened++;
  };
  const model = gp.getModel();
  model.forceComplete();
  model.settleWin();
  assert.equal(PlayableEndCard.isVisible(), true);
  assert.equal(PlayableEndCard.titleText, PLAYABLE_SETTINGS.endTitle);
  assert.equal(PlayableEndCard.subtitleText, PLAYABLE_SETTINGS.endWinSubtitle);
  assert.equal(PlayableHint.isVisible(), false);
  assert.equal(LayerManager.isOpen(UIID.SuccessPage), false);
  assert.equal(gp.getLevelId(), 1, '试玩不应推进到下一关');

  tapButton(PlayableEndCard.ctaButton);
  assert.equal(opened, 1);
});

test('GamePage Playable：失败后进试玩结束页，不弹 RevivePage；重试后回到可玩状态并重新显示引导', async () => {
  const gp = await openPlayableGamePage();
  const model = gp.getModel();
  model.settleFail('test-fail');
  assert.equal(PlayableEndCard.isVisible(), true);
  assert.equal(PlayableEndCard.subtitleText, PLAYABLE_SETTINGS.endFailSubtitle);
  assert.equal(LayerManager.isOpen(UIID.RevivePage), false);

  tapButton(PlayableEndCard.retryButton);
  await waitFor(() => !PlayableEndCard.isVisible() && model.status === 'playing', 2000);
  await waitFor(() => find('Scene/Levels')!.children.length === 4, 2000);
  assert.equal(PlayableHint.isVisible(), true);
  assert.equal(gp.getLevelId(), PLAYABLE_SETTINGS.levelId);
  assert.equal(find('Scene/Levels')!.children.length, 4);
});
