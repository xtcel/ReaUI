import { describe, expect, it } from 'vitest';
import {
  collectBuiltinFontCss,
  extractFontFamilies,
  extractFontFaceUrls,
  matchesUnicodeRange,
  parseUnicodeRanges,
  rewriteFontFaceSrc,
  textCodePoints,
} from './fonts';

describe('export builtin font slice matching', () => {
  it('parses unicode-range descriptors including singletons, ranges, and wildcards', () => {
    expect(parseUnicodeRanges('U+4E00, U+0020-007E, U+4F??')).toEqual([
      [0x4e00, 0x4e00],
      [0x20, 0x7e],
      [0x4f00, 0x4fff],
    ]);
    const points = textCodePoints('Hi 标题');
    expect(matchesUnicodeRange('U+0020-007E', points)).toBe(true);
    expect(matchesUnicodeRange('U+6807', points)).toBe(true);
    expect(matchesUnicodeRange('U+3040-309F', points)).toBe(false);
    expect(matchesUnicodeRange('', points)).toBe(true);
    expect(matchesUnicodeRange('U+0020-007E', new Set())).toBe(false);
  });

  it('extracts non-generic font families from CSS stacks and rewrites font-face URLs', () => {
    expect(extractFontFamilies(`"Inter", 'Noto Sans SC', -apple-system, sans-serif`)).toEqual([
      'Inter',
      'Noto Sans SC',
    ]);
    const src = 'url("/assets/inter-latin.woff2") format("woff2-variations")';
    expect(extractFontFaceUrls(src)).toEqual(['/assets/inter-latin.woff2']);
    expect(rewriteFontFaceSrc(src, new Map([['/assets/inter-latin.woff2', 'data:font/woff2;base64,AAA']]))).toBe(
      'url("data:font/woff2;base64,AAA") format("woff2-variations")',
    );
  });

  it('collects only matching built-in @font-face slices and skips cross-origin stylesheets', async () => {
    const mockRule = (family: string, range: string, src: string, weight = '100 900', display = 'swap') => ({
      type: 4,
      cssText: `@font-face { font-family: "${family}"; }`,
      style: {
        getPropertyValue: (prop: string) =>
          ({ 'font-family': `"${family}"`, 'unicode-range': range, src, 'font-weight': weight, 'font-style': 'normal', 'font-display': display, 'font-stretch': '75% 125%' }[prop] ?? ''),
      },
    });
    const fakeDoc = {
      baseURI: 'http://127.0.0.1:5173/',
      styleSheets: [
        { get cssRules() { throw new Error('SecurityError'); } },
        {
          href: 'http://127.0.0.1:5173/assets/index.css',
          cssRules: [
            mockRule('Inter', 'U+0020-007E', 'url(/assets/inter-latin.woff2) format("woff2-variations")'),
            mockRule('Inter', 'U+0400-045F', 'url(/assets/inter-cyrillic.woff2) format("woff2-variations")'),
            mockRule('Noto Sans SC', 'U+6807', 'url(/assets/noto-6807.woff2) format("woff2-variations")'),
            mockRule('Noto Sans SC', 'U+9898', 'url("data:font/woff2;base64,INLINE") format("woff2-variations")'),
            mockRule('Noto Sans SC', 'U+9999', 'url(/assets/noto-9999.woff2) format("woff2-variations")'),
          ],
        },
      ],
    } as unknown as Document;

    const fetched: string[] = [];
    const css = await collectBuiltinFontCss(
      fakeDoc,
      [{ fontFamily: '"Inter", "Noto Sans SC", sans-serif', text: 'Hello 标题' }],
      async url => {
        fetched.push(url);
        return `data:font/woff2;base64,${Buffer.from(url).toString('base64')}`;
      },
    );

    expect(fetched).toEqual([
      'http://127.0.0.1:5173/assets/inter-latin.woff2',
      'http://127.0.0.1:5173/assets/noto-6807.woff2',
    ]);
    expect(css).toContain('font-family:"Inter"');
    expect(css).toContain('font-family:"Noto Sans SC"');
    expect(css).toContain('font-display:swap');
    expect(css).toContain('font-stretch:75% 125%');
    expect(css).toContain('data:font/woff2;base64,INLINE');
    expect(css).not.toContain('cyrillic');
    expect(css).not.toContain('9999');
  });
});
