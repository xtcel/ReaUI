import { invoke, isTauri } from '@tauri-apps/api/core';
import { StorageService, importReaui } from '@rea/storage';
import { IMAGE_ACCEPT, IMAGE_MIME, imageExtension } from './session/images';

export const isDesktop = isTauri;

interface OpenedFile { name: string; path?: string | null; bytes: number[] | null; error: string | null }
export interface PickedImages { files: File[]; errors: string[] }
export interface PickedDocument { file: File; path: string | null }
export type SavedDocument = { status: 'saved'; path: string } | { status: 'downloaded' } | { status: 'cancelled' };
export interface FolderDocument {
  name: string;
  path: string;
  files: Record<string, string>;
  assets: { path: string; bytes: number[] }[];
}
export interface FolderDeltaPayload {
  upsertFiles: { path: string; content: string }[];
  upsertAssets: { path: string; bytes: number[] }[];
  removePaths: string[];
}

/** Subscribe before draining so startup and subsequent Finder requests use one queue. */
export async function listenForOpenedFiles(onFile: (file: File, path: string | null) => Promise<void>, onError: (message: string) => void, signal?: AbortSignal): Promise<() => void> {
  if (!isDesktop()) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  let active = true, running = false, requested = false;
  async function drain() {
    requested = true;
    if (running || !active) return;
    running = true;
    try {
      while (requested && active) {
        requested = false;
        const files = await invoke<OpenedFile[]>('take_pending_open_files');
        for (const file of files) {
          try {
            if (file.error || !file.bytes) throw new Error(file.error ?? '没有读取到文件内容。');
            await onFile(new File([new Uint8Array(file.bytes)], file.name, { type: 'application/vnd.reaui+zip' }), file.path ?? null);
          } catch (error) { onError(`无法打开「${file.name}」：${error instanceof Error ? error.message : String(error)}`); }
        }
      }
    } catch (error) { if (active) onError(`无法接收打开文件请求：${String(error)}`); }
    finally { running = false; }
  }
  const unlisten = await listen('reaui-open-files', () => { void drain(); });
  const stop = () => { active = false; unlisten(); signal?.removeEventListener('abort', stop); };
  if (signal?.aborted) { stop(); return stop; }
  signal?.addEventListener('abort', stop, { once: true });
  void drain();
  return stop;
}

/** Flush unsaved state before macOS ⌘Q quits the desktop application. */
export async function listenForExitRequests(flushBeforeExit: () => Promise<void>, onError: (message: string) => void, signal?: AbortSignal): Promise<() => void> {
  if (!isDesktop()) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  let active = true;
  let handling = false;
  const unlisten = await listen('reaui-exit-requested', () => {
    if (!active || handling) return;
    handling = true;
    void (async () => {
      try {
        await flushBeforeExit();
        if (active) await invoke('finish_exit');
      } catch (error) {
        await invoke('cancel_exit').catch(() => {});
        if (active) onError(`退出前保存失败：${error instanceof Error ? error.message : String(error)}。请先导出 .reaui 备份。`);
      } finally {
        handling = false;
      }
    })();
  });
  const stop = () => { active = false; unlisten(); signal?.removeEventListener('abort', stop); };
  if (signal?.aborted) { stop(); return stop; }
  signal?.addEventListener('abort', stop, { once: true });
  return stop;
}

/** Pick image files. The desktop picker runs in Rust, so no path crosses the invoke boundary. */
export async function pickImageFiles(): Promise<PickedImages> {
  if (isDesktop()) {
    const picked = await invoke<OpenedFile[]>('pick_images');
    const files: File[] = [], errors: string[] = [];
    for (const item of picked) {
      if (item.error || !item.bytes) { errors.push(`无法插入「${item.name}」：${item.error ?? '没有读取到文件内容。'}`); continue; }
      const extension = imageExtension(item.name) ?? 'png';
      files.push(new File([new Uint8Array(item.bytes)], item.name, { type: IMAGE_MIME[extension] }));
    }
    return { files, errors };
  }
  return { files: await chooseInBrowser(), errors: [] };
}

/** Pick a `.reaui` or `.design.tsx`. Desktop uses a native dialog so opened `.reaui` paths stay writable. */
export async function pickDocumentFile(): Promise<PickedDocument | null> {
  if (isDesktop()) {
    const picked = await invoke<OpenedFile | null>('pick_document');
    if (!picked) return null;
    if (picked.error || !picked.bytes) throw new Error(picked.error ?? '没有读取到文件内容。');
    return {
      file: new File([new Uint8Array(picked.bytes)], picked.name, { type: 'application/vnd.reaui+zip' }),
      path: picked.path ?? null,
    };
  }
  const files = await chooseInBrowser('.reaui,.design.tsx', false);
  return files[0] ? { file: files[0], path: null } : null;
}

function chooseInBrowser(accept = IMAGE_ACCEPT, multiple = true): Promise<File[]> {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.hidden = true;
    document.body.append(input);
    const finish = (files: File[]) => { input.remove(); resolve(files); };
    input.addEventListener('change', () => finish([...(input.files ?? [])]), { once: true });
    input.addEventListener('cancel', () => finish([]), { once: true });
    input.click();
  });
}

