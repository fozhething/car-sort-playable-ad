// Playable 动态 UI 工具：代码创建节点/文本/按钮，不依赖 prefab
import { Button, Color, find, Graphics, Label, Node, UITransform, Widget } from 'cc';
import { LayerManager } from '../ui/LayerManager';
import { LayerType } from '../ui/UITypes';

export interface Size {
  width: number;
  height: number;
}

/** 设计分辨率尺寸（优先取 UI 根的 UITransform） */
export function getUiSize(): Size {
  const uiRoot = find('UI');
  const ut = uiRoot ? uiRoot.getComponent(UITransform) : null;
  const size: any = ut ? ut.contentSize : null;
  const width = size && typeof size.width === 'number' && size.width > 0 ? size.width : 720;
  const height = size && typeof size.height === 'number' && size.height > 0 ? size.height : 1560;
  return { width, height };
}

/** UI 相机可见的节点层：动态创建节点默认是 DEFAULT 层，必须改成 UI 根节点所在层才会被渲染 */
function getUiLayer(): number {
  const uiRoot = find('UI');
  const layer = uiRoot ? (uiRoot as any).layer : 0;
  return typeof layer === 'number' && layer > 0 ? layer : 33554432;
}

export function getDialogLayer(): Node | null {
  const layer = LayerManager.getLayer(LayerType.Dialog);
  if (layer) return layer;
  console.warn('[PlayableUi] Dialog 层尚未初始化');
  return null;
}

export function createUiNode(name: string, parent: Node, width: number, height: number): Node {
  const node = new Node(name);
  (node as any).layer = getUiLayer();
  const ut = node.addComponent(UITransform);
  ut.setContentSize(width, height);
  ut.setAnchorPoint(0.5, 0.5);
  parent.addChild(node);
  return node;
}

export function createFullScreenRoot(name: string, parent: Node): Node {
  const size = getUiSize();
  const node = createUiNode(name, parent, size.width, size.height);
  const widget = node.addComponent(Widget);
  widget.isAlignTop = true;
  widget.isAlignBottom = true;
  widget.isAlignLeft = true;
  widget.isAlignRight = true;
  return node;
}

/** 用 Graphics 画圆角矩形；无绘制能力的环境（如无头测试替身）安全跳过 */
export function drawRoundRect(
  node: Node,
  width: number,
  height: number,
  radius: number,
  fillColor: Color,
  anchor?: { x: number; y: number }
): void {
  const graphics: any = node.addComponent(Graphics);
  if (!graphics || typeof graphics.roundRect !== 'function' || typeof graphics.fill !== 'function') return;
  graphics.fillColor = fillColor;
  const ax = anchor ? anchor.x : 0.5;
  const ay = anchor ? anchor.y : 0.5;
  graphics.roundRect(-width * ax, -height * ay, width, height, radius);
  graphics.fill();
}

export function createLabel(
  name: string,
  parent: Node,
  text: string,
  width: number,
  height: number,
  fontSize: number,
  lineHeight: number,
  color: Color
): Label {
  const node = createUiNode(name, parent, width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = lineHeight;
  label.color = color;
  // 居中显示（Cocos HorizontalAlign/VerticalAlign 枚举值：CENTER = 1）
  (label as any).horizontalAlign = 1;
  (label as any).verticalAlign = 1;
  return label;
}

export function createButton(
  name: string,
  parent: Node,
  text: string,
  width: number,
  height: number,
  fillColor: Color,
  textColor: Color,
  fontSize: number,
  onClick: () => void,
  target?: any
): Node {
  const node = createUiNode(name, parent, width, height);
  drawRoundRect(node, width, height, 16, fillColor);
  const label = createLabel('Label', node, text, width - 32, height, fontSize, Math.round(fontSize * 1.25), textColor);
  label.node.setPosition(0, 0, 0);
  node.addComponent(Button);
  node.on(Button.EventType.CLICK, onClick, target);
  return node;
}
