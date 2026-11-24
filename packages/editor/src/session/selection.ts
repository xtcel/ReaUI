import type { IndexedNode, InspectedPage } from '@rea/design';
import type { Rect } from '@rea/geometry';
import { propertyNumber, readProperty } from '@rea/tailwind';

export interface SelectionState {
    pageId: string;
    ids: string[];
    scope: string | null;
}
export type SelectionMode = 'direct' | 'hierarchy';

export interface HitFilterOptions {
    /** Geometric hit check for Ellipse nodes (returns false for transparent corners outside the ellipse). */
    ellipseContains?: (id: string) => boolean;
}
export interface PointerTarget {
    id: string | null;
    scope: string | null;
}
export interface MarqueeOptions {
    deep?: boolean;
    /** When true (Alt/Option held in Sketch), only layers completely enclosed by the marquee match. */
    enclose?: boolean;
}

export const COMPONENT_EDITOR_SURFACE = 'component-editor-surface';

export const emptySelection = (pageId: string, scope: string | null = null): SelectionState => ({ pageId, ids: [], scope });
export const isContainer = (node?: IndexedNode) => !!node && ['Page', 'Frame', 'Group', 'Instance', 'Slot', 'SlotContent'].includes(node.kind);

/** Lowest scope allowed on this page: component-editor-surface in component mode, otherwise null (page root). */
export function rootScope(page: InspectedPage): string | null {
    return page.nodes.has(COMPONENT_EDITOR_SURFACE) ? COMPONENT_EDITOR_SURFACE : null;
}

/** Clamp a scope to the page's valid nodes and never fall below rootScope. */
export function effectiveScope(page: InspectedPage, scope: string | null): string | null {
    const root = rootScope(page);
    if (scope && page.nodes.has(scope)) return scope;
    return root;
}

/** Top-level Frame on a normal page acts as a Sketch Artboard. */
export function isArtboard(page: InspectedPage, node?: IndexedNode): boolean {
    return !!node && node.kind === 'Frame' && node.parentId === page.source.props.designId;
}

