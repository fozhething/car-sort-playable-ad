// 抖音/穿山甲 Playable CTA 桥接：统一调用宿主 window.openAppStore()，禁止直接 window.open / location.href
export type OpenStoreHandler = () => void;

export class PlayableBridge {
  private static _mockHandler: OpenStoreHandler | null = null;
  private static _openCalls = 0;

  /**
   * 打开应用商店（由用户点击 CTA 触发）。
   * 穿山甲广告环境由宿主注入 window.openAppStore；本地调试/单测可用 Mock。
   */
  static openStore(): boolean {
    PlayableBridge._openCalls++;
    if (PlayableBridge._mockHandler) {
      try {
        PlayableBridge._mockHandler();
        return true;
      } catch (e) {
        console.warn('[PlayableBridge] Mock 跳转异常:', e);
        return false;
      }
    }
    const g: any = globalThis as any;
    if (g && typeof g.openAppStore === 'function') {
      try {
        g.openAppStore();
        return true;
      } catch (e) {
        console.warn('[PlayableBridge] openAppStore 调用失败:', e);
        return false;
      }
    }
    console.log('[PlayableBridge] openAppStore 不可用（本地 Mock）');
    return false;
  }

  static get openCalls(): number {
    return PlayableBridge._openCalls;
  }

  static setMockHandlerForTest(handler: OpenStoreHandler | null): void {
    PlayableBridge._mockHandler = handler;
  }

  static resetForTest(): void {
    PlayableBridge._mockHandler = null;
    PlayableBridge._openCalls = 0;
  }
}
