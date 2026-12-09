import { describe, expect, it } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import { computeFolderDelta, buildFolderSnapshot } from '@rea/storage';
import { applyExternalFolderSnapshot, evaluateFolderChange, toFolderDeltaPayload } from './folderSync';

function createSession() {
  const manifest = createManifest('doc_sync', '目录项目', [{ id: 'main', file: 'pages/main.page.tsx' }]);
  return new DocumentSession({
    'rea.json': JSON.stringify(manifest, null, 2),
    'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-root" name="首页">
    <Frame designId="frame-main" name="主画板" className="absolute left-0 top-0 w-[960px] h-[640px] bg-white">
      <Text designId="title" className="absolute left-8 top-8 text-2xl">初始标题</Text>
    </Frame>
  </Page>
);`,
  });
}

describe('folderSync bidirectional hot-reload helpers', () => {
  it('computes incremental payload after canvas edit without touching unchanged pages', () => {
    const session = createSession();
    const prev = buildFolderSnapshot(session.files, []);
    const edited = session.commit({
      label: '修改样式',
      ops: [{ type: 'set', pageId: 'main', id: 'frame-main', styles: { fill: '#f8fafc' } }],
    });
    const delta = computeFolderDelta(prev, edited.files, []);
    const payload = toFolderDeltaPayload(delta);
    expect(payload.upsertFiles.map(f => f.path)).toEqual(['pages/main.page.tsx']);
    expect(payload.removePaths).toEqual([]);
  });

  it('applies valid external TSX modifications as an undoable session step', () => {
    const session = createSession();
    const updatedFiles = {
      ...session.files,
      'pages/main.page.tsx': session.files['pages/main.page.tsx'].replace(
        'bg-white',
        'flex flex-col gap-4 bg-[var(--rea-ds-color-surface)]'.replace('var(--rea-ds-color-surface)', '#f8fafc'),
      ),
    };
    const result = applyExternalFolderSnapshot(session, updatedFiles);
    expect(result.kind).toBe('updated');
    if (result.kind !== 'updated') return;
    expect(result.session.files['pages/main.page.tsx']).toContain('flex flex-col gap-4');
    expect(result.session.past.at(-1)?.label).toBe('同步磁盘修改');
    expect(result.session.undo().files).toEqual(session.files);
  });

  it('throws on invalid external TSX without mutating the current session', () => {
    const session = createSession();
    const brokenFiles = {
      ...session.files,
      'pages/main.page.tsx': '<Page id="main" designId="page-root"><Frame designId="broken"',
    };
    expect(() => applyExternalFolderSnapshot(session, brokenFiles)).toThrow();
    expect(session.files['pages/main.page.tsx']).toContain('初始标题');
  });

  it('reports unchanged when disk matches current session', () => {
    const session = createSession();
    expect(applyExternalFolderSnapshot(session, session.files)).toEqual({ kind: 'unchanged' });
  });

  it('enters conflict gate when canvas has unpersisted edits and preserves canvas on invalid TSX', () => {
    const session = createSession();
    const conflict = evaluateFolderChange(true, session, {
      ...session.files,
      'pages/main.page.tsx': session.files['pages/main.page.tsx'].replace('初始标题', '外部修改'),
    });
    expect(conflict.kind).toBe('conflict');

    const invalid = evaluateFolderChange(false, session, {
      ...session.files,
      'pages/main.page.tsx': '<Page id="main" designId="page-root"><Frame designId="broken"',
    });
    expect(invalid.kind).toBe('invalid');
    if (invalid.kind === 'invalid') expect(invalid.message).toContain('外部文件暂未通过校验');
  });
});
