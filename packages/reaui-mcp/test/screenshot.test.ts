import { createServer } from 'node:http';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerTools } from '../src/tools';

type ToolContent = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
type ToolHandler = (input: Record<string, unknown>) => Promise<{ isError?: boolean; content: ToolContent[] }>;

describe('MCP reaui_screenshot tool', () => {
  let root: string;
  let bridgeFile: string;
  let origBridgeEnv: string | undefined;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'reaui-mcp-shot-'));
    bridgeFile = path.join(root, 'bridge.json');
    origBridgeEnv = process.env.REAUI_BRIDGE_FILE;
    process.env.REAUI_BRIDGE_FILE = bridgeFile;
  });

  afterEach(async () => {
    if (origBridgeEnv === undefined) delete process.env.REAUI_BRIDGE_FILE;
    else process.env.REAUI_BRIDGE_FILE = origBridgeEnv;
    await rm(root, { recursive: true, force: true });
  });

  it('returns MCP image block and layout diagnostics via Live Canvas Bridge', async () => {
    const samplePngBase64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).toString('base64');
    const token = 'shot-token';
    const httpServer = createServer(async (req, res) => {
      if (req.headers.authorization !== `Bearer ${token}`) {
        res.statusCode = 401; res.end(); return;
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
        expect(method).toBe('canvas.screenshot');
        expect(params.diagnose).toBe(true);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({
          ok: true,
          result: {
            channel: 'live-canvas',
            pageId: 'main',
            artboardId: 'board',
            nodeId: 'board',
            mimeType: 'image/png',
            base64: samplePngBase64,
            width: 800,
            height: 600,
            scale: 2,
            diagnostics: [{ code: 'LAYOUT_TEXT_OVERFLOW', severity: 'error', designId: 't1' }],
          },
        }));
      }
    });
    await new Promise<void>(resolve => httpServer.listen(0, '127.0.0.1', () => resolve()));
    const port = (httpServer.address() as { port: number }).port;
    await writeFile(bridgeFile, JSON.stringify({ version: 1, pid: process.pid, port, token, mode: 'desktop' }), 'utf8');

    try {
      const handlers = new Map<string, ToolHandler>();
      registerTools({
        registerTool(name: string, _opts: unknown, handler: ToolHandler) { handlers.set(name, handler); },
      } as unknown as McpServer, { root, live: true });

      const res = await handlers.get('reaui_screenshot')!({ artboard: 'board', scale: 2, diagnose: true });
      expect(res.isError).not.toBe(true);
      const imageBlock = res.content.find(c => c.type === 'image');
      const textBlock = res.content.find(c => c.type === 'text');
      expect(imageBlock).toEqual({ type: 'image', data: samplePngBase64, mimeType: 'image/png' });
      const meta = JSON.parse((textBlock as { text: string }).text);
      expect(meta.ok).toBe(true);
      expect(meta.channel).toBe('live-canvas');
      expect(meta.diagnostics[0].code).toBe('LAYOUT_TEXT_OVERFLOW');
    } finally {
      await new Promise<void>(resolve => httpServer.close(() => resolve()));
    }
  });

  it('surfaces structured BROWSER_NOT_FOUND in offline fallback when explicit browser is invalid', async () => {
    const handlers = new Map<string, ToolHandler>();
    registerTools({
      registerTool(name: string, _opts: unknown, handler: ToolHandler) { handlers.set(name, handler); },
    } as unknown as McpServer, { root, live: true });

    await handlers.get('reaui_init')!({ path: 'demo', name: '离线截图测试' });
    const res = await handlers.get('reaui_screenshot')!({ path: 'demo', browser: '/nonexistent/chrome' });
    expect(res.isError).toBe(true);
    const parsed = JSON.parse((res.content[0] as { text: string }).text);
    expect(parsed.ok).toBe(false);
    expect(parsed.errors[0].code).toBe('BROWSER_NOT_FOUND');
  }, 30_000);
});
