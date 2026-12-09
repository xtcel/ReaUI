import { DocumentSession } from '@rea/document';
import type { HistoryEntry } from '@rea/document';
import { validateFolderFiles } from '@rea/storage';
import type { FolderAssetInput, FolderDelta } from '@rea/storage';
import type { FolderDeltaPayload } from '../platform';

export type ExternalFolderResult =
  | { kind: 'unchanged' }
  | { kind: 'updated'; session: DocumentSession; warnings: string[] }
  | { kind: 'replace-document'; files: Record<string, string>; warnings: string[] };

export function toFolderDeltaPayload(delta: FolderDelta): FolderDeltaPayload {
  return {
    upsertFiles: delta.upsertFiles,
    upsertAssets: delta.upsertAssets.map(asset => ({ path: asset.path, bytes: Array.from(asset.bytes) })),
    removePaths: delta.removePaths,
  };
}

export function sameFolderAssets(a: readonly FolderAssetInput[], b: readonly FolderAssetInput[]): boolean {
  if (a.length !== b.length) return false;
  const map = new Map(a.map(item => [item.path, item.bytes]));
  for (const item of b) {
    const prev = map.get(item.path);
    if (!prev || prev.length !== item.bytes.length) return false;
    for (let i = 0; i < prev.length; i++) if (prev[i] !== item.bytes[i]) return false;
  }
  return true;
}

export function applyExternalFolderSnapshot(
  current: DocumentSession,
  rawFiles: Readonly<Record<string, string>>,
): ExternalFolderResult {
  const { files, warnings } = validateFolderFiles(rawFiles);
  const currentKeys = Object.keys(current.files).sort();
  const nextKeys = Object.keys(files).sort();
  const sameFiles =
    currentKeys.length === nextKeys.length &&
    currentKeys.every((key, idx) => key === nextKeys[idx] && current.files[key] === files[key]);
  if (sameFiles) return { kind: 'unchanged' };

  const probe = new DocumentSession(files);
  if (probe.manifest.id !== current.manifest.id) {
    return { kind: 'replace-document', files, warnings };
  }
  if (probe.manifest.createdAt === current.manifest.createdAt) {
    return {
      kind: 'updated',
      session: current.replaceSources(files, '同步磁盘修改'),
      warnings,
    };
  }
  const paths = new Set([...currentKeys, ...nextKeys]);
  const diffs = [...paths]
    .filter(path => current.files[path] !== files[path])
    .map(path => ({ path, before: current.files[path], after: files[path] }));
  const entry: HistoryEntry = { label: '同步磁盘修改', time: Date.now(), files: diffs };
  return {
    kind: 'updated',
    session: new DocumentSession(files, current.rev + 1, [...current.past, entry], []),
    warnings,
  };
}

export type FolderChangeGateResult =
  | { kind: 'conflict'; message: string }
  | { kind: 'invalid'; message: string }
  | ExternalFolderResult;

export function evaluateFolderChange(
  isDirty: boolean,
  current: DocumentSession,
  rawFiles: Readonly<Record<string, string>>,
): FolderChangeGateResult {
  if (isDirty) {
    return { kind: 'conflict', message: '磁盘文件已被外部修改，且当前画布有尚未落盘的编辑。' };
  }
  try {
    return applyExternalFolderSnapshot(current, rawFiles);
  } catch (error) {
    return {
      kind: 'invalid',
      message: `外部文件暂未通过校验（画布已保留）：${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
