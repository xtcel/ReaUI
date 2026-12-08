import { parseCssColor } from './color';
import type { Rgba } from './color';
import { formatCssFontStack, parseFontStack } from '@rea/design/fonts';
import { BLEND_MODES, imagePaintPath, parseGradient, readProperty } from '@rea/tailwind';
import type { Gradient } from '@rea/tailwind';
import { svgGradient, svgImagePattern } from '@rea/renderer-dom';
import type { PaintBox } from '@rea/renderer-dom';
import { dataUrlOf } from './raster';

/**
 * SVG 导出：按设计原语重建真矢量，而不是把 DOM 包进 foreignObject。
 * 几何与颜色都取自画布上真实渲染的计算样式，因此和画布一致；
 * 投影、滤镜这类无法用 SVG 形状表达的装饰会省略（导出后由界面提示）。
 */

export interface ExportSnapshot {
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  opacity: number;
  overflow: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  fontStyle: string;
  lineHeight: number;
  letterSpacing: number;
  objectFit: string;
  blendMode?: string;
}

export interface ExportNode {
  kind: string;
  /** 绝对设计坐标。 */
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: { x: number; y: number };
  radius: [number, number, number, number];
  style: ExportSnapshot;
  /** 矢量图层的填充 / 描边来自 `fill`、`stroke` 计算样式，而不是背景与边框。 */
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  fillRule?: 'nonzero' | 'evenodd';
  text?: { lines: { text: string; x: number; y: number }[] };
  image?: string;
  backgroundPaint?: Gradient | { kind: 'image'; url: string; fit: string | undefined };
  path?: { d: string; viewBox: number[] };
  children: ExportNode[];
}

export interface SvgDocumentOptions { width: number; height: number; background?: string; fontCss?: string }

const round = (value: number) => Math.round(value * 100) / 100;
const escapeXml = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const paint = (color: Rgba | undefined, attribute: 'fill' | 'stroke', opacityAttribute: string): string => {
  if (!color) return ` ${attribute}="none"`;
  return ` ${attribute}="${color.hex}"${color.alpha < 1 ? ` ${opacityAttribute}="${round(color.alpha)}"` : ''}`;
};

const transformOf = (node: ExportNode): string => {
  const cx = node.x + node.width / 2, cy = node.y + node.height / 2;
  const rotated = Math.abs(node.rotation) > 0.01;
  const scaled = Math.abs(node.scale.x - 1) > 0.01 || Math.abs(node.scale.y - 1) > 0.01;
  if (!rotated && !scaled) return '';
  const steps = [`translate(${round(cx)} ${round(cy)})`];
  if (rotated) steps.push(`rotate(${round(node.rotation)})`);
  if (scaled) steps.push(`scale(${round(node.scale.x)} ${round(node.scale.y)})`);
  steps.push(`translate(${round(-cx)} ${round(-cy)})`);
  return ` transform="${steps.join(' ')}"`;
};

function roundedRectPath(x: number, y: number, width: number, height: number, radii: readonly number[]): string {
  const [tl, tr, br, bl] = radii.map(value => Math.max(0, Math.min(value, Math.min(width, height) / 2)));
  const k = 0.5522847498307936;
  return [
    `M ${round(x + tl)} ${round(y)}`,
    `L ${round(x + width - tr)} ${round(y)}`,
    tr ? `C ${round(x + width - tr + tr * k)} ${round(y)} ${round(x + width)} ${round(y + tr - tr * k)} ${round(x + width)} ${round(y + tr)}` : '',
    `L ${round(x + width)} ${round(y + height - br)}`,
    br ? `C ${round(x + width)} ${round(y + height - br + br * k)} ${round(x + width - br + br * k)} ${round(y + height)} ${round(x + width - br)} ${round(y + height)}` : '',
    `L ${round(x + bl)} ${round(y + height)}`,
    bl ? `C ${round(x + bl - bl * k)} ${round(y + height)} ${round(x)} ${round(y + height - bl + bl * k)} ${round(x)} ${round(y + height - bl)}` : '',
    `L ${round(x)} ${round(y + tl)}`,
    tl ? `C ${round(x)} ${round(y + tl - tl * k)} ${round(x + tl - tl * k)} ${round(y)} ${round(x + tl)} ${round(y)}` : '',
    'Z',
  ].filter(Boolean).join(' ');
}

const containerKinds = new Set(['Page', 'Frame', 'Group', 'Instance', 'Slot', 'SlotContent']);
const attributes = (values: Record<string, string | number | undefined>) =>
  Object.entries(values).flatMap(([key, value]) => value === undefined ? [] : [` ${key}="${escapeXml(String(value))}"`]).join('');

