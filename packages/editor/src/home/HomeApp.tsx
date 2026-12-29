import { useEffect, useRef, useState } from 'react';
import type { FormEvent, MouseEventHandler, ReactNode } from 'react';
import { useTitlebar, WindowControls } from '@xtcel/tauri-titlebar';
import { ArrowUpRight, ChevronDown, ChevronRight, Monitor, PanelsTopLeft, ChartColumn, Smartphone, Clock3, FileText, Folder, FolderOpen, House, LayoutGrid, LayoutTemplate, List, LoaderCircle, Menu, Moon, Plus, Search, Settings2, Shapes, SlidersHorizontal, Sun, X } from 'lucide-react';
import { serializeSystem, systemToDraft } from '@rea/design-system';
import { SYSTEM_AGENT_SESSIONS_FILE } from '@rea/document';
import type { DocumentSummary } from '@rea/storage';
import { deleteSystemDraft, ensureSystemVersion, loadSystemDrafts, projectSystemTransaction, saveSystemDraft } from '@rea/storage';
import { EditorWorkspace } from '../EditorApp';
import { useDocument } from '../session/useDocument';
import { Dialog } from '../ui';
import { builtInSystems, defaultPreferences, isPreferences, isSystems, readStored, relativeDate, templates, writeStored } from './data';
import type { DesignSystem, Preferences, Section, View } from './data';
import { BrandMark } from '../components/BrandMark';
import { DocumentCover } from './DocumentCover';
import { StudioArtwork } from './StudioArtwork';
import { ProjectPreview, SystemPreview } from './Previews';
import { HomeComposer, ReferenceProjectsDialog } from './HomeComposer';
import { isDesktop, listenForOpenedFiles, pickDocumentFile } from '../platform';
import { startBridgeClient } from '../bridge/transport';
import type { BridgeRpcContext } from '../bridge/executor';
import { bindOpenShortcut } from '../session/openShortcut';
import { SettingsApp } from '../settings/SettingsApp';
import { openSettingsWindow } from '../settings/window';
import { loadProviders, notifyProvidersChanged, resolveAgentConfig, subscribeProviders } from '../settings/providers';
import { useTheme } from '../session/theme';
import { ProjectDialog } from '../agent/ProjectDialog';
import { DesignSystemPage, parseSystemTurns, serializeSystemTurns } from '../agent/DesignSystemPage';
import { agentRequest } from '../agent/client';
import type { ProjectContext } from '../agent/client';
import { defaultTokens, resolvedSystem, systemSnapshot, withTokens } from '../agent/designSystem';
import { DesignAgentPanel } from '../agent/DesignAgentPanel';
import type { DesignRequest } from '../agent/DesignAgentPanel';

const navigation: { id: Section; label: string; icon: typeof House }[] = [
  { id: 'home', label: '首页', icon: House }, { id: 'projects', label: '全部项目', icon: Folder },
  { id: 'systems', label: '设计系统', icon: Shapes }, { id: 'templates', label: '模板', icon: LayoutTemplate },
];

function IconControl({ label, children, onClick, pressed }: { label: string; children: ReactNode; onClick: MouseEventHandler<HTMLButtonElement>; pressed?: boolean }) {
  return <button type="button" className="home-icon-button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>{children}</button>;
}
function SelectControl({ label, value, onChange, children, icon }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode; icon?: ReactNode }) {
  return <label className="home-select" title={label}>{icon}<select aria-label={label} value={value} onChange={event => onChange(event.currentTarget.value)}>{children}</select><ChevronDown size={12} /></label>;
}

