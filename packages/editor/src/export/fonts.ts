import { BUILTIN_FONT_FAMILIES, parseFontStack } from '@rea/design/fonts';

export interface FontUsage {
  fontFamily: string;
  text: string;
  fontWeight?: string;
  fontStyle?: string;
}

const GENERIC_FAMILIES = new Set([
  'sans-serif',
  'serif',
  'monospace',
  'system-ui',
  '-apple-system',
  'blinkmacsystemfont',
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'cursive',
  'fantasy',
  'emoji',
  'math',
  'fangsong',
]);

const URL_MATCH = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+))\s*\)/gi;
const dataUrlCache = new Map<string, Promise<string>>();

/** Extract non-generic font family names from a CSS `font-family` declaration. */
export function extractFontFamilies(fontFamilyCss: string): string[] {
  const result: string[] = [];
  for (const name of parseFontStack(fontFamilyCss)) {
    if (!GENERIC_FAMILIES.has(name.toLowerCase()) && !result.includes(name)) {
      result.push(name);
    }
  }
  return result;
}

/** Collect distinct Unicode code points from a string. */
export function textCodePoints(text: string): Set<number> {
  const points = new Set<number>();
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code !== undefined) points.add(code);
  }
  return points;
}

/** Parse CSS `unicode-range` descriptors (`U+0020-007E`, `U+4E00`, `U+4E??`) into inclusive ranges. */
export function parseUnicodeRanges(rangeHeader: string): [number, number][] {
  const ranges: [number, number][] = [];
  for (const raw of rangeHeader.split(',')) {
    const token = raw.trim().toUpperCase();
    if (!token.startsWith('U+')) continue;
    const body = token.slice(2);
    if (body.includes('-')) {
      const [startHex, endHex] = body.split('-', 2);
      const start = Number.parseInt(startHex, 16);
      const end = Number.parseInt(endHex, 16);
      if (Number.isFinite(start) && Number.isFinite(end) && start <= end) ranges.push([start, end]);
    } else if (body.includes('?')) {
      const start = Number.parseInt(body.replaceAll('?', '0'), 16);
      const end = Number.parseInt(body.replaceAll('?', 'F'), 16);
      if (Number.isFinite(start) && Number.isFinite(end) && start <= end) ranges.push([start, end]);
    } else {
      const point = Number.parseInt(body, 16);
      if (Number.isFinite(point)) ranges.push([point, point]);
    }
  }
  return ranges;
}

/** Check whether at least one code point falls inside the CSS `unicode-range` (or unconditionally if omitted). */
export function matchesUnicodeRange(rangeHeader: string | undefined, codePoints: ReadonlySet<number>): boolean {
  const header = rangeHeader?.trim() ?? '';
  if (!header) return codePoints.size > 0;
  if (!codePoints.size) return false;
  const ranges = parseUnicodeRanges(header);
  if (!ranges.length) return false;
  for (const point of codePoints) {
    for (const [start, end] of ranges) {
      if (point >= start && point <= end) return true;
    }
  }
  return false;
}

export function extractFontFaceUrls(srcValue: string): string[] {
  const urls: string[] = [];
  for (const match of srcValue.matchAll(URL_MATCH)) {
    const url = (match[1] ?? match[2] ?? match[3] ?? '').trim();
    if (url && !urls.includes(url)) urls.push(url);
  }
  return urls;
}

export function rewriteFontFaceSrc(srcValue: string, resolved: ReadonlyMap<string, string>): string {
  return srcValue.replace(URL_MATCH, (whole, doubleQuoted?: string, singleQuoted?: string, bare?: string) => {
    const raw = (doubleQuoted ?? singleQuoted ?? bare ?? '').trim();
    const next = resolved.get(raw);
    return next ? `url(${JSON.stringify(next)})` : whole;
  });
}