function compositeAttributes(node: ExportNode): string {
  const { opacity, blendMode } = node.style;
  return `${opacity < 1 ? ` opacity="${round(opacity)}"` : ''}${blendMode && blendMode !== 'normal' ? ` style="mix-blend-mode:${escapeXml(blendMode)}"` : ''}`;
}

/** 纯序列化：给定解析好的节点树，产出稳定的 SVG 文本。 */
export function serializeSvg(root: ExportNode, options: SvgDocumentOptions): string {
  const defs: string[] = [];
  let clipId = 0;
  function background(node: ExportNode, solid: string | undefined, box: PaintBox = node): string {
    const brush = node.backgroundPaint;
    if (!brush || node.width <= 0 || node.height <= 0) return paint(parseCssColor(solid), 'fill', 'fill-opacity');
    const id = `fill-${defs.length}`;
    if (brush.kind === 'image') {
      const pattern = svgImagePattern(box, node, brush.fit);
      defs.push(`<pattern id="${id}"${attributes(pattern.pattern)}><image${attributes(pattern.image)} href="${escapeXml(brush.url)}"/></pattern>`);
    } else {
      const { tag, attrs } = svgGradient(brush, box, node);
      const stops = brush.stops.map(stop => `<stop offset="${stop.position}%" stop-color="${stop.hex}" stop-opacity="${stop.opacity / 100}"/>`).join('');
      defs.push(`<${tag} id="${id}"${attributes(attrs)}>${stops}</${tag}>`);
    }
    return ` fill="url(#${id})"`;
  }
  const emit = (node: ExportNode): string => {
    const transform = transformOf(node), composite = compositeAttributes(node);
    if (node.kind === 'Text') {
      if (!node.text?.lines.length) return '';
      const { style } = node;
      const anchor = 'start';
      const body = node.text.lines.map(line => `<text x="${round(line.x)}" y="${round(line.y)}" xml:space="preserve">${escapeXml(line.text)}</text>`).join('');
      return `<g${transform}${composite}><g font-family="${escapeXml(style.fontFamily)}" font-size="${round(style.fontSize)}" font-weight="${escapeXml(style.fontWeight)}" font-style="${escapeXml(style.fontStyle)}"${style.letterSpacing ? ` letter-spacing="${round(style.letterSpacing)}"` : ''}${paint(parseCssColor(node.fill ?? style.color), 'fill', 'fill-opacity')} text-anchor="${anchor}">${body}</g></g>`;
    }
    if (node.kind === 'Image') {
      if (!node.image) return '';
      return `<image${transform}${composite} x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}" preserveAspectRatio="${node.style.objectFit === 'cover' ? 'xMidYMid slice' : ['fill', 'none'].includes(node.style.objectFit) ? 'none' : 'xMidYMid meet'}" href="${escapeXml(node.image)}"/>`;
    }
    if (node.path) {
      const [vx, vy, vw, vh] = node.path.viewBox;
      const sx = node.width / (vw || 1), sy = node.height / (vh || 1);
      const fill = background(node, node.fill, { x: vx, y: vy, width: vw, height: vh });
      const strokeWidth = node.strokeWidth ?? 0;
      return `<g${transform}${composite}><path d="${escapeXml(node.path.d)}" fill-rule="${node.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'}" transform="translate(${round(node.x)} ${round(node.y)}) scale(${round(sx)} ${round(sy)}) translate(${round(-vx)} ${round(-vy)})"${fill}${paint(parseCssColor(node.stroke), 'stroke', 'stroke-opacity')}${strokeWidth ? ` stroke-width="${round(strokeWidth)}" vector-effect="non-scaling-stroke"` : ''}/></g>`;
    }
    if (node.kind === 'Rect' || node.kind === 'Ellipse') {
      const fill = background(node, node.style.backgroundColor);
      // 没有边框时不要沿用浏览器默认边框色，否则会画出一圈并不存在的描边。
      const stroke = node.style.borderWidth > 0 ? parseCssColor(node.style.borderColor) : undefined;
      const half = stroke ? node.style.borderWidth / 2 : 0;
      const strokeAttributes = `${paint(stroke, 'stroke', 'stroke-opacity')}${half ? ` stroke-width="${round(node.style.borderWidth)}"` : ''}`;
      if (node.kind === 'Ellipse') {
        return `<ellipse${transform}${composite} cx="${round(node.x + node.width / 2)}" cy="${round(node.y + node.height / 2)}" rx="${round(Math.max(0, node.width / 2 - half))}" ry="${round(Math.max(0, node.height / 2 - half))}"${fill}${strokeAttributes}/>`;
      }
      const uniform = node.radius.every(value => Math.abs(value - node.radius[0]) < 0.01);
      const inset = half;
      const x = node.x + inset, y = node.y + inset, width = Math.max(0, node.width - inset * 2), height = Math.max(0, node.height - inset * 2);
      if (uniform) return `<rect${transform}${composite} x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}"${node.radius[0] ? ` rx="${round(Math.max(0, node.radius[0] - inset))}"` : ''}${fill}${strokeAttributes}/>`;
      return `<path${transform}${composite} d="${roundedRectPath(x, y, width, height, node.radius.map(value => Math.max(0, value - inset)))}"${fill}${strokeAttributes}/>`;
    }
    if (containerKinds.has(node.kind)) {
      const children = node.children.map(emit).filter(Boolean).join('');
      const fill = background(node, node.style.backgroundColor);
      const surface = fill === ' fill="none"' ? '' : `<path d="${roundedRectPath(node.x, node.y, node.width, node.height, node.radius)}"${fill}/>`;
      if (!children && !surface) return '';
      const clips = node.style.overflow === 'hidden' || node.style.overflow === 'clip';
      if (!clips) return `<g${transform}${composite}>${surface}${children}</g>`;
      const id = `clip-${clipId++}`;
      defs.push(`<clipPath id="${id}"><rect x="${round(node.x)}" y="${round(node.y)}" width="${round(node.width)}" height="${round(node.height)}"${node.radius[0] ? ` rx="${round(node.radius[0])}"` : ''}/></clipPath>`);
      return `<g${transform}${composite}>${surface}<g clip-path="url(#${id})">${children}</g></g>`;
    }
    // 未知节点仍把子层导出去，避免整块内容凭空消失。
    return node.children.map(emit).filter(Boolean).join('');
  };
  const body = emit(root);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${round(options.width)}" height="${round(options.height)}" viewBox="0 0 ${round(options.width)} ${round(options.height)}">`,
    defs.length ? `<defs>${defs.join('')}</defs>` : '',
    options.fontCss ? `<style>${escapeXml(options.fontCss)}</style>` : '',
    options.background ? `<rect width="100%" height="100%" fill="${options.background}"/>` : '',
    body,
    '</svg>',
  ].filter(Boolean).join('');
}

