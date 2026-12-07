export type BuiltinFontCategory = 'sans' | 'serif' | 'mono' | 'display';
export type FontScript = 'latin' | 'cjk';

export interface BuiltinFont {
  readonly family: string;
  readonly label: string;
  readonly category: BuiltinFontCategory;
  readonly scripts: readonly FontScript[];
  readonly weights: readonly number[];
  readonly license: 'OFL-1.1';
  readonly fallback: string;
  readonly summary: string;
}

export interface FontPairing {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly value: string;
  readonly stack: string;
  readonly tailwindClass: string;
}

export interface FontSubstitution {
  readonly targets: readonly string[];
  readonly replacement: string;
  readonly tailwindClass: string;
  readonly guidance: string;
}

const WEIGHTS_FULL = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
const WEIGHTS_200_800 = [200, 300, 400, 500, 600, 700, 800] as const;
const WEIGHTS_300_700 = [300, 400, 500, 600, 700] as const;
const WEIGHTS_200_900 = [200, 300, 400, 500, 600, 700, 800, 900] as const;

export const DEFAULT_SANS_STACK =
  '"Inter", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif';
export const DEFAULT_SERIF_STACK =
  '"Newsreader", "Noto Serif SC", ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';
export const DEFAULT_MONO_STACK =
  '"JetBrains Mono", "Noto Sans SC", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

export const BUILTIN_FONTS: readonly BuiltinFont[] = [
  {
    family: 'Inter',
    label: 'Inter',
    category: 'sans',
    scripts: ['latin'],
    weights: WEIGHTS_FULL,
    license: 'OFL-1.1',
    fallback: 'Inter, Noto Sans SC',
    summary: '现代 UI 无衬线主力，数字与西文极清晰，适合替代 SF Pro / Segoe UI / Roboto',
  },
  {
    family: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    category: 'sans',
    scripts: ['latin'],
    weights: WEIGHTS_200_800,
    license: 'OFL-1.1',
    fallback: 'Plus Jakarta Sans, Noto Sans SC',
    summary: '现代几何无衬线，圆润友好，适合替代 Circular / Gilroy / Poppins / Avenir',
  },
  {
    family: 'Space Grotesk',
    label: 'Space Grotesk',
    category: 'display',
    scripts: ['latin'],
    weights: WEIGHTS_300_700,
    license: 'OFL-1.1',
    fallback: 'Space Grotesk, Noto Sans SC',
    summary: '硬朗科技感几何标题字体，适合开发者工具、AI 产品与大数字展示',
  },
  {
    family: 'Newsreader',
    label: 'Newsreader',
    category: 'serif',
    scripts: ['latin'],
    weights: WEIGHTS_200_800,
    license: 'OFL-1.1',
    fallback: 'Newsreader, Noto Serif SC',
    summary: '人文编辑衬线字体，适合替代 Playfair Display / New York / Georgia',
  },
  {
    family: 'JetBrains Mono',
    label: 'JetBrains Mono',
    category: 'mono',
    scripts: ['latin'],
    weights: WEIGHTS_FULL,
    license: 'OFL-1.1',
    fallback: 'JetBrains Mono, Noto Sans SC',
    summary: '等宽代码与数据数字字体，适合替代 SF Mono / Fira Code / Consolas',
  },
  {
    family: 'Noto Sans SC',
    label: '思源黑体 (Noto Sans SC)',
    category: 'sans',
    scripts: ['latin', 'cjk'],
    weights: WEIGHTS_FULL,
    license: 'OFL-1.1',
    fallback: 'Inter, Noto Sans SC',
    summary: '全字重简体中文无衬线基石，字库完整，适合替代苹方 / 微软雅黑 / 鸿蒙黑体',
  },
  {
    family: 'Noto Serif SC',
    label: '思源宋体 (Noto Serif SC)',
    category: 'serif',
    scripts: ['latin', 'cjk'],
    weights: WEIGHTS_200_900,
    license: 'OFL-1.1',
    fallback: 'Newsreader, Noto Serif SC',
    summary: '全字重简体中文衬线字体，适合杂志阅读、人文品牌与书卷风格界面',
  },
  {
    family: 'Smiley Sans',
    label: '得意黑 (Smiley Sans)',
    category: 'display',
    scripts: ['latin', 'cjk'],
    weights: [400],
    license: 'OFL-1.1',
    fallback: 'Smiley Sans, Noto Sans SC',
    summary: '紧凑斜体美术黑体，适合营销海报、Banner 主视觉与运营角标',
  },
];

export const BUILTIN_FONT_FAMILIES: ReadonlySet<string> = new Set(
  BUILTIN_FONTS.map(font => font.family),
);

