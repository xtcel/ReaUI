export type LayoutIssueCode =
  | 'LAYOUT_TEXT_OVERFLOW'
  | 'LAYOUT_OUT_OF_BOUNDS'
  | 'LAYOUT_SIBLING_OVERLAP'
  | 'LAYOUT_CONTRAST_LOW'
  | 'LAYOUT_ZERO_SIZE';

export interface LayoutBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutIssue {
  code: LayoutIssueCode;
  severity: 'error' | 'warning';
  pageId: string;
  artboardId: string;
  designId: string;
  box: LayoutBox;
  message: string;
  hint: string;
}

export interface AuditNodeInput {
  id: string;
  kind: string;
  parentId: string | null;
  className: string;
  box: LayoutBox;
  scrollWidth: number;
  scrollHeight: number;
  clientWidth: number;
  clientHeight: number;
  overflowX: string;
  overflowY: string;
  textOverflow: string;
  webkitLineClamp: string;
  color: string;
  backgroundColor: string;
  backgroundImage: string;
  fontSize: number;
  fontWeight: number;
  opacity: number;
  hasNegativeMargin: boolean;
  childrenIds: string[];
}

export interface AuditArtboardInput {
  pageId: string;
  artboardId: string;
  box: LayoutBox;
  nodes: AuditNodeInput[];
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(raw: string): Rgba | null {
  const m = raw.trim().match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
  if (!m) return null;
  let a = 1;
  if (m[4] !== undefined) {
    a = m[4].endsWith('%') ? Number.parseFloat(m[4]) / 100 : Number.parseFloat(m[4]);
  }
  return {
    r: Math.max(0, Math.min(255, Number.parseFloat(m[1]))),
    g: Math.max(0, Math.min(255, Number.parseFloat(m[2]))),
    b: Math.max(0, Math.min(255, Number.parseFloat(m[3]))),
    a: Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 1,
  };
}

function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a + bg.a * (1 - fg.a);
  if (a <= 0) return { r: 255, g: 255, b: 255, a: 0 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
    a,
  };
}

function relativeLuminance(c: Rgba): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

function contrastRatio(fg: Rgba, bg: Rgba): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function roundBox(box: LayoutBox): LayoutBox {
  return {
    x: Math.round(box.x * 10) / 10,
    y: Math.round(box.y * 10) / 10,
    width: Math.round(box.width * 10) / 10,
    height: Math.round(box.height * 10) / 10,
  };
}

function isClipped(overflow: string): boolean {
  return overflow === 'hidden' || overflow === 'clip' || overflow === 'scroll' || overflow === 'auto';
}

/**
 * Evaluate five real-DOM layout rules over measured artboard snapshots.
 * Pure & deterministic so Node tests and browser runs share identical logic.
 */
