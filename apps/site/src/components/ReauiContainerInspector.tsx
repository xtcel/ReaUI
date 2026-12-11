import { useState } from 'react';
import { FileCode2, FolderArchive, Layers, Palette } from 'lucide-react';
import type { Locale } from '../i18n/types';

type ArchiveFileId = 'manifest' | 'page' | 'component' | 'system';

interface ArchiveFile {
  id: ArchiveFileId;
  path: string;
  roleEn: string;
  roleZh: string;
  content: string;
}

const ARCHIVE_FILES: ArchiveFile[] = [
  {
    id: 'page',
    path: 'pages/home.page.tsx',
    roleEn: 'Authoritative static TSX source. Every canvas edit patches this file directly.',
    roleZh: '唯一可编辑页面源码。画布中的每次调整都会直接回写此静态 TSX 文件。',
    content: `import { Page, Frame, Text } from '@rea/design';
import { ActionButton } from '../components/ActionButton';

export default (
  <Page id="main" designId="page-main" name="Home" className="bg-[#f8fafc]">
    <Frame designId="ui-hero" name="Hero" className="absolute left-[40px] top-[40px] w-[640px] h-[360px] rounded-[12px] bg-[#ffffff]">
      <Text designId="ui-title" className="text-[28px] font-bold text-[#0f172a]">{"Design in TSX"}</Text>
      <ActionButton designId="ui-btn" variant="primary" label="Launch" />
    </Frame>
  </Page>
);`,
  },
  {
    id: 'manifest',
    path: 'rea.json',
    roleEn: 'Document manifest indexing pages, active design system, and format version.',
    roleZh: '文档清单文件，记录页面索引、关联设计系统与容器格式版本。',
    content: `{
  "formatVersion": 4,
  "id": "doc_reaui_app",
  "name": "ReaUI_App",
  "pages": [
    { "id": "main", "name": "Home", "path": "pages/home.page.tsx" }
  ],
  "designSystem": "design/system.json"
}`,
  },
  {
    id: 'component',
    path: 'components/ActionButton.tsx',
    roleEn: 'Reusable component definitions with typed props and visual variants.',
    roleZh: '可复用的组件定义，支持参数化文案与多状态视觉变体。',
    content: `import { Frame, Text } from '@rea/design';

export const variants = {
  primary: 'bg-[#356af0] text-[#ffffff]',
  subtle: 'bg-[#eaf0ff] text-[#356af0]',
} as const;`,
  },
  {
    id: 'system',
    path: 'design/system.json',
    roleEn: 'Read-only design system snapshot injected as --rea-ds-* inside Shadow DOM.',
    roleZh: '设计系统只读快照，渲染时以 --rea-ds-* 注入文档 Shadow DOM，不污染编辑器外壳。',
    content: `{
  "id": "studio-default",
  "tokens": {
    "--rea-ds-bg": "#ffffff",
    "--rea-ds-accent": "#356af0",
    "--rea-ds-radius": "10px",
    "--rea-ds-ink": "#11151c"
  }
}`,
  },
];

interface TokenPreset {
  id: string;
  labelEn: string;
  labelZh: string;
  bg: string;
  surface: string;
  border: string;
  ink: string;
  muted: string;
  accent: string;
  onAccent: string;
  radius: string;
}

const TOKEN_PRESETS: TokenPreset[] = [
  {
    id: 'studio',
    labelEn: 'Studio Blue',
    labelZh: '工作台蓝',
    bg: '#f8fafc',
    surface: '#ffffff',
    border: '#dbe2ee',
    ink: '#0f172a',
    muted: '#475569',
    accent: '#356af0',
    onAccent: '#ffffff',
    radius: '10px',
  },
  {
    id: 'editorial',
    labelEn: 'Warm Paper',
    labelZh: '暖调纸感',
    bg: '#faf6ef',
    surface: '#fffdf9',
    border: '#e6dccb',
    ink: '#221c15',
    muted: '#6b5f50',
    accent: '#b43b12',
    onAccent: '#fffaf5',
    radius: '4px',
  },
  {
    id: 'midnight',
    labelEn: 'Nocturne Spec',
    labelZh: '夜间极客',
    bg: '#0f131a',
    surface: '#171d27',
    border: '#2d3748',
    ink: '#f1f5f9',
    muted: '#94a3b8',
    accent: '#7fa4ff',
    onAccent: '#0f131a',
    radius: '14px',
  },
];

