// Playable 试玩模式配置（纯 TS，无 cc 依赖）
export interface PlayableSettings {
  /** 本工程默认是否以 Playable 模式启动 */
  enabled: boolean;
  /** 试玩关卡 id */
  levelId: number;
  /** 结束页 CTA 文案 */
  ctaText: string;
  /** 结束页重试文案 */
  retryText: string;
  /** 开局引导文案 */
  hintText: string;
  /** 结束页标题 */
  endTitle: string;
  /** 胜利后的结束页副标题 */
  endWinSubtitle: string;
  /** 失败后的结束页副标题 */
  endFailSubtitle: string;
}

export const PLAYABLE_SETTINGS: PlayableSettings = {
  enabled: true,
  levelId: 1,
  ctaText: '立即体验',
  retryText: '再玩一次',
  hintText: '点击挡住道路的车辆，让人物上车',
  endTitle: '试玩结束',
  endWinSubtitle: '点击下方按钮，体验完整版',
  endFailSubtitle: '没有车位了，再玩一次或体验完整版',
};

let _enabledOverride: boolean | null = null;
let _runtimeActive = false;

/** 当前工程构建是否以 Playable 模式启动（测试可临时覆盖） */
export function isPlayableEnabled(): boolean {
  return _enabledOverride === null ? PLAYABLE_SETTINGS.enabled : _enabledOverride;
}

/** 测试用：覆盖启动模式；传 null 恢复默认 */
export function setPlayableEnabledForTest(enabled: boolean | null): void {
  _enabledOverride = enabled;
}

/** Playable 运行时开关：由 Playable 启动流程打开，GamePage 据此走试玩逻辑 */
export function isPlayableRuntimeActive(): boolean {
  return _runtimeActive;
}

export function setPlayableRuntimeActive(active: boolean): void {
  _runtimeActive = !!active;
}

/** 测试用：恢复默认状态 */
export function resetPlayableForTest(): void {
  _enabledOverride = null;
  _runtimeActive = false;
}