/** Whether a container carries its own visible fill, border, outline, shadow or backdrop blur. */
export function hasOwnPaint(node: IndexedNode): boolean {
    const className = node.element.props.className ?? '';
    if (!className.trim()) return false;
    const bg = readProperty(className, 'bg');
    if (bg === 'conflict') return true;
    if (bg && typeof bg === 'object' && 'hex' in bg && bg.hex !== 'transparent' && (bg.opacity ?? 100) > 0) return true;
    if (typeof bg === 'string' && bg !== 'transparent') return true;
    const bgImg = readProperty(className, 'background-image');
    if (bgImg && bgImg !== 'none') return true;
    const borderWidth = propertyNumber(readProperty(className, 'border-width'));
    const borderStyle = readProperty(className, 'border-style');
    if (borderWidth !== undefined && borderWidth > 0 && borderStyle !== 'none') return true;
    const outlineWidth = propertyNumber(readProperty(className, 'outline-width'));
    const outlineStyle = readProperty(className, 'outline-style');
    if (outlineWidth !== undefined && outlineWidth > 0 && outlineStyle !== 'none') return true;
    const shadow = readProperty(className, 'shadow');
    if (typeof shadow === 'string' && shadow.length > 0) return true;
    const backdrop = propertyNumber(readProperty(className, 'backdrop-blur'));
    if (backdrop !== undefined && backdrop > 0) return true;
    if (/(?:^|\s)(?:!?)bg-(?!transparent\b|none\b|\[transparent\])(?:\[|linear-|radial-|conic-)/.test(className)) return true;
    if (/(?:^|\s)(?:!?)border-[trblxy](?:-(?!0\b|none\b)\S+|\s|$)/.test(className)) return true;
    if (/(?:^|\s)(?:!?)ring(?:-|\s|$)/.test(className)) return true;
    return false;
}

/** Test whether a world-space point falls inside a (possibly rotated) ellipse rect. */
export function pointInEllipse(
    point: { x: number; y: number },
    rect: Rect,
    rotationDegrees = 0,
    check?: (px: number, py: number, rect: Rect) => boolean,
): boolean {
    if (rect.width <= 0 || rect.height <= 0) return false;
    const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
    let px = point.x, py = point.y;
    if (rotationDegrees) {
        const rad = -rotationDegrees * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
        const dx = point.x - cx, dy = point.y - cy;
        px = cx + dx * c - dy * s;
        py = cy + dx * s + dy * c;
    }
    if (check) return check(px, py, rect);
    const nx = (px - cx) / (rect.width / 2), ny = (py - cy) / (rect.height / 2);
    return nx * nx + ny * ny <= 1;
}

function ancestorChain(page: InspectedPage, id: string): IndexedNode[] {
    const chain: IndexedNode[] = [];
    for (let node = page.nodes.get(id); node && node.kind !== 'Page'; node = node.parentId ? page.nodes.get(node.parentId) : undefined)
        chain.push(node);
    return chain;
}

function directChildOf(page: InspectedPage, id: string, containerId: string): string | null {
    let node = page.nodes.get(id);
    if (!node || node.hidden || node.locked || node.kind === 'Page' || id === containerId) return null;
    while (node?.parentId && node.parentId !== containerId)
        node = page.nodes.get(node.parentId);
    return node?.parentId === containerId && !node.hidden && !node.locked ? node.id : null;
}

/**
 * Filter raw DOM hits (deepest/topmost first) into visually hit-testable layers:
 * - skips Page, component-editor-surface, hidden and locked nodes
 * - skips non-empty Artboards (Sketch: clicking empty space inside a populated artboard deselects / marquees)
 * - skips non-empty transparent containers (Group / unstyled layout Frame / Instance) so empty gaps pass through
 * - optionally rejects transparent corner hits outside an Ellipse
 */
export function filterVisualHits(page: InspectedPage, rawHits: readonly string[], options?: HitFilterOptions): string[] {
    const result: string[] = [];
    for (const id of rawHits) {
        const node = page.nodes.get(id);
        if (!node || node.hidden || node.locked || node.kind === 'Page' || node.id === COMPONENT_EDITOR_SURFACE) continue;
        if (isArtboard(page, node)) {
            if (node.children.length > 0) continue;
        } else if (isContainer(node) && node.children.length > 0 && !hasOwnPaint(node)) {
            continue;
        }
        if (node.kind === 'Ellipse' && options?.ellipseContains && !options.ellipseContains(id)) continue;
        result.push(id);
    }
    return result;
}

/** Scope corresponding to a single selected layer so sibling clicks immediately work on canvas. */
export function scopeForLayer(page: InspectedPage, id: string | null): string | null {
    const root = rootScope(page);
    if (!id) return root;
    const node = page.nodes.get(id);
    if (!node) return root;
    const parentId = node.parentId;
    if (!parentId || parentId === page.source.props.designId || parentId === root) return root;
    const parent = page.nodes.get(parentId);
    if (isArtboard(page, parent)) return root;
    return parentId;
}

/** Synchronize scope for a (possibly multi-layer) selection from the layer list, marquee, or Shift-click. */
export function scopeForSelection(page: InspectedPage, ids: readonly string[], fallbackScope: string | null = null): string | null {
    const valid = ids.filter(id => page.nodes.has(id));
    if (!valid.length) return effectiveScope(page, fallbackScope);
    const scopes = valid.map(id => scopeForLayer(page, id));
    if (scopes.every(s => s === scopes[0])) return scopes[0];
    const root = rootScope(page);
    const chains = valid.map(id => {
        const list: string[] = [];
        let cursor = page.nodes.get(id)?.parentId ?? null;
        while (cursor) {
            list.unshift(cursor);
            cursor = page.nodes.get(cursor)?.parentId ?? null;
        }
        return list;
    });
    let common: string | null = null;
    const minLen = Math.min(...chains.map(c => c.length));
    for (let i = 0; i < minLen; i++) {
        const candidate = chains[0][i];
        if (chains.every(c => c[i] === candidate)) common = candidate;
        else break;
    }
    if (!common || common === page.source.props.designId || common === root) return root;
    if (isArtboard(page, page.nodes.get(common))) return root;
    return common;
}

/**
 * Single source of truth shared by canvas hover pre-selection, pointerDown selection,
 * right-click selection, and double-click drill-in (WYSIWYG).
 *
 * Follows Sketch's strict visual z-order:
 * - Never lets a lower selected layer hijack hits on an upper layer.
 * - Selecting an artboard never swallows clicks on layers inside it.
 * - Clicking outside an entered scope steps out just enough to reach the clicked layer,
 *   returning both the resolved layer id and the updated scope.
 */
export function resolvePointerTarget(
    page: InspectedPage,
    rawHits: readonly string[],
    selection: SelectionState,
    deep: boolean,
    options?: HitFilterOptions,
): PointerTarget {
    const root = rootScope(page);
    const scope = effectiveScope(page, selection.scope);
    const visualHits = filterVisualHits(page, rawHits, options);
    const topId = visualHits[0];
    if (!topId) return { id: null, scope: root };

    if (deep) {
        return { id: topId, scope: scopeForLayer(page, topId) };
    }

    // Clicking the empty painted background of the container we have already entered
    // should clear selection / start a marquee inside it rather than falling through behind it.
    if (scope && topId === scope) {
        return { id: null, scope };
    }

    let current = scope;
    while (current && current !== root) {
        const direct = directChildOf(page, topId, current);
        if (direct) return { id: direct, scope: current };
        const parentId = page.nodes.get(current)?.parentId ?? null;
        if (!parentId || parentId === page.source.props.designId || parentId === root || isArtboard(page, page.nodes.get(parentId))) {
            current = root;
        } else {
            current = parentId;
        }
    }

    if (root) {
        return { id: directChildOf(page, topId, root), scope: root };
    }

    const chain = ancestorChain(page, topId);
    const outer = chain.at(-1);
    if (!outer || outer.parentId !== page.source.props.designId) return { id: null, scope: null };
    if (outer.kind === 'Frame') {
        const child = chain.at(-2);
        if (child && !child.hidden && !child.locked) return { id: child.id, scope: null };
        return outer.children.length === 0 ? { id: outer.id, scope: null } : { id: null, scope: null };
    }
    return { id: outer.id, scope: null };
}

/**
 * Hierarchy-mode hit: one level below whatever container the user is "inside".
 * A populated artboard behaves like the page — clicking its content picks its top-level layers,
 * while its empty background returns null so Sketch-style deselect and marquee work inside it.
 * An empty artboard remains directly clickable.
 */
export function hierarchyHit(page: InspectedPage, hits: readonly string[], scope: string | null, options?: HitFilterOptions): string | null {
    const visualHits = filterVisualHits(page, hits, options);
    const topId = visualHits[0];
    if (!topId) return null;
    if (scope) return resolveHit(page, visualHits, scope);
    const root = page.source.props.designId;
    const chain = ancestorChain(page, topId);
    const outer = chain.at(-1);
    if (!outer || outer.parentId !== root || outer.hidden || outer.locked) return null;
    if (outer.kind !== 'Frame') return outer.id;
    const child = chain.at(-2);
    if (child && !child.hidden && !child.locked) return child.id;
    return outer.children.length === 0 ? outer.id : null;
}

/** Resolved layer id under the pointer — delegates to `resolvePointerTarget`. */
export function pointerSelectionHit(
    page: InspectedPage,
    hits: readonly string[],
    selection: SelectionState,
    deep: boolean,
    options?: HitFilterOptions,
): string | null {
    return resolvePointerTarget(page, hits, selection, deep, options).id;
}

export function descendants(page: InspectedPage, id: string): string[] {
    return (page.nodes.get(id)?.children ?? []).flatMap(child => [child, ...descendants(page, child)]);
}

export function selectionRoots(page: InspectedPage, ids: readonly string[]) {
    const chosen = new Set(ids);
    return [...new Set(ids)].filter(id => {
        let node = page.nodes.get(id);
        if (!node || node.kind === 'Page' || node.id === COMPONENT_EDITOR_SURFACE)
            return false;
        while (node?.parentId) {
            if (chosen.has(node.parentId))
                return false;
            node = page.nodes.get(node.parentId);
        }
        return true;
    });
}

export function scopedChildren(page: InspectedPage, scope: string | null) {
    const container = scope ?? rootScope(page) ?? page.source.props.designId;
    return (page.nodes.get(container)?.children ?? []).filter(id => {
        const node = page.nodes.get(id);
        return !!node && !node.hidden && !node.locked;
    });
}

/** ids are DOM hits, deepest/topmost first. Locked trees don't block hits below them. */
export function resolveHit(page: InspectedPage, ids: readonly string[], scope: string | null, deep = false): string | null {
    const parent = scope ?? rootScope(page) ?? page.source.props.designId;
    for (const id of ids) {
        let node = page.nodes.get(id);
        if (!node || node.hidden || node.locked || node.kind === 'Page' || node.id === COMPONENT_EDITOR_SURFACE || id === scope)
            continue;
        if (deep)
            return id;
        while (node?.parentId && node.parentId !== parent)
            node = page.nodes.get(node.parentId);
        if (node?.parentId === parent && !node.hidden && !node.locked)
            return node.id;
    }
    return null;
}

/**
 * Shift/⌘ toggling adds or removes exactly the clicked layer. It deliberately keeps a
 * selected ancestor and its descendant side by side, because that is what Sketch shows
 * when you add a nested layer to a group selection; every command still normalises with
 * `selectionRoots`, so nothing is applied twice.
 */
export function toggleSelection(ids: readonly string[], id: string, additive: boolean) {
    if (!additive) return [id];
    return ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id];
}

