// 试玩开局引导条：动态创建在 Dialog 层，首次点击后由 GamePage 隐藏
import { Color, Node } from 'cc';
import { PLAYABLE_SETTINGS } from './PlayableConfig';
import { createLabel, createUiNode, drawRoundRect, getDialogLayer, getUiSize } from './PlayableUi';

const HINT_WIDTH = 600;
const HINT_HEIGHT = 92;

export class PlayableHint {
  private static _node: Node | null = null;
  private static _label: any = null;

  static show(text?: string): Node | null {
    PlayableHint.hide();
    const layer = getDialogLayer();
    if (!layer) return null;
    const size = getUiSize();
    const node = createUiNode('PlayableHint', layer, HINT_WIDTH, HINT_HEIGHT);
    node.setPosition(0, -size.height * 0.5 + 230, 0);
    drawRoundRect(node, HINT_WIDTH, HINT_HEIGHT, 24, new Color(0, 0, 0, 170));
    const label = createLabel(
      'Label',
      node,
      text !== undefined ? text : PLAYABLE_SETTINGS.hintText,
      HINT_WIDTH - 48,
      HINT_HEIGHT,
      28,
      38,
      new Color(255, 255, 255, 255)
    );
    PlayableHint._node = node;
    PlayableHint._label = label;
    return node;
  }

  static hide(): void {
    const node = PlayableHint._node;
    PlayableHint._node = null;
    PlayableHint._label = null;
    if (node && node.isValid) node.destroy();
  }

  static isVisible(): boolean {
    return !!(PlayableHint._node && PlayableHint._node.isValid);
  }

  static get node(): Node | null {
    return PlayableHint._node && PlayableHint._node.isValid ? PlayableHint._node : null;
  }

  static get text(): string {
    return PlayableHint._label ? PlayableHint._label.string : '';
  }

  static resetForTest(): void {
    PlayableHint.hide();
  }
}