export function HomeApp() {
  const model = useDocument();
  const theme = useTheme();
  const [section, setSection] = useState<Section>('home');
  const [inEditor, setInEditor] = useState(false);
  const latestModel = useRef(model);
  latestModel.current = model;
  const ready = !!model.current;
  const bridgeContextRef = useRef<BridgeRpcContext>({
    latest: () => latestModel.current.latest(),
    transact: tx => latestModel.current.transact(tx),
    selection: () => ({ pageId: latestModel.current.latest()?.manifest.pages[0]?.id ?? null, ids: [] }),
    boundSource: () => latestModel.current.boundSource,
    isBusy: () => false,
    onExternalEdit: summary => {
      latestModel.current.setNotice(`MCP 已更新画布（${summary.changedFiles.length} 个文件）· 可 ⌘Z 撤销`);
    },
  });
  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    void startBridgeClient(() => bridgeContextRef.current).then(unlisten => {
      if (disposed) unlisten(); else stop = unlisten;
    }).catch(() => {});
    return () => { disposed = true; stop?.(); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    let disposed = false;
    let stop: (() => void) | undefined;
    void listenForOpenedFiles(async (file, path) => {
      await latestModel.current.importFile(file, path);
      setInEditor(true);
    }, message => { setError(message); latestModel.current.setNotice(message); }, controller.signal).then(unlisten => {
      if (disposed) unlisten(); else stop = unlisten;
    }).catch(error => { const message = `文件打开初始化失败：${String(error)}`; setError(message); latestModel.current.setNotice(message); });
    return () => { disposed = true; controller.abort(); stop?.(); };
  }, [ready]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [recentExpanded, setRecentExpanded] = useState(true);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>(() => readStored('recent-projects', [], (value): value is string[] => Array.isArray(value) && value.every(id => typeof id === 'string')));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('recent');
  const [views, setViews] = useState<Record<'projects' | 'systems', View>>(() => readStored('views', { projects: 'grid', systems: 'grid' }, (v): v is Record<'projects' | 'systems', View> => !!v && typeof v === 'object' && 'projects' in v && 'systems' in v && ['grid', 'list'].includes(String(v.projects)) && ['grid', 'list'].includes(String(v.systems))));
  const [preferences, setPreferences] = useState(() => readStored('preferences', defaultPreferences, isPreferences));
  const [customSystems, setCustomSystems] = useState<DesignSystem[]>([]);
  const [systemsReady, setSystemsReady] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState(() => readStored('selected-system', 'rea', (v): v is string => typeof v === 'string'));
  const [agentConfig, setAgentConfig] = useState(() => resolveAgentConfig(loadProviders()));
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => subscribeProviders(() => {
    // 设置窗口改动后同步当前窗口：提供商、创作偏好与当前模型。
    setAgentConfig(resolveAgentConfig(loadProviders()));
    setPreferences(current => {
      const next = readStored('preferences', defaultPreferences, isPreferences);
      return JSON.stringify(current) === JSON.stringify(next) ? current : next;
    });
  }), []);
  const [project, setProject] = useState<ProjectContext | null>(null);
  const [preparing, setPreparing] = useState(false);
  const sending = useRef(false);
  const [prompt, setPrompt] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [referenceProjects, setReferenceProjects] = useState<DocumentSummary[]>([]);
  const [designRequest, setDesignRequest] = useState<{ documentId: string; request: DesignRequest } | null>(null);
  const [dialog, setDialog] = useState<'project' | 'directory' | 'references' | null>(null);
  const [activeSystem, setActiveSystem] = useState<DesignSystem | null>(null);
  const [systemScope, setSystemScope] = useState<'library' | 'project'>('library');
  const editingDocumentId = useRef('');
  const [newSystem, setNewSystem] = useState(false);
  const [newName, setNewName] = useState('');
  const projectSearch = useRef<HTMLInputElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const mobileDialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLElement>(null);
  const systems = [...builtInSystems, ...customSystems];
  const currentSystem = systems.find(item => item.id === selectedSystem) ?? systems[0];
  const usableSystems = systems.filter(item => resolvedSystem(item).published);
  const activeNav = navigation.find(item => item.id === section)!;
  const titlebar = useTitlebar({ desktopOnly: true });
  useEffect(() => {
    let active = true;
    let legacy: Storage | undefined;
    try { legacy = window.localStorage; } catch { /* IndexedDB remains usable when localStorage is unavailable. */ }
    void loadSystemDrafts(model.storage, legacy).then(items => {
      if (active) { setCustomSystems(items); setSystemsReady(true); }
    }).catch(error => { if (active) setError(`系统库读取失败：${String(error)}`); });
    return () => { active = false; };
  }, [model.storage]);
  const recentDocuments = [...documents].sort((a, b) => {
    const first = recentIds.indexOf(a.id), second = recentIds.indexOf(b.id);
    return (first < 0 ? Infinity : first) - (second < 0 ? Infinity : second) || b.updatedAt.localeCompare(a.updatedAt);
  });

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey ||
          !projectSearch.current || document.querySelector('dialog[open], [role="menu"], .rs-overlay')) return;
      event.preventDefault();
      projectSearch.current.focus();
      projectSearch.current.select();
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);
  const openLocal = useRef<() => void>(() => {});
  const opening = useRef(false);
  openLocal.current = openLocalFile;
  useEffect(() => {
    if (inEditor || activeSystem) return;
    return bindOpenShortcut(window, {
      onOpen: () => openLocal.current(),
      isBlocked: () => !!document.querySelector('dialog[open], [role="menu"]'),
    });
  }, [inEditor, activeSystem]);
  useEffect(() => {
    const id = model.current?.manifest.id;
    if (!id) return;
    setRecentIds(previous => {
      if (previous[0] === id) return previous;
      const next = [id, ...previous.filter(item => item !== id)].slice(0, 20);
      writeStored('recent-projects', next); return next;
    });
  }, [model.current?.manifest.id]);
  useEffect(() => { writeStored('selected-system', selectedSystem); }, [selectedSystem]);
  // Built-ins ship as code constants; register them once so a document can pin them like any published version.
  useEffect(() => {
    let active = true;
    void (async () => {
      for (const item of [...builtInSystems, ...customSystems]) {
        if (!active) return;
        try {
          const snapshot = systemSnapshot(item);
          if (!snapshot.ref.draft) await ensureSystemVersion(model.storage, snapshot.pkg, snapshot.ref.revision ?? 1);
        } catch { /* A malformed local record must not block the workspace. */ }
      }
    })();
    return () => { active = false; };
  }, [model.storage, customSystems]);
  useEffect(() => {
    if (!/^(\/|[a-z]:\\)/i.test(preferences.directory)) return;
    let active = true;
    void agentRequest<ProjectContext>('project', { path: preferences.directory }).then(p => { if (active) setProject(p); }).catch(() => {});
    return () => { active = false; };
  }, [preferences.directory]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void model.storage.listDocuments().then(items => { if (active) { setDocuments(items); setLoading(false); } }).catch(() => { if (active) { setError('无法读取本地项目，请刷新页面重试。'); setLoading(false); } });
    return () => { active = false; };
  }, [model.storage, model.current, inEditor]);
  // 在线 demo：#demo 直接打开内置示例，让访客第一眼看到可编辑的设计稿。
  useEffect(() => {
    if (!ready || loading || inEditor) return;
    if (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] !== 'demo') return;
    let active = true;
    void (async () => {
      const installed = await model.storage.getMeta<string>('desktop:app-design:v1');
      const target = documents.find(doc => doc.id === installed) ?? documents[0];
      if (!active || !target) return;
      history.replaceState(null, '', `${location.pathname}${location.search}`);
      openProject(target.id);
    })();
    return () => { active = false; };
  }, [ready, loading, inEditor, documents, model.storage]);
  useEffect(() => {
    const dialog = mobileDialog.current;
    if (mobileMenu && dialog && !dialog.open) dialog.showModal();
    if (!mobileMenu && dialog?.open) dialog.close();
    const closeOnDesktop = () => { if (window.innerWidth > 760) setMobileMenu(false); };
    window.addEventListener('resize', closeOnDesktop);
    return () => window.removeEventListener('resize', closeOnDesktop);
  }, [mobileMenu]);

  function navigate(next: Section) {
    setSection(next); setSearch(''); setSort('recent'); setMobileMenu(false); content.current?.scrollTo(0, 0);
  }
  async function openSettings() {
    setMobileMenu(false);
    if (await openSettingsWindow() === 'in-app') setSettingsOpen(true);
  }
  function updatePreferences(next: Partial<Preferences>) {
    const updated = { ...preferences, ...next }; setPreferences(updated);
    if (!writeStored('preferences', updated)) setError('浏览器未能保存设置；本次会话仍可继续使用。');
    window.dispatchEvent(new CustomEvent('rea:preferences'));
    notifyProvidersChanged();
  }
  function changeView(view: View) {
    const next = { ...views, [section === 'systems' ? 'systems' : 'projects']: view }; setViews(next); writeStored('views', next);
  }
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); } catch (error) { setError(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }
  function openProject(id: string) { setMobileMenu(false); void run(async () => { await model.open(id); setInEditor(true); }); }
  /** 打开磁盘上的 .reaui（桌面版走原生对话框并记住路径，网页版退化为文件选择）。 */
  function openLocalFile() {
    // 原生对话框打开期间页面仍然响应；用 ref 而不是 busy 挡住连按 ⌘O 的第二次调用。
    if (busy || opening.current) return;
    opening.current = true;
    setMobileMenu(false);
    void run(async () => {
      try {
        const picked = await pickDocumentFile();
        if (!picked) return;
        await model.importFile(picked.file, picked.path);
        setInEditor(true);
      } finally { opening.current = false; }
    });
  }
  function openLocalFolder() {
    if (busy || opening.current || !isDesktop()) return;
    opening.current = true;
    setMobileMenu(false);
    void run(async () => {
      try {
        if (await model.openFolder()) setInEditor(true);
      } finally { opening.current = false; }
    });
  }
  function showCreate(kind: 'project' | 'system') {
    if (kind === 'system') {
      setSystemScope('library');
      navigate('systems');
      // A new system starts empty on purpose: the page opens as an AI conversation, not a form.
      setNewSystem(true);
      setActiveSystem(withTokens({ id: crypto.randomUUID(), name: '', description: '', color: defaultTokens.color.primary, colors: [], published: false }, defaultTokens));
    } else { setNewName(''); setDialog('project'); }
  }
  function createProject(event: FormEvent) {
    event.preventDefault(); if (!newName.trim()) return;
    void run(async () => {
      if (!systemsReady) throw new Error('设计系统库尚未就绪，请稍后重试。');
      await model.create(newName.trim(), systemSnapshot(currentSystem).pkg);
      setDialog(null); setInEditor(true);
    });
  }
  async function saveSystem(system: DesignSystem) {
    if (systemScope === 'project') {
      const session = model.latest();
      if (!session || session.manifest.id !== editingDocumentId.current) throw new Error('项目已切换，请重新打开设计系统。');
      const transaction = projectSystemTransaction(session, system);
      // Validate before handing it to the model, which reports UI errors as a boolean.
      session.commit(transaction);
      if (!model.transact(transaction)) throw new Error('未能保存项目设计系统，请重试。');
      return;
    }
    if (!isSystems([system])) throw new Error('设计系统令牌不合法，请检查颜色是否为六位十六进制、排版与圆角是否在允许范围内。');
    await saveSystemDraft(model.storage, system);
    setCustomSystems(items => [...items.filter(item => item.id !== system.id), system]);
    setActiveSystem(system);
    if (!system.published && selectedSystem === system.id) setSelectedSystem('rea');
  }
  async function send() {
    if (!prompt.trim() || sending.current || busy) return;
    sending.current = true; setPreparing(true);
    const text = prompt.trim();
    setError('');
    try {
      if (!systemsReady) throw new Error('设计系统库尚未就绪，请稍后重试。');
      const document = await model.create(text.split('\n')[0].slice(0, 48), systemSnapshot(currentSystem).pkg);
      setDesignRequest({ documentId: document.id, request: { id: crypto.randomUUID(), text, attachments, references: referenceProjects, project } });
      setPrompt(''); setAttachments([]); setReferenceProjects([]); setInEditor(true);
    } catch (error) {
      const reply = error instanceof Error ? error.message : String(error);
      setError(reply);
    } finally { sending.current = false; setPreparing(false); }
  }
  function useTemplate(value: string) { navigate('home'); setPrompt(value); requestAnimationFrame(() => composer.current?.focus()); }

  async function openComponentAssets(){if(!model.current)return;await model.storage.setMeta('editor-open-assets',{documentId:model.current.manifest.id});setInEditor(true);}
  function editProjectSystem() {
    const session = model.latest(); if (!session) return;
    editingDocumentId.current = session.manifest.id;
    setSystemScope('project'); setNewSystem(!session.system);
    setActiveSystem(session.system ? systemToDraft(session.system) : withTokens({ id: crypto.randomUUID(), name: '', description: '', color: '', colors: [], published: false }, structuredClone(defaultTokens)));
  }
  if (activeSystem) return <DesignSystemPage
    system={activeSystem}
    isNew={newSystem}
    isBuiltIn={systemScope === 'library' && builtInSystems.some(item => item.id === activeSystem.id)}
    projectScope={systemScope === 'project' ? {
      name: model.current!.manifest.name, snapshot: model.current!.system,
      history: parseSystemTurns(model.current!.files[SYSTEM_AGENT_SESSIONS_FILE]),
      onHistory: turns => {
        if (model.latest()?.manifest.id !== editingDocumentId.current) throw new Error('项目已切换，已停止写入系统会话。');
        if (!model.writeMetadata(SYSTEM_AGENT_SESSIONS_FILE, serializeSystemTurns(turns))) throw new Error('未能保存项目系统会话，请重试。');
      },
      onSaveToLibrary: async draft => {
        const copy = { ...draft, id: crypto.randomUUID(), name: `${draft.name} 副本`, example: false, revision: undefined, hash: undefined, schemaVersion: 2 };
        await saveSystemDraft(model.storage, copy);
        setCustomSystems(items => [...items, copy]);
      },
    } : undefined}
    storage={model.storage}
    config={agentConfig}
    project={project}
    onProject={next => { setProject(next); updatePreferences({ directory: next?.path ?? '' }); }}
    onSave={saveSystem}
    onUse={async system => { await saveSystem(system); if (systemScope === 'library') { setSelectedSystem(system.id); navigate('home'); } setNewSystem(false); setActiveSystem(null); setSystemScope('library'); }}
    onClose={() => { setNewSystem(false); setActiveSystem(null); setSystemScope('library'); }}
    onOpenComponents={() => { setNewSystem(false); setActiveSystem(null); setSystemScope('library'); void openComponentAssets(); }}
    onDelete={systemScope === 'library' && customSystems.some(item => item.id === activeSystem.id) ? async () => {
      await deleteSystemDraft(model.storage, activeSystem.id);
      setCustomSystems(items => items.filter(item => item.id !== activeSystem.id));
      if (selectedSystem === activeSystem.id) setSelectedSystem('rea');
      setNewSystem(false); setActiveSystem(null);
    } : undefined}
  />;
  if (inEditor) return <EditorWorkspace model={model} bridgeContextRef={bridgeContextRef} onEditSystem={editProjectSystem} systemChoices={usableSystems} onHome={() => { setDesignRequest(null); setInEditor(false); navigate('home'); }} agent={canvas => <DesignAgentPanel model={model} canvas={canvas} initialRequest={designRequest && designRequest.documentId === model.current?.manifest.id ? designRequest.request : undefined} config={agentConfig} onEditSystem={editProjectSystem} systems={usableSystems} onSystem={id => {
    try { const selected = systems.find(item => item.id === id); if (selected) model.transact({ label: '采用项目设计系统', ops: [{ type: 'system', source: serializeSystem(systemSnapshot(selected).pkg) }] }); }
    catch (error) { model.setNotice(String(error)); }
  }} project={project} onProject={next => { setProject(next); updatePreferences({ directory: next?.path ?? '' }); }} sendKey={preferences.sendKey} />} />;

  const filteredDocuments = documents.filter(doc => doc.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'zh-CN') : b.updatedAt.localeCompare(a.updatedAt));
  const filteredSystems = systems.filter(system => `${system.name} ${system.description}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'zh-CN') : 0);
  const navContent = <>
    <div className="home-brand" {...titlebar.dragProps}><button type="button" onClick={() => navigate('home')} aria-label="REA UI 首页"><BrandMark /><span className="home-wordmark">ReaUI</span></button><span className="home-mobile-close"><IconControl label="关闭导航" onClick={() => setMobileMenu(false)}><X size={18} /></IconControl></span></div>
    <nav className="home-navigation" aria-label="主导航">{navigation.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={`home-nav-item ${section === id ? 'is-active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={18} /><span>{label}</span>{id === 'projects' && <span className="home-nav-count">{documents.length}</span>}</button>)}</nav>
    <div className="home-recent-nav"><button type="button" className="home-recent-heading" aria-expanded={recentExpanded} aria-controls="home-sidebar-recents" onClick={() => setRecentExpanded(!recentExpanded)}><Clock3 size={15} /><span>最近项目</span><ChevronDown size={13} className={recentExpanded ? '' : 'is-collapsed'} /></button>{recentExpanded && <div id="home-sidebar-recents">{recentDocuments.slice(0, 5).map(doc => <button type="button" key={doc.id} disabled={busy} className="home-recent-item" onClick={() => openProject(doc.id)} title={doc.name}><FileText size={15} /><span>{doc.name}</span></button>)}{!documents.length && <p className="home-sidebar-empty">{loading ? '正在读取项目…' : '创建项目后会显示在这里'}</p>}</div>}</div>
    <button type="button" className="home-workspace-switch" onClick={() => void openSettings()} aria-label="本地工作空间设置">
      <span className="home-workspace-avatar"><Monitor size={17} /></span>
      <span><strong>本地工作空间</strong><small>项目保存在此设备</small></span><Settings2 size={17} />
    </button>
  </>;

  function projectCollection(items: DocumentSummary[], home = false) {
    const view = views.projects;
    return <div className={`home-collection is-${view}`} aria-label={home ? '最近项目列表' : '项目列表'} aria-busy={loading || busy}>
      {items.map(doc => <button type="button" className="home-project-card" key={doc.id} disabled={busy} onClick={() => openProject(doc.id)}>
        <DocumentCover doc={doc} storage={model.storage} />
        <div className="home-card-info"><span className="home-card-title"><FileText size={15} /><span className="home-file-name" title={doc.name}>{doc.name}</span></span><span className="home-card-description">{relativeDate(doc.updatedAt)}</span></div>
        {view === 'list' && <span className="home-list-time">本地项目</span>}
        <ArrowUpRight size={16} className="home-card-arrow" />
      </button>)}
      {home && view === 'grid' && items.length < 3 && <button type="button" className="home-new-project" disabled={busy} onClick={() => showCreate('project')}><span><Plus size={21} /></span><strong>新建空白项目</strong></button>}
      {home && view === 'grid' && items.length < 2 && <button type="button" className="home-new-project home-template-start" onClick={() => navigate('templates')}>
        <span><LayoutTemplate size={20} /></span><strong>从模板开始</strong>
      </button>}
    </div>;
  }

  const projectViews = <div className="home-view-switch" role="group" aria-label="显示方式">
    <IconControl label="网格视图" pressed={views.projects === 'grid'} onClick={() => changeView('grid')}><LayoutGrid size={16} /></IconControl>
    <IconControl label="列表视图" pressed={views.projects === 'list'} onClick={() => changeView('list')}><List size={17} /></IconControl>
  </div>;
  const composerUI = <HomeComposer workspace inputRef={composer} prompt={prompt} onPrompt={setPrompt} onSend={() => void send()} onStop={() => {}} sendKey={preferences.sendKey} running={false} preparing={preparing} busy={busy} systems={usableSystems} selectedSystem={currentSystem.id} onSystem={setSelectedSystem} config={agentConfig} onAgentSettings={() => void openSettings()} project={project} onProject={() => setDialog('directory')} attachments={attachments} onAttach={() => attachmentInput.current?.click()} onRemoveAttachment={index => setAttachments(files => files.filter((_, i) => i !== index))} references={referenceProjects} onReferences={() => setDialog('references')} onRemoveReference={id => setReferenceProjects(items => items.filter(doc => doc.id !== id))} />;

  return <div className="home-shell">
    <a className="home-skip-link" href="#home-content">跳转到内容</a>
    <aside className="home-sidebar" data-macos-inset={titlebar.showTrafficLightSpacer ? 'true' : undefined}>{!mobileMenu && navContent}</aside>
    <dialog ref={mobileDialog} className="home-mobile-nav" aria-label="工作空间导航" onCancel={event => { event.preventDefault(); setMobileMenu(false); }} onClick={event => { if (event.target === event.currentTarget) setMobileMenu(false); }}><div className="home-mobile-nav-inner">{mobileMenu && navContent}</div></dialog>
    <div className="home-main">
      <header className="home-topbar" data-win-controls={titlebar.showWindowsControls ? 'true' : undefined} {...titlebar.dragProps}>
        {titlebar.showTrafficLightSpacer && <span className="home-traffic-spacer" style={{ width: titlebar.trafficLightSpacerWidth }} />}
        <span className="home-mobile-menu"><IconControl label="打开导航" onClick={() => setMobileMenu(true)}><Menu size={20} /></IconControl></span>
        {section === 'home' ? <label className="home-search home-project-search">
          <Search size={16} />
          <input ref={projectSearch} aria-label="搜索项目" placeholder="搜索项目" value={search} onChange={event => setSearch(event.currentTarget.value)}
            onKeyDown={event => { if (event.key === 'Escape') { setSearch(''); event.currentTarget.blur(); } }} />
          {search ? <button type="button" aria-label="清空搜索" onClick={() => setSearch('')}><X size={14} /></button> :
            <kbd>{/mac/i.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>}
        </label> : <span className="home-breadcrumb">工作空间<ChevronRight size={13} /><strong>{activeNav.label}</strong></span>}
        <div className="home-top-actions">
          <IconControl label={theme.resolved === 'dark' ? '切换到浅色模式' : '切换到深色模式'} onClick={event => theme.toggle(event.currentTarget)}>{theme.resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</IconControl>
          {isDesktop() && <button type="button" className="home-secondary-button home-open-folder" disabled={busy} title="打开本地解包设计目录" aria-label="打开文件夹" onClick={openLocalFolder}><Folder size={15} /><span>打开文件夹</span></button>}<button type="button" className="home-secondary-button home-open-file" disabled={busy} title="打开本地 .reaui 设计文件（⌘/Ctrl+O）" aria-label="打开本地 .reaui 设计文件" onClick={openLocalFile}><FolderOpen size={15} /><span>打开文件</span></button>
          {section === 'home' && <button type="button" className="home-primary-button" disabled={busy} onClick={() => showCreate('project')}><Plus size={16} />新建项目</button>}
        </div>
        {titlebar.showWindowsControls && <WindowControls isMaximized={titlebar.windowState.isMaximized} maximizeButtonRef={titlebar.maximizeButtonRef} onMinimize={titlebar.minimize} onToggleMaximize={titlebar.toggleMaximize} onClose={titlebar.close} labels={{ minimize: '最小化', maximize: '最大化', restore: '向下还原', close: '关闭' }} />}
      </header>
      <main ref={content} id="home-content" className="home-content" tabIndex={-1}>
        {error && <div className="home-error" role="alert"><span>{error}</span><IconControl label="关闭错误提示" onClick={() => setError('')}><X size={16} /></IconControl></div>}
        {section === 'home' ? <div className="home-overview">
          {search.trim() ? <section className="home-results">
            <header className="home-section-heading"><h1>搜索结果 · {filteredDocuments.length}</h1>{projectViews}</header>
            {filteredDocuments.length ? projectCollection(filteredDocuments) : <EmptyState search={search} label="项目" onClear={() => setSearch('')} />}
          </section> : <>
            <section className="home-idea" aria-labelledby="home-idea-title">
              <StudioArtwork />
              <div className="home-idea-inner">
                <h1 id="home-idea-title">今天想设计什么？</h1>
                {composerUI}
                <div className="home-prompt-suggestions">
                  {templates.map(template => {
                    const Icon = template.id === 'website' ? PanelsTopLeft : template.id === 'dashboard' ? ChartColumn : Smartphone;
                    return <button type="button" key={template.id} onClick={() => { setPrompt(template.prompt); composer.current?.focus(); }}>
                      <Icon size={15} /><span>{template.name}</span>
                    </button>;
                  })}
                </div>
              </div>
            </section>
            <section className="home-recent-projects" aria-labelledby="home-recent-title">
              <header className="home-section-heading">
                <h2 id="home-recent-title">最近项目</h2>
                <button type="button" className="home-text-button" onClick={() => navigate('projects')}>全部项目 <ChevronRight size={14} /></button>
                {projectViews}
              </header>
              {loading ? <div className="home-loading" role="status"><LoaderCircle size={17} />正在读取本地项目…</div>
                : !recentDocuments.length && views.projects === 'list' ? <EmptyState search="" label="项目" onClear={() => setSearch('')} onCreate={() => showCreate('project')} />
                : projectCollection(recentDocuments.slice(0, 6), true)}
            </section>
          </>}
        </div> : <section className="home-library">
          <div className="home-page-heading"><div><h1>{activeNav.label}</h1><p>{section === 'projects' ? '把灵感留在这里，随时回来继续。' : section === 'systems' ? '用一致的设计语言，让每一次创作更从容。' : '从一个好的起点，开始你的下一个设计。'}</p></div>{section !== 'templates' && <button type="button" className="home-primary-button" disabled={busy} onClick={() => showCreate(section === 'systems' ? 'system' : 'project')}><Plus size={16} />{section === 'systems' ? '新建设计系统' : '新建项目'}</button>}</div>
          <div className="home-library-toolbar">{section==='systems'&&<button type="button" className="home-secondary-button" onClick={()=>void openComponentAssets()}>本地组件资源</button>}<label className="home-search"><Search size={16} /><input aria-label={`搜索${activeNav.label}`} placeholder={section === 'projects' ? '搜索项目…' : section === 'systems' ? '搜索设计系统…' : '搜索模板…'} value={search} onChange={event => setSearch(event.currentTarget.value)} />{search && <button type="button" aria-label="清空搜索" onClick={() => setSearch('')}><X size={14} /></button>}</label><div className="home-toolbar-right">{section !== 'templates' && <><SelectControl label="排序方式" value={sort} onChange={setSort} icon={<SlidersHorizontal size={13} />}><option value="recent">{section === 'projects' ? '最近更新' : '默认排序'}</option><option value="name">名称排序</option></SelectControl><span className="home-control-divider" /><div className="home-view-switch" role="group" aria-label="显示方式"><IconControl label="网格视图" pressed={views[section] === 'grid'} onClick={() => changeView('grid')}><LayoutGrid size={16} /></IconControl><IconControl label="列表视图" pressed={views[section] === 'list'} onClick={() => changeView('list')}><List size={17} /></IconControl></div></>}</div></div>
          <div className="home-library-count">{section === 'projects' ? `${filteredDocuments.length} 个项目` : section === 'systems' ? `${filteredSystems.length} 个设计系统` : '示例模板 · 点击填入设计需求'}</div>
          {section === 'projects' ? loading ? <div className="home-loading" role="status"><LoaderCircle size={18} />正在读取本地项目…</div> : filteredDocuments.length ? projectCollection(filteredDocuments) : <EmptyState search={search} label="项目" onClear={() => setSearch('')} onCreate={() => showCreate('project')} />
            : section === 'systems' ? filteredSystems.length ? <div className={`home-collection is-${views.systems}`} aria-label="设计系统列表">{filteredSystems.map(system => <button type="button" key={system.id} className="home-project-card home-system-card" onClick={() => { setNewSystem(false); setActiveSystem(system); }}><SystemPreview system={system} /><div className="home-card-info"><span className="home-card-title">{system.name}{currentSystem.id === system.id && <span className="home-current-badge">新建默认</span>}</span><span className="home-card-description">{resolvedSystem(system).published ? system.description : `草稿 · ${system.description || '等待配置'}`}</span></div><ArrowUpRight className="home-card-arrow" size={16} /></button>)}</div> : <EmptyState search={search} label="设计系统" onClear={() => setSearch('')} onCreate={() => showCreate('system')} />
              : <div className="home-collection is-grid">{templates.filter(template => template.name.includes(search) || template.description.includes(search)).map(template => <button type="button" key={template.id} className="home-project-card" onClick={() => useTemplate(template.prompt)}><ProjectPreview kind={template.id} /><div className="home-card-info"><span className="home-card-title">{template.name}<span className="home-example-badge">示例</span></span><span className="home-card-description">{template.description}</span></div><ArrowUpRight className="home-card-arrow" size={16} /></button>)}{!templates.some(template => template.name.includes(search) || template.description.includes(search)) && <EmptyState search={search} label="模板" onClear={() => setSearch('')} />}</div>}
        </section>}
      </main>
    </div>
    <input ref={attachmentInput} hidden type="file" multiple accept=".reaui,.md,.txt,.css,.json,.tsx,.jsx,.ts,.js" aria-label="选择参考文件" onChange={event => { const files = Array.from(event.currentTarget.files ?? []); if (attachments.length + referenceProjects.length + files.length > 6) setError('参考文件和引用项目合计最多 6 项。'); else setAttachments(items => [...items, ...files]); event.currentTarget.value = ''; }} />
    {dialog === 'references' && <ReferenceProjectsDialog documents={documents} selected={referenceProjects} limit={Math.max(0, 6 - attachments.length)} onConfirm={next => { setReferenceProjects(next); setDialog(null); }} onClose={() => setDialog(null)} />}
    {dialog === 'directory' && <ProjectDialog project={project} initialPath={preferences.directory} onSelect={next => { setProject(next); updatePreferences({ directory: next?.path || '' }); setDialog(null); }} onClose={() => setDialog(null)} />}
    {dialog === 'project' && <Dialog title="新建项目" onClose={() => { if (!busy) setDialog(null); }}><form className="home-create-form" onSubmit={createProject}><label>项目名称<input autoFocus value={newName} maxLength={120} disabled={busy} placeholder="给你的新想法起个名字" onChange={event => setNewName(event.currentTarget.value)} required /></label>{error && <p className="home-inline-error" role="alert">{error}</p>}<div className="home-dialog-actions"><button type="button" className="home-secondary-button" disabled={busy} onClick={() => setDialog(null)}>取消</button><button type="submit" className="home-primary-button" disabled={busy || !newName.trim()}>{busy ? <LoaderCircle size={15} /> : <Plus size={15} />}{busy ? '正在创建…' : '创建并打开'}</button></div></form></Dialog>}
    {busy && <div className="home-busy" role="status"><LoaderCircle size={15} />正在处理项目…</div>}
    {settingsOpen && <div className="rs-overlay"><SettingsApp onClose={() => setSettingsOpen(false)} /></div>}
  </div>;
}

function EmptyState({ search, label, onClear, onCreate }: { search: string; label: string; onClear: () => void; onCreate?: () => void }) {
  return <div className="home-empty"><Search size={27} strokeWidth={1.5} /><h2>{search ? `没有找到相关${label}` : `还没有${label}`}</h2><p>{search ? '换个关键词，或清除搜索后查看全部。' : `从创建第一个${label}开始。`}</p><button type="button" className="home-secondary-button" onClick={search ? onClear : onCreate}>{search ? '清除搜索' : `新建${label}`}{search ? <X size={14} /> : <Plus size={14} />}</button></div>;
}
