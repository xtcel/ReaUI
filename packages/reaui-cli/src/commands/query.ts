import { getNodeSource, queryNodes } from '@rea/document';
import { value } from '../args';
import type { Args } from '../args';
import { loadDocument, openSession } from '../document';
import { CliError, describe, printErrors } from '../errors';

export async function runQuery(args: Args): Promise<number> {
  const target = args.positionals[0] ?? '.';
  const json = args.flags.has('json');
  const pageId = value(args, 'page');
  const nodeId = value(args, 'node');
  const wantSource = args.flags.has('source');
  const kind = value(args, 'kind');
  const name = value(args, 'name');
  const className = value(args, 'class');
  const component = value(args, 'component');
  const parentId = value(args, 'parent');
  const limitRaw = value(args, 'limit');
  const limit = limitRaw === undefined ? undefined : Number(limitRaw);

  try {
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
      throw new CliError('USAGE_LIMIT', `--limit 需要正整数，收到：${limitRaw}`, target);
    }
    const loaded = await loadDocument(target);
    const session = openSession(loaded.files);

    if (wantSource) {
      if (!nodeId) {
        throw new CliError('USAGE_NODE', '--source 需要配合 --node <designId> 使用。', target);
      }
      const node = getNodeSource(session, nodeId, pageId);
      if (json) {
        console.log(JSON.stringify({ ok: true, node, warnings: loaded.warnings }, null, 2));
      } else {
        console.log(`${node.pageFile} · ${node.id} (${node.kind})`);
        console.log(node.source);
      }
      return 0;
    }

    const nodes = queryNodes(session, {
      pageId,
      designId: nodeId,
      kind,
      name,
      className,
      component,
      parentId,
      limit,
    });

    if (json) {
      console.log(
        JSON.stringify(
          {
            ok: true,
            document: { id: session.manifest.id, name: session.manifest.name, version: session.manifest.version },
            count: nodes.length,
            nodes,
            warnings: loaded.warnings,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(`匹配 ${nodes.length} 个节点：`);
      for (const n of nodes) {
        console.log(`  [${n.pageId}] ${n.kind} ${n.id}  ${n.name}  ${n.className}`);
      }
    }
    return 0;
  } catch (error) {
    printErrors([describe(error, target)], json);
    return 1;
  }
}
