import { filterCandidates, parseClassNames, PROPERTY_GROUPS, splitClassNames } from '@rea/tailwind';
import type { ClassToken, PropertyGroupKey, StyleDiagnostic } from '@rea/tailwind';
import type { DocumentSession, SourceOperation, StylePatch, Transaction } from './session';
import { locateNodePage } from './query';

export type NodeEditOp =
  | {
      op: 'patch_node';
      pageId?: string;
      id: string;
      name?: string;
      hidden?: boolean;
      locked?: boolean;
      text?: string;
      props?: Record<string, unknown>;
      styles?: StylePatch;
      patchClasses?: string;
      removeClasses?: string[];
      className?: string;
    }
  | {
      op: 'insert_subtree';
      pageId?: string;
      parentId?: string | null;
      index?: number;
      fragment: string;
    }
  | {
      op: 'replace_subtree';
      pageId?: string;
      id: string;
      fragment: string;
    }
  | {
      op: 'delete_node';
      pageId?: string;
      id: string;
    }
  | {
      op: 'move_node';
      pageId?: string;
      id: string;
      parentId?: string | null;
      index?: number;
      styles?: StylePatch;
    };

export interface NodeBatchRequest {
  label?: string;
  ops: readonly NodeEditOp[];
}

export interface NodeEditResult {
  session: DocumentSession;
  transaction: Transaction;
  diagnostics: StyleDiagnostic[];
  changedFiles: string[];
}

const STANDALONE_UTILITY_GROUPS: readonly (readonly string[])[] = [
  ['block', 'inline-block', 'inline', 'flex', 'inline-flex', 'grid', 'inline-grid', 'hidden'],
  ['flex-row', 'flex-row-reverse', 'flex-col', 'flex-col-reverse'],
  ['flex-wrap', 'flex-nowrap', 'flex-wrap-reverse'],
  ['overflow-visible', 'overflow-hidden', 'overflow-clip', 'overflow-scroll', 'overflow-auto'],
];

const UTILITY_PREFIX_GROUPS: readonly string[] = [
  'items-',
  'justify-',
  'content-',
  'self-',
  'gap-',
  'gap-x-',
  'gap-y-',
  'p-',
  'px-',
  'py-',
  'pt-',
  'pr-',
  'pb-',
  'pl-',
  'm-',
  'mx-',
  'my-',
  'mt-',
  'mr-',
  'mb-',
  'ml-',
];

function tokenGroupSignature(token: ClassToken): string[] {
  const sigs: string[] = [];
  for (const [key, def] of Object.entries(PROPERTY_GROUPS) as [PropertyGroupKey, (typeof PROPERTY_GROUPS)[PropertyGroupKey]][]) {
    if (def.matches(token)) sigs.push(`pg:${key}`);
  }
  const fullCore = (token.negative ? '-' : '') + token.utility + (token.value !== undefined ? `-${token.value}` : '');
  for (let i = 0; i < STANDALONE_UTILITY_GROUPS.length; i++) {
    if (STANDALONE_UTILITY_GROUPS[i].includes(fullCore)) sigs.push(`sa:${i}`);
  }
  for (const prefix of UTILITY_PREFIX_GROUPS) {
    if (fullCore.startsWith(prefix)) sigs.push(`up:${prefix}`);
  }
  return sigs;
}

function sameVariants(a: ClassToken, b: ClassToken): boolean {
  return a.variants.length === b.variants.length && a.variants.every((v, i) => v === b.variants[i]);
}

/**
 * Merge incoming Tailwind classes into an existing `className`, replacing conflicting utilities
 * with identical variants while preserving unrelated variants (such as `hover:...`).
 */
export function mergeTailwindClasses(
  existingClassName: string,
  patchClasses?: string,
  removeClasses?: readonly string[],
): { className: string; diagnostics: StyleDiagnostic[] } {
  const diagnostics: StyleDiagnostic[] = [];
  const removeSet = new Set((removeClasses ?? []).flatMap(item => splitClassNames(item)));
  let tokens = parseClassNames(existingClassName).filter(tok => !removeSet.has(tok.raw));

  if (patchClasses?.trim()) {
    const incomingRaw = splitClassNames(patchClasses);
    const filtered = filterCandidates(incomingRaw);
    diagnostics.push(...filtered.diagnostics);

    for (const raw of filtered.candidates) {
      const [inc] = parseClassNames(raw);
      if (!inc) continue;
      const sigs = tokenGroupSignature(inc);
      const matchIndices: number[] = [];
      tokens.forEach((existingTok, idx) => {
        if (!sameVariants(existingTok, inc)) return;
        if (existingTok.raw === inc.raw) {
          matchIndices.push(idx);
          return;
        }
        if (sigs.length > 0) {
          const existingSigs = tokenGroupSignature(existingTok);
          if (sigs.some(s => existingSigs.includes(s))) matchIndices.push(idx);
        }
      });

      if (matchIndices.length > 0) {
        const first = matchIndices[0];
        const removeIdx = new Set(matchIndices.slice(1));
        const next: ClassToken[] = [];
        tokens.forEach((tok, idx) => {
          if (idx === first) next.push(inc);
          else if (!removeIdx.has(idx)) next.push(tok);
        });
        tokens = next;
      } else {
        tokens.push(inc);
      }
    }
  }

  return {
    className: tokens.map(t => t.raw).join(' '),
    diagnostics,
  };
}