export function ReauiContainerInspector({ locale }: { locale: Locale }) {
  const isZh = locale === 'zh';
  const [activeFileId, setActiveFileId] = useState<ArchiveFileId>('page');
  const [presetId, setPresetId] = useState<string>('studio');

  const activeFile = ARCHIVE_FILES.find((f) => f.id === activeFileId) ?? ARCHIVE_FILES[0];
  const preset = TOKEN_PRESETS.find((p) => p.id === presetId) ?? TOKEN_PRESETS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Left: .reaui ZIP container inspector */}
      <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]">
        <div className="flex items-center justify-between border-b border-[var(--site-border)] bg-[var(--site-chrome)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--site-ink)]">
            <FolderArchive className="h-4 w-4 text-[var(--site-accent)]" />
            <span className="font-mono">ReaUI_App.reaui</span>
            <span className="rounded border border-[var(--site-border)] bg-[var(--site-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--site-muted)]">
              ZIP Archive
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--site-muted)]">
            {isZh ? '静态 AST 解析' : 'Static AST only'}
          </span>
        </div>

        <div className="grid sm:grid-cols-[200px_1fr]">
          <div className="border-b border-[var(--site-border)] bg-[var(--site-chrome)]/55 p-2 sm:border-b-0 sm:border-r">
            {ARCHIVE_FILES.map((file) => {
              const active = file.id === activeFileId;
              return (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => setActiveFileId(file.id)}
                  className={`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left font-mono text-[11.5px] transition-colors ${
                    active
                      ? 'bg-[var(--site-selected)] font-medium text-[var(--site-accent)]'
                      : 'text-[var(--site-ink-secondary)] hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]'
                  }`}
                >
                  <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </div>

          <div className="flex min-w-0 flex-col">
            <div className="border-b border-[var(--site-hairline)] bg-[var(--site-surface)] px-4 py-2.5 text-xs text-[var(--site-ink-secondary)]">
              {isZh ? activeFile.roleZh : activeFile.roleEn}
            </div>
            <pre className="flex-1 overflow-x-auto bg-[var(--site-code-bg)] p-4 font-mono text-[11.5px] leading-[1.65] text-[#dbe5f6]">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>

      {/* Right: Isolated --rea-ds-* Design System preview */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--site-border)] bg-[var(--site-chrome)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--site-ink)]">
            <Palette className="h-4 w-4 text-[var(--site-accent)]" />
            <span>{isZh ? 'Shadow DOM 令牌隔离样本' : 'Isolated --rea-ds-* Sample'}</span>
          </div>
          <div className="flex items-center gap-1">
            {TOKEN_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPresetId(item.id)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  presetId === item.id
                    ? 'bg-[var(--site-selected)] text-[var(--site-accent)]'
                    : 'text-[var(--site-muted)] hover:text-[var(--site-ink)]'
                }`}
              >
                {isZh ? item.labelZh : item.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Simulated Shadow DOM canvas area driven strictly by --rea-ds-* variables */}
        <div
          className="flex flex-1 flex-col justify-between p-5 transition-colors duration-200"
          style={
            {
              '--rea-ds-bg': preset.bg,
              '--rea-ds-surface': preset.surface,
              '--rea-ds-border': preset.border,
              '--rea-ds-ink': preset.ink,
              '--rea-ds-muted': preset.muted,
              '--rea-ds-accent': preset.accent,
              '--rea-ds-on-accent': preset.onAccent,
              '--rea-ds-radius': preset.radius,
              backgroundColor: 'var(--rea-ds-bg)',
            } as React.CSSProperties
          }
        >
          <div
            className="border p-4 transition-all duration-200"
            style={{
              backgroundColor: 'var(--rea-ds-surface)',
              borderColor: 'var(--rea-ds-border)',
              borderRadius: 'var(--rea-ds-radius)',
              color: 'var(--rea-ds-ink)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4" style={{ color: 'var(--rea-ds-accent)' }} />
                <span className="font-display text-sm font-semibold">
                  {isZh ? '文档独立设计令牌' : 'Document Design Tokens'}
                </span>
              </div>
              <span
                className="px-2 py-0.5 font-mono text-[10px]"
                style={{
                  border: '1px solid var(--rea-ds-border)',
                  borderRadius: 'var(--rea-ds-radius)',
                  color: 'var(--rea-ds-muted)',
                }}
              >
                Shadow DOM
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--rea-ds-muted)' }}>
              {isZh
                ? '切换上方设计系统时，只有画布内的卡片颜色与圆角变化；周围网站与编辑器外壳的 --rea-* 令牌始终不受影响。'
                : 'Switching tokens updates only the document surface inside Shadow DOM. The surrounding editor chrome keeps its own --rea-* palette.'}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="font-mono text-[10.5px]" style={{ color: 'var(--rea-ds-muted)' }}>
                --rea-ds-accent: <strong style={{ color: 'var(--rea-ds-ink)' }}>{preset.accent}</strong>
              </div>
              <span
                className="inline-flex h-8 items-center px-3 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--rea-ds-accent)',
                  color: 'var(--rea-ds-on-accent)',
                  borderRadius: 'var(--rea-ds-radius)',
                }}
              >
                {isZh ? '实时按钮样本' : 'Live Specimen'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-[11px]" style={{ color: 'var(--rea-ds-muted)' }}>
            <span>{isZh ? '支持对话式生成与内联调节' : 'Generated & tuned conversationally'}</span>
            <span className="font-mono">radius: {preset.radius}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
