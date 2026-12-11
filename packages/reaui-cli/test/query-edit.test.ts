import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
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

describe('CLI query & edit commands', () => {
  it('queries nodes and atomically edits a document directory', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'reaui-cli-qe-'));
    try {
      const init = await captureLogs(() => main(['init', dir, '--name', '测试文档', '--page', 'main', '--page-name', '首页']));
      expect(init.code).toBe(0);

      const q1 = await captureLogs(() => main(['query', dir, '--kind', 'Frame', '--json']));
      expect(q1.code).toBe(0);
      const q1Json = JSON.parse(q1.out);
      expect(q1Json.ok).toBe(true);
      expect(q1Json.nodes.length).toBeGreaterThanOrEqual(1);
      const boardId = q1Json.nodes[0].id as string;

      const ops = JSON.stringify([
        {
          op: 'insert_subtree',
          pageId: 'main',
          parentId: boardId,
          fragment: '<Frame designId="hero-card" name="核心卡片" className="w-[280px] p-4 bg-[#ffffff] hover:bg-[#f8fafc]"><Text designId="hero-text" className="text-[16px]">你好</Text></Frame>',
        },
        {
          op: 'patch_node',
          id: 'hero-card',
          patchClasses: 'w-[320px] p-6 flex flex-col gap-4',
        },
      ]);
      const editRes = await captureLogs(() => main(['edit', dir, '--ops', ops, '--json']));
      expect(editRes.code).toBe(0);
      const editJson = JSON.parse(editRes.out);
      expect(editJson.ok).toBe(true);
      expect(editJson.changedFiles).toEqual(['pages/main.page.tsx']);

      const srcRes = await captureLogs(() => main(['query', dir, '--node', 'hero-card', '--source', '--json']));
      expect(srcRes.code).toBe(0);
      const srcJson = JSON.parse(srcRes.out);
      expect(srcJson.node.source).toContain('hover:bg-[#f8fafc]');
      expect(srcJson.node.source).toContain('w-[320px]');

      const badEdit = await captureLogs(() =>
        main(['edit', dir, '--ops', JSON.stringify([{ op: 'insert_subtree', pageId: 'main', parentId: boardId, fragment: '<div>非法</div>' }]), '--json']),
      );
      expect(badEdit.code).toBe(1);
      expect(JSON.parse(badEdit.out).ok).toBe(false);
      const pageAfterBad = await readFile(path.join(dir, 'pages/main.page.tsx'), 'utf8');
      expect(pageAfterBad).not.toContain('<div>');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