export function evaluateLayoutAudit(artboards: readonly AuditArtboardInput[]): LayoutIssue[] {
  const issues: LayoutIssue[] = [];

  for (const board of artboards) {
    const byId = new Map<string, AuditNodeInput>(board.nodes.map(n => [n.id, n]));

    const ancestorChain = (node: AuditNodeInput): AuditNodeInput[] => {
      const chain: AuditNodeInput[] = [];
      let cur: AuditNodeInput | undefined = node;
      while (cur) {
        chain.unshift(cur);
        cur = cur.parentId ? byId.get(cur.parentId) : undefined;
      }
      return chain;
    };

    for (const node of board.nodes) {
      const box = roundBox(node.box);
      const isBoardRoot = node.id === board.artboardId;

      // 1. LAYOUT_ZERO_SIZE
      if (node.kind !== 'Line' && (node.box.width < 1 || node.box.height < 1)) {
        issues.push({
          code: 'LAYOUT_ZERO_SIZE',
          severity: 'error',
          pageId: board.pageId,
          artboardId: board.artboardId,
          designId: node.id,
          box,
          message: `节点 ${node.id} 渲染尺寸塌缩为 ${box.width}×${box.height}px。`,
          hint: `请为 ${node.id} 补充显式尺寸（如 w-[120px] h-[40px]）或添加 shrink-0 避免被父容器压缩为 0。`,
        });
        continue;
      }

      // 2. LAYOUT_TEXT_OVERFLOW
      if (node.kind === 'Text') {
        const intentionalEllipsis =
          node.textOverflow === 'ellipsis' ||
          (node.webkitLineClamp !== '' && node.webkitLineClamp !== 'none') ||
          /\b(truncate|line-clamp-\d+)\b/.test(node.className);
        if (!intentionalEllipsis && node.clientWidth > 0 && node.clientHeight > 0) {
          const overflowW = node.scrollWidth > node.clientWidth + 1;
          const overflowH = node.scrollHeight > node.clientHeight + 1;
          if (overflowW || overflowH) {
            issues.push({
              code: 'LAYOUT_TEXT_OVERFLOW',
              severity: 'error',
              pageId: board.pageId,
              artboardId: board.artboardId,
              designId: node.id,
              box,
              message: `文本节点 ${node.id} 内容超出可见框（内容 ${Math.ceil(node.scrollWidth)}×${Math.ceil(node.scrollHeight)}px > 容器 ${Math.ceil(node.clientWidth)}×${Math.ceil(node.clientHeight)}px）。`,
              hint: `建议将 ${node.id} 的 className 调整为 h-auto whitespace-pre-wrap，或放宽尺寸至 w-[${Math.ceil(node.scrollWidth)}px] h-[${Math.ceil(node.scrollHeight)}px]。`,
            });
          }
        }
      }

      // 3. LAYOUT_OUT_OF_BOUNDS
      if (!isBoardRoot) {
        const chain = ancestorChain(node).slice(0, -1);
        const clippedX = chain.some(a => isClipped(a.overflowX));
        const clippedY = chain.some(a => isClipped(a.overflowY));
        const overLeft = board.box.x - node.box.x;
        const overTop = board.box.y - node.box.y;
        const overRight = node.box.x + node.box.width - (board.box.x + board.box.width);
        const overBottom = node.box.y + node.box.height - (board.box.y + board.box.height);

        const outX = !clippedX && (overLeft > 1 || overRight > 1);
        const outY = !clippedY && (overTop > 1 || overBottom > 1);
        if (outX || outY) {
          const maxOut = Math.max(overLeft, overTop, overRight, overBottom);
          issues.push({
            code: 'LAYOUT_OUT_OF_BOUNDS',
            severity: node.kind === 'Text' || maxOut > 8 ? 'error' : 'warning',
            pageId: board.pageId,
            artboardId: board.artboardId,
            designId: node.id,
            box,
            message: `节点 ${node.id} 渲染区域超出画板 ${board.artboardId} 边界。`,
            hint: `请调整 ${node.id} 的定位或尺寸（left-[…] / top-[…] / w-[…] / h-[…]），或在需要裁切时为父容器添加 overflow-hidden。`,
          });
        }
      }

      // 4. LAYOUT_CONTRAST_LOW
      if (node.kind === 'Text') {
        const chain = ancestorChain(node);
        const hasBgImage = chain.some(a => a.backgroundImage && a.backgroundImage !== 'none');
        const fgRaw = parseColor(node.color);
        if (!hasBgImage && fgRaw) {
          let bg: Rgba = { r: 255, g: 255, b: 255, a: 1 };
          for (const item of chain) {
            const parsedBg = parseColor(item.backgroundColor);
            if (parsedBg && parsedBg.a > 0) {
              bg = compositeOver({ ...parsedBg, a: parsedBg.a * item.opacity }, bg);
            }
          }
          const fg = compositeOver({ ...fgRaw, a: fgRaw.a * node.opacity }, bg);
          const ratio = contrastRatio(fg, bg);
          const isLargeText = node.fontSize >= 24 || (node.fontSize >= 18.66 && node.fontWeight >= 700);
          const threshold = isLargeText ? 3 : 4.5;
          if (ratio < threshold) {
            issues.push({
              code: 'LAYOUT_CONTRAST_LOW',
              severity: ratio < 3 ? 'error' : 'warning',
              pageId: board.pageId,
              artboardId: board.artboardId,
              designId: node.id,
              box,
              message: `文本 ${node.id} 与背景对比度仅 ${ratio.toFixed(2)}:1（低于 WCAG AA ${threshold}:1）。`,
              hint: `请提高文本与背景的明暗反差，例如改为 text-[#1f2937]（浅底）或 text-[#ffffff]（深底）。`,
            });
          }
        }
      }

      // 5. LAYOUT_SIBLING_OVERLAP (check pairs under each container)
      if (node.childrenIds.length > 1) {
        for (let i = 0; i < node.childrenIds.length; i++) {
          const a = byId.get(node.childrenIds[i]);
          if (!a || a.box.width < 1 || a.box.height < 1 || a.hasNegativeMargin) continue;
          for (let j = i + 1; j < node.childrenIds.length; j++) {
            const b = byId.get(node.childrenIds[j]);
            if (!b || b.box.width < 1 || b.box.height < 1 || b.hasNegativeMargin) continue;
            const bothText = a.kind === 'Text' && b.kind === 'Text';
            const textAndContent =
              (a.kind === 'Text' && ['Text', 'Image', 'Instance'].includes(b.kind)) ||
              (b.kind === 'Text' && ['Text', 'Image', 'Instance'].includes(a.kind));
            if (!bothText && !textAndContent) continue;

            const ix1 = Math.max(a.box.x, b.box.x);
            const iy1 = Math.max(a.box.y, b.box.y);
            const ix2 = Math.min(a.box.x + a.box.width, b.box.x + b.box.width);
            const iy2 = Math.min(a.box.y + a.box.height, b.box.y + b.box.height);
            if (ix2 <= ix1 || iy2 <= iy1) continue;
            const overlapArea = (ix2 - ix1) * (iy2 - iy1);
            const minArea = Math.min(a.box.width * a.box.height, b.box.width * b.box.height);
            if (minArea > 0 && overlapArea / minArea > 0.15) {
              issues.push({
                code: 'LAYOUT_SIBLING_OVERLAP',
                severity: bothText ? 'error' : 'warning',
                pageId: board.pageId,
                artboardId: board.artboardId,
                designId: b.id,
                box: roundBox(b.box),
                message: `兄弟图层 ${a.id} 与 ${b.id} 存在显著重叠（占比 ${Math.round((overlapArea / minArea) * 100)}%）。`,
                hint: `请调整 ${a.id} 或 ${b.id} 的位置坐标（left-[…] / top-[…]），或在父容器上改用 flex flex-col gap-4 自动流式排布。`,
              });
            }
          }
        }
      }
    }
  }

  return issues;
}

