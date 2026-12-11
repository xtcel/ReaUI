import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CliError } from '../errors';

export interface BrowserResolution {
  executablePath: string;
  source: 'explicit' | 'env' | 'playwright-cache' | 'system';
}

function playwrightCacheRoots(): string[] {
  const home = homedir();
  if (process.platform === 'darwin') {
    return [path.join(home, 'Library', 'Caches', 'ms-playwright')];
  }
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local');
    return [path.join(localAppData, 'ms-playwright')];
  }
  return [path.join(home, '.cache', 'ms-playwright')];
}

async function findPlaywrightChromium(): Promise<string | null> {
  for (const cacheRoot of playwrightCacheRoots()) {
    if (!existsSync(cacheRoot)) continue;
    let entries: string[];
    try {
      entries = await readdir(cacheRoot);
    } catch {
      continue;
    }
    const chromiumDirs = entries
      .filter(name => /^chromium-\d+/i.test(name))
      .sort()
      .reverse();
    for (const dir of chromiumDirs) {
      const base = path.join(cacheRoot, dir);
      const candidates =
        process.platform === 'darwin'
          ? [
              path.join(base, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
              path.join(base, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
              path.join(base, 'chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
            ]
          : process.platform === 'win32'
            ? [path.join(base, 'chrome-win', 'chrome.exe'), path.join(base, 'chrome-win64', 'chrome.exe')]
            : [path.join(base, 'chrome-linux', 'chrome'), path.join(base, 'chrome-linux64', 'chrome')];
      const hit = candidates.find(c => existsSync(c));
      if (hit) return hit;
    }
  }
  return null;
}

function systemBrowserCandidates(): string[] {
  if (process.platform === 'darwin') {
    return [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    ];
  }
  if (process.platform === 'win32') {
    const pf = process.env['PROGRAMFILES'] ?? 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] ?? 'C:\\Program Files (x86)';
    const lad = process.env.LOCALAPPDATA ?? path.join(homedir(), 'AppData', 'Local');
    return [
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(lad, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
    ];
  }
  return [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
    '/usr/bin/microsoft-edge',
    '/usr/bin/brave-browser',
  ];
}

export async function findChromeBinary(explicitPath?: string): Promise<BrowserResolution> {
  if (explicitPath?.trim()) {
    const resolved = path.resolve(explicitPath.trim());
    if (!existsSync(resolved)) {
      throw new CliError(
        'BROWSER_NOT_FOUND',
        `指定的浏览器不存在：${resolved}`,
        resolved,
        '请检查 --browser 参数路径，或安装 Google Chrome / Chromium。',
      );
    }
    return { executablePath: resolved, source: 'explicit' };
  }

  const envPath = process.env.REAUI_CHROME_PATH?.trim();
  if (envPath) {
    const resolved = path.resolve(envPath);
    if (!existsSync(resolved)) {
      throw new CliError(
        'BROWSER_NOT_FOUND',
        `环境变量 REAUI_CHROME_PATH 指向的浏览器不存在：${resolved}`,
        resolved,
        '请修正 REAUI_CHROME_PATH 或安装 Google Chrome / Chromium。',
      );
    }
    return { executablePath: resolved, source: 'env' };
  }

  const pw = await findPlaywrightChromium();
  if (pw) return { executablePath: pw, source: 'playwright-cache' };

  const sys = systemBrowserCandidates().find(candidate => existsSync(candidate));
  if (sys) return { executablePath: sys, source: 'system' };

  throw new CliError(
    'BROWSER_NOT_FOUND',
    '未在本机找到可用的 Chrome / Chromium / Edge 浏览器，无法执行离线截图。',
    undefined,
    '请安装 Google Chrome / Chromium，或通过 --browser <路径> / REAUI_CHROME_PATH 指定浏览器可执行文件，或启动 REA UI 桌面版使用 Live Canvas 通道。',
  );
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (val: unknown) => void; reject: (err: Error) => void }>();
  private eventWaiters = new Map<string, (() => void)[]>();

  private constructor(ws: WebSocket) {
    this.ws = ws;
    this.ws.addEventListener('message', event => {
      try {
        const msg = JSON.parse(String(event.data)) as { id?: number; method?: string; result?: unknown; error?: { message?: string } };
        if (msg.id !== undefined) {
          const item = this.pending.get(msg.id);
          if (!item) return;
          this.pending.delete(msg.id);
          if (msg.error) item.reject(new Error(msg.error.message ?? 'CDP 命令失败'));
          else item.resolve(msg.result);
        } else if (msg.method) {
          const waiters = this.eventWaiters.get(msg.method);
          if (waiters) {
            this.eventWaiters.delete(msg.method);
            for (const fn of waiters) fn();
          }
        }
      } catch {
        // ignore malformed frames
      }
    });
  }

  static async connect(wsUrl: string): Promise<CdpClient> {
    if (typeof WebSocket !== 'function') {
      throw new Error('当前 Node 运行时缺少原生 WebSocket（需要 Node.js 22+）。');
    }
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('连接浏览器 DevTools 超时')), 10_000);
      ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error('无法连接到浏览器 DevTools WebSocket')); }, { once: true });
    });
    return new CdpClient(ws);
  }

  send<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP 超时：${method}`));
      }, 20_000);
      this.pending.set(id, {
        resolve: v => { clearTimeout(timer); resolve(v as T); },
        reject: e => { clearTimeout(timer); reject(e); },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  waitForEvent(method: string, timeoutMs = 15_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`等待浏览器事件超时：${method}`)), timeoutMs);
      const list = this.eventWaiters.get(method) ?? [];
      list.push(() => { clearTimeout(timer); resolve(); });
      this.eventWaiters.set(method, list);
    });
  }

  close() {
    for (const item of this.pending.values()) item.reject(new Error('CDP 连接已关闭'));
    this.pending.clear();
    try { this.ws.close(); } catch { /* ignore */ }
  }
}

export interface HeadlessCaptureOptions {
  html: string;
  targetSelector: string;
  viewportWidth: number;
  viewportHeight: number;
  scale: 1 | 2;
  browserPath?: string;
  auditExpression?: string;
}

export interface HeadlessCaptureResult {
  pngBuffer: Buffer;
  width: number;
  height: number;
  auditSnapshots?: unknown;
}

export async function captureHtmlWithCdp(options: HeadlessCaptureOptions): Promise<HeadlessCaptureResult> {
  const resolved = await findChromeBinary(options.browserPath);
  const workDir = await mkdtemp(path.join(tmpdir(), 'reaui-cdp-'));
  const profileDir = path.join(workDir, 'profile');
  const htmlFile = path.join(workDir, 'render.html');
  await writeFile(htmlFile, options.html, 'utf8');

  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--user-data-dir=${profileDir}`,
    ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
    'about:blank',
  ];

  const child = spawn(resolved.executablePath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let client: CdpClient | undefined;

  try {
    const devToolsPort = await new Promise<number>((resolve, reject) => {
      let stderr = '';
      const timer = setTimeout(() => reject(new Error(`启动浏览器超时：${stderr.slice(0, 400)}`)), 12_000);
      child.stderr.on('data', chunk => {
        stderr += String(chunk);
        const match = stderr.match(/DevTools listening on ws:\/\/(?:127\.0\.0\.1|\[::1\]|localhost):(\d+)\//i);
        if (match) {
          clearTimeout(timer);
          resolve(Number(match[1]));
        }
      });
      child.once('error', err => { clearTimeout(timer); reject(err); });
      child.once('exit', code => {
        clearTimeout(timer);
        reject(new Error(`浏览器提前退出（code=${code}）：${stderr.slice(0, 400)}`));
      });
    });

    const targetsRes = await fetch(`http://127.0.0.1:${devToolsPort}/json/list`);
    const targets = (await targetsRes.json()) as { type: string; webSocketDebuggerUrl?: string }[];
    const pageTarget = targets.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('未能获取浏览器页面调试目标。');
    }

    client = await CdpClient.connect(pageTarget.webSocketDebuggerUrl);
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: Math.max(100, Math.ceil(options.viewportWidth)),
      height: Math.max(100, Math.ceil(options.viewportHeight)),
      deviceScaleFactor: options.scale,
      mobile: false,
    });

    const loaded = client.waitForEvent('Page.loadEventFired');
    await client.send('Page.navigate', { url: pathToFileURL(htmlFile).href });
    await loaded;

    // Wait for fonts and decoded images before measuring boxes or screenshotting.
    await client.send('Runtime.evaluate', {
      awaitPromise: true,
      expression: `(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = Array.from(document.images || []);
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : img.decode().catch(() => {})));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`,
    });

    const rectEval = await client.send<{ result?: { value?: { x: number; y: number; width: number; height: number } | null } }>('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const el = document.querySelector(${JSON.stringify(options.targetSelector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left, y: r.top, width: r.width, height: r.height };
      })()`,
    });

    const box = rectEval.result?.value;
    if (!box || box.width <= 0 || box.height <= 0) {
      throw new Error(`未能在渲染页面中找到可见目标节点：${options.targetSelector}`);
    }

    let auditSnapshots: unknown;
    if (options.auditExpression) {
      const auditEval = await client.send<{ result?: { value?: unknown } }>('Runtime.evaluate', {
        returnByValue: true,
        expression: options.auditExpression,
      });
      auditSnapshots = auditEval.result?.value;
    }

    const shot = await client.send<{ data: string }>('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      clip: {
        x: Math.max(0, box.x),
        y: Math.max(0, box.y),
        width: Math.max(1, box.width),
        height: Math.max(1, box.height),
        scale: 1,
      },
    });

    return {
      pngBuffer: Buffer.from(shot.data, 'base64'),
      width: Math.round(box.width * options.scale),
      height: Math.round(box.height * options.scale),
      ...(auditSnapshots !== undefined ? { auditSnapshots } : {}),
    };
  } finally {
    client?.close();
    try { child.kill('SIGKILL'); } catch { /* ignore */ }
    await rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