export const FONT_PAIRINGS: readonly FontPairing[] = [
  {
    id: 'modern-ui',
    name: '现代界面 (Inter + 思源黑体)',
    description: '默认 UI 与 SaaS 界面搭配，兼顾西文精度与中文清晰度',
    value: 'Inter, Noto Sans SC',
    stack: DEFAULT_SANS_STACK,
    tailwindClass: "font-['Inter','Noto_Sans_SC']",
  },
  {
    id: 'geometric-brand',
    name: '几何品牌 (Plus Jakarta Sans + 思源黑体)',
    description: '现代消费级 App、AI 官网与轻盈卡片风格',
    value: 'Plus Jakarta Sans, Noto Sans SC',
    stack: '"Plus Jakarta Sans", "Noto Sans SC", -apple-system, sans-serif',
    tailwindClass: "font-['Plus_Jakarta_Sans','Noto_Sans_SC']",
  },
  {
    id: 'tech-display',
    name: '科技标题 (Space Grotesk + 思源黑体)',
    description: '开发者工具、科技发布页与指标大数字',
    value: 'Space Grotesk, Noto Sans SC',
    stack: '"Space Grotesk", "Noto Sans SC", -apple-system, sans-serif',
    tailwindClass: "font-['Space_Grotesk','Noto_Sans_SC']",
  },
  {
    id: 'editorial-serif',
    name: '编辑人文 (Newsreader + 思源宋体)',
    description: '杂志排版、阅读产品、高端品牌与叙事标题',
    value: 'Newsreader, Noto Serif SC',
    stack: DEFAULT_SERIF_STACK,
    tailwindClass: "font-['Newsreader','Noto_Serif_SC']",
  },
  {
    id: 'data-mono',
    name: '数据等宽 (JetBrains Mono + 思源黑体)',
    description: '终端界面、代码预览与高精度数据看板',
    value: 'JetBrains Mono, Noto Sans SC',
    stack: DEFAULT_MONO_STACK,
    tailwindClass: "font-['JetBrains_Mono','Noto_Sans_SC']",
  },
  {
    id: 'poster-oblique',
    name: '海报展示 (得意黑 + 思源黑体)',
    description: '活动主标题、角标、促销与潮酷视觉',
    value: 'Smiley Sans, Noto Sans SC',
    stack: '"Smiley Sans", "Noto Sans SC", -apple-system, sans-serif',
    tailwindClass: "font-['Smiley_Sans','Noto_Sans_SC']",
  },
  {
    id: 'system-native',
    name: '系统默认 (font-sans)',
    description: '由内置默认主题驱动（优先 Inter + 思源黑体，再回退系统字体）',
    value: 'system-ui',
    stack: DEFAULT_SANS_STACK,
    tailwindClass: 'font-sans',
  },
];

