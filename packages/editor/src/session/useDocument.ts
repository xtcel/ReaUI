import { useEffect, useRef, useState } from 'react';
import { DocumentSession } from '@rea/document';
import type { SourceOperation, Transaction } from '@rea/document';
import { AutoSaver, StorageService, bootstrapStorage, buildFolderSnapshot, computeFolderDelta, createDefaultV2Document, exportReaui, folderAssetsToRecords, importReaui, matchesReauiDocument, migrateV1ToV2, normalizeSourceBindings, recordFromFiles, recordsToFolderAssets, validateFolderFiles } from '@rea/storage';
import type { AssetRecord, DocumentRecord, DocumentSourceBinding, DocumentSourceKind, FolderSnapshot, LocalSystemVersion, SaveStatus } from '@rea/storage';
import type { DesignSystemPackage } from '@rea/design-system';
import { withDocumentMetadata } from './metadata';
import { applyAgentSnapshot } from './agent';
import { applyExternalFolderSnapshot, sameFolderAssets, toFolderDeltaPayload } from './folderSync';
import { isDesktop, listenForExitRequests, listenForFolderChanges, pickFolder, readFolderDocument, saveBoundDocument, saveDocument, saveFolderAs, saveFolderDelta, watchFolder } from '../platform';
import type { FolderDocument, SavedDocument } from '../platform';

/** 每个文档对应的 .reaui 或目录工作区绑定（仅桌面版；浏览器版没有路径）。 */
const SOURCE_FILES_KEY = 'document-files';

export type FolderSyncIssue =
  | { kind: 'invalid'; message: string; path: string }
  | { kind: 'conflict'; message: string; path: string };

