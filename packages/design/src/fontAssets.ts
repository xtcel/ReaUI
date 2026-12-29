export const FONT_MIME = {
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
} as const;
export type FontExtension = keyof typeof FONT_MIME;

const familyPattern = 'rea-font-[a-f0-9]{16}-(woff2?|ttf|otf)-((?:[a-f0-9]{2}){1,128})';
const familyMatch = new RegExp(`^${familyPattern}$`);

export interface FontAsset { family: string; label: string; path: string }

export function fontAssetFromFamily(family: string): FontAsset | undefined {
  const match = familyMatch.exec(family);
  if (!match) return;
  const label = new TextDecoder().decode(Uint8Array.from(match[2].match(/../g)!, hex => parseInt(hex, 16)));
  return { family, label, path: `assets/fonts/${family}.${match[1]}` };
}

export function fontAssetFromPath(path: string): FontAsset | undefined {
  const family = /^assets\/fonts\/([^/.]+)\.[a-z0-9]+$/.exec(path)?.[1];
  const font = family && fontAssetFromFamily(family);
  return font && font.path === path ? font : undefined;
}

export function fontAssetsIn(value: string): FontAsset[] {
  return [...value.matchAll(new RegExp(`\\b${familyPattern}\\b`, 'g'))].map(match => fontAssetFromFamily(match[0])!);
}

export function fontFaceCss(font: FontAsset, url: string): string {
  // 自定义字体同样显式声明 swap：内联进导出位图时即使字体尚未解码完成，也先回退显示文字而不是空白。
  return `@font-face{font-family:${font.family};font-display:swap;src:url(${JSON.stringify(url)})}`;
}
