import { DocumentSession, AGENT_SESSIONS_FILE, COMPONENT_FILE, EDITOR_GUIDES_FILE, SYSTEM_AGENT_SESSIONS_FILE, SYSTEM_FILE } from '@rea/document';
import { FONT_MIME, isAssetPath } from '@rea/design';
import { MAX_SYSTEM_BYTES, parseSystem } from '@rea/design-system';
import type { AssetRecord } from './idb';

export type DocumentSourceKind = 'archive' | 'folder';

export interface DocumentSourceBinding {
  kind: DocumentSourceKind;
  path: string;
}

export interface FolderAssetInput {
  path: string;
  bytes: Uint8Array;
}

export interface FolderSnapshot {
  files: Record<string, string>;
  assets: Record<string, Uint8Array>;
}

export interface FolderDelta {
  upsertFiles: { path: string; content: string }[];
  upsertAssets: { path: string; bytes: Uint8Array }[];
  removePaths: string[];
}

const IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ...FONT_MIME,
};

export function normalizeSourceBindings(raw: unknown): Record<string, DocumentSourceBinding> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, DocumentSourceBinding> = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string' && value.length > 0) {
      out[id] = { kind: 'archive', path: value };
    } else if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      ((value as { kind?: unknown }).kind === 'archive' || (value as { kind?: unknown }).kind === 'folder') &&
      typeof (value as { path?: unknown }).path === 'string' &&
      (value as { path: string }).path.length > 0
    ) {
      out[id] = {
        kind: (value as { kind: DocumentSourceKind }).kind,
        path: (value as { path: string }).path,
      };
    }
  }
  return out;
}

