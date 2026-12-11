import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { callBridgeRpc, discoverLiveBridge } from './bridge';
import { runCli } from './cli';
import { addManifestPage, PAGE_ID_PATTERN, pageFile, readManifest } from './manifest';
import { ensureDir, relativeTo, resolveInRoot } from './paths';

export interface ToolContext {
  /** 工作区根目录：本地是用户指定目录，云端是会话临时目录。 */
  root: string;
  /** 是否允许自动发现本地运行的编辑器 Bridge。 */
  live?: boolean;
}

type ToolContent = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string };
type ToolReturn = {
  content: ToolContent[];
  isError?: boolean;
};

function reply(value: unknown, isError = false): ToolReturn {
  const result: ToolReturn = { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
  if (isError) result.isError = true;
  return result;
}

function failure(error: unknown): ToolReturn {
  const message = error instanceof Error ? error.message : String(error);
  return reply({ ok: false, error: message }, true);
}

/** CLI 的 --json 输出前可能带日志行，从第一个 `{` 开始解析。 */
function parseJsonOutput(text: string): unknown {
  const start = text.indexOf('{');
  if (start < 0) return undefined;
  try {
    return JSON.parse(text.slice(start));
  } catch {
    return undefined;
  }
}

async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

/** Pass package content to the CLI without shell interpolation or a permanent sidecar. */
async function withSystemFile<T>(root: string, source: string | undefined, run: (args: string[]) => Promise<T>): Promise<T> {
  if (source === undefined) return run([]);
  await mkdir(root, { recursive: true });
  const file = path.join(root, `.reaui-system-${crypto.randomUUID()}.json`);
  try { await writeFile(file, source, 'utf8'); return await run(['--system', file]); }
  finally { await rm(file, { force: true }); }
}

/** Pass node edit payload to CLI without hitting command-line length limits. */
async function withOpsFile<T>(root: string, payload: unknown, run: (args: string[]) => Promise<T>): Promise<T> {
  await mkdir(root, { recursive: true });
  const file = path.join(root, `.reaui-ops-${crypto.randomUUID()}.json`);
  try {
    await writeFile(file, JSON.stringify(payload), 'utf8');
    return await run(['--ops-file', file]);
  } finally {
    await rm(file, { force: true });
  }
}

const NODE_EDIT_OP_SCHEMA = z.union([
  z.object({
    op: z.literal('patch_node'),
    pageId: z.string().optional(),
    id: z.string(),
    name: z.string().optional(),
    hidden: z.boolean().optional(),
    locked: z.boolean().optional(),
    text: z.string().optional(),
    props: z.record(z.string(), z.unknown()).optional(),
    styles: z.record(z.string(), z.unknown()).optional(),
    patchClasses: z.string().optional(),
    removeClasses: z.array(z.string()).optional(),
    className: z.string().optional(),
  }),
  z.object({
    op: z.literal('insert_subtree'),
    pageId: z.string().optional(),
    parentId: z.string().nullable().optional(),
    index: z.number().int().nonnegative().optional(),
    fragment: z.string(),
  }),
  z.object({
    op: z.literal('replace_subtree'),
    pageId: z.string().optional(),
    id: z.string(),
    fragment: z.string(),
  }),
  z.object({
    op: z.literal('delete_node'),
    pageId: z.string().optional(),
    id: z.string(),
  }),
  z.object({
    op: z.literal('move_node'),
    pageId: z.string().optional(),
    id: z.string(),
    parentId: z.string().nullable().optional(),
    index: z.number().int().nonnegative().optional(),
    styles: z.record(z.string(), z.unknown()).optional(),
  }),
]);

export function registerTools(server: McpServer, context: ToolContext): void {
  const { root } = context;
  const liveAllowed = context.live ?? true;

  async function runOfflineOrLiveEdit(
    pathInput: string | undefined,
    payload: { label?: string; ops: unknown[] },
  ): Promise<ToolReturn> {
    if (pathInput !== undefined) {
      const target = resolveInRoot(root, pathInput);
      const result = await withOpsFile(root, payload, args =>
        runCli(['edit', relativeTo(root, target), ...args, '--json'], root),
      );
      const parsed = parseJsonOutput(result.stdout);
      return reply(parsed ?? { ok: false, error: result.stderr || result.stdout }, result.code !== 0);
    }
    const bridge = await discoverLiveBridge(liveAllowed);
    if (!bridge) {
      return reply(
        {
          ok: false,
          connected: false,
          error: '未发现运行中的 REA UI 编辑器 Bridge；请打开桌面版/本地开发版编辑器，或传入离线目录 path 参数。',
        },
        true,
      );
    }
    const res = await callBridgeRpc(bridge, 'canvas.edit', payload);
    if (!res.ok) return reply({ ok: false, error: res.error ?? '画布编辑失败' }, true);
    return reply({ ok: true, mode: 'live', ...(res.result as Record<string, unknown>) });
  }

  server.registerTool('reaui_get_system', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    title: 'Read the project design system', description: 'Read the complete embedded project system, or null when none is set. This project snapshot is authoritative for generation.',
    inputSchema: { path: z.string().describe('Project directory or .reaui file relative to the workspace root') },
  }, async input => {
    try {
      const target = resolveInRoot(root, input.path);
      const result = await runCli(['system', 'get', relativeTo(root, target), '--json'], root);
      return reply(parseJsonOutput(result.stdout) ?? { error: result.stderr || result.stdout }, result.code !== 0);
    } catch (error) { return failure(error); }
  });
  server.registerTool('reaui_set_system', {
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
    title: 'Set or remove the project design system', description: 'Adopt a complete reaui-design-system package in a project directory. Pass null to remove. Validates all page/component token references before writing; does not publish a library version.',
    inputSchema: { path: z.string().describe('Project directory relative to the workspace root'), system: z.string().nullable().describe('Full JSON package including schemaVersion, revision and hash; null removes the system') },
  }, async input => {
    try {
      const target = resolveInRoot(root, input.path);
      const result = await withSystemFile(root, input.system ?? undefined, args => runCli(['system', input.system === null ? 'remove' : 'set', relativeTo(root, target), ...args, '--json'], root));
      return reply(parseJsonOutput(result.stdout) ?? { error: result.stderr || result.stdout }, result.code !== 0);
    } catch (error) { return failure(error); }
  });

  server.registerTool('reaui_audit', {
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    title: 'Audit design editability', description: 'Read-only heuristic suggestions for hierarchy, names, component reuse and editable SVG geometry. Separate from format validation.',
    inputSchema: { path: z.string(), strict: z.boolean().optional() },
  }, async input => {
    try {
      const target = resolveInRoot(root, input.path);
      const result = await runCli(['audit', relativeTo(root, target), '--json', ...(input.strict ? ['--strict'] : [])], root);
      return reply(parseJsonOutput(result.stdout) ?? { ok: false, error: result.stderr || result.stdout }, result.code !== 0);
    } catch (error) { return failure(error); }
  });

  server.registerTool('reaui_init_components', {
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    title: 'Initialize reusable components', description: 'Add a catalog to an existing document directory; upgrades v2 to v3, keeps v4, never overwrites existing definitions.',
    inputSchema: { path: z.string() },
  }, async input => {
    try {
      const target = resolveInRoot(root, input.path);
      const result = await runCli(['components', 'init', relativeTo(root, target), '--json'], root);
      return reply(parseJsonOutput(result.stdout) ?? { ok: false, error: result.stderr || result.stdout }, result.code !== 0);
    } catch (error) { return failure(error); }
  });

  server.registerTool(
    'reaui_init',
    {
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
      title: 'Create a design document',
      description:
        'Create a minimal valid .reaui document (rea.json + one page TSX) at the given path. Use this before writing page content. Returns the created path and exit code.',
      inputSchema: {
        path: z.string().describe('Document directory, relative to the workspace root, e.g. "demo"'),
        name: z.string().describe('Human readable document name'),
        pageId: z.string().optional().describe('First page id, lowercase kebab-case. Defaults to "main"'),
        pageName: z.string().optional().describe('Display name of the first page'),
        width: z.number().int().positive().optional().describe('Desktop artboard width, default 1440'),
        height: z.number().int().positive().optional().describe('Desktop artboard height, default 1024'),
        system: z.string().optional().describe('Optional complete reaui-design-system JSON package embedded before page generation'),
        components: z.boolean().optional().describe('Initialize a reusable component catalog (v3, or retain v4 with a system)'),
      },
    },
    async input => {
      try {
        const target = resolveInRoot(root, input.path);
        const args = ['init', relativeTo(root, target), '--name', input.name];
        if (input.pageId) args.push('--page', input.pageId);
        if (input.pageName) args.push('--page-name', input.pageName);
        if (input.width) args.push('--width', String(input.width));
        if (input.height) args.push('--height', String(input.height));
        if (input.components) args.push('--components');
        const result = await withSystemFile(root, input.system, extra => runCli([...args, ...extra], root));
        if (result.code !== 0) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        return reply({ ok: true, path: relativeTo(root, target), output: result.stdout.trim() });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_write_page',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Write a page and validate it',
      description:
        'Write TSX source for one page, add it to the manifest if new, then validate immediately and return structured errors. This is the main tool for generating design content: the page must only use @rea/design primitives with static props and Tailwind className.',
      inputSchema: {
        path: z.string().describe('Document directory, relative to the workspace root'),
        pageId: z.string().describe('Page id, lowercase kebab-case; written to pages/<pageId>.page.tsx'),
        source: z
          .string()
          .describe('Full page source. Must default-export a <Page> that only uses @rea/design primitives'),
      },
    },
    async input => {
      try {
        if (!PAGE_ID_PATTERN.test(input.pageId)) {
          return reply({ ok: false, error: `页面 id 不合法：${input.pageId}，要求小写字母开头，只含小写字母、数字和连字符` }, true);
        }
        const docDir = resolveInRoot(root, input.path);
        if (!(await exists(path.join(docDir, 'rea.json')))) {
          return reply({ ok: false, error: `${input.path} 不是有效的文档目录，请先调用 reaui_init` }, true);
        }
        const relative = pageFile(input.pageId);
        await mkdir(path.join(docDir, 'pages'), { recursive: true });
        await writeFile(path.join(docDir, relative), input.source.endsWith('\n') ? input.source : `${input.source}\n`, 'utf8');

        const manifest = await readManifest(docDir);
        const added = !manifest.pages.some(page => page.id === input.pageId);
        if (added) await addManifestPage(docDir, { id: input.pageId, file: relative });

        const validation = await runCli(['validate', relativeTo(root, docDir), '--json'], root);
        const parsed = parseJsonOutput(validation.stdout);
        return reply({
          ok: validation.code === 0,
          pageId: input.pageId,
          file: relative,
          addedToManifest: added,
          validation: parsed ?? { raw: validation.stdout.trim() },
          ...(validation.code === 0 ? {} : { exitCode: validation.code }),
        }, validation.code !== 0);
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_read',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Read a document outline',
      description:
        'Read what a document actually contains: every page with its artboards and a flat layer list carrying designId, kind, display name, parent, absolute box, text, instance values and className. Use this before editing an existing document instead of guessing from a preview HTML. Pass page to narrow to one page and depth to trim deep nesting.',
      inputSchema: {
        path: z.string().describe('Document directory or .reaui file, relative to the workspace root'),
        page: z.string().optional().describe('Page id to read; omit to read every page'),
        depth: z.number().int().nonnegative().optional().describe('Maximum node depth, Page root is 0; omit for the full tree'),
      },
    },
    async input => {
      try {
        const target = resolveInRoot(root, input.path);
        const args = ['read', relativeTo(root, target), '--json'];
        if (input.page) args.push('--page', input.page);
        if (input.depth !== undefined) args.push('--depth', String(input.depth));
        const result = await runCli(args, root);
        const parsed = parseJsonOutput(result.stdout);
        if (!parsed) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        return reply(parsed, result.code !== 0);
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_validate',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Validate a document',
      description:
        'Validate a document directory or a .reaui file. Returns structured errors with code, path, message and hint. Passing validation means the REA UI editor will open the file.',
      inputSchema: {
        path: z.string().describe('Document directory or .reaui file, relative to the workspace root'),
      },
    },
    async input => {
      try {
        const target = resolveInRoot(root, input.path);
        const result = await runCli(['validate', relativeTo(root, target), '--json'], root);
        const parsed = parseJsonOutput(result.stdout);
        if (!parsed) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        return reply({ ...(parsed as Record<string, unknown>), exitCode: result.code }, result.code !== 0);
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_pack',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Pack a document into .reaui',
      description:
        'Pack a validated document directory into a single .reaui file (ZIP). Only call after validation passes. Returns the output path and byte size.',
      inputSchema: {
        path: z.string().describe('Document directory, relative to the workspace root'),
        out: z.string().optional().describe('Output .reaui path. Defaults to <path>.reaui next to the directory'),
        force: z.boolean().optional().describe('Overwrite an existing file'),
      },
    },
    async input => {
      try {
        const target = resolveInRoot(root, input.path);
        const outPath = input.out ? resolveInRoot(root, input.out) : `${target}.reaui`;
        const args = ['pack', relativeTo(root, target), '--out', relativeTo(root, outPath)];
        if (input.force) args.push('--force');
        const result = await runCli(args, root);
        if (result.code !== 0) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        const info = await stat(outPath);
        return reply({ ok: true, output: relativeTo(root, outPath), bytes: info.size, message: result.stdout.trim() });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_unpack',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Unpack a .reaui file',
      description: 'Unpack a .reaui file into a document directory so pages can be edited one by one.',
      inputSchema: {
        file: z.string().describe('.reaui file path, relative to the workspace root'),
        out: z.string().describe('Target directory for the unpacked document'),
        force: z.boolean().optional().describe('Write into a non-empty directory'),
      },
    },
    async input => {
      try {
        const file = resolveInRoot(root, input.file);
        const outDir = resolveInRoot(root, input.out);
        const args = ['unpack', relativeTo(root, file), '--out', relativeTo(root, outDir)];
        if (input.force) args.push('--force');
        const result = await runCli(args, root);
        if (result.code !== 0) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        return reply({ ok: true, out: relativeTo(root, outDir), message: result.stdout.trim() });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_preview',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Render a self-contained HTML preview',
      description:
        'Render a validated document into a single self-contained preview.html with inline CSS. Useful for showing the result to a human without opening the editor.',
      inputSchema: {
        path: z.string().describe('Document directory, relative to the workspace root'),
        out: z.string().optional().describe('Output HTML path, defaults to preview.html in the workspace root'),
      },
    },
    async input => {
      try {
        const target = resolveInRoot(root, input.path);
        const outPath = input.out ? resolveInRoot(root, input.out) : path.join(root, 'preview.html');
        const result = await runCli(['preview', relativeTo(root, target), '--out', relativeTo(root, outPath)], root);
        if (result.code !== 0) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        const info = await stat(outPath);
        return reply({ ok: true, output: relativeTo(root, outPath), bytes: info.size, message: result.stdout.trim() });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_diff',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Compare two design sources',
      description: 'Compare two document directories and report what changed, so an agent can confirm it only touched the intended scope.',
      inputSchema: {
        before: z.string().describe('Baseline document directory'),
        after: z.string().describe('Modified document directory'),
      },
    },
    async input => {
      try {
        const before = resolveInRoot(root, input.before);
        const after = resolveInRoot(root, input.after);
        const result = await runCli(['diff', relativeTo(root, before), relativeTo(root, after)], root);
        if (result.code !== 0) return reply({ ok: false, exitCode: result.code, error: result.stdout || result.stderr }, true);
        return reply({ ok: true, report: result.stdout.trim() });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_create_design',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Create a complete design in one call',
      description:
        'End-to-end: create the document, write every page, add pages to the manifest, validate, then pack into a .reaui file. Returns validation errors without packing if any page is invalid. Use this for the common "generate a multi-page design" request; use reaui_write_page for iterative edits.',
      inputSchema: {
        path: z.string().describe('Document directory, relative to the workspace root'),
        name: z.string().describe('Document name'),
        pages: z
          .array(
            z.object({
              id: z.string().describe('Page id, lowercase kebab-case'),
              name: z.string().describe('Display name'),
              source: z.string().describe('Full page TSX source'),
            }),
          )
          .min(1)
          .describe('One or more pages, written in order'),
        width: z.number().int().positive().optional().describe('Desktop artboard width, default 1440'),
        height: z.number().int().positive().optional().describe('Desktop artboard height, default 1024'),
        system: z.string().optional().describe('Optional complete reaui-design-system JSON package; pages can reference its --rea-ds-* variables'),
        components: z.string().optional().describe('Optional complete static components/main.components.tsx source'),
        out: z.string().optional().describe('Output .reaui path, defaults to <path>.reaui'),
      },
    },
    async input => {
      try {
        const docDir = resolveInRoot(root, input.path);
        const [first] = input.pages;
        if (!first) return reply({ ok: false, error: '至少需要一个页面' }, true);
        for (const page of input.pages) {
          if (!PAGE_ID_PATTERN.test(page.id)) return reply({ ok: false, error: `页面 id 不合法：${page.id}` }, true);
        }
        const duplicate = input.pages.find((page, index) => input.pages.findIndex(item => item.id === page.id) !== index);
        if (duplicate) return reply({ ok: false, error: `页面 id 重复：${duplicate.id}` }, true);

        const initArgs = ['init', relativeTo(root, docDir), '--name', input.name, '--page', first.id, '--page-name', first.name];
        if (input.width) initArgs.push('--width', String(input.width));
        if (input.height) initArgs.push('--height', String(input.height));
        if (input.components !== undefined) initArgs.push('--components');
        const init = await withSystemFile(root, input.system, extra => runCli([...initArgs, ...extra], root));
        if (init.code !== 0) return reply({ ok: false, stage: 'init', exitCode: init.code, error: init.stdout || init.stderr }, true);

        if (input.components !== undefined) {
          await mkdir(path.join(docDir, 'components'), { recursive: true });
          await writeFile(path.join(docDir, 'components/main.components.tsx'), input.components, 'utf8');
        }

        await mkdir(path.join(docDir, 'pages'), { recursive: true });
        for (const page of input.pages) {
          const relative = pageFile(page.id);
          await writeFile(path.join(docDir, relative), page.source.endsWith('\n') ? page.source : `${page.source}\n`, 'utf8');
          await addManifestPage(docDir, { id: page.id, file: relative });
        }

        const validation = await runCli(['validate', relativeTo(root, docDir), '--json'], root);
        const parsed = parseJsonOutput(validation.stdout);
        if (validation.code !== 0) {
          return reply({ ok: false, stage: 'validate', path: relativeTo(root, docDir), validation: parsed ?? { raw: validation.stdout.trim() } }, true);
        }

        const outPath = input.out ? resolveInRoot(root, input.out) : `${docDir}.reaui`;
        const packArgs = ['pack', relativeTo(root, docDir), '--out', relativeTo(root, outPath), '--force'];
        const packed = await runCli(packArgs, root);
        if (packed.code !== 0) return reply({ ok: false, stage: 'pack', exitCode: packed.code, error: packed.stdout || packed.stderr }, true);

        const info = await stat(outPath);
        return reply({
          ok: true,
          path: relativeTo(root, docDir),
          reaui: relativeTo(root, outPath),
          bytes: info.size,
          pages: input.pages.map(page => page.id),
          validation: parsed,
        });
      } catch (error) {
        return failure(error);
      }
    },
  );

  server.registerTool(
    'reaui_canvas_status',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Check live REA UI canvas status',
      description: 'Check if a running REA UI desktop/dev editor Bridge is connected, and inspect the currently open document and selection.',
      inputSchema: {},
    },
    async () => {
      try {
        const bridge = await discoverLiveBridge(liveAllowed);
        if (!bridge) {
          return reply({
            ok: true,
            connected: false,
            liveAllowed,
            reason: liveAllowed ? '未检测到本地运行的 REA UI 编辑器 Bridge' : '当前服务已禁用本地 Bridge 自动发现',
          });
        }
        const res = await callBridgeRpc(bridge, 'canvas.status', {});
        if (!res.ok) return reply({ ok: true, connected: false, error: res.error });
        return reply({ ok: true, mode: bridge.mode, ...(res.result as Record<string, unknown>) });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_get_selection',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Get live canvas selection',
      description: 'Read the currently selected designIds and node summaries in the running REA UI editor.',
      inputSchema: {},
    },
    async () => {
      try {
        const bridge = await discoverLiveBridge(liveAllowed);
        if (!bridge) {
          return reply({ ok: false, connected: false, error: '未连接到运行中的 REA UI 编辑器。' }, true);
        }
        const res = await callBridgeRpc(bridge, 'canvas.get_selection', {});
        if (!res.ok) return reply({ ok: false, error: res.error }, true);
        return reply({ ok: true, ...(res.result as Record<string, unknown>) });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_query_nodes',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Query nodes in the canvas or document',
      description: 'Filter nodes by pageId, designId, kind, name, className token, component, or parentId. Uses the live canvas when path is omitted, or queries an offline directory/.reaui when path is given.',
      inputSchema: {
        path: z.string().optional().describe('Optional offline document directory or .reaui relative to workspace root'),
        pageId: z.string().optional(),
        designId: z.string().optional(),
        kind: z.string().optional(),
        name: z.string().optional(),
        className: z.string().optional(),
        component: z.string().optional(),
        parentId: z.string().optional(),
        limit: z.number().int().positive().max(500).optional(),
      },
    },
    async input => {
      try {
        if (input.path !== undefined) {
          const target = resolveInRoot(root, input.path);
          const args = ['query', relativeTo(root, target), '--json'];
          if (input.pageId) args.push('--page', input.pageId);
          if (input.designId) args.push('--node', input.designId);
          if (input.kind) args.push('--kind', input.kind);
          if (input.name) args.push('--name', input.name);
          if (input.className) args.push('--class', input.className);
          if (input.component) args.push('--component', input.component);
          if (input.parentId) args.push('--parent', input.parentId);
          if (input.limit !== undefined) args.push('--limit', String(input.limit));
          const result = await runCli(args, root);
          return reply(parseJsonOutput(result.stdout) ?? { ok: false, error: result.stderr || result.stdout }, result.code !== 0);
        }
        const bridge = await discoverLiveBridge(liveAllowed);
        if (!bridge) {
          return reply({ ok: false, connected: false, error: '未发现运行中的编辑器 Bridge，请打开编辑器或传入离线 path 参数。' }, true);
        }
        const res = await callBridgeRpc(bridge, 'canvas.query_nodes', input);
        if (!res.ok) return reply({ ok: false, error: res.error }, true);
        return reply({ ok: true, mode: 'live', ...(res.result as Record<string, unknown>) });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_get_node',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Get exact TSX source of a node',
      description: 'Read the exact static TSX slice and ancestor breadcrumbs of a node by designId.',
      inputSchema: {
        id: z.string().describe('Node designId'),
        pageId: z.string().optional().describe('Page id (needed only if designId appears on multiple pages)'),
        path: z.string().optional().describe('Optional offline document directory or .reaui'),
      },
    },
    async input => {
      try {
        if (input.path !== undefined) {
          const target = resolveInRoot(root, input.path);
          const args = ['query', relativeTo(root, target), '--node', input.id, '--source', '--json'];
          if (input.pageId) args.push('--page', input.pageId);
          const result = await runCli(args, root);
          return reply(parseJsonOutput(result.stdout) ?? { ok: false, error: result.stderr || result.stdout }, result.code !== 0);
        }
        const bridge = await discoverLiveBridge(liveAllowed);
        if (!bridge) {
          return reply({ ok: false, connected: false, error: '未发现运行中的编辑器 Bridge，请打开编辑器或传入离线 path 参数。' }, true);
        }
        const res = await callBridgeRpc(bridge, 'canvas.get_node', { id: input.id, pageId: input.pageId });
        if (!res.ok) return reply({ ok: false, error: res.error }, true);
        return reply({ ok: true, mode: 'live', ...(res.result as Record<string, unknown>) });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_patch_node',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Patch a node attributes, text, or Tailwind classes',
      description: 'Locally patch a node props, text, styles, or Tailwind classes (preserving existing interactive variants such as hover:). Enters editor undo stack as one step.',
      inputSchema: {
        id: z.string().describe('Target node designId'),
        pageId: z.string().optional(),
        path: z.string().optional().describe('Optional offline document directory; omit to edit live canvas'),
        name: z.string().optional(),
        hidden: z.boolean().optional(),
        locked: z.boolean().optional(),
        text: z.string().optional(),
        props: z.record(z.string(), z.unknown()).optional(),
        styles: z.record(z.string(), z.unknown()).optional(),
        patchClasses: z.string().optional().describe('Tailwind classes to merge cleanly while preserving variants'),
        removeClasses: z.array(z.string()).optional(),
        className: z.string().optional().describe('Full className replacement'),
        label: z.string().optional(),
      },
    },
    async input => {
      try {
        const { path: docPath, label, ...rest } = input;
        return await runOfflineOrLiveEdit(docPath, { label, ops: [{ op: 'patch_node', ...rest }] });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_insert_subtree',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Insert a static TSX subtree into a container',
      description: 'Insert static @rea/design JSX fragment into parentId at optional index, automatically adding missing @rea/design imports.',
      inputSchema: {
        fragment: z.string().describe('Static @rea/design JSX fragment'),
        pageId: z.string().optional(),
        parentId: z.string().nullable().optional().describe('Target container designId; null inserts under Page root'),
        index: z.number().int().nonnegative().optional(),
        path: z.string().optional(),
        label: z.string().optional(),
      },
    },
    async input => {
      try {
        const { path: docPath, label, ...rest } = input;
        return await runOfflineOrLiveEdit(docPath, { label, ops: [{ op: 'insert_subtree', ...rest }] });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_replace_subtree',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Replace a node subtree with static TSX',
      description: 'Replace an existing node (other than Page root) with a new static @rea/design JSX subtree.',
      inputSchema: {
        id: z.string(),
        fragment: z.string(),
        pageId: z.string().optional(),
        path: z.string().optional(),
        label: z.string().optional(),
      },
    },
    async input => {
      try {
        const { path: docPath, label, ...rest } = input;
        return await runOfflineOrLiveEdit(docPath, { label, ops: [{ op: 'replace_subtree', ...rest }] });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_delete_node',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Delete a node',
      description: 'Delete a node (respecting locked containers/descendants).',
      inputSchema: {
        id: z.string(),
        pageId: z.string().optional(),
        path: z.string().optional(),
        label: z.string().optional(),
      },
    },
    async input => {
      try {
        const { path: docPath, label, ...rest } = input;
        return await runOfflineOrLiveEdit(docPath, { label, ops: [{ op: 'delete_node', ...rest }] });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_move_node',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Move or reparent a node',
      description: 'Move a node to a new parent container and/or index, optionally adjusting placement styles.',
      inputSchema: {
        id: z.string(),
        parentId: z.string().nullable().optional(),
        index: z.number().int().nonnegative().optional(),
        styles: z.record(z.string(), z.unknown()).optional(),
        pageId: z.string().optional(),
        path: z.string().optional(),
        label: z.string().optional(),
      },
    },
    async input => {
      try {
        const { path: docPath, label, ...rest } = input;
        return await runOfflineOrLiveEdit(docPath, { label, ops: [{ op: 'move_node', ...rest }] });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_batch_ops',
    {
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
      title: 'Execute atomic batch of node operations',
      description: 'Execute multiple node operations (patch_node, insert_subtree, replace_subtree, delete_node, move_node) atomically: full rollback if any step fails validation, and a single undo step in the editor.',
      inputSchema: {
        ops: z.array(NODE_EDIT_OP_SCHEMA).min(1),
        label: z.string().optional(),
        path: z.string().optional(),
      },
    },
    async input => {
      try {
        return await runOfflineOrLiveEdit(input.path, { label: input.label, ops: input.ops });
      } catch (error) { return failure(error); }
    },
  );

  server.registerTool(
    'reaui_screenshot',
    {
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      title: 'Capture PNG screenshot and optional DOM layout diagnostics',
      description: 'Render an artboard or node to PNG (and optionally run real-DOM layout diagnostics for text overflow, bounds, sibling overlap, contrast, and zero-size). Reuses the live editor canvas when connected; falls back to local Chromium CDP when path is passed.',
      inputSchema: {
        path: z.string().optional().describe('Optional offline document directory or .reaui relative to workspace root'),
        page: z.string().optional().describe('Page id; defaults to active/first page'),
        artboard: z.string().optional().describe('Artboard Frame designId; defaults to first artboard'),
        node: z.string().optional().describe('Optional target node designId to crop tightly'),
        scale: z.union([z.literal(1), z.literal(2)]).optional().describe('Scale factor 1 or 2'),
        diagnose: z.boolean().optional().describe('Run real DOM layout diagnostics (overflow, bounds, overlap, contrast, zero-size)'),
        out: z.string().optional().describe('Optional output PNG path relative to workspace root'),
        browser: z.string().optional().describe('Optional explicit browser executable path for offline CDP'),
      },
    },
    async input => {
      try {
        if (input.path === undefined) {
          const bridge = await discoverLiveBridge(liveAllowed);
          if (!bridge) {
            return reply({ ok: false, connected: false, error: '未发现运行中的编辑器 Bridge；请打开编辑器或传入离线 path 参数。' }, true);
          }
          const res = await callBridgeRpc(bridge, 'canvas.screenshot', {
            pageId: input.page,
            artboardId: input.artboard,
            nodeId: input.node,
            scale: input.scale ?? 1,
            diagnose: input.diagnose ?? false,
          });
          if (!res.ok) return reply({ ok: false, error: res.error ?? '画布截图失败' }, true);
          const payload = res.result as Record<string, unknown>;
          const base64 = typeof payload.base64 === 'string' ? payload.base64 : '';
          const meta = { ...payload };
          delete meta.base64;
          if (input.out && base64) {
            const outPath = resolveInRoot(root, input.out);
            await ensureDir(outPath);
            await writeFile(outPath, Buffer.from(base64, 'base64'));
            meta.out = relativeTo(root, outPath);
          }
          const content: ToolContent[] = [];
          if (base64) content.push({ type: 'image', data: base64, mimeType: 'image/png' });
          content.push({ type: 'text', text: JSON.stringify({ ok: true, ...meta }, null, 2) });
          return { content };
        }

        const target = resolveInRoot(root, input.path);
        const args = ['screenshot', relativeTo(root, target), '--json'];
        if (input.page) args.push('--page', input.page);
        if (input.artboard) args.push('--artboard', input.artboard);
        if (input.node) args.push('--node', input.node);
        if (input.scale) args.push('--scale', String(input.scale));
        if (input.diagnose) args.push('--diagnose');
        if (input.browser) args.push('--browser', input.browser);
        if (input.out) args.push('--out', relativeTo(root, resolveInRoot(root, input.out)));

        const result = await runCli(args, root);
        const parsed = parseJsonOutput(result.stdout) as Record<string, unknown> | undefined;
        if (!parsed || result.code !== 0) {
          return reply(parsed ?? { ok: false, error: result.stderr || result.stdout }, true);
        }
        let base64 = typeof parsed.base64 === 'string' ? parsed.base64 : '';
        if (!base64 && typeof parsed.out === 'string') {
          base64 = (await readFile(parsed.out)).toString('base64');
        }
        const meta = { ...parsed };
        delete meta.base64;
        const content: ToolContent[] = [];
        if (base64) content.push({ type: 'image', data: base64, mimeType: 'image/png' });
        content.push({ type: 'text', text: JSON.stringify(meta, null, 2) });
        return { content };
      } catch (error) {
        return failure(error);
      }
    },
  );
}

/** 读取工作区内的文本文件，供资源使用。 */
export async function readWorkspaceText(root: string, relative: string): Promise<string> {
  return readFile(resolveInRoot(root, relative), 'utf8');
}

export { ensureDir };