function cachedDataUrl(url: string, loadDataUrl: (url: string) => Promise<string>): Promise<string> {
  if (url.startsWith('data:')) return Promise.resolve(url);
  if (url.startsWith('blob:')) return loadDataUrl(url);
  let pending = dataUrlCache.get(url);
  if (!pending) {
    pending = loadDataUrl(url).catch(error => {
      dataUrlCache.delete(url);
      throw error;
    });
    dataUrlCache.set(url, pending);
  }
  return pending;
}

/**
 * Scan host `document.styleSheets` for built-in `@font-face` slices needed by the exported text
 * and inline their WOFF2 payloads as `data:` URIs so isolated `<foreignObject>` / `<svg>` exports render identically.
 */
export async function collectBuiltinFontCss(
  doc: Document | null | undefined,
  usages: Iterable<FontUsage>,
  loadDataUrl: (url: string) => Promise<string>,
): Promise<string> {
  if (!doc?.styleSheets) return '';
  const usedCodePoints = new Map<string, Set<number>>();
  for (const usage of usages) {
    const points = textCodePoints(usage.text);
    if (!points.size) continue;
    for (const family of extractFontFamilies(usage.fontFamily)) {
      if (!BUILTIN_FONT_FAMILIES.has(family)) continue;
      let target = usedCodePoints.get(family);
      if (!target) {
        target = new Set<number>();
        usedCodePoints.set(family, target);
      }
      for (const point of points) target.add(point);
    }
  }
  if (!usedCodePoints.size) return '';

  const rulesCss: string[] = [];
  const seen = new Set<string>();
  const baseUrl = doc.baseURI || (typeof location !== 'undefined' ? location.href : undefined);

  for (const sheet of [...doc.styleSheets]) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    const sheetBase = sheet.href || baseUrl;
    for (const rule of [...rules]) {
      const isFontFace = typeof CSSRule !== 'undefined' ? rule.type === CSSRule.FONT_FACE_RULE : rule.cssText.trimStart().startsWith('@font-face');
      if (!isFontFace) continue;
      const style = (rule as CSSFontFaceRule).style;
      const family = parseFontStack(style.getPropertyValue('font-family'))[0];
      if (!family) continue;
      const points = usedCodePoints.get(family);
      if (!points) continue;
      const unicodeRange = style.getPropertyValue('unicode-range');
      if (!matchesUnicodeRange(unicodeRange, points)) continue;

      const src = style.getPropertyValue('src');
      const rawUrls = extractFontFaceUrls(src);
      if (!rawUrls.length) continue;

      const resolved = new Map<string, string>();
      for (const rawUrl of rawUrls) {
        try {
          const absolute = rawUrl.startsWith('data:') || !sheetBase ? rawUrl : new URL(rawUrl, sheetBase).href;
          resolved.set(rawUrl, await cachedDataUrl(absolute, loadDataUrl));
        } catch {
          // Skip unreachable font slice rather than failing the whole export.
        }
      }
      if (!resolved.size) continue;

      const descriptors = ['font-style', 'font-weight', 'font-stretch', 'size-adjust', 'ascent-override', 'descent-override', 'line-gap-override', 'font-feature-settings', 'font-variation-settings']
        .map(name => [name, style.getPropertyValue(name)] as const)
        .filter(([, value]) => value)
        .map(([name, value]) => `${name}:${value}`);
      const declarations = [
        `font-family:${JSON.stringify(family)}`,
        ...descriptors,
        // 降级标记必须保留（内置字体原样式均为 swap），否则离屏画布的字体在
        // 尚未解码完成时会按 block 期把文字渲染成透明，导出的位图丢失整段文字。
        `font-display:${style.getPropertyValue('font-display') || 'swap'}`,
        `src:${rewriteFontFaceSrc(src, resolved)}`,
        ...(unicodeRange ? [`unicode-range:${unicodeRange}`] : []),
      ];
      const cssRule = `@font-face{${declarations.join(';')}}`;
      if (!seen.has(cssRule)) {
        seen.add(cssRule);
        rulesCss.push(cssRule);
      }
    }
  }
  return rulesCss.join('\n');
}