/**
 * Self-contained DOM collector meant to run inside either a ShadowRoot (editor canvas)
 * or an offline CDP headless browser page. Has zero external imports so `.toString()`
 * can be evaluated directly via CDP `Runtime.evaluate`.
 */
export function collectDomSnapshotsInBrowser(
  root: ParentNode,
  options: { pageId?: string; artboardId?: string; scale?: number } = {},
): AuditArtboardInput[] {
  const scale = options.scale && options.scale > 0 ? options.scale : 1;
  const pageId = options.pageId || 'main';
  const view = (root as Node).ownerDocument?.defaultView ?? globalThis.window;

  const pageOrigin = root.querySelector('[data-page-origin]') ?? root;
  const topCandidates = Array.from(pageOrigin.children).filter(
    el => el.hasAttribute('data-design-id') && el.getAttribute('data-design-kind') === 'Frame',
  );
  const boards = options.artboardId
    ? topCandidates.filter(el => el.getAttribute('data-design-id') === options.artboardId)
    : topCandidates;

  const toBox = (el: Element): LayoutBox => {
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left / scale,
      y: rect.top / scale,
      width: rect.width / scale,
      height: rect.height / scale,
    };
  };

  const results: AuditArtboardInput[] = [];
  for (const boardEl of boards) {
    const artboardId = boardEl.getAttribute('data-design-id') || '';
    const boardBox = toBox(boardEl);
    const nodes: AuditNodeInput[] = [];

    const walk = (el: Element, parentId: string | null) => {
      const id = el.getAttribute('data-design-id');
      if (!id) return;
      const cs = view.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const childrenEls = Array.from(el.children).filter(c => c.hasAttribute('data-design-id'));
      const mt = Number.parseFloat(cs.marginTop) || 0;
      const ml = Number.parseFloat(cs.marginLeft) || 0;
      const mr = Number.parseFloat(cs.marginRight) || 0;
      const mb = Number.parseFloat(cs.marginBottom) || 0;

      nodes.push({
        id,
        kind: el.getAttribute('data-design-kind') || 'Frame',
        parentId,
        className: typeof el.className === 'string' ? el.className : el.getAttribute('class') || '',
        box: toBox(el),
        scrollWidth: (el as HTMLElement).scrollWidth ?? el.clientWidth,
        scrollHeight: (el as HTMLElement).scrollHeight ?? el.clientHeight,
        clientWidth: el.clientWidth,
        clientHeight: el.clientHeight,
        overflowX: cs.overflowX,
        overflowY: cs.overflowY,
        textOverflow: cs.textOverflow,
        webkitLineClamp: cs.getPropertyValue('-webkit-line-clamp') || '',
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        backgroundImage: cs.backgroundImage,
        fontSize: Number.parseFloat(cs.fontSize) || 14,
        fontWeight: Number.parseFloat(cs.fontWeight) || 400,
        opacity: Number.parseFloat(cs.opacity) ?? 1,
        hasNegativeMargin: mt < 0 || ml < 0 || mr < 0 || mb < 0,
        childrenIds: childrenEls.map(c => c.getAttribute('data-design-id') || '').filter(Boolean),
      });
      for (const child of childrenEls) walk(child, id);
    };

    walk(boardEl, null);
    results.push({ pageId, artboardId, box: boardBox, nodes });
  }
  return results;
}