export function useDocument() {
  const [storage] = useState(() => new StorageService());
  const [current, setCurrent] = useState<DocumentSession | null>(null);
  const latest = useRef<DocumentSession | null>(null);
  const saver = useRef<AutoSaver | null>(null);
  const record = useRef<DocumentRecord | null>(null);
  const initialization = useRef<Promise<DocumentRecord> | null>(null);
  const [notice, setNotice] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const sourcePaths = useRef<Record<string, DocumentSourceBinding>>({});
  const [sourcePathMap, setSourcePathMap] = useState<Record<string, DocumentSourceBinding>>({});
  const folderSnapshots = useRef<Map<string, FolderSnapshot>>(new Map());
  const [folderSyncIssue, setFolderSyncIssueState] = useState<FolderSyncIssue | null>(null);
  const folderSyncIssueRef = useRef<FolderSyncIssue | null>(null);
  function setFolderSyncIssue(next: FolderSyncIssue | null) {
    folderSyncIssueRef.current = next;
    setFolderSyncIssueState(next);
  }
  const folderReloadQueue = useRef<Promise<void>>(Promise.resolve());
  const diskSyncing = useRef<Promise<void>>(Promise.resolve());
  const skipDiskSync = useRef(0);
  const savingFile = useRef<Promise<boolean> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const assetLoad = useRef<Promise<AssetRecord[]>>(Promise.resolve([]));
  const urls = useRef<Record<string, string>>({});
  const assetGeneration = useRef(0);
  function status(value: SaveStatus, message?: string) { setSaveStatus(value); if (message) setNotice(message); }
  /** 保存成功的提示要自己消失：它是操作回执，不是需要手动关闭的错误。 */
  function flash(message: string) {
    setNotice(message);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setNotice(current => current === message ? '' : current), 2400);
  }
  async function writeBoundArchive(doc: DocumentRecord, binding: DocumentSourceBinding): Promise<void> {
    if (!isDesktop()) return;
    if (binding.kind === 'folder') {
      if (folderSyncIssueRef.current?.kind === 'conflict' && folderSyncIssueRef.current.path === binding.path) return;
      const assets = record.current?.id === doc.id ? await assetLoad.current : await storage.getAssets(doc.id);
      const folderAssets = await recordsToFolderAssets(assets);
      const prev = folderSnapshots.current.get(doc.id) ?? null;
      const delta = computeFolderDelta(prev, doc.files, folderAssets);
      if (!delta.upsertFiles.length && !delta.upsertAssets.length && !delta.removePaths.length) return;
      const result = await saveFolderDelta(doc.id, binding.path, toFolderDeltaPayload(delta));
      if (result === 'unavailable') {
        await rememberSourceBinding(doc.id, null);
        if (record.current?.id === doc.id) void watchFolder(null);
        setNotice('原设计目录已移动或不可用，自动写回已停止；请通过「另存为文件夹…」重新指定目录。');
        return;
      }
      folderSnapshots.current.set(doc.id, buildFolderSnapshot(doc.files, folderAssets));
      if (folderSyncIssueRef.current?.kind === 'invalid' && folderSyncIssueRef.current.path === binding.path) {
        setFolderSyncIssue(null);
      }
      return;
    }
    const assets = record.current?.id === doc.id ? await assetLoad.current : await storage.getAssets(doc.id);
    const bytes = await exportReaui({ files: doc.files }, assets);
    const blob = new Blob([new Uint8Array(bytes)], { type: 'application/vnd.reaui+zip' });
    const result = await saveBoundDocument(blob, { id: doc.id, path: binding.path });
    if (result === 'unavailable') {
      await rememberSourceBinding(doc.id, null);
      setNotice('原 .reaui 文件已移动或删除，自动写回已停止；请按 ⌘S 重新指定保存位置。');
    }
  }
  function syncDisk(doc: DocumentRecord): Promise<void> {
    const binding = sourcePaths.current[doc.id];
    if (skipDiskSync.current > 0 || !isDesktop() || !binding) return Promise.resolve();
    const task = diskSyncing.current.then(() => writeBoundArchive(doc, binding));
    diskSyncing.current = task.catch(() => {});
    return task;
  }
  async function flush(): Promise<void> {
    await saver.current?.flush();
    await diskSyncing.current;
  }
  function replaceAssetsState(docId: string, assets: AssetRecord[]) {
    const generation = ++assetGeneration.current;
    Object.values(urls.current).forEach(URL.revokeObjectURL);
    urls.current = {};
    assetLoad.current = Promise.resolve(assets);
    if (record.current?.id !== docId || generation !== assetGeneration.current) return;
    const next = Object.fromEntries(assets.map(asset => [asset.path, URL.createObjectURL(asset.blob)]));
    urls.current = next;
    setAssetUrls(next);
  }
  async function applyDiskPayload(docId: string, folderPath: string, payload: FolderDocument, persistAssets: boolean): Promise<boolean> {
    const session = latest.current;
    const doc = record.current;
    if (!session || !doc || doc.id !== docId) return false;
    const result = applyExternalFolderSnapshot(session, payload.files);
    const nextAssetRecords = folderAssetsToRecords(docId, payload.assets);
    const currentAssets = await recordsToFolderAssets(await assetLoad.current);
    const nextAssets = await recordsToFolderAssets(nextAssetRecords);
    const assetsChanged = !sameFolderAssets(currentAssets, nextAssets);
    if (result.kind === 'unchanged' && !assetsChanged) {
      folderSnapshots.current.set(docId, buildFolderSnapshot(session.files, nextAssets));
      setFolderSyncIssue(null);
      return false;
    }
    if (result.kind === 'replace-document') {
      const nextDocId = new DocumentSession(result.files).manifest.id;
      const existing = await storage.getDocument(nextDocId);
      const saved = await storage.saveDocument(
        recordFromFiles(result.files, existing?.revision ?? 0),
        folderAssetsToRecords(nextDocId, payload.assets),
      );
      folderSnapshots.current.set(nextDocId, buildFolderSnapshot(result.files, nextAssets));
      await rememberSourceBinding(docId, null);
      await rememberSourceBinding(nextDocId, { kind: 'folder', path: folderPath });
      await storage.setMeta('lastOpenedId', nextDocId);
      activate(saved, true, { skipInitialFolderCheck: true });
      void watchFolder(folderPath, nextDocId);
      setFolderSyncIssue(null);
      flash('已从磁盘加载新的设计目录内容');
      return true;
    }
    const nextSession = result.kind === 'updated' ? result.session : session;
    const targetRecords = persistAssets || assetsChanged ? nextAssetRecords : [];
    const saved = await storage.saveDocument(recordFromFiles(nextSession.files, doc.revision), targetRecords);
    record.current = saved;
    latest.current = nextSession;
    setCurrent(nextSession);
    saver.current?.dispose();
    saver.current = new AutoSaver(saved, next => storage.saveDocument(next), status, 500, syncDisk);
    setSaveStatus('saved');
    if (assetsChanged) replaceAssetsState(docId, nextAssetRecords);
    folderSnapshots.current.set(docId, buildFolderSnapshot(nextSession.files, nextAssets));
    setFolderSyncIssue(null);
    const warnings = result.kind === 'updated' ? result.warnings : [];
    flash(warnings.length ? `已同步磁盘修改（${warnings.join('；')}）` : '已同步磁盘修改（可 ⌘Z 撤销）');
    return true;
  }
  async function handleFolderChange(changedPath: string) {
    const doc = record.current;
    const session = latest.current;
    if (!doc || !session) return;
    const binding = sourcePaths.current[doc.id];
    if (!binding || binding.kind !== 'folder' || binding.path !== changedPath) return;
    if (saver.current?.isDirty) {
      setFolderSyncIssue({
        kind: 'conflict',
        path: changedPath,
        message: '磁盘文件已被外部修改，且当前画布有尚未落盘的编辑。',
      });
      return;
    }
    try {
      const payload = await readFolderDocument(changedPath, doc.id);
      await applyDiskPayload(doc.id, changedPath, payload, false);
    } catch (error) {
      setFolderSyncIssue({
        kind: 'invalid',
        path: changedPath,
        message: `外部文件暂未通过校验（画布已保留）：${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }
  function scheduleFolderCheck(changedPath: string) {
    folderReloadQueue.current = folderReloadQueue.current
      .then(() => handleFolderChange(changedPath))
      .catch(() => {});
  }
  function activate(doc: DocumentRecord, persisted = true, options?: { skipInitialFolderCheck?: boolean }) {
    saver.current?.dispose();
    const session = new DocumentSession(doc.files);
    latest.current = session; record.current = doc; setCurrent(session); setNotice(''); setFolderSyncIssue(null);
    setSaveStatus(persisted ? 'saved' : 'error');
    saver.current = new AutoSaver(doc, next => storage.saveDocument(next), status, 500, syncDisk);
    const generation = ++assetGeneration.current;
    Object.values(urls.current).forEach(URL.revokeObjectURL); urls.current = {}; setAssetUrls({});
    assetLoad.current = persisted ? storage.getAssets(doc.id) : Promise.resolve([]);
    void assetLoad.current.then(assets => {
      if (generation !== assetGeneration.current) return;
      const next = Object.fromEntries(assets.map(asset => [asset.path, URL.createObjectURL(asset.blob)]));
      urls.current = next; setAssetUrls(next);
    }).catch(error => { if (generation === assetGeneration.current) setNotice(`资源读取失败：${String(error)}`); });
    const binding = sourcePaths.current[doc.id];
    if (isDesktop()) {
      if (binding?.kind === 'folder') {
        void watchFolder(binding.path, doc.id);
        if (!options?.skipInitialFolderCheck) {
          void assetLoad.current.then(() => scheduleFolderCheck(binding.path));
        }
      } else {
        void watchFolder(null);
      }
    }
  }
  async function rememberSourceBinding(id: string, binding: DocumentSourceBinding | null): Promise<boolean> {
    const next = { ...sourcePaths.current };
    if (binding) next[id] = binding; else delete next[id];
    sourcePaths.current = next;
    setSourcePathMap(next);
    try {
      await storage.updateMeta<Record<string, unknown>>(SOURCE_FILES_KEY, previous => {
        const map = normalizeSourceBindings(previous);
        if (binding) map[id] = binding; else delete map[id];
        return map;
      });
      return true;
    } catch (error) { setNotice(`保存路径记录失败：${String(error)}`); return false; }
  }
  useEffect(() => {
    let active = true;
    let legacy: Storage | undefined;
    try { legacy = window.localStorage; } catch { /* IndexedDB can still be available. */ }
    initialization.current ??= bootstrapStorage(storage, legacy);
    const paths = storage.getMeta<unknown>(SOURCE_FILES_KEY).catch(() => undefined);
    void Promise.all([initialization.current, paths]).then(([doc, saved]) => {
      // 路径要先读回来，activate 才能给当前文档带出 ⌘S 与自动写回的写入目标。
      const map = normalizeSourceBindings(saved);
      sourcePaths.current = map;
      if (active) { setSourcePathMap(map); activate(doc); }
    }).catch(error => {
      if (active) { activate(createDefaultV2Document(), false); setNotice(`本地存储不可用：${String(error)}。可以继续编辑，请导出 .reaui 保存。`); }
    });
    return () => { active = false; saver.current?.dispose(); assetGeneration.current++; clearTimeout(flashTimer.current); Object.values(urls.current).forEach(URL.revokeObjectURL); };
  }, [storage]);
  useEffect(() => {
    if (!isDesktop()) return;
    const controller = new AbortController();
    let stop: (() => void) | undefined;
    void listenForFolderChanges(changedPath => {
      scheduleFolderCheck(changedPath);
    }, controller.signal).then(unlisten => {
      if (controller.signal.aborted) unlisten(); else stop = unlisten;
    }).catch(() => {});
    return () => { controller.abort(); stop?.(); };
  }, []);
  useEffect(() => {
    function flushPending() { void flush().catch(() => {}); }
    function visibility() { if (document.visibilityState === 'hidden') flushPending(); }
    function beforeUnload(event: BeforeUnloadEvent) {
      if (saver.current?.isDirty) { flushPending(); event.preventDefault(); event.returnValue = ''; }
    }
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('pagehide', flushPending);
    document.addEventListener('visibilitychange', visibility);
    return () => { window.removeEventListener('beforeunload', beforeUnload); window.removeEventListener('pagehide', flushPending); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (!isDesktop()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    let closing = false;
    void import('@tauri-apps/api/window').then(async ({ getCurrentWindow }) => {
      const window = getCurrentWindow();
      const stop = await window.onCloseRequested(async event => {
        event.preventDefault();
        if (closing) return;
        closing = true;
        try { await flush(); await window.destroy(); }
        catch (error) { closing = false; setNotice(`关闭前保存失败：${String(error)}。请先导出 .reaui 备份。`); }
      });
      if (disposed) stop(); else unlisten = stop;
    }).catch(error => setNotice(`桌面关闭保护初始化失败：${String(error)}`));
    const exitController = new AbortController();
    void listenForExitRequests(flush, setNotice, exitController.signal).catch(error => setNotice(`桌面退出保护初始化失败：${String(error)}`));
    return () => { disposed = true; unlisten?.(); exitController.abort(); };
  }, []);
  function publish(next: DocumentSession) {
    if (next === latest.current) return;
    latest.current = next; setCurrent(next); setNotice(''); saver.current?.schedule(next.files);
  }
  function transact(transaction: Transaction): boolean {
    try { if (!latest.current) return false; publish(latest.current.commit(transaction)); return true; }
    catch (error) { setNotice(error instanceof Error ? error.message : String(error)); return false; }
  }
  function execute(operation: SourceOperation, label = '编辑图层', coalesceKey?: string) { return transact({ label, coalesceKey, ops: [operation] }); }
  /** Persist document-owned metadata (AI sessions) into the document so it travels with .reaui. */
  function writeMetadata(path: string, content: string | null): boolean {
    const session = latest.current;
    if (!session) return false;
    try { const next = session.withMetadata(path, content); if (next !== session) publish(next); return true; }
    catch (error) { setNotice(error instanceof Error ? error.message : String(error)); return false; }
  }
  async function open(id: string) { await flush(); activate(await storage.openDocument(id)); }
  /** A document can be born pinned: the snapshot is committed before the first save, so the workspace never starts unbound. */
  async function create(name?: string, system?: LocalSystemVersion | DesignSystemPackage) {
    await flush();
    const doc = await storage.createDocument(name, system && ('payload' in system ? (system as LocalSystemVersion).payload : system as DesignSystemPackage));
    await storage.setMeta('lastOpenedId', doc.id); activate(doc); return doc;
  }
  function applyAgentFiles(documentId: string, expectedRev: number, files: Record<string, string>, turnId: string): number {
    const session = latest.current;
    if (!session) throw new Error('文档尚未加载。');
    const next = applyAgentSnapshot(session, documentId, expectedRev, files, turnId);
    publish(next);
    return next.rev;
  }
  async function openGenerated(document: DocumentRecord) {
    new DocumentSession(document.files);
    await flush();
    const doc = await storage.saveDocument(document);
    await storage.setMeta('lastOpenedId', doc.id); activate(doc);
  }
  async function reload() {
    if (!record.current) return;
    const doc = await storage.openDocument(record.current.id); activate(doc);
  }
  /** `path` is set when the desktop app opened or picked the file, so auto-save & ⌘S can write it back. */
  async function importFile(file: File, path: string | null = null) {
    await flush();
    if (/\.design\.tsx$/i.test(file.name)) {
      const doc = await storage.saveDocument(migrateV1ToV2(await file.text()));
      await storage.setMeta('lastOpenedId', doc.id); activate(doc);
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (path) {
      const boundEntry = Object.entries(sourcePaths.current).find(([, b]) => b.kind === 'archive' && b.path === path);
      if (boundEntry) {
        const [existingId] = boundEntry;
        const existingDoc = await storage.getDocument(existingId);
        if (existingDoc && await matchesReauiDocument(storage, existingDoc, bytes)) {
          await storage.setMeta('lastOpenedId', existingId);
          activate(await storage.openDocument(existingId));
          return;
        }
        await rememberSourceBinding(existingId, null);
      }
    }
    const result = await importReaui(storage, bytes, { preserveName: !!path });
    await storage.setMeta('lastOpenedId', result.document.id); activate(result.document);
    const notices = [...result.warnings];
    if (path && !(await rememberSourceBinding(result.document.id, { kind: 'archive', path }))) {
      notices.push('来源路径记录失败，自动写回与 ⌘S 可能无法原地保存。');
    }
    if (notices.length) setNotice(notices.join('\n'));
  }
  async function openFolder(pickedArg?: FolderDocument): Promise<boolean> {
    if (!isDesktop() && !pickedArg) return false;
    await flush();
    const picked = pickedArg ?? await pickFolder();
    if (!picked) return false;
    const validated = validateFolderFiles(picked.files);
    const parsedSession = new DocumentSession(validated.files);
    const targetId = parsedSession.manifest.id;
    const existingEntry = Object.entries(sourcePaths.current).find(([, b]) => b.kind === 'folder' && b.path === picked.path);
    const existingDoc = await storage.getDocument(targetId);
    const assetRecords = folderAssetsToRecords(targetId, picked.assets);
    const folderAssets = await recordsToFolderAssets(assetRecords);
    const saved = await storage.saveDocument(recordFromFiles(validated.files, existingDoc?.revision ?? 0), assetRecords);
    folderSnapshots.current.set(targetId, buildFolderSnapshot(validated.files, folderAssets));
    if (existingEntry && existingEntry[0] !== targetId) {
      await rememberSourceBinding(existingEntry[0], null);
    }
    await rememberSourceBinding(targetId, { kind: 'folder', path: picked.path });
    await storage.setMeta('lastOpenedId', targetId);
    activate(saved, true, { skipInitialFolderCheck: true });
    if (isDesktop()) void watchFolder(picked.path, targetId);
    if (validated.warnings.length) setNotice(validated.warnings.join('\n'));
    return true;
  }
  async function exportFile() {
    if (!latest.current || !record.current) throw new Error('文档尚未加载。');
    const bytes = await exportReaui({ files: { ...latest.current.files } }, await assetLoad.current);
    return { name: `${latest.current.manifest.name}.reaui`, blob: new Blob([new Uint8Array(bytes)], { type: 'application/vnd.reaui+zip' }) };
  }
  async function finishSave(id: string, name: string, result: SavedDocument, kind: DocumentSourceKind = 'archive'): Promise<boolean> {
    if (result.status === 'cancelled') return false;
    if (result.status === 'saved') {
      if (await rememberSourceBinding(id, { kind, path: result.path })) {
        if (kind === 'archive' && isDesktop()) void watchFolder(null);
        flash(kind === 'folder' ? `已保存到目录「${result.path.split(/[\\/]/).at(-1)}」` : `已保存到「${result.path.split(/[\\/]/).at(-1)}」`);
      }
    } else {
      flash(`已下载「${name}」`);
    }
    return true;
  }
  function saveWithOptions(choosePath: boolean): Promise<boolean> {
    if (savingFile.current) return savingFile.current;
    const task = (async () => {
      if (!latest.current || !record.current) throw new Error('文档尚未加载。');
      const id = record.current.id;
      const binding = sourcePaths.current[id];
      if (!choosePath && binding?.kind === 'folder') {
        if (folderSyncIssueRef.current?.kind === 'conflict' && folderSyncIssueRef.current.path === binding.path) {
          throw new Error('当前存在磁盘修改冲突，请先在提示栏选择保留画布或以磁盘为准重新加载。');
        }
        await saver.current?.flush();
        await diskSyncing.current;
        await writeBoundArchive(record.current, binding);
        flash(`已保存到目录「${binding.path.split(/[\\/]/).at(-1)}」`);
        return true;
      }
      skipDiskSync.current++;
      try {
        // 自动保存失败（例如存储满）不该挡住用户把当前内容写进文件。
        await saver.current?.flush().catch(() => {});
      } finally {
        skipDiskSync.current--;
      }
      await diskSyncing.current;
      const file = await exportFile();
      const archivePath = binding?.kind === 'archive' ? binding.path : null;
      return finishSave(id, file.name, await saveDocument(file.blob, file.name, { id, path: archivePath, ...(choosePath ? { choosePath: true } : {}) }), 'archive');
    })();
    savingFile.current = task;
    void task.finally(() => { if (savingFile.current === task) savingFile.current = null; });
    return task;
  }
  async function saveAsFolder(): Promise<boolean> {
    if (!isDesktop() || !latest.current || !record.current) return false;
    if (savingFile.current) return savingFile.current;
    const task = (async () => {
      const id = record.current!.id;
      await saver.current?.flush().catch(() => {});
      await diskSyncing.current;
      const assets = await assetLoad.current;
      const folderAssets = await recordsToFolderAssets(assets);
      const fullDelta = computeFolderDelta(null, latest.current!.files, folderAssets);
      const result = await saveFolderAs(id, toFolderDeltaPayload(fullDelta));
      if (result.status !== 'saved') return false;
      folderSnapshots.current.set(id, buildFolderSnapshot(latest.current!.files, folderAssets));
      setFolderSyncIssue(null);
      await finishSave(id, record.current!.name, result, 'folder');
      void watchFolder(result.path, id);
      return true;
    })();
    savingFile.current = task;
    void task.finally(() => { if (savingFile.current === task) savingFile.current = null; });
    return task;
  }
  async function resolveFolderConflictReload(): Promise<void> {
    const doc = record.current;
    const issue = folderSyncIssueRef.current;
    if (!doc || !issue) return;
    saver.current?.dispose();
    const payload = await readFolderDocument(issue.path, doc.id);
    await applyDiskPayload(doc.id, issue.path, payload, true);
  }
  async function resolveFolderConflictKeepCanvas(): Promise<void> {
    const doc = record.current;
    const session = latest.current;
    const issue = folderSyncIssueRef.current;
    if (!doc || !session || !issue) return;
    setFolderSyncIssue(null);
    const saved = await storage.saveDocument(recordFromFiles(session.files, doc.revision));
    record.current = saved;
    saver.current?.dispose();
    saver.current = new AutoSaver(saved, next => storage.saveDocument(next), status, 500, syncDisk);
    setSaveStatus('saved');
    const binding = sourcePaths.current[doc.id];
    if (binding?.kind === 'folder') {
      folderSnapshots.current.delete(doc.id);
      await writeBoundArchive(saved, binding);
      flash('已保留当前画布并写回磁盘目录');
    }
  }
  /** ⌘S：有来源文件就直接覆盖它，没有来源（新建 / 手动导入 / 浏览器版）就选一个路径或下载。 */
  function save(): Promise<boolean> { return saveWithOptions(false); }
  /** ⇧⌘S / 菜单「另存为」：总是选路径，并把后续 ⌘S 指向新文件。 */
  function saveAs(): Promise<boolean> { return saveWithOptions(true); }
  async function addAssets(assets:readonly AssetRecord[]){
    const id=latest.current?.manifest.id;if(!id)throw new Error('文档尚未加载。');
    if(assets.some(asset=>asset.docId!==id))throw new Error('资源所属文档已变化，请重新插入。');
    await storage.putAssets(id,assets);
    if(latest.current?.manifest.id!==id)return;
    const existing=await assetLoad.current,nextAssets=new Map(existing.map(a=>[a.path,a]));for(const a of assets)nextAssets.set(a.path,a);assetLoad.current=Promise.resolve([...nextAssets.values()]);
    const next={...urls.current};for(const a of assets){if(next[a.path])URL.revokeObjectURL(next[a.path]);next[a.path]=URL.createObjectURL(a.blob);}urls.current=next;setAssetUrls(next);
  }
  async function rename(id: string, name: string) {
    await flush(); await storage.renameDocument(id, name);
    if (record.current?.id === id && latest.current) {
      const doc = await storage.openDocument(id);
      // Renaming metadata must preserve selection, cameras and undo history.
      const session = withDocumentMetadata(latest.current, doc.files['rea.json']);
      record.current = doc; latest.current = session; setCurrent(session);
      saver.current?.dispose(); saver.current = new AutoSaver(doc, next => storage.saveDocument(next), status, 500, syncDisk);
      try { await syncDisk(doc); status('saved'); }
      catch (error) { status('error', error instanceof Error ? error.message : String(error)); }
    } else if (isDesktop() && sourcePaths.current[id]) {
      const doc = await storage.getDocument(id);
      if (doc) await syncDisk(doc).catch(error => setNotice(error instanceof Error ? error.message : String(error)));
    }
  }
  async function duplicate(id: string) { await flush(); return storage.duplicateDocument(id); }
  async function remove(id: string) {
    await flush(); await storage.deleteDocument(id);
    folderSnapshots.current.delete(id);
    await rememberSourceBinding(id, null);
    if (record.current?.id === id) {
      const docs = await storage.listDocuments();
      if (docs[0]) activate(await storage.openDocument(docs[0].id)); else await create();
    }
  }
  const boundSource = current ? (sourcePathMap[current.manifest.id] ?? null) : null;
  const boundPath = boundSource?.path ?? null;
  const boundKind = boundSource?.kind ?? null;
  return { current, latest: () => latest.current, storage, notice, setNotice, saveStatus, boundPath, boundKind, boundSource, folderSyncIssue, dismissFolderSyncIssue: () => setFolderSyncIssue(null), resolveFolderConflictReload, resolveFolderConflictKeepCanvas, assetUrls, execute, transact, applyAgentFiles, writeMetadata, flush, open, create, openGenerated, reload, importFile, openFolder, save, saveAs, saveAsFolder, addAssets, rename, duplicate, remove,
    undo: () => { if (latest.current) publish(latest.current.undo()); }, redo: () => { if (latest.current) publish(latest.current.redo()); } };
}
export type DocumentModel = ReturnType<typeof useDocument>;
