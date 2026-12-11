import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import { findChromeBinary } from '../src/browser/cdp';
import { resolveBuiltinFontsCss } from '../src/preview/fonts';
import { main } from '../src/cli';

async function captureLogs(fn: () => Promise<number>): Promise<{ code: number; out: string }> {
  const lines: string[] = [];
  const origLog = console.log;
  const origErr = console.error;
  console.log = (...args: unknown[]) => lines.push(args.map(String).join(' '));
  console.error = (...args: unknown[]) => lines.push(args.map(String).join(' '));
  try {
    const code = await fn();
    return { code, out: lines.join('\n') };
  } finally {
    console.log = origLog;
    console.error = origErr;
  }
}

describe('CLI screenshot & builtin fonts', () => {
  it('throws structured BROWSER_NOT_FOUND when explicit browser or REAUI_CHROME_PATH is missing', async () => {
    await expect(findChromeBinary('/nonexistent/chrome-bin')).rejects.toMatchObject({ code: 'BROWSER_NOT_FOUND' });

    const prev = process.env.REAUI_CHROME_PATH;
    process.env.REAUI_CHROME_PATH = '/nonexistent/env-chrome';
    try {
      await expect(findChromeBinary()).rejects.toMatchObject({ code: 'BROWSER_NOT_FOUND' });
    } finally {
      if (prev === undefined) delete process.env.REAUI_CHROME_PATH;
      else process.env.REAUI_CHROME_PATH = prev;
    }

    const dir = await mkdtemp(path.join(tmpdir(), 'reaui-shot-nobrowser-'));
    try {
      await captureLogs(() => main(['init', dir, '--name', '截图测试']));
      const res = await captureLogs(() => main(['screenshot', dir, '--browser', '/nonexistent/chrome', '--json']));
      expect(res.code).toBe(1);
      const parsed = JSON.parse(res.out);
      expect(parsed.ok).toBe(false);
      expect(parsed.errors[0].code).toBe('BROWSER_NOT_FOUND');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('resolves built-in offline @font-face slices matching used Latin & CJK characters', async () => {
    const manifest = createManifest('doc_fonts', '字体测试', [{ id: 'main', file: 'pages/main.page.tsx' }]);
    const session = new DocumentSession({
      'rea.json': JSON.stringify(manifest, null, 2),
      'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-root" name="首页">
    <Frame designId="board" className="absolute left-0 top-0 w-[800px] h-[600px] bg-white">
      <Text designId="t1" className="font-sans text-[16px]">Hello 世界</Text>
    </Frame>
  </Page>
);`,
    });
    const css = await resolveBuiltinFontsCss(session, '.font-sans { font-family: "Inter", "Noto Sans SC", sans-serif; }', 'data');
    expect(css).toContain("@font-face");
    expect(css).toContain("font-family:'Inter'");
    expect(css).toContain("font-family:'Noto Sans SC'");
    expect(css).toContain('data:font/woff2;base64,');
  });

  it('captures PNG and detects real DOM layout overflow via headless CDP when Chrome is installed', async () => {
    let browserAvailable = false;
    try {
      await findChromeBinary();
      browserAvailable = true;
    } catch {
      browserAvailable = false;
    }
    if (!browserAvailable) return;

    const dir = await mkdtemp(path.join(tmpdir(), 'reaui-shot-e2e-'));
    const outPng = path.join(dir, 'out.png');
    try {
      await captureLogs(() => main(['init', dir, '--name', 'CDP测试']));
      await writeFile(
        path.join(dir, 'pages/main.page.tsx'),
        `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="main" designId="page-root" name="首页">
    <Frame designId="board" name="画板" className="absolute left-0 top-0 w-[400px] h-[300px] bg-[#ffffff]">
      <Text designId="overflow-text" name="溢出文字" className="absolute left-[20px] top-[20px] w-[100px] h-[20px] overflow-hidden text-[14px] text-[#111827]">这是一段必然超出二十像素高度并且会被真实浏览器截断的长文本内容</Text>
    </Frame>
  </Page>
);`,
        'utf8',
      );
      const res = await captureLogs(() => main(['screenshot', dir, '--artboard', 'board', '--out', outPng, '--diagnose', '--json']));
      expect(res.code, res.out).toBe(0);
      const parsed = JSON.parse(res.out);
      expect(parsed.ok).toBe(true);
      expect(parsed.channel).toBe('cdp');
      expect(parsed.width).toBe(400);
      expect(parsed.height).toBe(300);
      const png = await readFile(outPng);
      expect(png.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      expect(parsed.diagnostics.some((d: { code: string; designId: string }) => d.code === 'LAYOUT_TEXT_OVERFLOW' && d.designId === 'overflow-text')).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }, 30_000);
});
