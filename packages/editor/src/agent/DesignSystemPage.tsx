import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ComponentType, ReactNode } from 'react';
import { ArrowLeft, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, Component as ComponentIcon, Copy, Download, FileCode, FolderOpen, History, LayoutGrid, LoaderCircle, MoreHorizontal, Palette, Plus, RotateCcw, Ruler, Search, Settings2, Sparkles, Square, SquareRoundCorner, SquareTerminal, Timer, Trash2, TriangleAlert, Type as TypeIcon, Upload, X } from 'lucide-react';
import { FONT_PAIRINGS, fontPromptCatalog } from '@rea/design';
import { CANONICAL_COLOR_ROLES, CANONICAL_TYPE_ROLES, legacySystemToPackage, renderDesignMarkdown, serializeSystem, validateTokens } from '@rea/design-system';
import type { DesignSystemPackage, DesignSystemTokens, SystemIssue, TypeToken } from '@rea/design-system';
import { publishSystem, systemVersions } from '@rea/storage';
import type { LocalSystemVersion, StorageService } from '@rea/storage';
import { agentRequest } from './client';
import type { AgentConfig, ProjectContext } from './client';
import { defaultComponents, parseGeneratedSystem, resolvedSystem, systemSchema, withTokens } from './designSystem';
import type { DesignComponent, DesignSystem } from './designSystem';
import { attachmentContext } from './generation';
import { useAgentTask } from './useAgentTask';
import { ProjectDialog } from './ProjectDialog';
import { SettingsApp } from '../settings/SettingsApp';
import { openSettingsWindow } from '../settings/window';
import { Dialog, Menu } from '../ui';

type Draft = ReturnType<typeof resolvedSystem>;
type Section = 'overview' | 'colors' | 'type' | 'spacing' | 'radius' | 'motion' | 'components' | 'guidelines' | 'versions' | 'source';
type TurnState = 'running' | 'completed' | 'failed' | 'cancelled';
type RowKey = 'identity' | 'color' | 'type' | 'font' | 'space' | 'radius' | 'motion' | 'components' | 'guidelines';

export interface TurnResource { name: string; kind: 'attachment' | 'project'; content?: string }
export interface Turn {
  id: string; text: string; state: TurnState; reply: string; changed: string[]; events: string[]; notes: string[]; warnings: string[];
  resources?: TurnResource[]; markdown?: string; systemName?: string;
}
interface SystemChange { row: RowKey; label: string }

const requiredColors = ['primary'];
const baseColors: [string, string][] = [['primary', '主色'], ['background', '背景'], ['surface', '表面'], ['text', '正文'], ['muted', '次要文字'], ['border', '边框'], ['primaryHover', '主色悬停'], ['onPrimary', '主色前景']];
const radiusLabels: [string, string][] = [['sm', '小'], ['md', '控件'], ['lg', '容器'], ['xl', '大']];
/** Sidebar anchors for the right pane: one scrolling spec page, never a tab strip. */
const sections: { id: Section; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { id: 'overview', label: '概览', icon: LayoutGrid },
  { id: 'colors', label: '配色', icon: Palette },
  { id: 'type', label: '排版', icon: TypeIcon },
  { id: 'spacing', label: '间距', icon: Ruler },
  { id: 'radius', label: '圆角', icon: SquareRoundCorner },
  { id: 'motion', label: '动效', icon: Timer },
  { id: 'components', label: '组件', icon: ComponentIcon },
  { id: 'guidelines', label: '指南', icon: BookOpen },
  { id: 'versions', label: '版本', icon: History },
  { id: 'source', label: '源文件', icon: FileCode },
];
/** Creation entry points, mirroring Claude Design's "describe / read the codebase / import assets". */
const entries = [
  { id: 'describe', icon: Sparkles, title: '用描述生成', hint: '一句话说清品牌与风格，Agent 给出完整系统' },
  { id: 'project', icon: FolderOpen, title: '从本地项目提取', hint: '读取现有令牌与组件样式，反推成系统' },
  { id: 'import', icon: Upload, title: '导入 DESIGN.md / CSS', hint: '作为参考资料，由 Agent 提取成令牌' },
] as const;
const presets = [
  { label: 'SaaS 工具', prompt: '为一款面向团队协作的 SaaS 效率工具创建设计系统：冷静的蓝灰配色，克制的圆角，紧凑但清晰的信息密度。' },
  { label: '品牌官网', prompt: '为一间独立设计工作室创建品牌设计系统：暖白底、深墨文字、一个高饱和强调色，留白充足，标题有书卷气。' },
  { label: '数据看板', prompt: '为内部数据看板创建设计系统：深色界面、等宽数字、清晰的成功/警告/危险状态色，信息密度高。' },
  { label: '移动应用', prompt: '为一款生活方式移动应用创建设计系统：柔和低饱和配色、大圆角、更大的正文与触摸友好尺寸。' },
];
const refinements = [
  { label: '检查对比度', prompt: '检查这套系统的对比度：正文与背景、主色按钮与文字至少满足 WCAG AA，并直接修正不合格的令牌。' },
  { label: '补齐交互状态', prompt: '补齐 hover、选中、禁用与聚焦状态的语义色，并在指南里说明各自的使用场景。' },
  { label: '扩展排版阶梯', prompt: '把排版阶梯扩展到 display / title / label / caption，保持整体节奏一致。' },
  { label: '补充组件规则', prompt: '为按钮、输入框、卡片补充状态与变体规则，说明何时使用哪一种。' },
];

/** Pre-filled when a design reference is imported; the user can edit it before sending. */
const importPrompt = (name: string) => `按附件 ${name} 提取设计系统：忠实提取文件里的颜色色值、令牌命名、排版阶梯、圆角与组件规范，不要替换为默认配色。`;
const shortHash = (hash: string) => hash.slice(0, 8);
const stamp = (iso: string) => new Date(iso).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
const hex = (value: string) => /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
/** Preview-only: keeps the specimen readable, never written back to the tokens. */
const specimenSize = (value: number) => Math.min(32, Math.max(10, Number.isFinite(value) ? value : 14));
/** Preview-only: an out-of-range size is drawn at the edge of the ladder, the field keeps the value. */
const sampleSize = (value: number) => Math.min(96, Math.max(8, Number.isFinite(value) ? value : 14));
const firstUnused = (candidates: readonly string[], used: string[]) => candidates.find(role => !used.includes(role));
const chatKey = (id: string) => `rea-home:system-chat:${id}`;

function loadTurns(id: string): Turn[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(chatKey(id)) ?? 'null');
    if (!Array.isArray(value)) return [];
    return value.filter((turn): turn is Turn => !!turn && typeof turn === 'object' && typeof (turn as Turn).id === 'string' && typeof (turn as Turn).text === 'string')
      .map(turn => ({
        ...turn,
        state: turn.state === 'running' ? 'failed' : turn.state,
        events: Array.isArray(turn.events) ? turn.events : [],
        changed: Array.isArray(turn.changed) ? turn.changed : [],
        notes: Array.isArray(turn.notes) ? turn.notes : [],
        warnings: Array.isArray(turn.warnings) ? turn.warnings : [],
        resources: Array.isArray(turn.resources) ? turn.resources : undefined,
        markdown: typeof turn.markdown === 'string' ? turn.markdown : undefined,
        systemName: typeof turn.systemName === 'string' ? turn.systemName : undefined,
      }));
  } catch { return []; }
}
function saveTurns(id: string, turns: Turn[]) {
  try { localStorage.setItem(chatKey(id), JSON.stringify(turns.slice(-24))); } catch { /* A full quota must not block authoring. */ }
}

function summaryOf(result: unknown): string {
  return result && typeof result === 'object' && 'summary' in result && typeof (result as { summary: unknown }).summary === 'string'
    ? (result as { summary: string }).summary.slice(0, 240) : '';
}

