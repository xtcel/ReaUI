import { applyNodeOperations, getNodeSource, queryNodes } from '@rea/document';
import type { DocumentSession, NodeBatchRequest, NodeEditOp, QueryNodesFilter, Transaction } from '@rea/document';
import type { DocumentSourceBinding } from '@rea/storage';

export interface BridgeRpcContext {
  latest: () => DocumentSession | null;
  transact: (transaction: Transaction) => boolean;
  selection: () => { pageId: string | null; ids: string[] };
  boundSource: () => DocumentSourceBinding | null;
  isBusy: () => boolean;
  onExternalEdit?: (summary: { count: number; changedFiles: string[]; label: string }) => void;
  captureScreenshot?: (params: Record<string, unknown>) => Promise<unknown>;
}

export interface BridgeRpcReply {
  ok: boolean;
  result?: unknown;
  error?: string;
}

export async function executeBridgeRpc(
  ctx: BridgeRpcContext,
  method: string,
  rawParams: unknown,
): Promise<BridgeRpcReply> {
  const params = (rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams) ? rawParams : {}) as Record<string, unknown>;
  const session = ctx.latest();

  try {
    if (method === 'canvas.status') {
      const sel = ctx.selection();
      const bound = ctx.boundSource();
      return {
        ok: true,
        result: {
          connected: true,
          busy: ctx.isBusy(),
          document: session
            ? {
                id: session.manifest.id,
                name: session.manifest.name,
                rev: session.rev,
                pageCount: session.manifest.pages.length,
                activePageId: sel.pageId ?? session.manifest.pages[0]?.id ?? null,
                boundKind: bound?.kind ?? null,
                boundPath: bound?.path ?? null,
              }
            : null,
          selection: sel,
        },
      };
    }

    if (!session) {
      return { ok: false, error: '当前编辑器尚未打开任何文档。' };
    }

    if (method === 'canvas.get_selection') {
      const sel = ctx.selection();
      const pageId = sel.pageId ?? session.manifest.pages[0]?.id ?? null;
      const nodes =
        pageId && sel.ids.length
          ? sel.ids.flatMap(id => queryNodes(session, { pageId, designId: id, limit: 1 }))
          : [];
      return {
        ok: true,
        result: {
          pageId,
          ids: sel.ids,
          nodes,
        },
      };
    }

    if (method === 'canvas.query_nodes') {
      const filter: QueryNodesFilter = {
        pageId: typeof params.pageId === 'string' ? params.pageId : undefined,
        designId: typeof params.designId === 'string' ? params.designId : undefined,
        kind: typeof params.kind === 'string' ? params.kind : undefined,
        name: typeof params.name === 'string' ? params.name : undefined,
        className: typeof params.className === 'string' ? params.className : undefined,
        component: typeof params.component === 'string' ? params.component : undefined,
        parentId: typeof params.parentId === 'string' ? params.parentId : undefined,
        limit: typeof params.limit === 'number' ? params.limit : undefined,
      };
      const nodes = queryNodes(session, filter);
      return {
        ok: true,
        result: {
          document: { id: session.manifest.id, name: session.manifest.name, rev: session.rev },
          count: nodes.length,
          nodes,
        },
      };
    }

    if (method === 'canvas.get_node') {
      const id = typeof params.id === 'string' ? params.id : '';
      if (!id) return { ok: false, error: '缺少节点 id（designId）。' };
      const pageId = typeof params.pageId === 'string' ? params.pageId : undefined;
      const node = getNodeSource(session, id, pageId);
      return { ok: true, result: { node } };
    }

    if (method === 'canvas.edit') {
      if (ctx.isBusy()) {
        return { ok: false, error: '画布正在进行文字编辑或交互操作，请稍后重试。' };
      }
      const ops = Array.isArray(params.ops) ? (params.ops as NodeEditOp[]) : [];
      const label = typeof params.label === 'string' && params.label.trim() ? params.label.trim() : 'MCP 编辑画布';
      const request: NodeBatchRequest = { label, ops };
      const edited = applyNodeOperations(session, request);
      const committed = ctx.transact(edited.transaction);
      if (!committed) {
        return { ok: false, error: '画布未能提交事务，请检查节点状态。' };
      }
      ctx.onExternalEdit?.({ count: ops.length, changedFiles: edited.changedFiles, label });
      return {
        ok: true,
        result: {
          rev: edited.session.rev,
          changedFiles: edited.changedFiles,
          diagnostics: edited.diagnostics,
        },
      };
    }

    if (method === 'canvas.screenshot') {
      if (!ctx.captureScreenshot) {
        return { ok: false, error: '当前未进入画布编辑视图，无法复用编辑器画布截图。' };
      }
      const result = await ctx.captureScreenshot(params);
      return { ok: true, result };
    }

    return { ok: false, error: `未知的 Bridge 方法：${method}` };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
