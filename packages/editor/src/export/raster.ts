import { fontAssetsIn, fontFaceCss } from '@rea/design';
import { collectBuiltinFontCss } from './fonts';
import type { FontUsage } from './fonts';

/**
 * 位图导出：把画布上真实渲染的节点克隆一份，内联计算样式后交给浏览器栅格化。
 * 与画布共用同一份 DOM 与样式，因此阴影、渐变、旋转、圆角都不需要在这里重新解释。
 */

// inset 系列会把「用了哪个边」解析成具体数值，内联后与显式 left/top 叠加，
// 克隆出来的节点会被推出可见区域（整张导出图变空白）。定位始终由 left/top 决定。
const SKIPPED_PROPERTIES = new Set([
  'cursor', 'pointer-events', 'user-select', '-webkit-user-drag', 'will-change',
  'inset', 'inset-block', 'inset-block-start', 'inset-block-end', 'inset-inline', 'inset-inline-start', 'inset-inline-end',
]);
const MAX_CANVAS = 12000;

export interface RasterOptions {
  /** 导出盒子的设计尺寸。 */
  width: number;
  height: number;
  /** 根节点相对于导出盒子左上角的位置（旋转图层需要居中留白）。 */
  inset: { x: number; y: number };
  scale: number;
  format: 'png' | 'jpg' | 'webp';
  assetUrls?: Readonly<Record<string, string>>;
}

const MIME: Record<RasterOptions['format'], string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const FONT_WAIT_MS = 3000;

/**
 * 预热与导出图相同的 @font-face：先把内联字体的数据 URL 在宿主文档里加载解码，
 * 再生成离屏 SVG。否则部分环境下离屏文档的字体尚未解码完成就完成 drawImage，
 * 文字会在 font-display 的 block 期被绘成透明，导出的 PNG/JPG/WEBP 丢失文字。
 * 字体加载失败或超时不阻塞导出，@font-face 已声明 swap 兜底显示文字。
 */
async function warmFonts(doc: Document, css: string, usages: readonly FontUsage[]): Promise<() => void> {
  const fonts = doc.fonts;
  const host = doc.head ?? doc.documentElement;
  if (!css || !fonts?.load || !host) return () => {};
  const style = doc.createElement('style');
  style.setAttribute('data-reaui-export-fonts', '');
  style.textContent = css;
  host.append(style);
  const seen = new Set<string>();
  const tasks: Promise<unknown>[] = [];
  for (const usage of usages) {
    const spec = `${usage.fontStyle || 'normal'} ${usage.fontWeight || '400'} 16px ${usage.fontFamily}`;
    if (seen.has(spec)) continue;
    seen.add(spec);
    try {
      tasks.push(Promise.resolve(fonts.load(spec, usage.text)).catch(() => {}));
    } catch { /* 非常规字体栈不作为导出失败。 */ }
  }
  const timeout = () => new Promise(resolve => setTimeout(resolve, FONT_WAIT_MS));
  await Promise.race([Promise.allSettled(tasks), timeout()]);
  await Promise.race([fonts.ready.catch(() => {}), timeout()]);
  return () => style.remove();
}


export async function dataUrlOf(url: string): Promise<string> {
  if (!url || url.startsWith('data:')) return url;
  const blob = await (await fetch(url)).blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('资源无法读取。'));
    reader.readAsDataURL(blob);
  });
}

/** 计算样式逐条内联；子节点按顺序对应，不需要知道任何 Tailwind 类名。 */
function inlineComputedStyle(source: Element, target: Element) {
  const computed = getComputedStyle(source), style = (target as HTMLElement).style;
  let text = '';
  for (const property of computed) {
    if (SKIPPED_PROPERTIES.has(property)) continue;
    text += `${property}:${computed.getPropertyValue(property)};`;
  }
  style.cssText = text;
  const sourceChildren = [...source.children], targetChildren = [...target.children];
  for (let index = 0; index < sourceChildren.length; index++) {
    if (targetChildren[index]) inlineComputedStyle(sourceChildren[index], targetChildren[index]);
  }
}