export interface CollectOptions {
  /** 设计像素 / 客户端像素，用于换算旋转祖先带来的缩放。 */
  probe: number;
  /** 导出根节点在客户端坐标系里的左上角。 */
  origin: { x: number; y: number };
  assetUrls?: Readonly<Record<string, string>>;
}

const rectOf = (element: Element, options: CollectOptions) => {
  const bounds = element.getBoundingClientRect(), computed = getComputedStyle(element);
  const width = parseFloat(computed.width) || bounds.width / options.probe;
  const height = parseFloat(computed.height) || bounds.height / options.probe;
  const centerX = (bounds.x + bounds.width / 2 - options.origin.x) / options.probe;
  const centerY = (bounds.y + bounds.height / 2 - options.origin.y) / options.probe;
  return { x: centerX - width / 2, y: centerY - height / 2, width, height };
};

const matrixOf = (transform: string) => {
  if (!transform || transform === 'none') return { rotation: 0, scale: { x: 1, y: 1 } };
  try {
    const matrix = new DOMMatrixReadOnly(transform);
    return { rotation: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI, scale: { x: Math.hypot(matrix.a, matrix.b), y: Math.hypot(matrix.c, matrix.d) } };
  } catch { return { rotation: 0, scale: { x: 1, y: 1 } }; }
};

const snapshotOf = (computed: CSSStyleDeclaration): ExportSnapshot => ({
  color: computed.color,
  backgroundColor: computed.backgroundColor,
  borderColor: computed.borderTopColor,
  borderWidth: parseFloat(computed.borderTopWidth) || 0,
  opacity: computed.opacity ? Number(computed.opacity) : 1,
  overflow: computed.overflow,
  fontFamily: parseFontStack(computed.fontFamily || 'system-ui').join(', ') || 'system-ui',
  fontSize: parseFloat(computed.fontSize) || 16,
  fontWeight: computed.fontWeight || '400',
  fontStyle: computed.fontStyle || 'normal',
  lineHeight: parseFloat(computed.lineHeight) || (parseFloat(computed.fontSize) || 16) * 1.5,
  letterSpacing: computed.letterSpacing === 'normal' ? 0 : parseFloat(computed.letterSpacing) || 0,
  objectFit: computed.objectFit,
  blendMode: BLEND_MODES.find(mode => mode === computed.mixBlendMode),
});

