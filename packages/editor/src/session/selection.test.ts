import { describe, expect, it } from 'vitest';
import { parsePage } from '@rea/document';
import {
  COMPONENT_EDITOR_SURFACE,
  contains,
  emptySelection,
  filterVisualHits,
  hasOwnPaint,
  hierarchyCandidates,
  hierarchyHit,
  intersects,
  marqueeIds,
  navigateSelection,
  neighborId,
  pointInEllipse,
  pointerSelectionHit,
  rangeSelection,
  resolveHit,
  resolvePointerTarget,
  scopeForLayer,
  scopeForSelection,
  scopedChildren,
  selectAllIds,
  toggleMarqueeSelection,
  toggleSelection,
  visibleLayerIds,
} from './selection';

const page = parsePage(
  `import { Page, Frame, Rect } from '@rea/design'; export default <Page id="main" designId="page-main"><Frame designId="frame-one" className="absolute bg-white"><Rect designId="rect-one"/><Rect designId="rect-two"/><Rect designId="rect-locked" locked/><Rect designId="rect-hidden" hidden/></Frame><Frame designId="frame-empty" className="absolute bg-white"/><Rect designId="rect-other"/></Page>`,
).page;

const nested = parsePage(
  `import { Page, Frame, Group, Rect, Ellipse } from '@rea/design'; export default <Page id="main" designId="page-main"><Frame designId="art" className="absolute bg-white"><Rect designId="under"/><Group designId="group"><Rect designId="inner"/><Group designId="deep-group"><Rect designId="deep-leaf"/></Group></Group><Group designId="painted-group" className="bg-slate-200"><Rect designId="painted-child"/></Group><Frame designId="card" className="bg-white border"><Rect designId="card-btn"/></Frame><Ellipse designId="circle"/><Rect designId="direct"/></Frame><Rect designId="loose"/></Page>`,
).page;

const componentPage = parsePage(
  `import { Page, Group, Frame, Rect } from '@rea/design'; export default <Page id="edit-btn" designId="component-editor-root"><Group designId="component-editor-surface" className="absolute"><Frame designId="comp-root" className="bg-white"><Rect designId="comp-child"/></Frame></Group></Page>`,
).page;