/**
 * Rows of the layer panel, top-most first, skipping the children of collapsed rows.
 * Range selection and keyboard navigation both walk this exact order.
 */
export function visibleLayerIds(page: InspectedPage, roots: readonly string[], collapsed: ReadonlySet<string> = new Set()): string[] {
    const order: string[] = [];
    const walk = (ids: readonly string[]) => {
        for (const id of [...ids].reverse()) {
            const node = page.nodes.get(id);
            if (!node || node.kind === 'Page') continue;
            order.push(id);
            if (!collapsed.has(id)) walk(node.children);
        }
    };
    walk(roots);
    return order;
}

/** Shift-click in the layer list: everything between the anchor row and the clicked row. */
export function rangeSelection(order: readonly string[], anchor: string | null, target: string): string[] {
    const to = order.indexOf(target);
    if (to < 0) return [];
    const from = anchor ? order.indexOf(anchor) : -1;
    if (from < 0) return [target];
    return order.slice(Math.min(from, to), Math.max(from, to) + 1);
}

/** Arrow-key neighbour inside the layer list; clamped instead of wrapping around. */
export function neighborId(order: readonly string[], current: string | null, delta: number): string | null {
    if (!order.length) return null;
    const index = current ? order.indexOf(current) : -1;
    if (index < 0) return delta > 0 ? order[0] : order[order.length - 1];
    return order[Math.min(order.length - 1, Math.max(0, index + delta))] ?? null;
}