const URL_PATTERN = /url\((["']?)((?:blob:|https?:)[^"')]+)\1\)/g;

/** 外部资源必须变成 data URL，否则序列化后的图片加载不到。 */
async function inlineAssets(target: Element) {
  const elements: Element[] = [target, ...target.querySelectorAll('*')];
  for (const element of elements) {
    if (element instanceof HTMLImageElement && element.src) element.src = await dataUrlOf(element.src);
    if (element instanceof SVGImageElement && element.getAttribute('href'))
      element.setAttribute('href', await dataUrlOf(element.getAttribute('href')!));
    const style = (element as HTMLElement).style;
    if (!style?.cssText.includes('url(')) continue;
    for (const property of ['background-image', 'mask-image', 'border-image-source', 'list-style-image'] as const) {
      const value = style.getPropertyValue(property);
      if (!value?.includes('url(')) continue;
      const matches = [...value.matchAll(URL_PATTERN)];
      let next = value;
      for (const match of matches) next = next.replace(match[0], `url("${await dataUrlOf(match[2])}")`);
      style.setProperty(property, next);
    }
  }
}

export async function rasterize(element: Element, options: RasterOptions): Promise<Blob> {
  const { width, height, scale, format, inset } = options;
  if (!(width > 0 && height > 0)) throw new Error('请选择可导出的图层。');
  if (Math.max(width, height) * scale > MAX_CANVAS) throw new Error('导出尺寸过大，请降低倍率。');
  const clone = element.cloneNode(true) as HTMLElement;
  inlineComputedStyle(element, clone);
  clone.removeAttribute('data-design-selected');
  clone.removeAttribute('data-design-locked');
  clone.style.setProperty('position', 'absolute');
  clone.style.setProperty('left', `${inset.x}px`);
  clone.style.setProperty('top', `${inset.y}px`);
  clone.style.setProperty('margin', '0');
  await inlineAssets(clone);
  const stage = document.createElement('div');
  stage.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  stage.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;`;
  const fonts = new Map<string, string>();
  const usages: FontUsage[] = [];
  for (const node of [clone, ...clone.querySelectorAll<HTMLElement>('*')]) {
    const family = node.style?.fontFamily ?? '';
    for (const font of fontAssetsIn(family)) {
      const url = options.assetUrls?.[font.path];
      if (url && !fonts.has(font.family)) fonts.set(font.family, fontFaceCss(font, await dataUrlOf(url)));
    }
    if (family && (node.getAttribute('data-design-kind') === 'Text' || node.children.length === 0)) {
      const text = node.textContent ?? '';
      if (text.trim()) usages.push({ fontFamily: family, text, fontWeight: node.style?.fontWeight, fontStyle: node.style?.fontStyle });
    }
  }
  const builtinCss = await collectBuiltinFontCss(element.ownerDocument, usages, dataUrlOf);
  const allFontCss = [...fonts.values(), ...(builtinCss ? [builtinCss] : [])].join('\n');
  if (allFontCss) {
    const style = document.createElement('style');
    style.textContent = allFontCss;
    stage.append(style);
  }
  stage.append(clone);
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width}" height="${height}">${new XMLSerializer().serializeToString(stage)}</foreignObject></svg>`;
  // 必须用 data URL：blob URL 承载的 foreignObject 会让 canvas 变成「受污染」状态，
  // 之后 toBlob 直接抛 SecurityError。
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  const releaseFonts = await warmFonts(element.ownerDocument, allFontCss, usages);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('图层渲染失败，无法导出。'));
      image.src = url;
    });
    // onload 只保证资源加载完成，不代表离屏文档已完成解码与文字排版；显式等待解码完成再绘制。
    try { await image.decode(); } catch { /* 解码不可用时沿用已加载图像绘制。 */ }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('当前环境不支持图片导出。');
    if (format === 'jpg') { context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); }
    context.scale(scale, scale);
    context.drawImage(image, 0, 0, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      result => result ? resolve(result) : reject(new Error('图片编码失败。')),
      MIME[format],
      .92,
    ));
    // 浏览器不支持所选编码时会静默回退成 PNG；宁可按失败处理，也不生成扩展名与内容不符的文件。
    if (blob.type !== MIME[format]) throw new Error(`当前环境不支持 ${format.toUpperCase()} 导出，请改用 PNG。`);
    return blob;
  } finally { releaseFonts(); /* data URL 无需释放。 */ }
}