export function applyNodeOperations(session: DocumentSession, request: NodeBatchRequest): NodeEditResult {
  if (!request.ops.length) throw new Error('操作列表不能为空。');
  const label = request.label?.trim() || 'MCP 编辑设计';
  let working = session;
  const compiledOps: SourceOperation[] = [];
  const diagnostics: StyleDiagnostic[] = [];

  for (const item of request.ops) {
    if (item.op === 'patch_node') {
      const parsed = locateNodePage(working, item.id, item.pageId);
      const node = parsed.page.nodes.get(item.id)!;
      const stepOps: SourceOperation[] = [];

      const props: Record<string, unknown> = { ...(item.props ?? {}) };
      if (item.name !== undefined) props.name = item.name;
      if (item.hidden !== undefined) props.hidden = item.hidden;
      if (item.locked !== undefined) props.locked = item.locked;

      let nextClassName =
        item.className !== undefined
          ? (() => {
              const filtered = filterCandidates(splitClassNames(item.className));
              diagnostics.push(...filtered.diagnostics);
              return filtered.candidates.join(' ');
            })()
          : undefined;

      if (item.patchClasses !== undefined || (item.removeClasses && item.removeClasses.length > 0)) {
        const baseClass = nextClassName ?? (typeof props.className === 'string' ? props.className : node.element.props.className ?? '');
        const merged = mergeTailwindClasses(baseClass, item.patchClasses, item.removeClasses);
        diagnostics.push(...merged.diagnostics);
        nextClassName = merged.className;
      }

      if (nextClassName !== undefined) {
        props.className = nextClassName;
      }

      if (Object.keys(props).length > 0 || item.styles) {
        stepOps.push({
          type: 'set',
          pageId: parsed.page.id,
          id: item.id,
          ...(Object.keys(props).length > 0 ? { props } : {}),
          ...(item.styles ? { styles: item.styles } : {}),
        });
      }

      if (item.text !== undefined) {
        stepOps.push({
          type: 'text',
          pageId: parsed.page.id,
          id: item.id,
          text: item.text,
        });
      }

      if (!stepOps.length) throw new Error(`patch_node(${item.id}) 至少需要指定一个修改字段。`);
      working = working.commit({ label, ops: stepOps });
      compiledOps.push(...stepOps);
    } else if (item.op === 'insert_subtree') {
      const pageId =
        item.pageId ??
        (item.parentId ? locateNodePage(working, item.parentId).page.id : working.manifest.pages[0]?.id);
      if (!pageId) throw new Error('无法确定目标页面。');
      const parsedBefore = working.pages.get(pageId);
      if (!parsedBefore) throw new Error(`页面不存在：${pageId}`);
      const parentId = item.parentId ?? parsedBefore.source.props.designId;
      const beforeChildren = parsedBefore.page.nodes.get(parentId)?.children ?? [];
      const insertOp: SourceOperation = {
        type: 'insert',
        pageId,
        parentId: item.parentId ?? null,
        fragment: item.fragment,
      };
      working = working.commit({ label, ops: [insertOp] });
      compiledOps.push(insertOp);

      if (item.index !== undefined) {
        const parsedAfter = working.pages.get(pageId)!;
        const afterChildren = [...(parsedAfter.page.nodes.get(parentId)?.children ?? [])];
        const insertedIds = afterChildren.filter(cid => !beforeChildren.includes(cid));
        if (insertedIds.length > 0) {
          const remaining = afterChildren.filter(cid => !insertedIds.includes(cid));
          const clamped = Math.max(0, Math.min(item.index, remaining.length));
          const ordered = [...remaining.slice(0, clamped), ...insertedIds, ...remaining.slice(clamped)];
          if (ordered.some((cid, idx) => cid !== afterChildren[idx])) {
            const reorderOp: SourceOperation = { type: 'reorderChildren', pageId, id: parentId, ids: ordered };
            working = working.commit({ label, ops: [reorderOp] });
            compiledOps.push(reorderOp);
          }
        }
      }
    } else if (item.op === 'replace_subtree') {
      const parsed = locateNodePage(working, item.id, item.pageId);
      const op: SourceOperation = { type: 'replace', pageId: parsed.page.id, id: item.id, fragment: item.fragment };
      working = working.commit({ label, ops: [op] });
      compiledOps.push(op);
    } else if (item.op === 'delete_node') {
      const parsed = locateNodePage(working, item.id, item.pageId);
      const op: SourceOperation = { type: 'delete', pageId: parsed.page.id, id: item.id };
      working = working.commit({ label, ops: [op] });
      compiledOps.push(op);
    } else if (item.op === 'move_node') {
      const parsed = locateNodePage(working, item.id, item.pageId);
      const node = parsed.page.nodes.get(item.id)!;
      const targetParentId = item.parentId === undefined ? node.parentId : item.parentId;
      const resolvedParent = targetParentId ?? parsed.source.props.designId;
      const targetChildren = parsed.page.nodes.get(resolvedParent)?.children ?? [];
      const fallbackIndex = targetParentId === node.parentId
        ? Math.max(0, targetChildren.indexOf(item.id))
        : targetChildren.length;
      const patch = item.styles ? { ...item.styles } : undefined;
      const op: SourceOperation = {
        type: 'move',
        pageId: parsed.page.id,
        id: item.id,
        parentId: targetParentId,
        index: item.index ?? fallbackIndex,
        ...(patch ? { patch } : {}),
      };
      working = working.commit({ label, ops: [op] });
      compiledOps.push(op);
    }
  }

  const transaction: Transaction = { label, ops: compiledOps };
  const finalSession = session.commit(transaction);
  const changedFiles = Object.keys({ ...session.files, ...finalSession.files })
    .filter(path => session.files[path] !== finalSession.files[path])
    .sort();

  return { session: finalSession, transaction, diagnostics, changedFiles };
}