export function auditLayoutInDom(
  root: ParentNode,
  options: { pageId?: string; artboardId?: string; scale?: number } = {},
): LayoutIssue[] {
  const probeEl = root.querySelector('[data-coordinate-probe]');
  const detectedScale = options.scale ?? ((probeEl?.getBoundingClientRect().width ?? 0) / 100 || 1);
  return evaluateLayoutAudit(collectDomSnapshotsInBrowser(root, { ...options, scale: detectedScale }));
}

export function buildCdpAuditExpression(pageId: string, artboardId?: string): string {
  return `(() => {
    const collect = ${collectDomSnapshotsInBrowser.toString()};
    const root = document.querySelector('.board-canvas') || document.body;
    const boards = Array.from(document.querySelectorAll('[data-design-kind="Frame"][data-design-id]'))
      .filter(el => el.parentElement && el.parentElement.hasAttribute('data-page-origin'));
    const filtered = ${JSON.stringify(artboardId ?? null)}
      ? boards.filter(el => el.getAttribute('data-design-id') === ${JSON.stringify(artboardId ?? null)})
      : boards;
    const fakeOrigin = { ownerDocument: document, children: filtered, querySelector: () => null };
    return collect(fakeOrigin, { pageId: ${JSON.stringify(pageId)}, artboardId: ${JSON.stringify(artboardId ?? undefined)}, scale: 1 });
  })()`;
}
