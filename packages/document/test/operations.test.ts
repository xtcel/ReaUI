import { describe, expect, it } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import { applyNodeOperations, mergeTailwindClasses } from '../src/operations';

function createSession() {
  const manifest = createManifest('doc_ops', '节点操作测试', [{ id: 'main', file: 'pages/main.page.tsx' }]);
  return new DocumentSession({
    'rea.json': JSON.stringify(manifest, null, 2),
    'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-main" name="首页">
    <Frame designId="board" name="画板" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white">
      <Frame designId="card" name="卡片" className="w-[280px] p-4 bg-[#ffffff] hover:bg-[#f8fafc]">
        <Text designId="title" name="标题" className="text-[16px] text-[#111827]">原标题</Text>
      </Frame>
      <Frame designId="locked-box" name="锁定容器" locked={true} className="absolute left-[40px] top-[400px] w-[200px] h-[100px]" />
    </Frame>
  </Page>
);`,
  });
}

describe('node operations & transaction mapping', () => {
  it('patches Tailwind classes locally while preserving interactive variants', () => {
    const merged = mergeTailwindClasses(
      'w-[280px] p-4 bg-[#ffffff] hover:bg-[#f8fafc]',
      'w-[320px] p-6 flex flex-col gap-4',
    );
    expect(merged.diagnostics).toEqual([]);
    expect(merged.className).toContain('w-[320px]');
    expect(merged.className).toContain('p-6');
    expect(merged.className).toContain('flex flex-col gap-4');
    expect(merged.className).toContain('hover:bg-[#f8fafc]');
    const tokens = merged.className.split(/\s+/);
    expect(tokens).not.toContain('w-[280px]');
    expect(tokens).not.toContain('p-4');
  });

  it('commits patch_node, insert_subtree, and batch_ops as a single undoable transaction', () => {
    const base = createSession();
    const res = applyNodeOperations(base, {
      label: 'MCP 批量更新',
      ops: [
        {
          op: 'patch_node',
          id: 'card',
          patchClasses: 'w-[320px] p-6 flex flex-col gap-4',
        },
        {
          op: 'patch_node',
          id: 'title',
          text: '新标题',
        },
        {
          op: 'insert_subtree',
          pageId: 'main',
          parentId: 'card',
          index: 0,
          fragment: '<Rect designId="badge" name="徽标" className="w-6 h-6 bg-[#356AF0] rounded-full" />',
        },
      ],
    });

    const page = res.session.pages.get('main')!.page;
    expect(page.nodes.get('card')!.element.props.className).toContain('hover:bg-[#f8fafc]');
    expect(page.nodes.get('card')!.element.props.className).toContain('w-[320px]');
    expect(page.nodes.get('card')!.children[0]).toBe('badge');
    expect(res.session.files['pages/main.page.tsx']).toContain('新标题');
    expect(res.session.files['pages/main.page.tsx']).toContain("import { Rect } from '@rea/design'");
    expect(res.session.past).toHaveLength(1);
    expect(res.session.undo().files).toEqual(base.files);
  });

  it('rolls back entire batch_ops atomically when any operation fails validation', () => {
    const base = createSession();
    expect(() =>
      applyNodeOperations(base, {
        ops: [
          { op: 'patch_node', id: 'title', text: '应当被回滚' },
          { op: 'insert_subtree', pageId: 'main', parentId: 'board', fragment: '<div onClick="bad">非法</div>' },
        ],
      }),
    ).toThrow();
    expect(base.files['pages/main.page.tsx']).toContain('原标题');
    expect(base.past).toHaveLength(0);
  });

  it('rejects edits targeting locked containers', () => {
    const base = createSession();
    expect(() =>
      applyNodeOperations(base, {
        ops: [
          {
            op: 'insert_subtree',
            pageId: 'main',
            parentId: 'locked-box',
            fragment: '<Rect designId="inside" className="w-10 h-10 bg-blue-500" />',
          },
        ],
      }),
    ).toThrow('锁定');
  });
});
