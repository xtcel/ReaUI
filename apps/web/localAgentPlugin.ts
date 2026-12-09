import { spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

function discoveryPath(): string {
  const explicit = process.env.REAUI_BRIDGE_FILE?.trim();
  return explicit || path.join(homedir(), '.reaui', 'bridge.json');
}

function isLoopbackHost(host: string): boolean {
  return /^(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host.trim());
}

function constantTimeTokenMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Development-only, same-origin bridge. Production desktop invokes the same Rust service. */
export function localAgentPlugin(): Plugin {
  let bridge: ChildProcessWithoutNullStreams | undefined;
  let sequence = 0;
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  function stop() {
    bridge?.stdin.end(); bridge = undefined;
    for (const item of pending.values()) item.reject(new Error('本地 Agent 桥接已断开，请重试。'));
    pending.clear();
  }
  function request(method: string, payload: unknown) {
    if (!bridge) {
      const child = spawn('cargo', ['run', '--quiet', '-p', 'rea-local-agent'], { cwd: fileURLToPath(new URL('../../', import.meta.url)), stdio: 'pipe' });
      bridge = child;
      createInterface({ input: child.stdout }).on('line', line => {
        try {
          const message = JSON.parse(line) as { id: number; result?: unknown; error?: string };
          const item = pending.get(message.id);
          if (!item) return;
          pending.delete(message.id);
          if (message.error) item.reject(new Error(message.error)); else item.resolve(message.result);
        } catch { /* Only JSON protocol responses are used. */ }
      });
      child.stderr.on('data', data => { process.stderr.write(data); });
      child.on('error', stop);
      child.on('close', () => { if (bridge === child) stop(); });
    }
    return new Promise((resolve, reject) => {
      const id = ++sequence; pending.set(id, { resolve, reject });
      bridge!.stdin.write(`${JSON.stringify({ id, method, payload })}\n`, error => {
        if (error) { pending.delete(id); reject(error); }
      });
    });
  }

  let mcpServer: Server | undefined;
  let mcpPort: number | undefined;
  let mcpToken = '';
  let rpcSeq = 1;
  const sseClients = new Set<ServerResponse>();
  const rpcPending = new Map<string, { resolve: (res: { ok: boolean; result?: unknown; error?: string }) => void; timer: ReturnType<typeof setTimeout> }>();

  function writeDiscovery(port: number, token: string) {
    const file = discoveryPath();
    const dir = path.dirname(file);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    try { chmodSync(dir, 0o700); } catch { /* ignore on non-posix */ }
    const tmp = path.join(dir, `.bridge.json.${process.pid}.tmp`);
    const payload = JSON.stringify({
      version: 1,
      pid: process.pid,
      port,
      token,
      mode: 'dev',
      appVersion: '0.1.0',
      startedAt: String(Math.floor(Date.now() / 1000)),
    }, null, 2);
    writeFileSync(tmp, payload, { encoding: 'utf8', mode: 0o600 });
    try { chmodSync(tmp, 0o600); } catch { /* ignore */ }
    renameSync(tmp, file);
  }

  function removeDiscoveryIfOwned() {
    const file = discoveryPath();
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as { pid?: number };
      if (parsed.pid === process.pid) rmSync(file, { force: true });
    } catch { /* ignore */ }
  }

  async function readJsonBody(req: IncomingMessage, maxBytes = 8 * 1024 * 1024): Promise<unknown> {
    let body = '';
    for await (const chunk of req) {
      body += String(chunk);
      if (Buffer.byteLength(body) > maxBytes) throw new Error('请求内容超过限制。');
    }
    return JSON.parse(body);
  }

  async function startCanvasBridge(): Promise<{ enabled: boolean; running: boolean; port: number | null; discoveryPath: string }> {
    if (mcpServer && mcpPort) {
      return { enabled: true, running: true, port: mcpPort, discoveryPath: discoveryPath() };
    }
    mcpToken = randomBytes(32).toString('hex');
    const server = createServer(async (req, res) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      const host = req.headers.host ?? '';
      if (req.headers.origin || req.headers['sec-fetch-site'] === 'cross-site' || !isLoopbackHost(host)) {
        res.statusCode = 403;
        res.end(JSON.stringify({ ok: false, error: 'Forbidden' }));
        return;
      }
      const auth = req.headers.authorization?.trim() ?? '';
      const provided = auth.replace(/^Bearer\s+/i, '');
      if (!/^Bearer\s+/i.test(auth) || !constantTimeTokenMatch(provided, mcpToken)) {
        res.statusCode = 401;
        res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }));
        return;
      }
      if (req.method === 'GET' && req.url === '/health') {
        res.end(JSON.stringify({ ok: true, mode: 'dev', appVersion: '0.1.0', pid: process.pid }));
        return;
      }
      if (req.method !== 'POST' || req.url !== '/rpc') {
        res.statusCode = req.url !== '/rpc' ? 404 : 405;
        res.end(JSON.stringify({ ok: false, error: 'Unsupported endpoint' }));
        return;
      }
      try {
        const rpc = await readJsonBody(req) as { method?: string; params?: unknown };
        if (!rpc?.method) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Missing RPC method' }));
          return;
        }
        if (sseClients.size === 0) {
          res.statusCode = 503;
          res.end(JSON.stringify({ ok: false, error: '开发版编辑器页面尚未连接' }));
          return;
        }
        const id = `dev_${process.pid}_${rpcSeq++}`;
        const reply = await new Promise<{ ok: boolean; result?: unknown; error?: string }>(resolve => {
          const timer = setTimeout(() => {
            rpcPending.delete(id);
            resolve({ ok: false, error: '等待编辑器画布响应超时' });
          }, 30_000);
          rpcPending.set(id, { resolve, timer });
          const payload = `data: ${JSON.stringify({ id, method: rpc.method, params: rpc.params ?? null })}\n\n`;
          for (const client of sseClients) client.write(payload);
        });
        res.end(JSON.stringify(reply));
      } catch (error) {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }));
      }
    });
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    mcpServer = server;
    mcpPort = port;
    writeDiscovery(port, mcpToken);
    return { enabled: true, running: true, port, discoveryPath: discoveryPath() };
  }

  function stopCanvasBridge() {
    for (const [id, item] of rpcPending) {
      clearTimeout(item.timer);
      item.resolve({ ok: false, error: 'Bridge 已关闭' });
      rpcPending.delete(id);
    }
    mcpServer?.close();
    mcpServer = undefined;
    mcpPort = undefined;
    removeDiscoveryIfOwned();
  }

  function sameOriginLocal(req: IncomingMessage): boolean {
    const host = req.headers.host ?? '';
    const local = isLoopbackHost(host);
    const sameOrigin = !req.headers.origin || req.headers.origin === `http://${host}`;
    return local && sameOrigin && req.headers['sec-fetch-site'] !== 'cross-site';
  }

  return {
    name: 'rea-local-agent',
    configureServer(server) {
      if (process.env.REAUI_BRIDGE_DISABLED !== '1') {
        void startCanvasBridge().catch(() => {});
      }
      const cleanup = () => { stop(); stopCanvasBridge(); };
      server.httpServer?.once('close', cleanup);
      process.once('exit', removeDiscoveryIfOwned);

      server.middlewares.use('/__rea/bridge/events', (req, res) => {
        if (!sameOriginLocal(req)) { res.statusCode = 403; res.end(); return; }
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write(': connected\n\n');
        sseClients.add(res);
        req.on('close', () => { sseClients.delete(res); });
      });

      server.middlewares.use('/__rea/bridge/respond', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (!sameOriginLocal(req)) { res.statusCode = 403; res.end(JSON.stringify({ error: 'Forbidden' })); return; }
        if (req.method !== 'POST') { res.statusCode = 405; res.end(JSON.stringify({ error: 'Method Not Allowed' })); return; }
        try {
          const msg = await readJsonBody(req) as { id: string; ok: boolean; result?: unknown; error?: string };
          const waiter = rpcPending.get(msg.id);
          if (waiter) {
            clearTimeout(waiter.timer);
            rpcPending.delete(msg.id);
            waiter.resolve({ ok: Boolean(msg.ok), result: msg.result, error: msg.error });
          }
          res.end(JSON.stringify({ ok: Boolean(waiter) }));
        } catch (error) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
        }
      });

      server.middlewares.use('/__rea/bridge/status', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (!sameOriginLocal(req)) { res.statusCode = 403; res.end(JSON.stringify({ error: 'Forbidden' })); return; }
        if (req.method === 'POST') {
          const input = await readJsonBody(req) as { enabled?: boolean };
          if (input.enabled) res.end(JSON.stringify(await startCanvasBridge()));
          else { stopCanvasBridge(); res.end(JSON.stringify({ enabled: false, running: false, port: null, discoveryPath: discoveryPath() })); }
          return;
        }
        res.end(JSON.stringify({ enabled: Boolean(mcpServer), running: Boolean(mcpServer), port: mcpPort ?? null, discoveryPath: discoveryPath() }));
      });

      server.middlewares.use('/__rea/agent', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        if (!sameOriginLocal(req)) {
          res.statusCode = 403; res.end(JSON.stringify({ error: '本地 Agent 仅允许同源本地请求。' })); return;
        }
        if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) {
          res.statusCode = 405; res.end(JSON.stringify({ error: '请使用 JSON POST 请求。' })); return;
        }
        try {
          const input = await readJsonBody(req, 3_000_000) as { method: string; payload: unknown };
          const result = await request(input.method, input.payload);
          res.end(JSON.stringify({ result }));
        } catch (error) {
          res.statusCode = 400; res.end(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }));
        }
      });
    },
  };
}
