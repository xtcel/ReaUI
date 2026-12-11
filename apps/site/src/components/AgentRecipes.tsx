import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import type { Locale } from '../i18n/types';

type AgentId = 'claude' | 'cursor' | 'codex' | 'workbuddy';

interface AgentRecipe {
  id: AgentId;
  name: string;
  configPath: string;
  setupLabelEn: string;
  setupLabelZh: string;
  setupCode: string;
  rulePath: string;
  ruleSnippet: string;
  noteEn: string;
  noteZh: string;
}

const RECIPES: AgentRecipe[] = [
  {
    id: 'claude',
    name: 'Claude Code',
    configPath: 'CLI · claude mcp add',
    setupLabelEn: 'One-command stdio registration',
    setupLabelZh: '一条命令接入项目级 MCP 服务',
    setupCode: `claude mcp add reaui -- npx -y @xtcel/reaui-mcp --root "$(pwd)/designs"`,
    rulePath: 'CLAUDE.md',
    ruleSnippet: `## Design documents
This project produces \`.reaui\` files. Use the \`reaui\` MCP server (not file writes) and read
the \`reaui://protocol\` resource before writing your first page.`,
    noteEn: 'Verify with /mcp inside Claude Code. Add -s user to make reaui available across all repositories.',
    noteZh: '在会话中输入 /mcp 确认已连接；加上 -s user 参数可注册为全局可用。',
  },
  {
    id: 'cursor',
    name: 'Cursor',
    configPath: '.cursor/mcp.json',
    setupLabelEn: 'Project or global MCP config',
    setupLabelZh: '在项目或全局写入 MCP 配置',
    setupCode: `{
  "mcpServers": {
    "reaui": {
      "command": "npx",
      "args": ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
    }
  }
}`,
    rulePath: '.cursor/rules/reaui.mdc',
    ruleSnippet: `---
description: Design documents in this project are .reaui files
globs: ["**/*.page.tsx", "**/*.reaui"]
alwaysApply: false
---
Use the \`reaui\` MCP server for design work — never write page files directly.
Read the \`reaui://protocol\` resource before creating your first page.`,
    noteEn: 'Restart Cursor and check Settings → MCP. Scoped globs prevent burning context on unrelated React code.',
    noteZh: '重启 Cursor 后在 Settings → MCP 确认工具已就绪。通过 globs 限定规则范围，避免干扰常规代码编写。',
  },
  {
    id: 'codex',
    name: 'Codex CLI',
    configPath: '~/.codex/config.toml',
    setupLabelEn: 'TOML config (includes cold-npx timeout)',
    setupLabelZh: 'TOML 配置（包含首次 npx 下载超时设置）',
    setupCode: `[mcp_servers.reaui]
command = "npx"
args = ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
cwd = "/absolute/path/to/designs"
startup_timeout_sec = 30`,
    rulePath: 'AGENTS.md',
    ruleSnippet: `## Design work
\`.reaui\` files are design documents, not app code. Produce them with the \`reaui\`
MCP server, never by writing page files by hand. Read \`reaui://protocol\` first.`,
    noteEn: 'Codex defaults to a 10s handshake timeout; setting startup_timeout_sec = 30 prevents cold npx timeouts.',
    noteZh: 'Codex 默认握手超时 10 秒，首次通过 npx 拉取包时建议显式设置 startup_timeout_sec = 30。',
  },
  {
    id: 'workbuddy',
    name: 'WorkBuddy',
    configPath: '~/.workbuddy/mcp.json',
    setupLabelEn: 'Connector JSON setup',
    setupLabelZh: '写入连接器配置并点击信任',
    setupCode: `{
  "mcpServers": {
    "reaui": {
      "command": "npx",
      "args": ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
    }
  }
}`,
    rulePath: 'Prompt example',
    ruleSnippet: `Build a SaaS pricing page: three tiers, annual/monthly toggle, FAQ below. Save it as Pricing.reaui.`,
    noteEn: 'After adding the entry, open the connector menu in WorkBuddy and click Trust on the reaui server.',
    noteZh: '写入配置后，请在 WorkBuddy 连接器菜单中对 reaui 服务点击「信任 (Trust)」即可启用。',
  },
];

