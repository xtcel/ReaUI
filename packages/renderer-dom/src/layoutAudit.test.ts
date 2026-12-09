import { describe, expect, it } from 'vitest';
import { evaluateLayoutAudit } from '../src/layoutAudit';
import type { AuditArtboardInput, AuditNodeInput } from '../src/layoutAudit';

function makeNode(overrides: Partial<AuditNodeInput> & { id: string }): AuditNodeInput {
  return {
    kind: 'Frame',
    parentId: 'board',
    className: '',
    box: { x: 20, y: 20, width: 200, height: 40 },
    scrollWidth: 200,
    scrollHeight: 40,
    clientWidth: 200,
    clientHeight: 40,
    overflowX: 'visible',
    overflowY: 'visible',
    textOverflow: 'clip',
    webkitLineClamp: 'none',
    color: 'rgb(17, 24, 39)',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    backgroundImage: 'none',
    fontSize: 14,
    fontWeight: 400,
    opacity: 1,
    hasNegativeMargin: false,
    childrenIds: [],
    ...overrides,
  };
}

function makeBoard(nodes: AuditNodeInput[], boardOverrides?: Partial<AuditNodeInput>): AuditArtboardInput {
  const board = makeNode({
    id: 'board',
    kind: 'Frame',
    parentId: null,
    box: { x: 0, y: 0, width: 1440, height: 900 },
    backgroundColor: 'rgb(255, 255, 255)',
    childrenIds: nodes.filter(n => n.parentId === 'board').map(n => n.id),
    ...boardOverrides,
  });
  return {
    pageId: 'main',
    artboardId: 'board',
    box: board.box,
    nodes: [board, ...nodes],
  };
}

describe('dom-layout-audit', () => {
  it('detects text overflow while ignoring explicit truncate/line-clamp', () => {
    const board = makeBoard([
      makeNode({
        id: 'bio',
        kind: 'Text',
        className: 'w-[160px] h-[20px] overflow-hidden text-[14px]',
        box: { x: 20, y: 20, width: 160, height: 20 },
        clientWidth: 160,
        clientHeight: 20,
        scrollWidth: 160,
        scrollHeight: 62,
      }),
      makeNode({
        id: 'ellipsized',
        kind: 'Text',
        className: 'w-[140px] truncate text-[14px]',
        box: { x: 20, y: 100, width: 140, height: 20 },
        clientWidth: 140,
        clientHeight: 20,
        scrollWidth: 260,
        scrollHeight: 20,
        textOverflow: 'ellipsis',
      }),
    ]);

    const issues = evaluateLayoutAudit([board]);
    expect(issues.filter(i => i.code === 'LAYOUT_TEXT_OVERFLOW').map(i => i.designId)).toEqual(['bio']);
    expect(issues[0].hint).toContain('h-auto whitespace-pre-wrap');
  });

  it('detects out-of-bounds nodes unless intentionally clipped by ancestor overflow-hidden', () => {
    const board = makeBoard([
      makeNode({
        id: 'poking-card',
        kind: 'Rect',
        box: { x: 1300, y: 20, width: 300, height: 100 },
      }),
      makeNode({
        id: 'clipped-container',
        kind: 'Frame',
        overflowX: 'hidden',
        overflowY: 'hidden',
        box: { x: 20, y: 200, width: 200, height: 100 },
        childrenIds: ['clipped-deco'],
      }),
      makeNode({
        id: 'clipped-deco',
        kind: 'Rect',
        parentId: 'clipped-container',
        box: { x: -40, y: 200, width: 300, height: 100 },
      }),
    ]);

    const issues = evaluateLayoutAudit([board]);
    expect(issues.filter(i => i.code === 'LAYOUT_OUT_OF_BOUNDS').map(i => i.designId)).toEqual(['poking-card']);
  });

  it('detects sibling text overlaps, low contrast, and zero-size collapse', () => {
    const board = makeBoard([
      makeNode({
        id: 't1',
        kind: 'Text',
        box: { x: 20, y: 20, width: 200, height: 32 },
        color: 'rgb(229, 231, 235)', // light gray on white -> low contrast!
      }),
      makeNode({
        id: 't2',
        kind: 'Text',
        box: { x: 30, y: 24, width: 200, height: 32 }, // overlaps t1!
      }),
      makeNode({
        id: 'collapsed',
        kind: 'Frame',
        box: { x: 20, y: 200, width: 0, height: 40 },
      }),
    ]);

    const issues = evaluateLayoutAudit([board]);
    const codes = new Set(issues.map(i => i.code));
    expect(codes.has('LAYOUT_CONTRAST_LOW')).toBe(true);
    expect(codes.has('LAYOUT_SIBLING_OVERLAP')).toBe(true);
    expect(codes.has('LAYOUT_ZERO_SIZE')).toBe(true);
  });
});
