import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { applyNodeOperations } from '@rea/document';
import type { NodeBatchRequest, NodeEditOp } from '@rea/document';
import { value } from '../args';
import type { Args } from '../args';
import { loadDocument, openSession } from '../document';
import { CliError, describe, printErrors } from '../errors';

async function readOpsInput(args: Args): Promise<NodeBatchRequest> {
  const opsInline = value(args, 'ops');
  const opsFile = value(args, 'ops-file');
  const label = value(args, 'label');

  let rawText: string | undefined;
  if (opsFile) {
    rawText = await readFile(path.resolve(opsFile), 'utf8');
  } else if (opsInline !== undefined) {
    rawText = opsInline.startsWith('@')
      ? await readFile(path.resolve(opsInline.slice(1)), 'utf8')
      : opsInline;
  }
  if (!rawText) {
    throw new CliError('USAGE_OPS', '缺少操作定义，请传入 --ops <JSON> 或 --ops-file <文件>。');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    throw new CliError('USAGE_OPS_JSON', `操作 JSON 解析失败：${error instanceof Error ? error.message : String(error)}`);
  }
  if (Array.isArray(parsed)) {
    return { label, ops: parsed as NodeEditOp[] };
  }
  if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { ops?: unknown }).ops)) {
    const obj = parsed as { label?: unknown; ops: NodeEditOp[] };
    return { label: label ?? (typeof obj.label === 'string' ? obj.label : undefined), ops: obj.ops };
  }
  throw new CliError('USAGE_OPS_JSON', '操作 JSON 必须是数组或包含 ops 数组的对象。');
}

export async function runEdit(args: Args): Promise<number> {
  const target = args.positionals[0] ?? '.';
  const json = args.flags.has('json');

  try {
    const loaded = await loadDocument(target);
    if (loaded.kind !== 'dir') {
      throw new CliError('USAGE_EDIT', '节点编辑只支持解包后的文档目录，请先运行 reaui unpack。', target);
    }
    const request = await readOpsInput(args);
    const session = openSession(loaded.files);
    const result = applyNodeOperations(session, request);

    const root = path.resolve(target);
    const suffix = `.tmp-${crypto.randomUUID()}`;
    const backups = new Map<string, string | undefined>();
    const temps: string[] = [];

    try {
      for (const rel of result.changedFiles) {
        backups.set(rel, loaded.files[rel]);
        const abs = path.join(root, rel);
        const nextContent = result.session.files[rel];
        if (nextContent !== undefined) {
          await mkdir(path.dirname(abs), { recursive: true });
          const temp = abs + suffix;
          temps.push(temp);
          await writeFile(temp, nextContent, 'utf8');
          await rename(temp, abs);
        } else {
          await rm(abs, { force: true });
        }
      }
    } catch (error) {
      for (const [rel, previous] of backups) {
        const abs = path.join(root, rel);
        if (previous !== undefined) await writeFile(abs, previous, 'utf8').catch(() => {});
        else await rm(abs, { force: true }).catch(() => {});
      }
      throw error;
    } finally {
      await Promise.all(temps.map(t => rm(t, { force: true }).catch(() => {})));
    }

    if (json) {
      console.log(
        JSON.stringify(
          {
            ok: true,
            rev: result.session.rev,
            changedFiles: result.changedFiles,
            diagnostics: result.diagnostics,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(`已原子更新 ${result.changedFiles.length} 个文件：${result.changedFiles.join('、') || '无变更'}`);
    }
    return 0;
  } catch (error) {
    printErrors([describe(error, target)], json);
    return 1;
  }
}