export function intersects(a: Rect, b: Rect) {
    return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
}

/** Whether `outer` completely encloses `inner` (Sketch Alt/Option marquee). */
export function contains(outer: Rect, inner: Rect) {
    return inner.x >= outer.x && inner.y >= outer.y &&
        inner.x + inner.width <= outer.x + outer.width &&
        inner.y + inner.height <= outer.y + outer.height;
}

/** Layers a hierarchy-mode marquee may pick: populated artboards' top-level layers, empty artboards, loose top layers, or a scope's children. */
export function hierarchyCandidates(page: InspectedPage, scope: string | null): string[] {
    const current = effectiveScope(page, scope);
    if (current) return scopedChildren(page, current);
    const ids: string[] = [];
    for (const id of page.nodes.get(page.source.props.designId)?.children ?? []) {
        const node = page.nodes.get(id);
        if (!node || node.hidden || node.locked) continue;
        if (node.kind === 'Frame') {
            if (node.children.length === 0) ids.push(id);
            else ids.push(...scopedChildren(page, id));
        } else {
            ids.push(id);
        }
    }
    return ids;
}

/** Layers a deep-mode (⌘/Ctrl) marquee may pick: leaf layers and empty containers, never Page or surface. */
export function deepMarqueeCandidates(page: InspectedPage, scope: string | null): string[] {
    const current = effectiveScope(page, scope);
    const root = rootScope(page);
    const pool = current && current !== root ? descendants(page, current) : [...page.nodes.keys()];
    return pool.filter(id => {
        const node = page.nodes.get(id);
        if (!node || node.hidden || node.locked || node.kind === 'Page' || node.id === COMPONENT_EDITOR_SURFACE) return false;
        return !isContainer(node) || node.children.length === 0;
    });
}