let measureContext: CanvasRenderingContext2D | null = null;
const fontMetrics = (style: ExportSnapshot) => {
  measureContext ??= document.createElement('canvas').getContext('2d');
  const fallback = { ascent: style.fontSize * .8, descent: style.fontSize * .2 };
  if (!measureContext) return fallback;
  measureContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize}px ${formatCssFontStack(style.fontFamily)}`;
  const metrics = measureContext.measureText('中Hjg');
  return {
    ascent: metrics.fontBoundingBoxAscent ?? fallback.ascent,
    descent: metrics.fontBoundingBoxDescent ?? fallback.descent,
  };
};

/** 按行取出文字内容：Range 给出行盒，行盒决定基线，避免整段文字变成一行。 */
function textLines(element: Element, options: CollectOptions, style: ExportSnapshot) {
  const metrics = fontMetrics(style);
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const rows: { text: string; left: number; top: number; bottom: number }[] = [];
  const range = document.createRange();
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const content = node.textContent ?? '';
    if (!content.trim()) continue;
    let current: { text: string; left: number; top: number; bottom: number } | null = null;
    for (let index = 0; index < content.length; index++) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const box = range.getBoundingClientRect();
      if (!box.height) { current ??= { text: '', left: box.left, top: box.top, bottom: box.bottom }; current.text += content[index]; continue; }
      if (!current || Math.abs(box.top - current.top) > style.lineHeight * .6) {
        if (current) rows.push(current);
        current = { text: '', left: box.left, top: box.top, bottom: box.bottom };
      }
      current.text += content[index];
      current.left = Math.min(current.left, box.left);
      current.bottom = Math.max(current.bottom, box.bottom);
    }
    if (current) rows.push(current);
  }
  return rows.map(row => ({
    text: row.text.trimEnd(),
    x: (row.left - options.origin.x) / options.probe,
    y: (row.top - options.origin.y) / options.probe + (style.lineHeight - (metrics.ascent + metrics.descent)) / 2 + metrics.ascent,
  }));
}

/** 递归读取画布上真实渲染的节点，得到可序列化的快照树。 */
export async function collectExportTree(target: Element, options: CollectOptions): Promise<ExportNode> {
  const build = async (element: Element): Promise<ExportNode> => {
    const computed = getComputedStyle(element);
    const rect = rectOf(element, options);
    const style = snapshotOf(computed);
    const { rotation, scale } = matrixOf(computed.transform);
    const radius = [computed.borderTopLeftRadius, computed.borderTopRightRadius, computed.borderBottomRightRadius, computed.borderBottomLeftRadius]
      .map(value => parseFloat(value) || 0) as [number, number, number, number];
    const kind = element.getAttribute('data-design-kind') ?? '';
    const node: ExportNode = { kind, ...rect, rotation, scale, radius, style, children: [] };
    const className = element.getAttribute('class') ?? '';
    const brush = readProperty(className, 'background-image');
    if (typeof brush === 'string' && (computed.backgroundImage !== 'none' || kind === 'Polygon' || kind === 'Star')) {
      const path = imagePaintPath(brush);
      const url = path && options.assetUrls?.[path];
      const size = readProperty(className, 'background-size');
      if (url) node.backgroundPaint = { kind: 'image', url: await dataUrlOf(url), fit: typeof size === 'string' ? size : undefined };
      else node.backgroundPaint = parseGradient(brush);
    }
    if (kind === 'Text') node.text = { lines: textLines(element, options, style) };
    if (kind === 'Image' && element instanceof HTMLImageElement && element.src) node.image = await dataUrlOf(element.src);
    if (['Vector', 'Line', 'Polygon', 'Star'].includes(kind) && element instanceof SVGSVGElement) {
      const path = element.querySelector(':scope > path');
      const viewBox = (element.getAttribute('viewBox') ?? '0 0 100 100').split(/[\s,]+/).map(Number);
      if (path?.getAttribute('d')) node.path = { d: path.getAttribute('d')!, viewBox: viewBox.length === 4 ? viewBox : [0, 0, 100, 100] };
      node.fill = computed.fill;
      node.fillRule = computed.fillRule === 'evenodd' ? 'evenodd' : 'nonzero';
      if (computed.stroke && computed.stroke !== 'none') {
        node.stroke = computed.stroke;
        node.strokeWidth = parseFloat(computed.strokeWidth) || 0;
      }
    }
    // 容器只收集带设计标识的子节点，跳过渲染器插入的辅助元素。
    const children = [...element.children].filter(child => child.hasAttribute('data-design-kind'));
    for (const child of children) node.children.push(await build(child));
    return node;
  };
  return build(target);
}
