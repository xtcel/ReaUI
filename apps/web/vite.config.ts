import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { localAgentPlugin } from './localAgentPlugin.ts';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** 关于页展示的是随构建发布的配套版本，直接从各自的 package.json 取值，避免硬编码在发版时漂移。 */
function packageVersion(file: string): string {
  const pkg = JSON.parse(readFileSync(path.join(repoRoot, file), 'utf8')) as { version?: unknown };
  if (typeof pkg.version !== 'string' || !pkg.version) throw new Error(`${file} 缺少 version 字段。`);
  return pkg.version;
}

/**
 * 桌面版由 scripts/desktop-build.mjs 把 tag 版本写入 REAUI_VERSION，保证安装包与关于页一致；
 * 网页构建和未打 tag 的本地构建回退 package.json。
 */
const appVersion = process.env.REAUI_VERSION?.trim() || packageVersion('package.json');

const FONT_FAMILY_ALIASES: readonly [RegExp, string][] = [
  [/font-family:\s*['"]?Inter Variable['"]?(?=\s*[;}])/g, "font-family:'Inter'"],
  [/font-family:\s*['"]?Plus Jakarta Sans Variable['"]?(?=\s*[;}])/g, "font-family:'Plus Jakarta Sans'"],
  [/font-family:\s*['"]?Space Grotesk Variable['"]?(?=\s*[;}])/g, "font-family:'Space Grotesk'"],
  [/font-family:\s*['"]?Newsreader Variable['"]?(?=\s*[;}])/g, "font-family:'Newsreader'"],
  [/font-family:\s*['"]?JetBrains Mono Variable['"]?(?=\s*[;}])/g, "font-family:'JetBrains Mono'"],
  [/font-family:\s*['"]?Noto Sans SC Variable['"]?(?=\s*[;}])/g, "font-family:'Noto Sans SC'"],
  [/font-family:\s*['"]?Noto Serif SC Variable['"]?(?=\s*[;}])/g, "font-family:'Noto Serif SC'"],
  [/font-family:\s*['"]?Smiley Sans Oblique['"]?(?=\s*[;}])/g, "font-family:'Smiley Sans'"],
  [/local\(\s*["']?Smiley Sans Oblique["']?\s*\)\s*,\s*/g, ''],
];

function normalizeBuiltinFontsCss(css: string): string {
  let next = css;
  for (const [pattern, replacement] of FONT_FAMILY_ALIASES) next = next.replace(pattern, replacement);
  return next;
}

/** Normalizes bundled open-source `@font-face` family names to match Tailwind & property panel names. */
function builtinFontsCssPlugin(): Plugin {
  return {
    name: 'rea-builtin-fonts-css',
    enforce: 'pre',
    transform(code, id) {
      const normalizedId = id.split('?')[0].replaceAll('\\', '/');
      if (!normalizedId.endsWith('.css')) return null;
      if (!normalizedId.includes('@fontsource-variable/') && !normalizedId.includes('@chinese-fonts/dyh/')) return null;
      const next = normalizeBuiltinFontsCss(code);
      return next === code ? null : { code: next, map: null };
    },
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type === 'asset' && item.fileName.endsWith('.css') && typeof item.source === 'string') {
          const next = normalizeBuiltinFontsCss(item.source);
          if (next !== item.source) item.source = next;
        }
      }
    },
  };
}

export default defineConfig({
  // 部署到子路径（如 GitHub Pages 项目站点）时用 REA_BASE=/<repo>/ 覆盖。
  base: process.env.REA_BASE ?? '/',
  define: {
    __REAUI_EDITOR_VERSION__: JSON.stringify(appVersion),
    __REAUI_CLI_VERSION__: JSON.stringify(packageVersion('packages/reaui-cli/package.json')),
  },
  plugins: [builtinFontsCssPlugin(), react(), tailwindcss(), localAgentPlugin()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