export async function pickLocalFile(accept: string): Promise<File | undefined> {
  return (await chooseInBrowser(accept, false))[0];
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The save dialog grants filesystem access to its selected path only. */
export async function saveFile(blob: Blob, filename: string): Promise<void> {
  const name = filename.replace(/[\\/:*?"<>|]/g, '_');
  if (isDesktop()) {
    const [{ save }, { writeFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs'),
    ]);
    const extension = name.split('.').at(-1) ?? 'reaui';
    const path = await save({ defaultPath: name, filters: [{ name: extension === 'reaui' ? 'REA UI 文档' : 'React 页面代码', extensions: [extension] }] });
    if (path) await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
    return;
  }
  download(blob, name);
}

/**
 * Save a `.reaui`: the desktop app overwrites the file the document was opened from, asks for a
 * path on first save, or — for 另存为 — always asks. The browser has no path, so it downloads.
 */
export async function saveDocument(blob: Blob, filename: string, options: { id: string; path?: string | null; choosePath?: boolean }): Promise<SavedDocument> {
  const name = filename.replace(/[\\/:*?"<>|]/g, '_');
  if (isDesktop()) {
    const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
    const path = await invoke<string | null>('save_document', { id: options.id, name, bytes, path: options.path ?? null, choosePath: options.choosePath ?? false });
    return path ? { status: 'saved', path } : { status: 'cancelled' };
  }
  download(blob, name);
  return { status: 'downloaded' };
}

/** Silently overwrite an already-bound `.reaui` file on desktop without opening any dialog. */
export async function saveBoundDocument(blob: Blob, options: { id: string; path: string }): Promise<'saved' | 'unavailable'> {
  if (!isDesktop()) return 'unavailable';
  const bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
  const saved = await invoke<boolean>('save_document_in_place', { id: options.id, bytes, path: options.path });
  return saved ? 'saved' : 'unavailable';
}

/** Pick an unpacked REA UI folder on desktop and authorize it for live sync. */
export async function pickFolder(): Promise<FolderDocument | null> {
  if (!isDesktop()) return null;
  return invoke<FolderDocument | null>('pick_folder');
}

/** Re-read an already-authorized design folder on desktop. */
export async function readFolderDocument(path: string, id?: string): Promise<FolderDocument> {
  if (!isDesktop()) throw new Error('浏览器版不支持读取本地设计目录。');
  return invoke<FolderDocument>('read_folder_document', { path, id: id ?? null });
}

/** Incrementally and atomically persist changes back to an authorized folder workspace. */
export async function saveFolderDelta(id: string, path: string, delta: FolderDeltaPayload): Promise<'saved' | 'unavailable'> {
  if (!isDesktop()) return 'unavailable';
  const saved = await invoke<boolean>('save_folder_delta', { id, path, delta });
  return saved ? 'saved' : 'unavailable';
}

/** Pick a target directory and write the full document into it, switching the document's binding. */
export async function saveFolderAs(id: string, delta: FolderDeltaPayload): Promise<SavedDocument> {
  if (!isDesktop()) return { status: 'cancelled' };
  const path = await invoke<string | null>('save_folder_as', { id, delta });
  return path ? { status: 'saved', path } : { status: 'cancelled' };
}

/** Watch an authorized folder on desktop, or stop watching when `path` is null. */
export async function watchFolder(path: string | null, id?: string): Promise<boolean> {
  if (!isDesktop()) return false;
  return invoke<boolean>('watch_folder', { path, id: id ?? null });
}

/** Subscribe to external disk change notifications for the active folder workspace. */
export async function listenForFolderChanges(onChanged: (path: string) => Promise<void> | void, signal?: AbortSignal): Promise<() => void> {
  if (!isDesktop()) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  let active = true;
  const unlisten = await listen<{ path?: string }>('reaui-folder-changed', event => {
    const changedPath = event.payload?.path;
    if (active && changedPath) void onChanged(changedPath);
  });
  const stop = () => { active = false; unlisten(); signal?.removeEventListener('abort', stop); };
  if (signal?.aborted) { stop(); return stop; }
  signal?.addEventListener('abort', stop, { once: true });
  return stop;
}

/**
 * Install the editable UI example once, without replacing existing projects.
 * 桌面版与 Web demo 共用：Web 首次访问也需要一份可编辑设计稿，否则首页是空的。
 * meta 记录示例文档 id，供 `#demo` 直达编辑器使用；早期版本写入的是 'installed'。
 */
export async function installDesktopExample(url: string): Promise<void> {
  const storage = new StorageService();
  try {
    if (await storage.getMeta('desktop:app-design:v1')) return;
    const response = await fetch(url);
    if (!response.ok) throw new Error('无法读取内置 UI 设计示例。');
    const { document } = await importReaui(storage, new Uint8Array(await response.arrayBuffer()));
    await storage.setMeta('desktop:app-design:v1', document.id);
  } finally { await storage.close(); }
}
