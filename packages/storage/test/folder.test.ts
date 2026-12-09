import { describe, expect, it } from 'vitest';
import { createManifest, newPageSource } from '@rea/document';
import { buildFolderSnapshot, computeFolderDelta, normalizeSourceBindings, validateFolderFiles } from '../src/folder';

describe('folder workspace storage helpers', () => {
  it('normalizes legacy string bindings to archive bindings and preserves folder bindings', () => {
    const normalized = normalizeSourceBindings({
      doc_legacy: '/Users/dev/old.reaui',
      doc_folder: { kind: 'folder', path: '/Users/dev/app-design' },
      doc_archive: { kind: 'archive', path: '/Users/dev/new.reaui' },
      doc_invalid: { kind: 'unknown', path: '/tmp/x' },
      doc_empty: '',
    });

    expect(normalized).toEqual({
      doc_legacy: { kind: 'archive', path: '/Users/dev/old.reaui' },
      doc_folder: { kind: 'folder', path: '/Users/dev/app-design' },
      doc_archive: { kind: 'archive', path: '/Users/dev/new.reaui' },
    });
  });

  it('computes incremental file and asset deltas including additions, updates, and removals', () => {
    const prev = buildFolderSnapshot(
      {
        'rea.json': '{"id":"doc_1"}',
        'pages/main.page.tsx': 'main v1',
        'pages/settings.page.tsx': 'settings v1',
        'pages/removed.page.tsx': 'removed',
      },
      [
        { path: 'assets/keep.png', bytes: new Uint8Array([1, 2, 3]) },
        { path: 'assets/old.png', bytes: new Uint8Array([9, 9]) },
      ],
    );

    const delta = computeFolderDelta(
      prev,
      {
        'rea.json': '{"id":"doc_1"}',
        'pages/main.page.tsx': 'main v2',
        'pages/settings.page.tsx': 'settings v1',
        'pages/new.page.tsx': 'new v1',
      },
      [
        { path: 'assets/keep.png', bytes: new Uint8Array([1, 2, 3]) },
        { path: 'assets/added.png', bytes: new Uint8Array([4, 5]) },
      ],
    );

    expect(delta.upsertFiles).toEqual([
      { path: 'pages/main.page.tsx', content: 'main v2' },
      { path: 'pages/new.page.tsx', content: 'new v1' },
    ]);
    expect(delta.upsertAssets).toEqual([
      { path: 'assets/added.png', bytes: new Uint8Array([4, 5]) },
    ]);
    expect(delta.removePaths).toEqual(['assets/old.png', 'pages/removed.page.tsx']);
  });

  it('validates folder files and rejects unreferenced pages', () => {
    const manifest = createManifest('doc_folder', '示例目录', [{ id: 'main', file: 'pages/main.page.tsx' }]);
    const files = {
      'rea.json': JSON.stringify(manifest, null, 2),
      'pages/main.page.tsx': newPageSource('main', '首页'),
    };
    const ok = validateFolderFiles(files);
    expect(ok.files['rea.json']).toBe(files['rea.json']);
    expect(ok.warnings).toEqual([]);

    expect(() =>
      validateFolderFiles({
        ...files,
        'pages/extra.page.tsx': newPageSource('extra', '未引用'),
      }),
    ).toThrow('清单未引用页面');
  });
});