/** A chat-oriented prompt: the model returns the whole system, so every turn is a full checkpoint. */
export function systemPrompt(request: string, current: Draft, project: ProjectContext | null, references: string, history: Turn[], blank = false): string {
  const hasReferences = Boolean(references.trim());
  const omitCurrent = blank || hasReferences;
  const completed = omitCurrent ? [] : history.filter(turn => turn.state === 'completed');
  const conversation = completed.slice(-4).map(turn => `用户：${turn.text}\nAgent：${turn.reply}`).join('\n');
  const currentContext = omitCurrent
    ? '当前设计系统：无（新建空白设计系统，或按参考资料从头提取，不沿用任何预设草稿）'
    : `当前设计系统草稿（仅在局部修改时保留未涉及字段）：${JSON.stringify({ name: current.name, description: current.description, tokens: current.tokens, components: current.components, guidelines: current.guidelines })}`;
  return `你是设计系统专家。根据本轮需求与参考资料创建或调整一套可复用的设计系统，并返回完整结果（不是补丁）。不修改任何文件，不使用工具，最终只返回 JSON。用中文写名称、描述、组件规范与指南。
规则：
- 颜色为十六进制（#RGB / #RRGGBB / #RRGGBBAA），必须包含 primary；排版角色（typography.roles）至少 1 项，字号 4-240，行高为 0.5-4 的倍数或 4-300 的 px，字重为 100-900 的整数；间距基数为 1-64 的整数且刻度升序；圆角 0-9999。
- 若提供了参考文件或关联项目参考，以参考资料中的配色、字体与规范为准，并将参考资料中的主品牌色/核心操作色/强调色作为 primary，不要自行套用参考资料之外的默认主色。
- tokens.typography.family 定义默认字体栈；若参考资料未指定且目标字体非跨平台开源字体，优先从内置离线可用字体搭配中选用（或按视觉风格映射最近替身，避免仅写 SF Pro / PingFang SC 导致跨平台缺失）：
${fontPromptCatalog()}
- tokens.color 用 [{ role, value }] 数组，typography.roles 用 [{ role, size, lineHeight, weight }] 数组；role 支持 kebab-case、snake_case 或 camelCase 标识符。
- 组件规范 0-48 项，说明布局、状态、可访问性与使用规则。
- 若已有设计系统草稿且用户只要求局部调整，保留其它令牌、组件与指南不变，只改相关字段。
- summary 用中文说明本轮生成或调整了什么，不超过 200 字。

本轮需求：${request}
${conversation ? `最近对话：\n${conversation}\n` : ''}
${currentContext}
关联项目参考：${project?.context ?? '未关联项目'}
参考文件：${references || '无'}`;
}

function systemChanges(before: Draft, after: Draft): SystemChange[] {
  const changes: SystemChange[] = [];
  const left = before.tokens, right = after.tokens;
  if (before.name !== after.name || before.description !== after.description) changes.push({ row: 'identity', label: '名称与描述' });
  const beforeColor = left.color as unknown as Record<string, string | undefined>, afterColor = right.color as unknown as Record<string, string | undefined>;
  const colorKeys = [...new Set([...Object.keys(beforeColor), ...Object.keys(afterColor)])].filter(key => (beforeColor[key] ?? '') !== (afterColor[key] ?? ''));
  for (const key of colorKeys.slice(0, 4)) {
    changes.push({ row: 'color', label: afterColor[key] ? `${key} ${(beforeColor[key] ?? '新增').toUpperCase()} → ${afterColor[key].toUpperCase()}` : `${key} 已移除` });
  }
  if (colorKeys.length > 4) changes.push({ row: 'color', label: `其余 ${colorKeys.length - 4} 个颜色令牌` });
  const roles = [...new Set([...Object.keys(left.typography.roles), ...Object.keys(right.typography.roles)])]
    .filter(role => JSON.stringify(left.typography.roles[role]) !== JSON.stringify(right.typography.roles[role]));
  if (roles.length) changes.push({ row: 'type', label: `排版 ${roles.slice(0, 3).join('、')}${roles.length > 3 ? ` 等 ${roles.length} 个角色` : ''}` });
  if (left.typography.family !== right.typography.family) changes.push({ row: 'font', label: '字体栈' });
  if (left.space.unit !== right.space.unit || JSON.stringify(left.space.scale) !== JSON.stringify(right.space.scale)) changes.push({ row: 'space', label: `间距基数 ${right.space.unit}px` });
  if (JSON.stringify(left.radius) !== JSON.stringify(right.radius)) changes.push({ row: 'radius', label: '圆角档位' });
  if (JSON.stringify(left.motion) !== JSON.stringify(right.motion)) changes.push({ row: 'motion', label: '动效时长' });
  if (JSON.stringify(before.components) !== JSON.stringify(after.components)) changes.push({ row: 'components', label: '组件规范' });
  if (before.guidelines !== after.guidelines) changes.push({ row: 'guidelines', label: '使用指南' });
  return changes.slice(0, 12);
}

function CommitField({ value, label, mono = false, normalize, pattern, onCommit }: {
  value: string; label: string; mono?: boolean; normalize?: (value: string) => string; pattern?: RegExp; onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  // Never fight the caret: only resync from the model while the field is idle.
  useEffect(() => { if (document.activeElement !== ref.current) setText(value); }, [value]);
  const accept = (raw: string) => {
    const next = normalize ? normalize(raw) : raw;
    if (!next.trim() || (pattern && !pattern.test(next))) return false;
    onCommit(next); return true;
  };
  return <input ref={ref} className={mono ? 'sys-field is-mono' : 'sys-field'} aria-label={label} value={text} spellCheck={false} maxLength={240}
    onChange={event => { const raw = event.currentTarget.value; setText(raw); accept(raw); }}
    onBlur={event => { if (!accept(event.currentTarget.value)) setText(value); }}
    onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (!accept(event.currentTarget.value)) setText(value); } }} />;
}

function NumField({ label, value, min, max, step = 1, valid, onCommit }: {
  label: string; value: number; min: number; max: number; step?: number; valid?: (value: number) => boolean; onCommit: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (document.activeElement !== ref.current) setText(String(value)); }, [value]);
  const accept = (raw: string) => {
    const next = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(next) || next < min || next > max || (valid && !valid(next))) return false;
    onCommit(next); return true;
  };
  return <label className="sys-num"><span>{label}</span>
    <input ref={ref} type="number" inputMode="decimal" min={min} max={max} step={step} value={text}
      onChange={event => { const raw = event.currentTarget.value; setText(raw); accept(raw); }}
      onBlur={event => { if (!accept(event.currentTarget.value)) setText(String(value)); }}
      onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); if (!accept(event.currentTarget.value)) setText(String(value)); } }} />
  </label>;
}

function SpecSection({ id, title, hint, updated, hidden, action, children }: {
  id: Section; title: string; hint: string; updated?: boolean; hidden?: boolean; action?: ReactNode; children: ReactNode;
}) {
  // A search narrows the page to what it found: sections without a hit drop out entirely.
  if (hidden) return null;
  return <section className={`sys-sec ${updated ? 'is-updated' : ''}`} data-section={id} aria-labelledby={`sys-h-${id}`}>
    <header className="sys-sec-head"><div><h2 id={`sys-h-${id}`}>{title}</h2><p>{hint}</p></div>{action}</header>
    {children}
  </section>;
}

export interface DesignSystemPageProps {
  system: DesignSystem; isNew: boolean; isBuiltIn: boolean;
  storage: StorageService; config: AgentConfig;
  project: ProjectContext | null; onProject: (project: ProjectContext | null) => void;
  onSave: (system: DesignSystem) => void | Promise<void>; onUse: (system: DesignSystem) => void | Promise<void>;
  onClose: () => void; onDelete?: () => void | Promise<void>; onOpenComponents?: () => void;
  projectScope?: {
    name: string; snapshot: DesignSystemPackage | null; history: Turn[];
    onHistory: (turns: Turn[]) => void; onSaveToLibrary: (system: DesignSystem) => Promise<void>;
  };
}

export function parseSystemTurns(source?: string): Turn[] {
  try {
    const value = JSON.parse(source ?? 'null') as { version?: number; turns?: Turn[] } | null;
    return value?.version === 1 && Array.isArray(value.turns) ? value.turns.filter(turn => turn && typeof turn.id === 'string' && typeof turn.text === 'string').map(turn => ({ ...turn, state: turn.state === 'running' ? 'failed' : turn.state, events: turn.events ?? [], notes: turn.notes ?? [], warnings: turn.warnings ?? [], changed: turn.changed ?? [] })) : [];
  } catch { return []; }
}

export function serializeSystemTurns(turns: Turn[]): string {
  const retained = turns.slice(-24);
  while (retained.length > 1 && JSON.stringify({ version: 1, turns: retained }).length > 512 * 1024) retained.shift();
  return JSON.stringify({ version: 1, turns: retained });
}

/**
 * Design systems are their own page: the chat is the authoring surface on the left, the system
 * itself (tokens, components, guidelines, revisions) is the canvas on the right. Nothing is a
 * form-first flow — the Agent returns a whole system per turn, and every field stays editable
 * in place for the cases where a precise value beats a sentence.
 */