export function marqueeIds(
    page: InspectedPage,
    scope: string | null,
    rect: Rect,
    boxes: ReadonlyMap<string, Rect>,
    options: boolean | MarqueeOptions = false,
): string[] {
    const opts: MarqueeOptions = typeof options === 'boolean' ? { deep: options, enclose: false } : options;
    const ids = opts.deep ? deepMarqueeCandidates(page, scope) : hierarchyCandidates(page, scope);
    const match = opts.enclose ? contains : intersects;
    return ids.filter(id => {
        const box = boxes.get(id);
        return !!box && match(rect, box);
    });
}

/** Apply marquee hits to an initial selection: normal replaces, Shift toggles (symmetric difference). */
export function toggleMarqueeSelection(page: InspectedPage, initialIds: readonly string[], hits: readonly string[], additive: boolean): string[] {
    if (!additive) return selectionRoots(page, hits);
    const hitSet = new Set(hits), initialSet = new Set(initialIds);
    return [...initialIds.filter(id => !hitSet.has(id)), ...hits.filter(id => !initialSet.has(id))];
}

/** Sketch ⌘A: select siblings inside the current container/artboard, or page top-level when nothing/artboard is selected. */
export function selectAllIds(page: InspectedPage, selection: SelectionState): string[] {
    const root = rootScope(page);
    const scope = effectiveScope(page, selection.scope);
    if (scope && scope !== root) return scopedChildren(page, scope);
    if (selection.ids.length) {
        const active = page.nodes.get(selection.ids.at(-1)!);
        const parentId = active?.parentId;
        if (parentId && parentId !== page.source.props.designId && parentId !== root) {
            return scopedChildren(page, parentId);
        }
    }
    return scopedChildren(page, root);
}

export function navigateSelection(page: InspectedPage, selection: SelectionState, key: string, shift = false): SelectionState {
    const root = rootScope(page);
    const currentScope = effectiveScope(page, selection.scope);
    const node = page.nodes.get(selection.ids.at(-1) ?? '');
    if (key === 'Escape') {
        if (selection.ids.length) return { ...selection, ids: [], scope: currentScope };
        if (!currentScope || currentScope === root) return { ...selection, ids: [], scope: root };
        const parentId = page.nodes.get(currentScope)?.parentId ?? null;
        const nextScope = !parentId || parentId === page.source.props.designId || parentId === root || isArtboard(page, page.nodes.get(parentId))
            ? root
            : parentId;
        return { ...selection, ids: [], scope: nextScope };
    }
    if (key === 'Enter') {
        if (shift && node?.parentId && node.parentId !== page.source.props.designId && node.parentId !== root) {
            const parent = page.nodes.get(node.parentId)!;
            return { ...selection, ids: [parent.id], scope: scopeForLayer(page, parent.id) };
        }
        if (!shift && isContainer(node)) {
            const children = scopedChildren(page, node!.id);
            if (!children.length) return selection;
            return { ...selection, scope: node!.id, ids: children.slice(0, 1) };
        }
    }
    if (key === 'Tab') {
        const siblings = scopedChildren(page, node?.parentId ?? currentScope);
        const index = node ? siblings.indexOf(node.id) : shift ? 0 : -1;
        return { ...selection, ids: siblings.length ? [siblings[(index + (shift ? -1 : 1) + siblings.length) % siblings.length]] : [], scope: currentScope };
    }
    return selection;
}
