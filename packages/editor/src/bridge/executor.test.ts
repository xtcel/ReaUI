import { describe, expect, it, vi } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import { executeBridgeRpc } from './executor';
import type { BridgeRpcContext } from './executor';

function setup() {
  const manifest = createManifest('doc_bridge', 'Bridge 测试', [{ id: 'main', file: 'pages/main.page.tsx' }]);
  let session = new DocumentSession({
    'rea.json': JSON.stringify(manifest, null, 2),
    'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-main" name="首页">
    <Frame designId="board" name="画板" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white">
      <Frame designId="card-summary" name="汇总卡片" className="absolute left-8 top-8 w-[280px] p-4 bg-[#ffffff]">
        <Text designId="card-title" name="标题" className="text-[16px] text-[#111827]">旧文案</Text>
      </Frame>
    </Frame>
  </Page>
);`,
  });
  let busy = false;
  const onExternalEdit = vi.fn();
  const ctx: BridgeRpcContext = {
    latest: () => session,
    transact: tx => {
      session = session.commit(tx);
      return true;
    },
    selection: () => ({ pageId: 'main', ids: ['card-summary'] }),
    boundSource: () => ({ kind: 'folder', path: '/Users/dev/app-design' }),
    isBusy: () => busy,
    onExternalEdit,
  };
  return {
    ctx,
    getSession: () => session,
    setBusy: (v: boolean) => { busy = v; },
    onExternalEdit,
  };
}

describe('editor Bridge RPC executor', () => {
  it('reports canvas status, current selection, and queries nodes', async () => {
    const { ctx } = setup();
    const status = await executeBridgeRpc(ctx, 'canvas.status', {});
    expect(status.ok).toBe(true);
    expect((status.result as { document: { boundKind: string } }).document.boundKind).toBe('folder');

    const sel = await executeBridgeRpc(ctx, 'canvas.get_selection', {});
    expect(sel.ok).toBe(true);
    expect((sel.result as { ids: string[]; nodes: { id: string }[] }).nodes[0].id).toBe('card-summary');
  });

  it('commits batch edits as a single undoable history entry and notifies editor', async () => {
    const { ctx, getSession, onExternalEdit } = setup();
    const initialFiles = getSession().files;

    const edit = await executeBridgeRpc(ctx, 'canvas.edit', {
      label: 'MCP 精修卡片',
      ops: [
        { op: 'patch_node', id: 'card-summary', patchClasses: 'rounded-xl p-6 bg-[#f8fafc]' },
        { op: 'patch_node', id: 'card-title', text: '新文案' },
      ],
    });
    expect(edit.ok).toBe(true);
    expect(onExternalEdit).toHaveBeenCalledWith({
      count: 2,
      changedFiles: ['pages/main.page.tsx'],
      label: 'MCP 精修卡片',
    });
    expect(getSession().past).toHaveLength(1);
    expect(getSession().files['pages/main.page.tsx']).toContain('rounded-xl');
    expect(getSession().files['pages/main.page.tsx']).toContain('新文案');
    expect(getSession().undo().files).toEqual(initialFiles);
  });

  it('rejects writes while user is actively dragging or editing text', async () => {
    const { ctx, setBusy } = setup();
    setBusy(true);
    const edit = await executeBridgeRpc(ctx, 'canvas.edit', {
      ops: [{ op: 'patch_node', id: 'card-title', text: '被阻塞' }],
    });
    expect(edit.ok).toBe(false);
    expect(edit.error).toContain('稍后重试');
  });
});