function isWhitelistedTextFile(path: string): boolean {
  return (
    path === 'rea.json' ||
    path === COMPONENT_FILE ||
    path === SYSTEM_FILE ||
    path === AGENT_SESSIONS_FILE ||
    path === SYSTEM_AGENT_SESSIONS_FILE ||
    path === EDITOR_GUIDES_FILE ||
    /^pages\/[a-z][a-z0-9-]{0,63}\.page\.tsx$/.test(path)
  );
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function buildFolderSnapshot(
  files: Readonly<Record<string, string>>,
  assets: readonly FolderAssetInput[] = [],
): FolderSnapshot {
  const nextFiles: Record<string, string> = {};
  for (const [path, content] of Object.entries(files)) {
    if (isWhitelistedTextFile(path) && typeof content === 'string') nextFiles[path] = content;
  }
  const nextAssets: Record<string, Uint8Array> = {};
  for (const asset of assets) {
    if (isAssetPath(asset.path)) nextAssets[asset.path] = new Uint8Array(asset.bytes);
  }
  return { files: nextFiles, assets: nextAssets };
}

export function computeFolderDelta(
  previous: FolderSnapshot | null,
  currentFiles: Readonly<Record<string, string>>,
  currentAssets: readonly FolderAssetInput[] = [],
): FolderDelta {
  const next = buildFolderSnapshot(currentFiles, currentAssets);
  const upsertFiles: { path: string; content: string }[] = [];
  const upsertAssets: { path: string; bytes: Uint8Array }[] = [];
  const removePaths: string[] = [];

  for (const path of Object.keys(next.files).sort()) {
    if (previous?.files[path] !== next.files[path]) {
      upsertFiles.push({ path, content: next.files[path] });
    }
  }
  if (previous) {
    for (const path of Object.keys(previous.files).sort()) {
      if (!(path in next.files)) removePaths.push(path);
    }
  }

  for (const path of Object.keys(next.assets).sort()) {
    const prevBytes = previous?.assets[path];
    if (!prevBytes || !bytesEqual(prevBytes, next.assets[path])) {
      upsertAssets.push({ path, bytes: next.assets[path] });
    }
  }
  if (previous) {
    for (const path of Object.keys(previous.assets).sort()) {
      if (!(path in next.assets)) removePaths.push(path);
    }
  }

  removePaths.sort();
  return { upsertFiles, upsertAssets, removePaths };
}

export function folderAssetsToRecords(
  docId: string,
  assets: readonly { path: string; bytes: readonly number[] | Uint8Array }[],
): AssetRecord[] {
  return assets.map(asset => {
    if (!isAssetPath(asset.path)) throw new Error(`资源路径不合法：${asset.path}`);
    const extension = asset.path.split('.').at(-1)?.toLowerCase() ?? '';
    const type = IMAGE_MIME[extension] ?? 'application/octet-stream';
    const data = asset.bytes instanceof Uint8Array ? new Uint8Array(asset.bytes) : new Uint8Array(asset.bytes);
    return { docId, path: asset.path, type, blob: new Blob([data], { type }) };
  });
}

export async function recordsToFolderAssets(assets: readonly AssetRecord[]): Promise<FolderAssetInput[]> {
  return Promise.all(
    assets.map(async asset => ({
      path: asset.path,
      bytes: new Uint8Array(await asset.blob.arrayBuffer()),
    })),
  );
}

/** Validate a folder document payload with the same static TSX and metadata rules as `.reaui`. */
export function validateFolderFiles(rawFiles: Readonly<Record<string, string>>): {
  files: Record<string, string>;
  warnings: string[];
} {
  const files: Record<string, string> = {};
  for (const [path, content] of Object.entries(rawFiles)) {
    if (isWhitelistedTextFile(path)) files[path] = content;
  }
  if (!files['rea.json']) throw new Error('设计目录缺少 rea.json。');
  const warnings: string[] = [];

  if (files[SYSTEM_FILE] !== undefined) {
    let version = 0;
    try { version = Number((JSON.parse(files['rea.json']) as { version?: unknown }).version); } catch { /* handled by DocumentSession */ }
    if (version < 4) throw new Error('design/system.json 需要文档格式 v4。');
    if (files[SYSTEM_FILE].length > MAX_SYSTEM_BYTES) {
      warnings.push('已忽略过大的设计系统快照。');
      delete files[SYSTEM_FILE];
    } else {
      try { parseSystem(files[SYSTEM_FILE]); }
      catch { warnings.push('已忽略损坏或 hash 不匹配的设计系统快照。'); delete files[SYSTEM_FILE]; }
    }
  }

  const session = new DocumentSession(files);
  for (const path of Object.keys(files)) {
    if (
      path !== 'rea.json' &&
      path !== COMPONENT_FILE &&
      path !== AGENT_SESSIONS_FILE &&
      path !== SYSTEM_AGENT_SESSIONS_FILE &&
      path !== EDITOR_GUIDES_FILE &&
      path !== SYSTEM_FILE &&
      !session.manifest.pages.some(page => page.file === path)
    ) {
      throw new Error(`清单未引用页面：${path}`);
    }
  }

  for (const metadata of [AGENT_SESSIONS_FILE, SYSTEM_AGENT_SESSIONS_FILE]) {
    if (files[metadata] !== undefined) {
      const source = files[metadata];
      let damaged = source.length > 512 * 1024;
      if (!damaged) {
        try { const value: unknown = JSON.parse(source); if (!value || typeof value !== 'object') damaged = true; }
        catch { damaged = true; }
      }
      if (damaged) { warnings.push('已忽略损坏或过大的 AI 会话记录。'); delete files[metadata]; }
    }
  }

  if (files[EDITOR_GUIDES_FILE] !== undefined) {
    const source = files[EDITOR_GUIDES_FILE];
    let damaged = source.length > 64 * 1024;
    if (!damaged) {
      try { const value: unknown = JSON.parse(source); if (!value || typeof value !== 'object' || Array.isArray(value)) damaged = true; }
      catch { damaged = true; }
    }
    if (damaged) { warnings.push('已忽略损坏或过大的参考线文件。'); delete files[EDITOR_GUIDES_FILE]; }
  }

  return { files, warnings };
}
