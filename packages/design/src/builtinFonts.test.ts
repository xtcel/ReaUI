import { describe, expect, it } from 'vitest';
import {
  BUILTIN_FONTS,
  BUILTIN_FONT_FAMILIES,
  FONT_PAIRINGS,
  FONT_SUBSTITUTIONS,
  fontPromptCatalog,
  formatFontStackClass,
  parseFontStack,
  suggestFontSubstitution,
} from './builtinFonts';

describe('builtin font catalog', () => {
  it('provides SIL OFL 1.1 metadata for all core latin and CJK fonts', () => {
    expect(BUILTIN_FONTS.length).toBeGreaterThanOrEqual(8);
    for (const font of BUILTIN_FONTS) {
      expect(font.license).toBe('OFL-1.1');
      expect(font.weights.length).toBeGreaterThan(0);
      expect(BUILTIN_FONT_FAMILIES.has(font.family)).toBe(true);
    }
    expect(BUILTIN_FONT_FAMILIES.has('Inter')).toBe(true);
    expect(BUILTIN_FONT_FAMILIES.has('Noto Sans SC')).toBe(true);
    expect(BUILTIN_FONT_FAMILIES.has('Smiley Sans')).toBe(true);
  });

  it('parses and formats single, multi-font stacks and design-system token vars', () => {
    expect(parseFontStack(`"Inter", 'Noto Sans SC'`)).toEqual(['Inter', 'Noto Sans SC']);
    expect(formatFontStackClass('system-ui')).toBe('font-sans');
    expect(formatFontStackClass('Inter, Noto Sans SC')).toBe("font-['Inter','Noto_Sans_SC']");
    expect(formatFontStackClass('var(--rea-ds-typography-family)')).toBe('font-[family-name:var(--rea-ds-typography-family)]');
    expect(formatFontStackClass('Inter;alert(1)')).toBeUndefined();
    expect(formatFontStackClass('var(--evil)')).toBeUndefined();
  });

  it('maps external commercial/platform fonts to built-in substitutes and builds prompt catalog', () => {
    expect(FONT_PAIRINGS.length).toBeGreaterThanOrEqual(6);
    expect(FONT_SUBSTITUTIONS.length).toBeGreaterThanOrEqual(5);
    expect(suggestFontSubstitution('SF Pro Display')?.replacement).toBe('Inter, Noto Sans SC');
    expect(suggestFontSubstitution('Poppins')?.tailwindClass).toBe("font-['Plus_Jakarta_Sans','Noto_Sans_SC']");
    expect(suggestFontSubstitution('Playfair Display')?.tailwindClass).toBe('font-serif');
    expect(suggestFontSubstitution('SF Mono')?.tailwindClass).toBe('font-mono');
    const prompt = fontPromptCatalog();
    expect(prompt).toContain('Inter');
    expect(prompt).toContain('Noto Sans SC');
    expect(prompt).toContain('Smiley Sans');
  });
});
