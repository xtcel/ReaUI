import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DocumentSession, createManifest } from '../../document/src';
import { executeBridgeRpc } from '../../editor/src/bridge/executor';
import type { BridgeRpcContext } from '../../editor/src/bridge/executor';
import { registerTools } from '../src/tools';

type ToolHandler = (input: Record<string, unknown>) => Promise<{ isError?: boolean; content: { text: string }[] }>;

function createHarness(live: boolean) {
  const handlers = new Map<string, ToolHandler>();
  const mockServer = {
    registerTool(name: string, _opts: unknown, handler: ToolHandler) {
      handlers.set(name, handler);
    },
  } as unknown as McpServer;
  return { handlers, mockServer, live };
}

describe('Live Canvas MCP v2 & offline fallback', () => {
  let root: string;
  let bridgeFile: string;
  let origBridgeEnv: string | undefined;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'reaui-mcp-live-'));
    bridgeFile = path.join(root, 'bridge.json');
    origBridgeEnv = process.env.REAUI_BRIDGE_FILE;
    process.env.REAUI_BRIDGE_FILE = bridgeFile;
  });

  afterEach(async () => {
    if (origBridgeEnv === undefined) delete process.env.REAUI_BRIDGE_FILE;
    else process.env.REAUI_BRIDGE_FILE = origBridgeEnv;
    await rm(root, { recursive: true, force: true });
  });

  it('connects to live editor Bridge, edits selection in one undo step, and isolates live:false mode', async () => {
    const manifest = createManifest('doc_live', '实时画布', [{ id: 'main', file: 'pages/main.page.tsx' }]);
    let session = new DocumentSession({
      'rea.json': JSON.stringify(manifest, null, 2),
      'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-main" name="首页">
    <Frame designId="board" name="画板" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white">
      <Frame designId="card-summary" name="汇总卡片" className="absolute left-8 top-8 w-[280px] p-4 bg-[#ffffff]">
        <Text designId="card-title" name="标题" className="text-[16px]">旧标题</Text>
      </Frame>
    </Frame>
  </Page>
);`,
    });
    const ctx: BridgeRpcContext = {
      latest: () => session,
      transact: tx => { session = session.commit(tx); return true; },
      selection: () => ({ pageId: 'main', ids: ['card-summary'] }),
      boundSource: () => ({ kind: 'folder', path: '/tmp/live-folder' }),
      isBusy: () => false,
    };
    const token = 'test-bridge-token';
    const httpServer = createServer(async (req, res) => {
      if (req.headers.authorization !== `Bearer ${token}`) {
        res.statusCode = 401;
        res.end();
        return;
      }
      if (req.method === 'GET' && req.url === '/health') {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: true, mode: 'desktop', pid: process.pid }));
        return;
      }
      if (req.method === 'POST' && req.url === '/rpc') {
        let body = '';
        for await (const c of req) body += String(c);
        const { method, params } = JSON.parse(body);
        const reply = await executeBridgeRpc(ctx, method, params);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(reply));
      }
    });

    await new Promise<void>(resolve => httpServer.listen(0, '127.0.0.1', () => resolve()));
    const port = (httpServer.address() as { port: number }).port;
    await writeFile(bridgeFile, JSON.stringify({ version: 1, pid: process.pid, port, token, mode: 'desktop' }), 'utf8');

    try {
      const liveHarness = createHarness(true);
      registerTools(liveHarness.mockServer, { root, live: true });

      const status = JSON.parse((await liveHarness.handlers.get('reaui_canvas_status')!({})).content[0].text);
      expect(status.connected).toBe(true);
      expect(status.document.id).toBe('doc_live');

      const sel = JSON.parse((await liveHarness.handlers.get('reaui_get_selection')!({})).content[0].text);
      expect(sel.ids).toEqual(['card-summary']);

      const batch = await liveHarness.handlers.get('reaui_batch_ops')!({
        label: 'MCP 精修',
        ops: [
          { op: 'patch_node', id: 'card-summary', patchClasses: 'rounded-xl p-6' },
          { op: 'patch_node', id: 'card-title', text: '新标题' },
        ],
      });
      expect(batch.isError).not.toBe(true);
      expect(session.past).toHaveLength(1);
      expect(session.files['pages/main.page.tsx']).toContain('rounded-xl');
      expect(session.files['pages/main.page.tsx']).toContain('新标题');

      // HTTP remote mode sets live: false and MUST NOT read bridge.json
      const remoteHarness = createHarness(false);
      registerTools(remoteHarness.mockServer, { root, live: false });
      const remoteStatus = JSON.parse((await remoteHarness.handlers.get('reaui_canvas_status')!({})).content[0].text);
      expect(remoteStatus.connected).toBe(false);
      expect(remoteStatus.liveAllowed).toBe(false);
    } finally {
      await new Promise<void>(resolve => httpServer.close(() => resolve()));
    }
  });

  it('falls back smoothly to offline directory CLI when no Bridge is running', async () => {
    const harness = createHarness(true);
    registerTools(harness.mockServer, { root, live: true });

    const offlineStatus = JSON.parse((await harness.handlers.get('reaui_canvas_status')!({})).content[0].text);
    expect(offlineStatus.connected).toBe(false);

    const init = await harness.handlers.get('reaui_init')!({ path: 'offline-doc', name: '离线设计' });
    expect(init.isError).not.toBe(true);

    const q = JSON.parse((await harness.handlers.get('reaui_query_nodes')!({ path: 'offline-doc', kind: 'Frame' })).content[0].text);
    expect(q.ok).toBe(true);
    const boardId = q.nodes[0].id as string;

    const ins = await harness.handlers.get('reaui_insert_subtree')!({
      path: 'offline-doc',
      pageId: 'main',
      parentId: boardId,
      fragment: '<Text designId="offline-title" className="text-[20px]">离线文本</Text>',
    });
    expect(ins.isError).not.toBe(true);

    const src = JSON.parse((await harness.handlers.get('reaui_get_node')!({ path: 'offline-doc', id: 'offline-title' })).content[0].text);
    expect(src.ok).toBe(true);
    expect(src.node.source).toContain('离线文本');
  }, 30_000);
});