export function AgentRecipes({ locale }: { locale: Locale }) {
  const isZh = locale === 'zh';
  const [activeId, setActiveId] = useState<AgentId>('claude');
  const [copiedBlock, setCopiedBlock] = useState<'setup' | 'rule' | null>(null);

  const active = RECIPES.find((r) => r.id === activeId) ?? RECIPES[0];

  async function copyText(text: string, which: 'setup' | 'rule') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlock(which);
      window.setTimeout(() => setCopiedBlock(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]">
      {/* Agent selector tabs */}
      <div
        role="tablist"
        aria-label={isZh ? '选择 AI Agent 客户端' : 'Select AI agent client'}
        className="flex flex-wrap border-b border-[var(--site-border)] bg-[var(--site-chrome)]"
      >
        {RECIPES.map((recipe) => {
          const isSelected = recipe.id === activeId;
          return (
            <button
              key={recipe.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveId(recipe.id)}
              className={`border-b-2 px-4 py-3 text-xs font-semibold transition-colors sm:px-5 ${
                isSelected
                  ? 'border-[var(--site-accent)] bg-[var(--site-surface)] text-[var(--site-accent)]'
                  : 'border-transparent text-[var(--site-ink-secondary)] hover:text-[var(--site-ink)]'
              }`}
            >
              {recipe.name}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-2 lg:p-6">
        {/* Setup block */}
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[var(--site-ink)]">
                {isZh ? active.setupLabelZh : active.setupLabelEn}
              </div>
              <div className="font-mono text-[11px] text-[var(--site-muted)]">{active.configPath}</div>
            </div>
            <button
              type="button"
              onClick={() => copyText(active.setupCode, 'setup')}
              className="inline-flex h-7 items-center gap-1 rounded border border-[var(--site-border)] bg-[var(--site-chrome)] px-2.5 text-[11px] font-medium text-[var(--site-ink-secondary)] transition-colors hover:border-[var(--site-accent)] hover:text-[var(--site-accent)]"
            >
              {copiedBlock === 'setup' ? (
                <>
                  <Check className="h-3 w-3 text-[var(--site-success)]" />
                  <span>{isZh ? '已复制' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>{isZh ? '复制配置' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 overflow-x-auto rounded-lg border border-[var(--site-code-border)] bg-[var(--site-code-bg)] p-4 font-mono text-[12px] leading-[1.65] text-[#dbe5f6]">
            <code>{active.setupCode}</code>
          </pre>

          <p className="text-xs leading-relaxed text-[var(--site-muted)]">
            {isZh ? active.noteZh : active.noteEn}
          </p>
        </div>

        {/* Rule / Contract snippet */}
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[var(--site-ink)]">
                {isZh ? '推荐项目规则（让 Agent 先读协议）' : 'Recommended rule (read protocol first)'}
              </div>
              <div className="font-mono text-[11px] text-[var(--site-muted)]">{active.rulePath}</div>
            </div>
            <button
              type="button"
              onClick={() => copyText(active.ruleSnippet, 'rule')}
              className="inline-flex h-7 items-center gap-1 rounded border border-[var(--site-border)] bg-[var(--site-chrome)] px-2.5 text-[11px] font-medium text-[var(--site-ink-secondary)] transition-colors hover:border-[var(--site-accent)] hover:text-[var(--site-accent)]"
            >
              {copiedBlock === 'rule' ? (
                <>
                  <Check className="h-3 w-3 text-[var(--site-success)]" />
                  <span>{isZh ? '已复制' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>{isZh ? '复制规则' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>

          <pre className="flex-1 overflow-x-auto rounded-lg border border-[var(--site-border)] bg-[var(--site-chrome)] p-4 font-mono text-[12px] leading-[1.65] text-[var(--site-ink)]">
            <code>{active.ruleSnippet}</code>
          </pre>

          <div className="flex items-center gap-2 rounded-md border border-[var(--site-hairline)] bg-[var(--site-chrome)]/60 px-3 py-2 text-xs text-[var(--site-ink-secondary)]">
            <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--site-accent)]" />
            <span>
              {isZh
                ? '仅需 Node.js 22.18+，无需安装 Rust 工具链或登录账号。'
                : 'Requires only Node.js 22.18+ — no Rust toolchain, no account, no API key required for MCP.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