export function DesignSystemPage(props: DesignSystemPageProps) {
  const { system, isNew, isBuiltIn, storage, config, project, onProject, onSave, onUse, onClose, onDelete, onOpenComponents, projectScope } = props;
  const [draft, setDraft] = useState<Draft>(() => resolvedSystem(system));
  const [active, setActive] = useState<Section>('overview');
  const [query, setQuery] = useState('');
  const [blank, setBlank] = useState(isNew);
  const [freshChat, setFreshChat] = useState(isNew);
  const [linkedProject, setLinkedProject] = useState<ProjectContext | null>(() => (
    !isNew && system.sourceProject && project?.path === system.sourceProject ? project : null
  ));
  const [turns, setTurns] = useState<Turn[]>(() => projectScope?.history ?? loadTurns(system.id));
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [live, setLive] = useState<string[]>([]);
  const [changed, setChanged] = useState<SystemChange[]>([]);
  const [versions, setVersions] = useState<LocalSystemVersion[]>([]);
  const [recordId, setRecordId] = useState(system.id);
  const [saved, setSaved] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<'project' | 'delete' | 'settings' | null>(null);
  const [sourceTab, setSourceTab] = useState<'markdown' | 'json'>('markdown');
  const task = useAgentTask();
  const forked = useRef<string | null>(null);
  // The chat keeps following the system even after a built-in forks into a copy.
  const chatId = useRef(system.id);
  const sending = useRef(false);
  const cancelled = useRef(false);
  const liveEvents = useRef<string[]>([]);
  const turnsRef = useRef(turns); turnsRef.current = turns;
  const saveTimer = useRef<number | null>(null);
  const pending = useRef<Draft | null>(null);
  const saveQueue = useRef<Promise<boolean>>(Promise.resolve(true));
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const scroller = useRef<HTMLDivElement>(null);
  const spyLock = useRef(0);
  const spyFrame = useRef(0);
  const input = useRef<HTMLTextAreaElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const attachInput = useRef<HTMLInputElement>(null);
  const t = draft.tokens;
  /** Applied as-is, so the same validator that guards publishing also drives the inline warnings. */
  const issues = useMemo(() => {
    const list: SystemIssue[] = [];
    if (!blank) validateTokens(draft.tokens, list, 2);
    return list;
  }, [blank, draft.tokens]);
  /** One line for the banner: the same sentence can come from several paths (a descending scale). */
  const issueSummary = useMemo(() => [...new Set(issues.map(issue => issue.message.replace(/。$/, '')))].slice(0, 3).join('；'), [issues]);
  const issueSections = useMemo(() => new Set<string>(issues.map(issue => issue.path.startsWith('tokens.color') ? 'colors'
    : issue.path.startsWith('tokens.typography') ? 'type'
      : issue.path.startsWith('tokens.space') ? 'spacing'
        : issue.path.startsWith('tokens.radius') ? 'radius'
          : issue.path.startsWith('tokens.motion') ? 'motion' : 'overview')), [issues]);
  const roles = Object.entries(t.typography.roles) as [string, TypeToken][];
  const bodyRole = t.typography.roles.body ?? t.typography.roles.body_md ?? t.typography.roles.body_lg ?? t.typography.roles.body_sm ?? roles[0]?.[1] ?? { size: 14, lineHeight: 1.5, weight: 400 };
  const publishedRevision = typeof draft.revision === 'number' && draft.revision >= 1 && draft.hash ? draft.revision : null;
  const updatedRows = new Set(changed.map(change => change.row));
  const colorKeys = [...new Set([...baseColors.map(([key]) => key), ...Object.keys(t.color)])].filter(key => (t.color as unknown as Record<string, string | undefined>)[key] !== undefined);
  const colorValue = (key: string) => String((t.color as unknown as Record<string, string | undefined>)[key] ?? '');
  const currentMarkdown = useMemo(() => renderDesignMarkdown({
    name: draft.name.trim() || '未命名设计系统',
    description: draft.description,
    tokens: draft.tokens,
    components: draft.components,
    guidelines: draft.guidelines,
  }), [draft]);
  const currentJson = useMemo(() => {
    if (projectScope?.snapshot) return serializeSystem(projectScope.snapshot);
    try { return serializeSystem(legacySystemToPackage({ ...draft, name: draft.name.trim() || '未命名设计系统' })); }
    catch {
      return JSON.stringify({
        name: draft.name.trim() || '未命名设计系统',
        description: draft.description,
        tokens: draft.tokens,
        components: draft.components,
        guidelines: draft.guidelines,
      }, null, 2);
    }
  }, [draft, projectScope?.snapshot]);
  const q = query.trim().toLowerCase();
  /** Every section answers to its own name plus the tokens it owns. */
  const haystack: Record<Section, string[]> = {
    overview: ['概览', draft.name, draft.description],
    colors: ['配色', ...colorKeys.map(key => `${key} ${colorValue(key)}`)],
    type: ['排版', '字体', t.typography.family, ...roles.map(([role]) => role)],
    spacing: ['间距', String(t.space.unit), ...t.space.scale.map(String)],
    radius: ['圆角', ...radiusLabels.map(([key, label]) => `${key} ${label}`)],
    motion: ['动效', '时长', '缓动'],
    components: ['组件', ...draft.components.map(component => `${component.name} ${component.description}`)],
    guidelines: ['指南', draft.guidelines],
    versions: ['版本', ...versions.map(version => `v${version.revision}`)],
    source: ['源文件', 'DESIGN.md', 'system.json', currentMarkdown],
  };
  const hits = (id: Section) => q ? haystack[id].filter(item => item.toLowerCase().includes(q)).length : 0;
  const shown = sections.filter(item => (!projectScope || item.id !== 'versions') && (!q || hits(item.id) > 0));
  const isShown = (id: Section) => shown.some(item => item.id === id);
  const counts: Partial<Record<Section, number>> = { colors: colorKeys.length, type: roles.length, components: draft.components.length, versions: versions.length };
  /** `is-match` marks the rows a search actually found, so jumping lands on something visible. */
  const matched = (...values: string[]) => !!q && values.join(' ').toLowerCase().includes(q);

  useEffect(() => { void loadVersions(recordId); }, [storage, recordId]);
  useEffect(() => { if (task.status?.events?.length) { liveEvents.current = task.status.events; setLive(task.status.events); } }, [task.status]);
  // Follow new turns, but never scroll away from the intro on first paint.
  useEffect(() => {
    if ((!turns.length && !live.length) || !follow.current || !log.current) return;
    log.current.scrollTop = log.current.scrollHeight;
  }, [turns, live]);
  // The sidebar follows the scroll position, not the other way round.
  useEffect(() => {
    if (!shown.some(item => item.id === active)) setActive(shown[0]?.id ?? 'overview');
    const frame = window.requestAnimationFrame(syncActive);
    return () => window.cancelAnimationFrame(frame);
  }, [query, blank, draft.components.length, versions.length]);
  useEffect(() => () => {
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    if (spyFrame.current) window.cancelAnimationFrame(spyFrame.current);
  }, []);

  function syncActive() {
    const box = scroller.current;
    if (!box || Date.now() < spyLock.current) return;
    const nodes = [...box.querySelectorAll<HTMLElement>('[data-section]')];
    if (!nodes.length) return;
    const top = box.getBoundingClientRect().top;
    // A heading counts as "current" once it crosses a line near the top of the pane, so the
    // sidebar flips when the section reads as the one you are looking at.
    const line = Math.min(96, Math.max(28, box.clientHeight * 0.1));
    let next = nodes[0].dataset.section as Section;
    for (const node of nodes) if (node.getBoundingClientRect().top - top <= line) next = node.dataset.section as Section;
    // A short last section can never reach the top: reaching the end counts as being on it.
    if (box.scrollHeight - box.scrollTop - box.clientHeight < 6) next = nodes[nodes.length - 1].dataset.section as Section;
    setActive(current => current === next ? current : next);
  }
  function handleSpy() {
    if (spyFrame.current) return;
    spyFrame.current = window.requestAnimationFrame(() => { spyFrame.current = 0; syncActive(); });
  }
  function goTo(id: Section) {
    const box = scroller.current;
    const node = box?.querySelector<HTMLElement>(`[data-section="${id}"]`);
    if (!box || !node) return;
    const hit = q ? [...node.querySelectorAll<HTMLElement>('[data-search]')].find(item => item.dataset.search?.includes(q)) : undefined;
    const target = hit ?? node;
    box.scrollTo({ top: target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 14, behavior: 'smooth' });
    setActive(id);
    spyLock.current = Date.now() + 700;
  }

  async function loadVersions(id: string) {
    try { setVersions((await systemVersions(storage)).filter(version => version.id === id).sort((left, right) => right.revision - left.revision)); }
    catch (next) { setError(next instanceof Error ? next.message : String(next)); }
  }
  function persistHistory(next: Turn[]) {
    if (projectScope) projectScope.onHistory(next); else saveTurns(chatId.current, next);
  }
  function remember(next: Turn[]) { turnsRef.current = next; setTurns(next); persistHistory(next); }
  function finish(id: string, state: TurnState, reply: string, list: SystemChange[], warnings: string[] = [], extra: Partial<Pick<Turn, 'resources' | 'markdown' | 'systemName'>> = {}) {
    const events = liveEvents.current.slice(-10);
    remember(turnsRef.current.map(turn => turn.id === id ? { ...turn, state, reply, changed: list.map(change => change.label), events, warnings, ...extra } : turn));
  }
  /** A built-in system is read-only, so its first edit forks a local copy instead of failing. */
  function targetRecord(): { id: string; created: boolean } {
    if (forked.current) return { id: forked.current, created: false };
    if (!isBuiltIn) return { id: draft.id, created: false };
    const id = crypto.randomUUID();
    forked.current = id;
    setRecordId(id); chatId.current = id; saveTurns(id, turnsRef.current);
    // The conversation belongs to the copy from now on; the built-in keeps no history.
    try { localStorage.removeItem(chatKey(system.id)); } catch { /* storage may be unavailable */ }
    return { id, created: true };
  }
  /** Local edits never wait for a button: they are debounced into the library record. */
  function persist(next: Draft): Promise<boolean> {
    const name = next.name.trim() || '未命名设计系统';
    const target = targetRecord();
    let record: DesignSystem = { ...next, name, id: target.id };
    // Only the freshly forked copy must drop the built-in's revision claim; a later edit keeps
    // the claim as long as the stored hash still describes the content.
    if (target.created) {
      const copyName = name === system.name ? `${name} 副本` : name;
      record = { ...record, name: copyName, example: false, revision: undefined, hash: undefined };
      if (copyName !== name) setDraft(current => ({ ...current, name: copyName }));
    }
    else if (record.hash) {
      // The stored revision only claims the content it was published from: editing a token ends
      // that claim in the record *and* in the status chip, not just after a reload.
      let stale = true;
      try { stale = legacySystemToPackage(record).hash !== record.hash; } catch { stale = true; }
      if (stale) {
        record = { ...record, revision: undefined, hash: undefined };
        setDraft(current => ({ ...current, revision: undefined, hash: undefined }));
      }
    }
    const write = saveQueue.current.then(async () => {
      try { await onSave(record); setSaved(true); setError(''); return true; }
      catch (next) { setError(next instanceof Error ? next.message : String(next)); return false; }
    });
    saveQueue.current = write;
    return write;
  }
  function scheduleSave(next: Draft) {
    pending.current = next;
    if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => { saveTimer.current = null; void flushSave(); }, 700);
  }
  async function flushSave(): Promise<boolean> {
    if (saveTimer.current !== null) { window.clearTimeout(saveTimer.current); saveTimer.current = null; }
    const next = pending.current;
    pending.current = null;
    return next ? persist(next) : saveQueue.current;
  }
  function update(next: Draft) { setSaved(false); setDraft(next); scheduleSave(next); }
  function nextDraft(patch: Partial<DesignSystem>) {
    return resolvedSystem(withTokens({ ...draft, ...patch }, patch.tokens ?? draft.tokens));
  }
  function setTokens(tokens: DesignSystemTokens) { update(nextDraft({ tokens })); }
  function setColor(key: string, value: string) { setTokens({ ...t, color: { ...t.color, [key]: value.toUpperCase() } }); }
  function removeColor(key: string) { const color = { ...t.color } as unknown as Record<string, string>; delete color[key]; setTokens({ ...t, color: color as unknown as typeof t.color }); }
  function addColor() {
    const key = firstUnused(CANONICAL_COLOR_ROLES, Object.keys(t.color));
    if (!key) { setError('常用语义角色已全部添加。'); return; }
    setTokens({ ...t, color: { ...t.color, [key]: t.color.muted ?? t.color.primary ?? '#656D79' } });
  }
  function setRole(role: string, patch: Partial<TypeToken>) {
    setTokens({ ...t, typography: { ...t.typography, roles: { ...t.typography.roles, [role]: { ...t.typography.roles[role], ...patch } } } });
  }
  function removeRole(role: string) {
    if (Object.keys(t.typography.roles).length <= 1) { setError('至少保留 1 个排版角色。'); return; }
    const next = { ...t.typography.roles }; delete next[role];
    setTokens({ ...t, typography: { ...t.typography, roles: next } });
  }
  function addRole() {
    const role = firstUnused(CANONICAL_TYPE_ROLES, Object.keys(t.typography.roles)) ?? `role-${Object.keys(t.typography.roles).length + 1}`;
    setTokens({ ...t, typography: { ...t.typography, roles: { ...t.typography.roles, [role]: { size: 14, lineHeight: 1.5, weight: 400 } } } });
  }
  function setRadius(key: 'sm' | 'md' | 'lg' | 'xl', value: number) { setTokens({ ...t, radius: { ...t.radius, [key]: value } }); }
  function setMotion(kind: 'fast' | 'normal' | 'slow', value: number) {
    const motion = t.motion ?? { duration: { fast: 120, normal: 200, slow: 320 }, easing: { standard: 'cubic-bezier(0.4, 0, 0.2, 1)' } };
    setTokens({ ...t, motion: { ...motion, duration: { ...motion.duration, [kind]: value } } });
  }
  function setComponents(components: DesignComponent[]) { update(nextDraft({ components })); }
  function setGuidelines(guidelines: string) { update(nextDraft({ guidelines })); }

  async function stop() {
    cancelled.current = true;
    try { await task.cancel(); } catch (next) { setError(next instanceof Error ? next.message : String(next)); }
  }
  async function send(text: string, options: { project?: ProjectContext | null; attachments?: File[] } = {}) {
    const value = text.trim();
    if (!value || sending.current || task.running) return;
    const selectedProject = options.project !== undefined ? options.project : linkedProject;
    const files = options.attachments ?? attachments;
    sending.current = true; cancelled.current = false; follow.current = true;
    liveEvents.current = []; setLive([]); setError(''); setNotice('');
    const before = draft;
    const initialResources: TurnResource[] = [
      ...files.map(file => ({ name: file.name, kind: 'attachment' as const })),
      ...(selectedProject ? [{ name: `项目：${selectedProject.name}`, kind: 'project' as const }] : []),
    ];
    const turn: Turn = {
      id: crypto.randomUUID(), text: value, state: 'running', reply: '', changed: [], events: [], warnings: [],
      notes: [...files.map(file => file.name), ...(selectedProject ? [`项目：${selectedProject.name}`] : [])],
      resources: initialResources,
    };
    remember([...turns, turn]);
    setPrompt(''); setAttachments([]);
    try {
      const fileResources: TurnResource[] = await Promise.all(files.map(async file => {
        if (/\.(md|markdown|txt|css|scss|json|tsx|jsx|ts|js)$/i.test(file.name)) {
          try { return { name: file.name, kind: 'attachment' as const, content: (await file.text()).slice(0, 12_000) }; }
          catch { return { name: file.name, kind: 'attachment' as const }; }
        }
        return { name: file.name, kind: 'attachment' as const };
      }));
      const references = await attachmentContext(files);
      const context = selectedProject ? await agentRequest<ProjectContext>('project', { path: selectedProject.path }) : null;
      const turnResources: TurnResource[] = [
        ...fileResources,
        ...(selectedProject ? [{ name: `项目：${selectedProject.name}`, kind: 'project' as const, content: context?.context?.slice(0, 12_000) }] : []),
      ];
      const instruction = systemPrompt(value, before, context, references, turns, blank || freshChat);
      const result = await task.generate(instruction, systemSchema, config, selectedProject?.path);
      // Applied verbatim: whatever the model returned becomes the draft. Problems are reported in
      // the chat and on the fields; nothing is repaired or inherited behind the user's back.
      const { system: generated, warnings } = parseGeneratedSystem(result, selectedProject?.path);
      const tokens = generated.tokens ?? before.tokens;
      const next = resolvedSystem(withTokens({
        ...before, name: generated.name, description: generated.description, sourceProject: generated.sourceProject ?? before.sourceProject,
        tokens, components: generated.components, guidelines: generated.guidelines,
        // A generated system is meant to be used: enable it so the composer lists it right away.
        published: true, revision: undefined, hash: undefined,
      }, tokens));
      const list = systemChanges(before, next);
      const generatedMarkdown = renderDesignMarkdown({
        name: next.name.trim() || '未命名设计系统',
        description: next.description,
        tokens: next.tokens,
        components: next.components,
        guidelines: next.guidelines,
      });
      setDraft(next); const applied = await persist(next); setBlank(false); setFreshChat(false); setChanged(list);
      if (projectScope && !applied) throw new Error('系统修改未应用到项目，请修正令牌或引用冲突后再保存。');
      if (blank) { setActive('overview'); scroller.current?.scrollTo({ top: 0 }); }
      finish(
        turn.id,
        'completed',
        summaryOf(result) || (list.length ? `已更新 ${list.length} 项：${list.slice(0, 3).map(change => change.label).join('、')}。` : '已确认当前系统，没有需要调整的令牌。'),
        list,
        warnings,
        { resources: turnResources, markdown: generatedMarkdown, systemName: next.name.trim() || '未命名设计系统' },
      );
    } catch (next) {
      const message = next instanceof Error ? next.message : String(next);
      finish(turn.id, cancelled.current ? 'cancelled' : 'failed', cancelled.current ? '已停止生成，保留当前系统。' : message, []);
    } finally { sending.current = false; }
  }
  async function openSettings() {
    if (await openSettingsWindow() === 'in-app') setDialog('settings');
  }
  async function publish() {
    if (projectScope) return;
    if (publishing || task.running) return;
    if (blank) { setError('先让 Agent 生成系统，或导入 DESIGN.md 后再发布。'); return; }
    if (issues.length) { setError(`还有 ${issues.length} 处令牌需要修正，改完才能发布。`); return; }
    if (!await flushSave()) return;
    setPublishing(true); setError(''); setNotice('');
    const target = targetRecord();
    const id = target.id;
    const base: Draft = { ...draft, id, example: false, ...(target.created ? { name: draft.name === system.name ? `${draft.name} 副本` : draft.name, revision: undefined, hash: undefined } : {}) };
    const name = base.name.trim() || '未命名设计系统';
    try {
      // Publishing validates through the package, so component keys are derived the same way the
      // generated prompt and pinning flows derive them.
      const pkg = legacySystemToPackage({ ...base, name });
      const version = await publishSystem(storage, { id, name, description: pkg.description, tokens: pkg.tokens, components: pkg.components, guidelines: pkg.guidelines });
      const next = resolvedSystem(withTokens({ ...base, name, revision: version.revision, hash: version.hash, schemaVersion: version.payload.schemaVersion }, base.tokens));
      setDraft(next); await onSave(next); setSaved(true);
      await loadVersions(id);
      setNotice(`已发布 v${version.revision}。`);
    } catch (next) { setError(next instanceof Error ? next.message : String(next)); }
    finally { setPublishing(false); }
  }
  function exportMarkdown() {
    try {
      const url = URL.createObjectURL(new Blob([currentMarkdown], { type: 'text/markdown' }));
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = `${(draft.name || 'design').replace(/[\\/:*?"<>|]/g, '-')}.md`; anchor.click();
      URL.revokeObjectURL(url);
      setNotice('已导出 DESIGN.md。');
    } catch (next) { setError(next instanceof Error ? next.message : String(next)); }
  }
  function exportJson() {
    try {
      const pkg = projectScope?.snapshot ?? legacySystemToPackage(draft);
      const url = URL.createObjectURL(new Blob([serializeSystem(pkg)], { type: 'application/json' }));
      const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${pkg.name.replace(/[\\/:*?"<>|]/g, '-')}.system.json`; anchor.click(); URL.revokeObjectURL(url);
      setNotice('已导出设计系统 JSON。');
    } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  }
  async function saveToLibrary() {
    if (!projectScope || !await flushSave()) return;
    try { await projectScope.onSaveToLibrary(draft); setNotice('已另存为独立设计系统，当前项目保持不变。'); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  }
  async function copyText(content: string, label: string) {
    try {
      await navigator.clipboard.writeText(content);
      setNotice(`已复制 ${label}。`);
    } catch {
      setError('无法复制到剪贴板，请手动选择复制。');
    }
  }
  /**
   * The header entry is the discoverable one, so it accepts every design reference as-is:
   * the file joins the composer as an attachment and the extraction prompt is pre-filled,
   * leaving the decision to edit and send to the user.
   */
  function handleImport(file: File) {
    setError(''); setNotice('');
    if (task.running || sending.current) { setError('正在生成，稍后再导入。'); return; }
    setAttachments(items => [...items.slice(0, 5), file]);
    setPrompt(current => current.trim() ? current : importPrompt(file.name));
    requestAnimationFrame(() => {
      const field = input.current;
      if (!field) return;
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
  }
  async function handleClose() { if (await flushSave()) onClose(); }
  async function applyToGeneration() {
    if (blank) { setError('先让 Agent 生成一套系统，再用于 UI 生成。'); return; }
    if (issues.length) { setError(`还有 ${issues.length} 处令牌需要修正，改完才能用于 UI 生成。`); return; }
    if (!await flushSave()) return;
    const target = targetRecord();
    if (target.created) {
      // Forking a built-in: the copy is what gets enabled, named so the library stays readable.
      const copyName = draft.name === system.name ? `${draft.name} 副本` : draft.name;
      const record = { ...draft, id: target.id, name: copyName, example: false, published: true, revision: undefined, hash: undefined };
      setDraft(record);
      try { await onUse(record); } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
      return;
    }
    try { await onUse({ ...draft, id: target.id, example: false, published: true }); }
    catch (error) { setError(error instanceof Error ? error.message : String(error)); }
  }

  const pickColor = (...keys: string[]) => {
    const map = t.color as unknown as Record<string, string | undefined>;
    for (const key of keys) if (typeof map[key] === 'string' && map[key]) return map[key]!;
    return undefined;
  };
  const previewStyle = {
    '--ds-primary': pickColor('primary', 'brand', 'accent') ?? '#356AF0',
    '--ds-background': pickColor('background', 'canvas', 'canvas_light', 'canvas_dark', 'surface_dark_1', 'surface') ?? '#FAFBFC',
    '--ds-surface': pickColor('surface', 'surface_raised', 'card', 'surface_dark_2', 'surface_dark_1', 'background') ?? '#FFFFFF',
    '--ds-text': pickColor('text', 'foreground', 'ink', 'text_primary', 'ink_on_dark') ?? '#30343B',
    '--ds-muted': pickColor('muted', 'text_secondary', 'mutedForeground', 'ink_muted_on_dark', 'ink_subtle_on_dark', 'text') ?? '#656D79',
    '--ds-border': pickColor('border', 'hairline', 'hairline_dark', 'hairline_strong_dark') ?? '#E5E7EB',
    '--ds-radius': `${t.radius.md ?? 8}px`, '--ds-space': `${t.space.unit ?? 8}px`,
    // The specimen is a fixed-size illustration, like the swatches that fall back to black for a
    // non-hex value: the body size is drawn inside the panel so a wild number cannot push the page
    // off-screen, while the label above and the 排版 fields keep showing what the model returned.
    fontFamily: t.typography.family, fontSize: `${specimenSize(bodyRole.size)}px`,
  } as CSSProperties;
  const status = projectScope ? `项目内 · ${projectScope.name}` : blank ? '等待生成'
    : isBuiltIn && !forked.current ? `内置 · v${publishedRevision ?? 1}`
      : publishedRevision ? `v${publishedRevision}${draft.published ? ' · 已启用' : ''}`
        : draft.published ? '草稿 · 已启用' : '草稿';
  const menuItems = [
    ...(projectScope ? [{ label: '另存到系统库', action: () => { void saveToLibrary(); } }] : []),
    ...(onOpenComponents ? [{ label: '本地组件资源', action: () => { void flushSave().then(ok => { if (ok) onOpenComponents(); }); } }] : []),
    { label: '导入 DESIGN.md / CSS', action: () => importInput.current?.click() },
    { label: '导出 DESIGN.md', action: exportMarkdown },
    { label: '导出系统 JSON', action: exportJson },
    ...(onDelete ? [{ label: '删除设计系统', danger: true, action: () => setDialog('delete') }] : []),
  ];

  return <section className={`sys-page${projectScope ? ' is-project-system' : ''}`} aria-label="设计系统">
    <header className="sys-topbar">
      <button type="button" className="home-icon-button" aria-label={projectScope ? '返回项目' : '返回设计系统列表'} title={projectScope ? '返回项目' : '返回设计系统列表'} disabled={task.running} onClick={() => void handleClose()}><ArrowLeft size={16} /></button>
      <div className="sys-title">
        <input aria-label="设计系统名称" value={draft.name} maxLength={120} placeholder="未命名设计系统" onChange={event => update(nextDraft({ name: event.currentTarget.value }))} />
        <span className="sys-status" title={isBuiltIn && !forked.current ? '内置系统只读；首次编辑会自动保存为本地副本' : undefined}>{status}{saved && <small>· 已保存</small>}</span>
      </div>
      <div className="sys-actions">
        <Menu label="更多设计系统操作" items={menuItems}><MoreHorizontal size={16} /></Menu>
        {projectScope ? <button type="button" className="home-secondary-button" disabled={task.running || blank || !!issues.length} onClick={() => void saveToLibrary()}><Copy size={14} />另存到系统库</button> : <button type="button" className="home-secondary-button" disabled={publishing || task.running || blank || !!issues.length} title={issues.length ? '先修正标出的令牌问题' : undefined} onClick={() => void publish()}><Upload size={14} />{publishing ? '发布中…' : '发布版本'}</button>}
        <button type="button" className="home-primary-button" disabled={blank || task.running || !!issues.length} title={issues.length ? '先修正标出的令牌问题' : undefined} onClick={() => void applyToGeneration()}><Check size={14} />{projectScope ? '保存并返回项目' : '设为新建默认'}</button>
      </div>
    </header>
    {error && <div className="sys-banner is-error" role="alert"><span>{error}</span>{projectScope && <button type="button" disabled={task.running} onClick={() => { if (saveTimer.current !== null) window.clearTimeout(saveTimer.current); pending.current = null; void saveQueue.current.then(onClose); }}>放弃未保存修改并返回</button>}<button type="button" aria-label="关闭错误提示" onClick={() => setError('')}><X size={13} /></button></div>}
    {notice && <div className="sys-banner" role="status"><Check size={13} /><span>{notice}</span><button type="button" aria-label="关闭提示" onClick={() => setNotice('')}><X size={13} /></button></div>}
    {!!issues.length && <div className="sys-banner is-warn" role="alert">
      <TriangleAlert size={13} />
      <span>AI 返回的内容有 {issues.length} 处需要修正：{issueSummary}。修正后才能发布或用于 UI 生成。</span>
    </div>}
    <div className="sys-body">
      <aside className="sys-chat" aria-label="设计系统 AI 对话">
        <header className="sys-chat-head"><SquareTerminal size={15} /><strong>设计系统 Agent</strong>
          <span className="sys-chat-tools">
            {!!turns.length && <button type="button" className="home-text-button sys-new-chat" disabled={task.running} onClick={() => { remember([]); setFreshChat(true); setPrompt(''); input.current?.focus(); }}><RotateCcw size={12} />新对话</button>}
            <button type="button" className="home-icon-button" aria-label="Agent 设置" title="Agent 设置" onClick={() => void openSettings()}><Settings2 size={15} /></button>
          </span>
        </header>
        <div ref={log} className="sys-chat-log" role="log" aria-label="设计系统对话记录" aria-live="polite" onScroll={event => { const el = event.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
          {!turns.length ? <div className="sys-intro">
            <span className="sys-intro-mark"><Sparkles size={18} /></span>
            <h2>{blank ? '用一句话，生成一套设计系统。' : '继续完善这套系统。'}</h2>
            <p>{blank ? 'Agent 会给出语义配色、排版阶梯、间距圆角、组件规范与使用指南。也可以先给它素材。' : '调整某个令牌、补充组件规则，或让它检查对比度与状态覆盖。'}</p>
            <div className="sys-entries">{entries.map(({ id, icon: Icon, title, hint }) => <button type="button" key={id} className="sys-entry" onClick={() => {
              if (id === 'describe') { if (!blank) setFreshChat(true); input.current?.focus(); }
              if (id === 'project') setDialog('project');
              if (id === 'import') importInput.current?.click();
            }}><Icon size={15} /><span><strong>{id === 'describe' && !blank ? '按新方向重做' : title}</strong><small>{hint}</small></span><ArrowUpRight size={12} className="sys-entry-arrow" /></button>)}</div>
            <div className="sys-presets"><small>{blank ? '或者从一个起点开始' : '常用调整'}</small>
              <div>
                {(blank ? presets : refinements).map(item => <button type="button" key={item.label} disabled={task.running} title={item.prompt} onClick={() => void send(item.prompt)}>{item.label}</button>)}
              </div>
            </div>
          </div> : turns.map(turn => <article className="sys-turn" key={turn.id}>
            <div className="sys-user-message">
              <p>{turn.text}</p>
              {turn.resources && turn.resources.length > 0 ? <div className="sys-user-resources">
                {turn.resources.map((resource, index) => resource.content ? (
                  <details className="sys-resource-card" key={`${resource.name}-${index}`}>
                    <summary><FileCode size={11} /><span>{resource.name}</span><ChevronDown size={11} /></summary>
                    <pre><code>{resource.content}</code></pre>
                  </details>
                ) : (
                  <span className="sys-resource-chip" key={`${resource.name}-${index}`}>
                    {resource.kind === 'project' ? <FolderOpen size={11} /> : <Upload size={11} />}
                    <span>{resource.name}</span>
                  </span>
                ))}
              </div> : !!turn.notes.length && <small>{turn.notes.join(' · ')}</small>}
            </div>
            <div className="sys-agent-message">
              <header><SquareTerminal size={12} /><strong>REA Agent</strong>
                {turn.state === 'running' && <LoaderCircle size={12} className="sys-spin" />}
                {turn.state === 'completed' && <Check size={12} className="sys-done" />}
                {turn.state === 'failed' && <span className="sys-tag">失败</span>}
                {turn.state === 'cancelled' && <span className="sys-tag">已停止</span>}
              </header>
              {turn.state === 'running' && <p className="sys-live" role="status">{live.at(-1) ?? '正在读取系统与参考资料…'}</p>}
              {turn.state !== 'running' && !!turn.events.length && <details className="sys-events"><summary>执行过程 · {turn.events.length} 项<ChevronDown size={11} /></summary><ol>{turn.events.map((event, index) => <li key={index}>{event}</li>)}</ol></details>}
              {turn.reply && <p className={turn.state === 'failed' ? 'sys-error-text' : ''}>{turn.reply}</p>}
              {!!turn.changed.length && <ul className="sys-changed">{turn.changed.map((item, index) => <li key={index}>{item}</li>)}</ul>}
              {turn.state === 'completed' && (turn.markdown ?? currentMarkdown) && <div className="sys-doc-card" role="region" aria-label="生成的设计系统文档">
                <div className="sys-doc-head">
                  <FileCode size={13} />
                  <span><strong>{turn.systemName || draft.name || '未命名设计系统'}</strong><small>DESIGN.md</small></span>
                  <div className="sys-doc-actions">
                    <button type="button" className="home-text-button" onClick={() => void copyText(turn.markdown ?? currentMarkdown, 'DESIGN.md')}><Copy size={11} />复制</button>
                    <button type="button" className="home-text-button" onClick={() => goTo('source')}>查看源文件<ArrowUpRight size={11} /></button>
                  </div>
                </div>
                <details className="sys-doc-preview">
                  <summary>查看生成的 DESIGN.md 内容<ChevronDown size={11} /></summary>
                  <pre><code>{turn.markdown ?? currentMarkdown}</code></pre>
                </details>
              </div>}
              {!!turn.warnings.length && <div className="sys-warn" role="status">
                <strong><TriangleAlert size={11} />已按 AI 返回写入，以下内容需要你修正</strong>
                <ul>{turn.warnings.map((text, index) => <li key={index}>{text}</li>)}</ul>
              </div>}
              {(turn.state === 'failed' || turn.state === 'cancelled') && <button type="button" className="home-text-button" disabled={task.running} onClick={() => { setPrompt(turn.text); input.current?.focus(); }}><RotateCcw size={12} />修改需求后重试</button>}
            </div>
          </article>)}
        </div>
        <div className="sys-composer">
          {(attachments.length > 0 || linkedProject) && <div className="sys-chips">
            {linkedProject && <span><FolderOpen size={12} /><span title={linkedProject.path}>{linkedProject.name}</span><button type="button" aria-label="取消关联项目" onClick={() => { setLinkedProject(null); onProject(null); }}><X size={11} /></button></span>}
            {attachments.map((file, index) => <span key={`${file.name}-${index}`}><Upload size={12} /><span title={file.name}>{file.name}</span><button type="button" aria-label={`移除附件 ${file.name}`} onClick={() => setAttachments(items => items.filter((_, at) => at !== index))}><X size={11} /></button></span>)}
          </div>}
          <form onSubmit={event => { event.preventDefault(); void send(prompt); }}>
            <div className="sys-composer-box">
              <textarea ref={input} aria-label="描述你需要的设计系统" rows={2} maxLength={6000} value={prompt} disabled={task.running}
                placeholder={blank ? '例如：为在线课程平台做一套明亮、友好的设计系统…' : '调整主色、补充组件规则，或让我检查对比度…'}
                onChange={event => setPrompt(event.currentTarget.value)}
                onKeyDown={event => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.shiftKey) return;
                  event.preventDefault(); void send(prompt);
                }} />
              <div className="sys-composer-bar">
                <button type="button" className="home-icon-button" aria-label="附加参考文件" title="附加参考文件（文本 / 样式 / 组件）" disabled={task.running} onClick={() => attachInput.current?.click()}><Plus size={16} /></button>
                <button type="button" className="home-icon-button" aria-label="关联本地项目" title="关联本地项目，提取现有令牌" disabled={task.running} onClick={() => setDialog('project')}><FolderOpen size={15} /></button>
                {task.running
                  ? <button type="button" className="sys-send is-stopping" aria-label="停止生成" title="停止生成" onClick={() => void stop()}><Square size={12} fill="currentColor" /></button>
                  : <button type="submit" className="sys-send" disabled={!prompt.trim()} aria-label="发送给 Agent" title="发送给 Agent（Enter）"><ArrowUp size={15} /></button>}
              </div>
            </div>
          </form>
          <p className="sys-composer-note"><span>Enter 发送 · Shift + Enter 换行</span><span>{config.provider?.name ?? config.name ?? 'Codex CLI'}</span></p>
        </div>
      </aside>
      <main className="sys-detail">
        <nav className="sys-nav" aria-label="设计系统小节">
          {!blank && <label className="sys-nav-search">
            <Search size={13} />
            <input value={query} maxLength={60} spellCheck={false} placeholder="搜索令牌" aria-label="搜索令牌与规范" onChange={event => setQuery(event.currentTarget.value)} />
            {!!query && <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}><X size={11} /></button>}
          </label>}
          {!!changed.length && <div className="sys-nav-note" role="status"><Sparkles size={12} /><span>刚刚更新 {changed.length} 项</span><button type="button" aria-label="清除更新标记" onClick={() => setChanged([])}><X size={11} /></button></div>}
          <div className="sys-nav-list">
            {shown.map(item => {
              // Before the first generation the page has nothing to count: the anchors stay disabled and bare.
              const Icon = item.icon, count = blank ? 0 : q ? hits(item.id) : counts[item.id];
              return <button key={item.id} type="button" className="sys-nav-item" aria-current={active === item.id ? 'true' : undefined}
                disabled={blank && item.id !== 'overview'} title={blank && item.id !== 'overview' ? '生成后可用' : undefined} onClick={() => goTo(item.id)}>
                <Icon size={14} /><span>{item.label}</span>{issueSections.has(item.id) ? <TriangleAlert size={11} className="sys-nav-warn" aria-label="需要修正" /> : null}{count ? <small>{count}</small> : null}
              </button>;
            })}
            {!shown.length && <p className="sys-nav-empty">没有匹配的令牌。</p>}
          </div>
        </nav>
        <div className="sys-detail-scroll" ref={scroller} onScroll={handleSpy}>
          {blank ? <div className="sys-detail-body">
            <div className="sys-blank">
              <span className="sys-blank-mark"><Sparkles size={20} /></span>
              <h2>这套系统还没有内容</h2>
              <p>在左侧描述品牌与产品，或导入 DESIGN.md / 关联本地项目。Agent 生成后，这里会变成可逐项调整的规范页。</p>
              <div className="sys-plan">
                {[['语义配色', 'primary、background、surface、text、muted、border 与状态色'], ['排版阶梯', 'display / title / body / label / caption 与行高字重'], ['间距与圆角', '间距基数、刻度序列与四档圆角'], ['组件规范', '按钮、输入框、卡片的状态与使用规则'], ['使用指南', '布局、可访问性与 Do / Don’t']].map(([title, hint]) => <div key={title}><strong>{title}</strong><small>{hint}</small></div>)}
              </div>
              <div className="sys-blank-actions">
                <button type="button" className="home-secondary-button" onClick={() => importInput.current?.click()}><Upload size={14} />导入 DESIGN.md</button>
                <button type="button" className="home-secondary-button" onClick={() => setDialog('project')}><FolderOpen size={14} />关联本地项目</button>
              </div>
            </div>
          </div> : <div className="sys-detail-body">
            {!shown.length && <p className="sys-hint sys-sec-empty">没有匹配「{query.trim()}」的令牌。</p>}
            <SpecSection id="overview" hidden={!isShown('overview')} title="概览" hint="这套系统长什么样、为谁而做。下面每一项数值都可以就地编辑。" updated={updatedRows.has('identity')}>
              <div className="sys-specimen" style={previewStyle} aria-label="设计系统实时预览">
                <header><span>{draft.name || '未命名设计系统'}</span><small>{bodyRole.size}px 正文 · 间距 {t.space.unit} · 圆角 {t.radius.md}</small></header>
                <h2>为一致的体验而设计。</h2>
                <p>清晰的层级与统一的节奏，让每个界面说同一种语言。</p>
                <div className="ds-button-row">
                  <button type="button" className="ds-primary">主要操作<ArrowUpRight size={13} /></button>
                  <button type="button" className="ds-secondary">次要操作</button>
                  <button type="button" className="ds-primary" disabled>不可用</button>
                </div>
                <label className="ds-input">项目名称<input placeholder="为你的下一个想法命名" /></label>
                <div className="ds-card"><span className="ds-status">进行中</span><h3>下一个好设计</h3><p>从一个清晰的目标开始，用一致的规范把想法变成作品。</p><span className="ds-text-action">查看项目<ArrowUpRight size={13} /></span></div>
              </div>
              <div className="sys-sec-block">
                <span className="sys-sec-label">介绍</span>
                <textarea className="sys-field sys-field-area" rows={2} maxLength={2000} value={draft.description} aria-label="设计系统描述" placeholder="一句话说明这套系统服务谁、传达什么。" onChange={event => update(nextDraft({ description: event.currentTarget.value }))} />
                <p className="sys-meta">{colorKeys.length} 个颜色角色 · {roles.length} 个排版角色 · {draft.components.length} 条组件规范 · {projectScope ? '仅影响当前项目' : `${versions.length} 个已发布版本`}</p>
              </div>
            </SpecSection>
            <SpecSection id="colors" hidden={!isShown('colors')} title="配色" hint="语义角色优先；点击色块取色，或直接改十六进制。" updated={updatedRows.has('color')}>
              <div className="sys-colors">
                {colorKeys.map(key => {
                  const value = colorValue(key);
                  return <div className={`sys-swatch ${matched(key, value) ? 'is-match' : ''}`} key={key} data-search={`${key} ${value}`.toLowerCase()}>
                    <span className="sys-swatch-chip" style={{ background: hex(value) }}>
                      <input type="color" aria-label={`选择 ${key} 颜色`} value={hex(value)} onChange={event => setColor(key, event.currentTarget.value)} />
                    </span>
                    <span className="sys-swatch-meta"><code>{key}</code>
                      <CommitField label={`${key} 色值`} mono value={value.toUpperCase()} normalize={text => text.toUpperCase()} pattern={/^#[0-9A-F]{6}$/} onCommit={next => setColor(key, next)} />
                    </span>
                    {!requiredColors.includes(key) && <button type="button" className="sys-swatch-remove" aria-label={`移除颜色角色 ${key}`} title="移除" onClick={() => removeColor(key)}><X size={10} /></button>}
                  </div>;
                })}
                <button type="button" className="sys-swatch-add" onClick={addColor}><Plus size={13} />添加角色</button>
              </div>
            </SpecSection>
            <SpecSection id="type" hidden={!isShown('type')} title="排版" hint="字号、行高与字重构成阶梯；body 是正文基准。" updated={updatedRows.has('type') || updatedRows.has('font')}
              action={<button type="button" className="home-text-button" onClick={addRole}><Plus size={12} />添加角色</button>}>
              <div className="sys-sec-block">
                <span className="sys-sec-label">字体栈</span>
                <CommitField label="字体栈" mono value={t.typography.family} onCommit={next => setTokens({ ...t, typography: { ...t.typography, family: next } })} />
                <div className="sys-font-presets" role="group" aria-label="内置字体搭配预设">
                  {FONT_PAIRINGS.filter(pairing => pairing.id !== 'system-native').map(pairing => (
                    <button
                      key={pairing.id}
                      type="button"
                      title={`${pairing.description}（${pairing.stack}）`}
                      className={t.typography.family === pairing.stack ? 'is-active' : undefined}
                      onClick={() => setTokens({ ...t, typography: { ...t.typography, family: pairing.stack } })}
                    >
                      {pairing.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sys-sec-block">
                <span className="sys-sec-label">阶梯</span>
                <div className="sys-types">{roles.map(([role, value]) => <div className={`sys-type-row ${matched(role) ? 'is-match' : ''}`} key={role} data-search={role.toLowerCase()}>
                  <span className="sys-type-name"><code>{role}</code>{roles.length > 1 && <button type="button" aria-label={`移除排版角色 ${role}`} title="移除" onClick={() => removeRole(role)}><X size={10} /></button>}</span>
                  <span className="sys-type-sample" style={{ fontSize: `${sampleSize(value.size)}px`, lineHeight: value.lineHeight < 4 ? value.lineHeight : `${Math.min(96, value.lineHeight)}px`, fontWeight: value.weight, letterSpacing: value.letterSpacing === undefined ? undefined : `${value.letterSpacing}px` }}>排版阶梯 Aa</span>
                  <span className="sys-nums">
                    <NumField label="字号" value={value.size} min={4} max={240} onCommit={next => setRole(role, { size: next })} />
                    <NumField label="行高" value={value.lineHeight} min={0.5} max={300} step={0.05} onCommit={next => setRole(role, { lineHeight: next })} />
                    <NumField label="字重" value={value.weight} min={100} max={900} step={50} onCommit={next => setRole(role, { weight: Math.round(next) })} />
                  </span>
                </div>)}</div>
              </div>
            </SpecSection>
            <SpecSection id="spacing" hidden={!isShown('spacing')} title="间距" hint="间距基数与刻度；组件内外的一切留白都按刻度取值。" updated={updatedRows.has('space')}>
              <div className="sys-inline">
                <NumField label="基数" value={t.space.unit} min={1} max={64} onCommit={next => setTokens({ ...t, space: { ...t.space, unit: next } })} />
                <span className="sys-scale">{t.space.scale.map(step => <code key={step}>{step}</code>)}</span>
              </div>
              <p className="sys-hint">刻度由 Agent 按基数推导；需要重排时在对话里说明。</p>
            </SpecSection>
            <SpecSection id="radius" hidden={!isShown('radius')} title="圆角" hint="四档圆角，从控件到容器逐级放大。" updated={updatedRows.has('radius')}>
              <div className="sys-inline">{radiusLabels.map(([key, label]) => <NumField key={key} label={label} value={t.radius[key as 'sm' | 'md' | 'lg' | 'xl'] ?? 0} min={0} max={96} onCommit={next => setRadius(key as 'sm' | 'md' | 'lg' | 'xl', next)} />)}</div>
            </SpecSection>
            <SpecSection id="motion" hidden={!isShown('motion')} title="动效" hint="三档时长；超过 320ms 的过渡容易让操作显得迟钝。" updated={updatedRows.has('motion')}>
              <div className="sys-inline">{([['fast', '快'], ['normal', '常规'], ['slow', '慢']] as const).map(([kind, label]) => <NumField key={kind} label={`${label} ms`} value={t.motion?.duration[kind] ?? (kind === 'fast' ? 120 : kind === 'normal' ? 200 : 320)} min={0} max={2000} onCommit={next => setMotion(kind, next)} />)}</div>
            </SpecSection>
            <SpecSection id="components" hidden={!isShown('components')} title="组件" hint="这些说明随令牌一起进入生成上下文，收敛按钮、输入与容器的做法。" updated={updatedRows.has('components')}
              action={<div className="sys-sec-actions">
                {onOpenComponents && <button type="button" className="home-text-button" onClick={onOpenComponents}>本地组件资源<ArrowUpRight size={12} /></button>}
                <button type="button" className="home-secondary-button" disabled={draft.components.length >= 24} onClick={() => setComponents([...draft.components, { ...defaultComponents[0], name: '新组件' }])}><Plus size={14} />添加规范</button>
              </div>}>
              <div className="sys-components">{draft.components.map((component, index) => <article className={`sys-component ${matched(component.name, component.description) ? 'is-match' : ''}`} key={index} data-search={`${component.name} ${component.description}`.toLowerCase()}>
                <header><span>{String(index + 1).padStart(2, '0')}</span><input aria-label="组件名称" maxLength={120} value={component.name} onChange={event => setComponents(draft.components.map((item, at) => at === index ? { ...item, name: event.currentTarget.value } : item))} /><button type="button" aria-label={`移除组件 ${component.name}`} title="移除" disabled={draft.components.length < 2} onClick={() => setComponents(draft.components.filter((_, at) => at !== index))}><Trash2 size={13} /></button></header>
                <textarea aria-label={`${component.name} 的规范`} rows={3} maxLength={2000} value={component.description} onChange={event => setComponents(draft.components.map((item, at) => at === index ? { ...item, description: event.currentTarget.value } : item))} />
                {component.tokens && <small>{Object.entries(component.tokens).map(([slot, path]) => `${slot} → ${path}`).join(' · ')}</small>}
              </article>)}</div>
            </SpecSection>
            <SpecSection id="guidelines" hidden={!isShown('guidelines')} title="指南" hint="布局、可访问性与 Do / Don’t；与令牌、组件规范一起传给生成 Agent。" updated={updatedRows.has('guidelines')}>
              <textarea className="sys-prose" aria-label="设计与使用指南" rows={12} maxLength={16000} value={draft.guidelines} onChange={event => setGuidelines(event.currentTarget.value)} />
            </SpecSection>
            <SpecSection id="versions" hidden={!isShown('versions')} title="版本" hint="每次发布都是不可变快照；文档固定某个版本后即可复现同一套设计。"
              action={<button type="button" className="home-secondary-button" disabled={publishing || task.running} onClick={() => void publish()}><Upload size={14} />{publishing ? '发布中…' : '发布新版本'}</button>}>
              {publishedRevision && <p className="sys-hint">当前内容与 v{publishedRevision} 一致{publishedRevision === versions[0]?.revision ? '（最新版本）' : ''}。</p>}
              {versions.length ? <ul className="sys-versions">{versions.map(version => <li key={version.revision}>
                <span className="sys-version-tag">v{version.revision}</span>
                <span className="sys-version-meta"><code>{shortHash(version.hash)}</code><small>{stamp(version.publishedAt)}</small></span>
                {version.revision === publishedRevision ? <span className="sys-version-current">当前</span> : <span className="sys-version-meta"><small>{version.payload.name}</small></span>}
              </li>)}</ul> : <p className="sys-hint">还没有发布版本。发布后，新建项目时就能固定这套系统。</p>}
            </SpecSection>
            <SpecSection id="source" hidden={!isShown('source')} title="源文件" hint="原始 DESIGN.md 文档与系统 JSON 结构；随时可查看、复制或导出。"
              action={<div className="sys-sec-actions">
                <div className="sys-source-tabs" role="tablist" aria-label="源文件格式">
                  <button type="button" role="tab" aria-selected={sourceTab === 'markdown'} className={sourceTab === 'markdown' ? 'is-active' : ''} onClick={() => setSourceTab('markdown')}>DESIGN.md</button>
                  <button type="button" role="tab" aria-selected={sourceTab === 'json'} className={sourceTab === 'json' ? 'is-active' : ''} onClick={() => setSourceTab('json')}>system.json</button>
                </div>
                <button type="button" className="home-secondary-button" onClick={() => void copyText(sourceTab === 'markdown' ? currentMarkdown : currentJson, sourceTab === 'markdown' ? 'DESIGN.md' : 'system.json')}><Copy size={13} />复制</button>
                <button type="button" className="home-secondary-button" onClick={exportMarkdown}><Download size={13} />导出 DESIGN.md</button>
              </div>}>
              <pre className="sys-source-view" aria-label={sourceTab === 'markdown' ? 'DESIGN.md 源文件' : 'system.json 源文件'}><code>{sourceTab === 'markdown' ? currentMarkdown : currentJson}</code></pre>
            </SpecSection>
          </div>}
        </div>
      </main>
    </div>
    <input ref={importInput} type="file" hidden accept=".md,.markdown,.css,.scss,.json,.txt,.ts,.tsx,.js,.jsx" aria-label="导入设计系统素材" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) handleImport(file); }} />
    <input ref={attachInput} type="file" hidden accept=".md,.markdown,.css,.scss,.json,.txt,.ts,.tsx,.js,.jsx" aria-label="选择参考文件" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) setAttachments(items => [...items.slice(0, 5), file]); }} />
    {dialog === 'project' && <ProjectDialog project={linkedProject} initialPath={linkedProject?.path ?? project?.path ?? ''} onSelect={next => {
      setDialog(null); setLinkedProject(next); onProject(next);
      if (next) void send('根据代码库中的令牌、字体与组件样式，提取一套设计系统。', { project: next });
    }} onClose={() => setDialog(null)} />}
    {dialog === 'settings' && <div className="rs-overlay"><SettingsApp onClose={() => setDialog(null)} /></div>}
    {dialog === 'delete' && <Dialog title="删除设计系统" onClose={() => setDialog(null)}>
      <p className="sys-hint">删除「{draft.name || '未命名设计系统'}」后，它不会再出现在列表与生成选择中。已发布版本仍保留在本地版本记录里。</p>
      <div className="home-dialog-actions"><button type="button" className="home-secondary-button" onClick={() => setDialog(null)}>取消</button><button type="button" className="home-secondary-button sys-danger" onClick={() => { void flushSave().then(async ok => { if (ok) { await onDelete?.(); setDialog(null); } }).catch(error => setError(String(error))); }}>删除</button></div>
    </Dialog>}
  </section>;
}
