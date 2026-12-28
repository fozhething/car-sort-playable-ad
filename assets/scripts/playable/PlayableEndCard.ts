// 试玩结束页：动态创建遮罩、标题、CTA（宿主商店跳转）与重玩按钮
import { BlockInputEvents, Color, Label, Node } from 'cc';
import { PlayableBridge } from './PlayableBridge';
import { PLAYABLE_SETTINGS } from './PlayableConfig';
import {
  createButton,
  createFullScreenRoot,
  createLabel,
  createUiNode,
  drawRoundRect,
  getDialogLayer,
} from './PlayableUi';

export type PlayableResult = 'win' | 'fail';

const PANEL_WIDTH = 620;
const PANEL_HEIGHT = 560;

export class PlayableEndCard {
  private static _node: Node | null = null;
  private static _title: Label | null = null;
  private static _subtitle: Label | null = null;
  private static _ctaButton: Node | null = null;
  private static _retryButton: Node | null = null;
  private static _onRetry: (() => void) | null = null;
  private static _ctaClicked = false;

  static show(result: PlayableResult, onRetry?: () => void): Node | null {
    PlayableEndCard.hide();
    const layer = getDialogLayer();
    if (!layer) return null;

    const node = createFullScreenRoot('PlayableEndCard', layer);
    node.addComponent(BlockInputEvents);

    // 全屏半透明遮罩
    const overlay = createUiNode('Overlay', node, 0, 0);
    overlay.setPosition(0, 0, 0);
    drawRoundRect(overlay, 4000, 4000, 0, new Color(0, 0, 0, 150));

    // 中间面板
    const panel = createUiNode('Panel', node, PANEL_WIDTH, PANEL_HEIGHT);
    panel.setPosition(0, 0, 0);
    drawRoundRect(panel, PANEL_WIDTH, PANEL_HEIGHT, 28, new Color(250, 250, 252, 255));

    const title = createLabel(
      'Title',
      panel,
      PLAYABLE_SETTINGS.endTitle,
      PANEL_WIDTH - 80,
      64,
      44,
      56,
      new Color(23, 23, 23, 255)
    );
    title.node.setPosition(0, 175, 0);

    const subtitleText = result === 'win' ? PLAYABLE_SETTINGS.endWinSubtitle : PLAYABLE_SETTINGS.endFailSubtitle;
    const subtitle = createLabel(
      'Subtitle',
      panel,
      subtitleText,
      PANEL_WIDTH - 80,
      96,
      26,
      36,
      new Color(82, 82, 91, 255)
    );
    subtitle.node.setPosition(0, 82, 0);

    const cta = createButton(
      'CTA',
      panel,
      PLAYABLE_SETTINGS.ctaText,
      440,
      100,
      new Color(15, 220, 120, 255),
      new Color(0, 77, 38, 255),
      34,
      PlayableEndCard._onCtaClick,
      PlayableEndCard
    );
    cta.setPosition(0, -56, 0);

    const retry = createButton(
      'Retry',
      panel,
      PLAYABLE_SETTINGS.retryText,
      440,
      80,
      new Color(239, 239, 242, 255),
      new Color(23, 23, 23, 255),
      28,
      PlayableEndCard._onRetryClick,
      PlayableEndCard
    );
    retry.setPosition(0, -178, 0);

    PlayableEndCard._node = node;
    PlayableEndCard._title = title;
    PlayableEndCard._subtitle = subtitle;
    PlayableEndCard._ctaButton = cta;
    PlayableEndCard._retryButton = retry;
    PlayableEndCard._onRetry = onRetry || null;
    PlayableEndCard._ctaClicked = false;
    return node;
  }

  private static _onCtaClick(): void {
    if (PlayableEndCard._ctaClicked) return;
    PlayableEndCard._ctaClicked = true;
    PlayableBridge.openStore();
  }

  private static _onRetryClick(): void {
    const cb = PlayableEndCard._onRetry;
    PlayableEndCard.hide();
    if (cb) cb();
  }

  static hide(): void {
    const node = PlayableEndCard._node;
    PlayableEndCard._node = null;
    PlayableEndCard._title = null;
    PlayableEndCard._subtitle = null;
    PlayableEndCard._ctaButton = null;
    PlayableEndCard._retryButton = null;
    PlayableEndCard._onRetry = null;
    PlayableEndCard._ctaClicked = false;
    if (node && node.isValid) node.destroy();
  }

  static isVisible(): boolean {
    return !!(PlayableEndCard._node && PlayableEndCard._node.isValid);
  }

  static get node(): Node | null {
    return PlayableEndCard._node && PlayableEndCard._node.isValid ? PlayableEndCard._node : null;
  }

  static get titleText(): string {
    return PlayableEndCard._title ? PlayableEndCard._title.string : '';
  }

  static get subtitleText(): string {
    return PlayableEndCard._subtitle ? PlayableEndCard._subtitle.string : '';
  }

  static get ctaButton(): Node | null {
    return PlayableEndCard._ctaButton;
  }

  static get retryButton(): Node | null {
    return PlayableEndCard._retryButton;
  }

  static resetForTest(): void {
    PlayableEndCard.hide();
  }
}