describe('selection scope and Sketch-aligned hits', () => {
  it('never lets a selected artboard or lower selected layer hijack hits on upper layers', () => {
    const artSelected = { ...emptySelection('main'), ids: ['frame-one'] };
    // Clicking a child inside a selected artboard selects the child in both modes.
    expect(pointerSelectionHit(page, ['rect-one', 'frame-one'], artSelected, false)).toBe('rect-one');
    expect(pointerSelectionHit(page, ['rect-one', 'frame-one'], artSelected, true)).toBe('rect-one');
    expect(pointerSelectionHit(page, ['rect-locked', 'rect-hidden', 'rect-other'], artSelected, true)).toBe('rect-other');

    // Layer B overlapping on top of already-selected layer A must select B, never A.
    const lowerSelected = { ...emptySelection('main'), ids: ['rect-one'] };
    expect(pointerSelectionHit(page, ['rect-two', 'rect-one', 'frame-one'], lowerSelected, false)).toBe('rect-two');
    expect(pointerSelectionHit(page, ['rect-two', 'rect-one', 'frame-one'], lowerSelected, true)).toBe('rect-two');
  });

  it('skips populated artboard backgrounds (for deselect/marquee) but keeps empty artboards clickable', () => {
    const empty = emptySelection('main');
    expect(resolvePointerTarget(page, ['frame-one'], empty, false)).toEqual({ id: null, scope: null });
    expect(resolvePointerTarget(page, ['frame-one'], empty, true)).toEqual({ id: null, scope: null });
    expect(hierarchyHit(page, ['frame-one'], null)).toBeNull();
    // Clicking a locked child over a populated artboard also drops to empty (never drags the artboard).
    expect(resolvePointerTarget(page, ['rect-locked', 'frame-one'], empty, false)).toEqual({ id: null, scope: null });
    // Empty artboard remains directly clickable.
    expect(resolvePointerTarget(page, ['frame-empty'], empty, false)).toEqual({ id: 'frame-empty', scope: null });
    expect(hierarchyHit(page, ['frame-empty'], null)).toBe('frame-empty');
  });

  it('selects scope children, supports deep hits and skips hidden/locked hits', () => {
    expect(resolveHit(page, ['rect-one'], null)).toBe('frame-one');
    expect(resolveHit(page, ['rect-one'], 'frame-one')).toBe('rect-one');
    expect(resolveHit(page, ['rect-one'], null, true)).toBe('rect-one');
    expect(resolveHit(page, ['rect-locked', 'rect-hidden', 'rect-other'], null)).toBe('rect-other');
    expect(scopedChildren(page, 'frame-one')).toEqual(['rect-one', 'rect-two']);
  });

  it('passes clicks through transparent Group gaps while preserving hierarchy hits on children and painted containers', () => {
    const empty = emptySelection('main');
    // Clicking a child inside a transparent group still selects the group in hierarchy mode.
    expect(hierarchyHit(nested, ['inner', 'group', 'art'], null)).toBe('group');
    expect(hierarchyHit(nested, ['direct', 'art'], null)).toBe('direct');
    expect(hierarchyHit(nested, ['loose'], null)).toBe('loose');
    // Clicking the transparent gap inside `group` above `under` penetrates to `under`!
    expect(resolvePointerTarget(nested, ['group', 'under', 'art'], empty, false)).toEqual({ id: 'under', scope: null });
    expect(resolvePointerTarget(nested, ['group', 'art'], empty, false)).toEqual({ id: null, scope: null });
    // Clicking a painted group's own fill hits the painted group.
    expect(resolvePointerTarget(nested, ['painted-group', 'under', 'art'], empty, false)).toEqual({ id: 'painted-group', scope: null });
    // Once entered into a painted container, clicking its own empty fill stays inside its scope (does not click through behind it).
    const insideCard = { ...empty, scope: 'card', ids: ['card-btn'] };
    expect(resolvePointerTarget(nested, ['card', 'under', 'art'], insideCard, false)).toEqual({ id: null, scope: 'card' });
    // Deep click on the painted card's fill selects the card itself.
    expect(resolvePointerTarget(nested, ['card', 'under', 'art'], insideCard, true)).toEqual({ id: 'card', scope: null });
  });

  it('steps out of nested scopes just enough when clicking outside and syncs scope on deep hits', () => {
    const inDeep = { pageId: 'main', ids: ['deep-leaf'], scope: 'deep-group' };
    // Sibling inside outer `group` steps out one level from `deep-group` to `group`.
    expect(resolvePointerTarget(nested, ['inner', 'group', 'art'], inDeep, false)).toEqual({ id: 'inner', scope: 'group' });
    // Outside `group` completely steps out to page/artboard level and returns the target directly (ready to drag).
    expect(resolvePointerTarget(nested, ['direct', 'art'], inDeep, false)).toEqual({ id: 'direct', scope: null });
    // Deep hit (⌘-click) selects deepest leaf AND synchronizes scope to its parent container.
    expect(resolvePointerTarget(nested, ['deep-leaf', 'deep-group', 'group', 'art'], emptySelection('main'), true)).toEqual({ id: 'deep-leaf', scope: 'deep-group' });
  });

  it('rejects transparent corner hits on Ellipse nodes (including rotation)', () => {
    const box = { x: 0, y: 0, width: 100, height: 100 };
    expect(pointInEllipse({ x: 50, y: 50 }, box)).toBe(true);
    expect(pointInEllipse({ x: 2, y: 2 }, box)).toBe(false);
    // 100x40 ellipse rotated 90° becomes 40x100 around center (50, 20).
    const tall = { x: 0, y: 0, width: 100, height: 40 };
    expect(pointInEllipse({ x: 50, y: 65 }, tall, 90)).toBe(true);
    expect(pointInEllipse({ x: 95, y: 20 }, tall, 90)).toBe(false);
    // Filtering falls through transparent corner of `circle` to `under`.
    expect(filterVisualHits(nested, ['circle', 'under', 'art'], { ellipseContains: () => false })).toEqual(['under']);
    expect(filterVisualHits(nested, ['circle', 'under', 'art'], { ellipseContains: () => true })).toEqual(['circle', 'under']);
  });

  it('synchronizes scope for layer panel selections and protects component-editor-surface', () => {
    expect(scopeForLayer(nested, 'art')).toBeNull();
    expect(scopeForLayer(nested, 'direct')).toBeNull();
    expect(scopeForLayer(nested, 'inner')).toBe('group');
    expect(scopeForLayer(nested, 'deep-leaf')).toBe('deep-group');
    expect(scopeForSelection(nested, ['inner', 'deep-leaf'])).toBe('group');
    expect(scopeForSelection(nested, ['inner', 'direct'])).toBeNull();

    // Component editor never lets scope fall below component-editor-surface or select the surface itself.
    const compSel = { pageId: 'edit-btn', ids: ['comp-child'], scope: 'comp-root' };
    expect(scopeForLayer(componentPage, 'comp-root')).toBe(COMPONENT_EDITOR_SURFACE);
    expect(scopeForLayer(componentPage, 'comp-child')).toBe('comp-root');
    const esc1 = navigateSelection(componentPage, compSel, 'Escape');
    expect(esc1).toEqual({ pageId: 'edit-btn', ids: [], scope: 'comp-root' });
    const esc2 = navigateSelection(componentPage, esc1, 'Escape');
    expect(esc2).toEqual({ pageId: 'edit-btn', ids: [], scope: COMPONENT_EDITOR_SURFACE });
    const esc3 = navigateSelection(componentPage, esc2, 'Escape');
    expect(esc3).toEqual({ pageId: 'edit-btn', ids: [], scope: COMPONENT_EDITOR_SURFACE });
    expect(resolvePointerTarget(componentPage, [COMPONENT_EDITOR_SURFACE], esc2, false)).toEqual({ id: null, scope: COMPONENT_EDITOR_SURFACE });
  });

  it('detects own paint on containers accurately', () => {
    expect(hasOwnPaint(nested.nodes.get('group')!)).toBe(false);
    expect(hasOwnPaint(nested.nodes.get('painted-group')!)).toBe(true);
    expect(hasOwnPaint(nested.nodes.get('card')!)).toBe(true);
    const tokenStyled = parsePage(`import { Page, Group } from '@rea/design'; export default <Page id="p" designId="p-root"><Group designId="g-var" className="bg-[var(--rea-ds-surface)]"/><Group designId="g-trans" className="bg-transparent"/><Group designId="g-zero" className="bg-white/0"/></Page>`).page;
    expect(hasOwnPaint(tokenStyled.nodes.get('g-var')!)).toBe(true);
    expect(hasOwnPaint(tokenStyled.nodes.get('g-trans')!)).toBe(false);
    expect(hasOwnPaint(tokenStyled.nodes.get('g-zero')!)).toBe(false);
  });

  it('marquees artboard contents, empty artboards, encloses on Alt, deep-selects on ⌘, and toggles on Shift', () => {
    expect(hierarchyCandidates(page, null)).toEqual(['rect-one', 'rect-two', 'frame-empty', 'rect-other']);
    expect(hierarchyCandidates(nested, 'group')).toEqual(['inner', 'deep-group']);

    const boxes = new Map([
      ['rect-one', { x: 10, y: 10, width: 40, height: 40 }],
      ['rect-two', { x: 40, y: 10, width: 60, height: 40 }],
      ['frame-empty', { x: 200, y: 10, width: 100, height: 100 }],
      ['page-main', { x: 0, y: 0, width: 500, height: 500 }],
    ]);
    const rect = { x: 0, y: 0, width: 60, height: 60 };
    expect(contains(rect, boxes.get('rect-one')!)).toBe(true);
    expect(contains(rect, boxes.get('rect-two')!)).toBe(false);
    // Intersecting hits both rect-one and rect-two; enclosing hits only rect-one.
    expect(marqueeIds(page, null, rect, boxes, { deep: false, enclose: false })).toEqual(['rect-one', 'rect-two']);
    expect(marqueeIds(page, null, rect, boxes, { deep: false, enclose: true })).toEqual(['rect-one']);
    // Deep marquee never selects Page or non-empty containers, only leaf layers & empty containers.
    const nestedBoxes = new Map([
      ['art', { x: 0, y: 0, width: 500, height: 500 }],
      ['card', { x: 0, y: 0, width: 200, height: 200 }],
      ['card-btn', { x: 20, y: 20, width: 50, height: 30 }],
      ['deep-leaf', { x: 30, y: 30, width: 20, height: 20 }],
    ]);
    expect(marqueeIds(nested, null, { x: 15, y: 15, width: 60, height: 40 }, nestedBoxes, { deep: true })).toEqual(['deep-leaf', 'card-btn']);
    // Shift marquee toggles (symmetric difference) against initial selection.
    expect(toggleMarqueeSelection(page, ['rect-one', 'rect-other'], ['rect-one', 'rect-two'], true)).toEqual(['rect-other', 'rect-two']);
    expect(toggleMarqueeSelection(page, ['rect-one'], ['rect-two'], false)).toEqual(['rect-two']);
  });

  it('selects siblings in the active artboard/container on ⌘A, or page top-level when none selected', () => {
    expect(selectAllIds(page, emptySelection('main'))).toEqual(['frame-one', 'frame-empty', 'rect-other']);
    expect(selectAllIds(page, { pageId: 'main', ids: ['rect-one'], scope: null })).toEqual(['rect-one', 'rect-two']);
    expect(selectAllIds(page, { pageId: 'main', ids: ['frame-one'], scope: null })).toEqual(['frame-one', 'frame-empty', 'rect-other']);
    expect(selectAllIds(nested, { pageId: 'main', ids: ['inner'], scope: 'group' })).toEqual(['inner', 'deep-group']);
  });

  it('toggles exactly the clicked layer, even when an ancestor is selected', () => {
    expect(toggleSelection(['rect-one'], 'rect-two', true)).toEqual(['rect-one', 'rect-two']);
    expect(toggleSelection(['rect-one', 'rect-two'], 'rect-one', true)).toEqual(['rect-two']);
    expect(toggleSelection(['frame-one'], 'rect-one', true)).toEqual(['frame-one', 'rect-one']);
    expect(toggleSelection(['rect-one', 'rect-two'], 'rect-two', false)).toEqual(['rect-two']);
  });

  it('walks the layer list top-most first and honours collapsed rows', () => {
    expect(visibleLayerIds(page, ['frame-one', 'rect-other'])).toEqual(['rect-other', 'frame-one', 'rect-hidden', 'rect-locked', 'rect-two', 'rect-one']);
    expect(visibleLayerIds(page, ['frame-one', 'rect-other'], new Set(['frame-one']))).toEqual(['rect-other', 'frame-one']);
  });

  it('selects the range between the anchor row and the clicked row', () => {
    const order = visibleLayerIds(page, ['frame-one', 'rect-other']);
    expect(rangeSelection(order, 'rect-hidden', 'rect-one')).toEqual(['rect-hidden', 'rect-locked', 'rect-two', 'rect-one']);
    expect(rangeSelection(order, 'rect-one', 'rect-hidden')).toEqual(['rect-hidden', 'rect-locked', 'rect-two', 'rect-one']);
    expect(rangeSelection(order, null, 'rect-locked')).toEqual(['rect-locked']);
    expect(rangeSelection(order, 'missing', 'rect-two')).toEqual(['rect-two']);
    expect(neighborId(order, 'rect-locked', 1)).toBe('rect-two');
    expect(neighborId(order, 'rect-other', -1)).toBe('rect-other');
    expect(neighborId(order, null, 1)).toBe('rect-other');
    expect(neighborId(order, null, -1)).toBe('rect-one');
  });

  it('navigates children/siblings/parent and exits scope in two steps', () => {
    const entered = navigateSelection(page, { ...emptySelection('main'), ids: ['frame-one'] }, 'Enter');
    expect(entered).toEqual({ pageId: 'main', ids: ['rect-one'], scope: 'frame-one' });
    expect(navigateSelection(page, entered, 'Tab').ids).toEqual(['rect-two']);
    expect(navigateSelection(page, entered, 'Tab', true).ids).toEqual(['rect-two']);
    expect(navigateSelection(page, entered, 'Enter', true).ids).toEqual(['frame-one']);
    expect(navigateSelection(page, navigateSelection(page, entered, 'Escape'), 'Escape')).toEqual(emptySelection('main'));
  });

  it('intersects touching edges and only marquees eligible scope members', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    expect(intersects(a, { ...a, x: 10 })).toBe(true);
    expect(intersects(a, { ...a, x: 11 })).toBe(false);
    expect(marqueeIds(page, 'frame-one', a, new Map([['rect-one', a], ['rect-locked', a]]))).toEqual(['rect-one']);
  });
});