export const FONT_SUBSTITUTIONS: readonly FontSubstitution[] = [
  {
    targets: ['SF Pro', 'SF Pro Display', 'SF Pro Text', 'PingFang SC', '苹方', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Helvetica', 'Arial', 'Microsoft YaHei', '微软雅黑', 'HarmonyOS Sans', 'HarmonyOS Sans SC', 'MiSans', 'Alibaba PuHuiTi', '阿里巴巴普惠体'],
    replacement: 'Inter, Noto Sans SC',
    tailwindClass: 'font-sans',
    guidance: '现代 UI / SaaS / 移动端界面主力；复刻 SF Pro Display 大标题时可配合 tracking-[-0.02em]，数字列可加 tabular-nums',
  },
  {
    targets: ['Circular', 'Gilroy', 'Avenir', 'Avenir Next', 'Poppins', 'Montserrat', 'Outfit', 'DM Sans', 'Product Sans', 'Manrope'],
    replacement: 'Plus Jakarta Sans, Noto Sans SC',
    tailwindClass: "font-['Plus_Jakarta_Sans','Noto_Sans_SC']",
    guidance: '现代几何圆润品牌与 AI 官网风格，适合 500–700 字重标题',
  },
  {
    targets: ['Neue Haas', 'Space Mono', 'DIN', 'DIN Pro', 'Eurostile', 'Satoshi', 'Clash Display'],
    replacement: 'Space Grotesk, Noto Sans SC',
    tailwindClass: "font-['Space_Grotesk','Noto_Sans_SC']",
    guidance: '科技感、硬朗几何标题与关键数字指标',
  },
  {
    targets: ['Playfair Display', 'New York', 'Times New Roman', 'Georgia', 'Merriweather', 'Lora', 'Cormorant', 'Source Han Serif', '思源宋体', '宋体', 'SimSun', 'Songti SC'],
    replacement: 'Newsreader, Noto Serif SC',
    tailwindClass: 'font-serif',
    guidance: '编辑阅读、书卷气与奢品品牌衬线标题与正文',
  },
  {
    targets: ['SF Mono', 'Fira Code', 'Menlo', 'Monaco', 'Consolas', 'Courier New', 'IBM Plex Mono', 'Source Code Pro'],
    replacement: 'JetBrains Mono, Noto Sans SC',
    tailwindClass: 'font-mono',
    guidance: '代码块、终端、API 文档与等宽数据表格',
  },
  {
    targets: ['站酷', 'ZCOOL', '得意黑', 'PangMenZhengDao', '庞门正道', '优设标题黑', 'Bebas Neue', 'Impact'],
    replacement: 'Smiley Sans, Noto Sans SC',
    tailwindClass: "font-['Smiley_Sans','Noto_Sans_SC']",
    guidance: '海报标题、Banner 主视觉、角标与促销冲击感大字（自带斜体张力）',
  },
];

const SINGLE_NAME_PATTERN = /^[\p{L}\p{N} _-]+$/u;
const TOKEN_VAR_PATTERN = /^var\(--rea-ds-[a-z0-9-]+\)$/;
const GENERIC_CSS_FONTS = new Set([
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
]);

export function isSafeFontName(name: string): boolean {
  return SINGLE_NAME_PATTERN.test(name.trim());
}

export function isSafeFontTokenVar(value: string): boolean {
  return TOKEN_VAR_PATTERN.test(value.trim());
}

/** Split a CSS/UI font stack such as `"Inter", 'Noto Sans SC'` into clean family names. */
export function parseFontStack(value: string): string[] {
  const parts: string[] = [];
  for (const raw of value.split(',')) {
    const cleaned = raw.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
    if (cleaned) parts.push(cleaned);
  }
  return parts;
}

/** Format a font stack for CSS/Canvas `font` declarations, quoting multi-word non-generic families. */
export function formatCssFontStack(value: string): string {
  const families = parseFontStack(value);
  return families
    .map(name => (GENERIC_CSS_FONTS.has(name.toLowerCase()) ? name : `"${name.replaceAll('"', '\\"')}"`))
    .join(', ');
}

export function formatFontStackValue(families: readonly string[]): string {
  return families.map(name => name.trim()).filter(Boolean).join(', ');
}

/** Convert a property-panel font input value (`system-ui`, `Inter, Noto Sans SC`, `var(--rea-ds-*)`) to Tailwind className. */
export function formatFontStackClass(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const keywordMap: Record<string, string> = {
    'system-ui': 'font-sans',
    serif: 'font-serif',
    monospace: 'font-mono',
  };
  if (keywordMap[trimmed]) return keywordMap[trimmed];
  if (isSafeFontTokenVar(trimmed)) return `font-[family-name:${trimmed}]`;
  const families = parseFontStack(trimmed);
  if (!families.length || !families.every(isSafeFontName)) return undefined;
  return `font-[${families.map(name => `'${name.replaceAll(' ', '_')}'`).join(',')}]`;
}

/** Look up the closest built-in substitution for an external/proprietary design font. */
export function suggestFontSubstitution(family: string): FontSubstitution | undefined {
  const needle = family.trim().toLowerCase().replace(/['"]/g, '');
  if (!needle) return undefined;
  return FONT_SUBSTITUTIONS.find(entry =>
    entry.targets.some(target => {
      const candidate = target.toLowerCase();
      return needle === candidate || needle.includes(candidate) || candidate.includes(needle);
    }),
  );
}

/** Render a concise font catalog & substitution guide for AI prompts. */
export function fontPromptCatalog(): string {
  const families = BUILTIN_FONTS.map(font => `${font.family}（${font.summary}）`).join('；');
  const mappings = FONT_SUBSTITUTIONS.map(
    rule => `  - 原稿 ${rule.targets.slice(0, 5).join(' / ')} → ${rule.tailwindClass}（即 ${rule.replacement}）：${rule.guidance}`,
  ).join('\n');
  return [
    `内置跨平台开源字体（SIL OFL 1.1，可离线渲染与导出，无需下载）：${families}。`,
    `常用 Tailwind 写法：font-sans（默认 Inter + Noto Sans SC）、font-serif（Newsreader + Noto Serif SC）、font-mono（JetBrains Mono + Noto Sans SC），或显式组合 font-['Plus_Jakarta_Sans','Noto_Sans_SC']、font-['Space_Grotesk','Noto_Sans_SC']、font-['Smiley_Sans','Noto_Sans_SC']；中文混排时西文字体后请附带 Noto_Sans_SC 或 Noto_Serif_SC 防止中文字形回退割裂。`,
    `复刻设计稿字体替身映射（遇到商业/系统私有字体时按视觉气质选用最接近的内置字体）：\n${mappings}`,
  ].join('\n');
}
