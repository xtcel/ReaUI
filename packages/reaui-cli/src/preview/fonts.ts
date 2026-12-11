import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BUILTIN_FONT_FAMILIES, parseFontStack } from '@rea/design/fonts';
import type { DocumentSession } from '@rea/document';

const require = createRequire(import.meta.url);

interface FontSourceSpec {
  family: string;
  pkgCss: string[];
  aliases: [RegExp, string][];
}

const FONT_SPECS: Record<string, FontSourceSpec> = {
  Inter: {
    family: 'Inter',
    pkgCss: ['@fontsource-variable/inter/wght.css', '@fontsource-variable/inter/wght-italic.css'],
    aliases: [[/font-family:\s*['"]?Inter Variable['"]?(?=\s*[;}])/g, "font-family:'Inter'"]],
  },
  'Plus Jakarta Sans': {
    family: 'Plus Jakarta Sans',
    pkgCss: ['@fontsource-variable/plus-jakarta-sans/wght.css', '@fontsource-variable/plus-jakarta-sans/wght-italic.css'],
    aliases: [[/font-family:\s*['"]?Plus Jakarta Sans Variable['"]?(?=\s*[;}])/g, "font-family:'Plus Jakarta Sans'"]],
  },
  'Space Grotesk': {
    family: 'Space Grotesk',
    pkgCss: ['@fontsource-variable/space-grotesk/wght.css'],
    aliases: [[/font-family:\s*['"]?Space Grotesk Variable['"]?(?=\s*[;}])/g, "font-family:'Space Grotesk'"]],
  },
  Newsreader: {
    family: 'Newsreader',
    pkgCss: ['@fontsource-variable/newsreader/wght.css', '@fontsource-variable/newsreader/wght-italic.css'],
    aliases: [[/font-family:\s*['"]?Newsreader Variable['"]?(?=\s*[;}])/g, "font-family:'Newsreader'"]],
  },
  'JetBrains Mono': {
    family: 'JetBrains Mono',
    pkgCss: ['@fontsource-variable/jetbrains-mono/wght.css', '@fontsource-variable/jetbrains-mono/wght-italic.css'],
    aliases: [[/font-family:\s*['"]?JetBrains Mono Variable['"]?(?=\s*[;}])/g, "font-family:'JetBrains Mono'"]],
  },
  'Noto Sans SC': {
    family: 'Noto Sans SC',
    pkgCss: ['@fontsource-variable/noto-sans-sc/wght.css'],
    aliases: [[/font-family:\s*['"]?Noto Sans SC Variable['"]?(?=\s*[;}])/g, "font-family:'Noto Sans SC'"]],
  },
  'Noto Serif SC': {
    family: 'Noto Serif SC',
    pkgCss: ['@fontsource-variable/noto-serif-sc/wght.css'],
    aliases: [[/font-family:\s*['"]?Noto Serif SC Variable['"]?(?=\s*[;}])/g, "font-family:'Noto Serif SC'"]],
  },
  'Smiley Sans': {
    family: 'Smiley Sans',
    pkgCss: ['@chinese-fonts/dyh/dist/SmileySans-Oblique/result.css'],
    aliases: [
      [/font-family:\s*['"]?Smiley Sans Oblique['"]?(?=\s*[;}])/g, "font-family:'Smiley Sans'"],
      [/local\(\s*["']?Smiley Sans Oblique["']?\s*\)\s*,\s*/g, ''],
    ],
  },
};

function parseUnicodeRanges(rangeHeader: string): [number, number][] {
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

function matchesUnicodeRange(rangeHeader: string | undefined, codePoints: ReadonlySet<number>): boolean {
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

function resolveCssFile(specifier: string): string | null {
  try {
    return require.resolve(specifier);
  } catch {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const candidates = [
      path.resolve(here, '../../../../apps/web/node_modules', specifier),
      path.resolve(here, '../../../apps/web/node_modules', specifier),
      path.resolve(process.cwd(), 'apps/web/node_modules', specifier),
      path.resolve(process.cwd(), 'node_modules', specifier),
    ];
    return candidates.find(p => existsSync(p)) ?? null;
  }
}

export function collectUsedBuiltinFamilies(session: DocumentSession, compiledCss: string): {
  families: Set<string>;
  codePoints: Set<number>;
} {
  const families = new Set<string>(['Inter', 'Noto Sans SC']);
  const codePoints = new Set<number>();

  if (session.system?.tokens.typography.family) {
    for (const f of parseFontStack(session.system.tokens.typography.family)) {
      if (BUILTIN_FONT_FAMILIES.has(f)) families.add(f);
    }
  }
  if (/font-serif/.test(compiledCss)) {
    families.add('Newsreader');
    families.add('Noto Serif SC');
  }
  if (/font-mono/.test(compiledCss)) {
    families.add('JetBrains Mono');
  }
  for (const match of compiledCss.matchAll(/font-family\s*:\s*([^;}{]+)/gi)) {
    for (const f of parseFontStack(match[1])) {
      if (BUILTIN_FONT_FAMILIES.has(f)) families.add(f);
    }
  }
  for (const parsed of session.pages.values()) {
    for (const node of parsed.page.nodes.values()) {
      const children = node.element.props.children;
      if (typeof children === 'string') {
        for (const ch of children) {
          const cp = ch.codePointAt(0);
          if (cp !== undefined) codePoints.add(cp);
        }
      }
      const cls = node.element.props.className ?? '';
      for (const fam of BUILTIN_FONT_FAMILIES) {
        if (cls.includes(fam) || cls.includes(fam.replaceAll(' ', '_'))) families.add(fam);
      }
    }
  }
  return { families, codePoints };
}

/**
 * Resolve matching `@font-face` blocks from installed built-in open-source fonts, sliced by
 * the document's actual Unicode code points so output stays compact and offline-safe.
 */
export async function resolveBuiltinFontsCss(
  session: DocumentSession,
  compiledCss: string,
  mode: 'data' | 'file' = 'data',
): Promise<string> {
  const { families, codePoints } = collectUsedBuiltinFamilies(session, compiledCss);
  if (!codePoints.size) return '';

  const blocks: string[] = [];
  for (const family of families) {
    const spec = FONT_SPECS[family];
    if (!spec) continue;
    for (const cssSpec of spec.pkgCss) {
      const cssPath = resolveCssFile(cssSpec);
      if (!cssPath) continue;
      let rawCss: string;
      try {
        rawCss = await readFile(cssPath, 'utf8');
      } catch {
        continue;
      }
      for (const [pattern, replacement] of spec.aliases) {
        rawCss = rawCss.replace(pattern, replacement);
      }
      const cssDir = path.dirname(cssPath);
      for (const match of rawCss.matchAll(/@font-face\s*\{[\s\S]*?\}/gi)) {
        const block = match[0];
        const rangeMatch = block.match(/unicode-range\s*:\s*([^;]+);/i);
        if (!matchesUnicodeRange(rangeMatch?.[1], codePoints)) continue;

        let rewritten = block;
        const urls = [...block.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+))\s*\)/gi)];
        let resolvedAny = false;
        for (const u of urls) {
          const rawUrl = (u[1] ?? u[2] ?? u[3] ?? '').trim();
          if (!rawUrl || rawUrl.startsWith('data:')) continue;
          const absFont = path.resolve(cssDir, rawUrl.split('?')[0].split('#')[0]);
          if (!existsSync(absFont)) continue;
          try {
            if (mode === 'file') {
              rewritten = rewritten.replace(u[0], `url("${pathToFileURL(absFont).href}")`);
            } else {
              const data = await readFile(absFont);
              const mime = absFont.endsWith('.woff2') ? 'font/woff2' : absFont.endsWith('.woff') ? 'font/woff' : 'application/octet-stream';
              rewritten = rewritten.replace(u[0], `url("data:${mime};base64,${data.toString('base64')}")`);
            }
            resolvedAny = true;
          } catch {
            // Skip unreadable slice rather than breaking preview generation
          }
        }
        if (resolvedAny) blocks.push(rewritten);
      }
    }
  }
  return blocks.join('\n');
}
