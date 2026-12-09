import { textContent } from '@rea/design';
import type { IndexedNode } from '@rea/design';
import { fixedValue, parseClassNames } from '@rea/tailwind';
import type { DocumentSession } from './session';
import type { ParsedPage } from './parsePage';

export interface NodeBox {
  x: number;
  y: number;
  w?: number;
  h?: number;
}

export interface QueryNodesFilter {
  pageId?: string;
  designId?: string;
  kind?: string;
  name?: string;
  className?: string;
  component?: string;
  parentId?: string;
  limit?: number;
}

export interface QueriedNode {
  pageId: string;
  pageName: string;
  id: string;
  kind: string;
  name: string;
  parent: string | null;
  ancestors: string[];
  box?: NodeBox;
  flow?: true;
  text?: string;
  component?: string;
  values?: Record<string, string>;
  hidden?: boolean;
  locked?: boolean;
  className: string;
}

export interface NodeSourceResult {
  pageId: string;
  pageFile: string;
  id: string;
  kind: string;
  name: string;
  parent: string | null;
  ancestors: { id: string; kind: string; name: string }[];
  box?: NodeBox;
  flow?: true;
  className: string;
  source: string;
}

export function computeWorldBox(nodes: ReadonlyMap<string, IndexedNode>, node: IndexedNode): NodeBox | undefined {
  let x = 0;
  let y = 0;
  let current: IndexedNode | undefined = node;
  while (current && current.kind !== 'Page') {
    if (current.position !== 'absolute') return undefined;
    const className = current.element.props.className ?? '';
    const left = fixedValue(className, 'left');
    const top = fixedValue(className, 'top');
    if (left === undefined || top === undefined) return undefined;
    x += left;
    y += top;
    current = current.parentId ? nodes.get(current.parentId) : undefined;
  }
  const ownClass = node.element.props.className ?? '';
  const width = fixedValue(ownClass, 'width');
  const height = fixedValue(ownClass, 'height');
  return {
    x,
    y,
    ...(width === undefined ? {} : { w: width }),
    ...(height === undefined ? {} : { h: height }),
  };
}

function ancestorIds(nodes: ReadonlyMap<string, IndexedNode>, node: IndexedNode): string[] {
  const chain: string[] = [];
  let current = node.parentId ? nodes.get(node.parentId) : undefined;
  while (current) {
    chain.unshift(current.id);
    current = current.parentId ? nodes.get(current.parentId) : undefined;
  }
  return chain;
}

function matchesClassFilter(nodeClassName: string, query: string): boolean {
  const required = query.trim().split(/\s+/).filter(Boolean);
  if (!required.length) return true;
  const parsed = parseClassNames(nodeClassName);
  const rawSet = new Set(parsed.map(t => t.raw));
  return required.every(term => {
    if (rawSet.has(term)) return true;
    if (term.startsWith('--rea-ds-')) {
      return parsed.some(t => t.raw.includes(`var(${term})`));
    }
    return false;
  });
}

function summarizeNode(pageId: string, pageName: string, nodes: ReadonlyMap<string, IndexedNode>, node: IndexedNode): QueriedNode {
  const props = node.element.props as unknown as Record<string, unknown>;
  const box = computeWorldBox(nodes, node);
  const text = node.kind === 'Text' ? textContent(node.element.props.children) : undefined;
  const component = typeof props.component === 'string' ? props.component : undefined;
  const rawValues = props.values;
  const values =
    rawValues && typeof rawValues === 'object' && !Array.isArray(rawValues)
      ? Object.fromEntries(Object.entries(rawValues as Record<string, unknown>).map(([k, v]) => [k, String(v)]))
      : undefined;
  const className = node.element.props.className ?? '';

  return {
    pageId,
    pageName,
    id: node.id,
    kind: node.kind,
    name: node.name,
    parent: node.parentId,
    ancestors: ancestorIds(nodes, node),
    ...(box ? { box } : { flow: true as const }),
    ...(text !== undefined ? { text } : {}),
    ...(component ? { component } : {}),
    ...(values ? { values } : {}),
    ...(node.hidden ? { hidden: true } : {}),
    ...(node.locked ? { locked: true } : {}),
    className,
  };
}

export function queryNodes(session: DocumentSession, filter: QueryNodesFilter = {}): QueriedNode[] {
  const limit = Math.min(Math.max(1, filter.limit ?? 100), 500);
  const pages: ParsedPage[] = [];
  if (filter.pageId) {
    const page = session.pages.get(filter.pageId);
    if (!page) throw new Error(`页面不存在：${filter.pageId}`);
    pages.push(page);
  } else {
    for (const entry of session.manifest.pages) {
      const page = session.pages.get(entry.id);
      if (page) pages.push(page);
    }
  }

  const nameTerm = filter.name?.trim().toLocaleLowerCase();
  const results: QueriedNode[] = [];

  for (const parsed of pages) {
    for (const node of parsed.page.nodes.values()) {
      if (filter.designId && node.id !== filter.designId) continue;
      if (filter.kind && node.kind !== filter.kind) continue;
      if (filter.parentId !== undefined && node.parentId !== filter.parentId) continue;
      if (nameTerm && !node.name.toLocaleLowerCase().includes(nameTerm)) continue;
      if (filter.component) {
        const comp = (node.element.props as unknown as Record<string, unknown>).component;
        if (comp !== filter.component) continue;
      }
      if (filter.className && !matchesClassFilter(node.element.props.className ?? '', filter.className)) continue;

      results.push(summarizeNode(parsed.page.id, parsed.page.name, parsed.page.nodes, node));
      if (results.length >= limit) return results;
    }
  }

  return results;
}

export function locateNodePage(session: DocumentSession, id: string, pageId?: string): ParsedPage {
  if (pageId) {
    const parsed = session.pages.get(pageId);
    if (!parsed) throw new Error(`页面不存在：${pageId}`);
    if (!parsed.page.nodes.has(id)) throw new Error(`节点不存在（页面 ${pageId}）：${id}`);
    return parsed;
  }
  const matches: ParsedPage[] = [];
  for (const entry of session.manifest.pages) {
    const parsed = session.pages.get(entry.id);
    if (parsed?.page.nodes.has(id)) matches.push(parsed);
  }
  if (!matches.length) throw new Error(`节点不存在：${id}`);
  if (matches.length > 1) {
    throw new Error(`节点 ${id} 出现在多个页面（${matches.map(m => m.page.id).join('、')}），请指定 pageId。`);
  }
  return matches[0];
}

export function getNodeSource(session: DocumentSession, id: string, pageId?: string): NodeSourceResult {
  const parsed = locateNodePage(session, id, pageId);
  const node = parsed.page.nodes.get(id)!;
  const syntax = parsed.syntax.get(id);
  if (!syntax || syntax.start == null || syntax.end == null) {
    throw new Error(`节点 ${id} 属于实例派生节点，请读取所属实例或主组件定义。`);
  }
  const box = computeWorldBox(parsed.page.nodes, node);
  const ancestors = ancestorIds(parsed.page.nodes, node).map(aid => {
    const item = parsed.page.nodes.get(aid)!;
    return { id: item.id, kind: item.kind, name: item.name };
  });

  return {
    pageId: parsed.page.id,
    pageFile: parsed.path,
    id: node.id,
    kind: node.kind,
    name: node.name,
    parent: node.parentId,
    ancestors,
    ...(box ? { box } : { flow: true as const }),
    className: node.element.props.className ?? '',
    source: parsed.code.slice(syntax.start, syntax.end),
  };
}
