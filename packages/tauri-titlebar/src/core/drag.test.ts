import { describe, expect, it, vi } from 'vitest';
import {
  createDragMouseDownHandler,
  isInteractiveElement,
  type ElementLike,
} from './drag';

interface MockNode extends ElementLike {
  tag: string;
  attrs?: Record<string, string>;
  classes?: string[];
  parent?: MockNode | null;
  children?: MockNode[];
}

function makeNode(
  tag: string,
  options: { attrs?: Record<string, string>; classes?: string[] } = {},
  children: MockNode[] = [],
): MockNode {
  const node: MockNode = {
    tag: tag.toLowerCase(),
    attrs: options.attrs ?? {},
    classes: options.classes ?? [],
    children,
    parent: null,
    closest(selector: string) {
      const tokens = selector.split(',').map((s) => s.trim()).filter(Boolean);
      let cur: MockNode | null | undefined = this;
      while (cur) {
        if (matchesAny(cur, tokens)) return cur;
        cur = cur.parent;
      }
      return null;
    },
    contains(other: ElementLike | null) {
      if (!other) return false;
      let cur = other as MockNode | null | undefined;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parent;
      }
      return false;
    },
  };
  for (const child of children) {
    child.parent = node;
  }
  return node;
}

function matchesAny(node: MockNode, tokens: string[]): boolean {
  for (const token of tokens) {
    if (token.startsWith('.')) {
      if (node.classes?.includes(token.slice(1))) return true;
    } else if (token.startsWith('[') && token.endsWith(']')) {
      const inner = token.slice(1, -1);
      const eq = inner.indexOf('=');
      if (eq === -1) {
        if (node.attrs && inner in node.attrs) return true;
      } else {
        const key = inner.slice(0, eq).trim();
        const val = inner.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        if (node.attrs?.[key] === val) return true;
      }
    } else if (node.tag === token.toLowerCase()) {
      return true;
    }
  }
  return false;
}

describe('isInteractiveElement', () => {
  it('detects interactive controls and nested descendants inside the boundary', () => {
    const path = makeNode('path');
    const svg = makeNode('svg', {}, [path]);
    const button = makeNode('button', {}, [svg]);
    const title = makeNode('span');
    const link = makeNode('a');
    const input = makeNode('input');
    const customInner = makeNode('span');
    const noDrag = makeNode('div', { attrs: { 'data-no-drag': 'true' } }, [customInner]);
    const bar = makeNode('header', {}, [title, button, link, input, noDrag]);

    expect(isInteractiveElement(title, bar)).toBe(false);
    expect(isInteractiveElement(button, bar)).toBe(true);
    expect(isInteractiveElement(svg, bar)).toBe(true);
    expect(isInteractiveElement(path, bar)).toBe(true);
    expect(isInteractiveElement(link, bar)).toBe(true);
    expect(isInteractiveElement(input, bar)).toBe(true);
    expect(isInteractiveElement(customInner, bar)).toBe(true);
  });

  it('supports custom noDragSelector', () => {
    const tabText = makeNode('span');
    const tab = makeNode('div', { classes: ['my-tab'] }, [tabText]);
    const bar = makeNode('header', {}, [tab]);

    expect(isInteractiveElement(tabText, bar)).toBe(false);
    expect(isInteractiveElement(tabText, bar, '.my-tab')).toBe(true);
  });
});

describe('createDragMouseDownHandler', () => {
  it('triggers startDragging on primary single click over non-interactive area', () => {
    const title = makeNode('span');
    const bar = makeNode('header', {}, [title]);
    const onStartDragging = vi.fn();
    const onToggleMaximize = vi.fn();

    const handler = createDragMouseDownHandler({ onStartDragging, onToggleMaximize });
    handler({ button: 0, detail: 1, target: title, currentTarget: bar });

    expect(onStartDragging).toHaveBeenCalledTimes(1);
    expect(onToggleMaximize).not.toHaveBeenCalled();
  });

  it('triggers toggleMaximize WITHOUT startDragging on double click', () => {
    const title = makeNode('span');
    const bar = makeNode('header', {}, [title]);
    const onStartDragging = vi.fn();
    const onToggleMaximize = vi.fn();

    const handler = createDragMouseDownHandler({ onStartDragging, onToggleMaximize });
    handler({ button: 0, detail: 2, target: title, currentTarget: bar });

    expect(onStartDragging).not.toHaveBeenCalled();
    expect(onToggleMaximize).toHaveBeenCalledTimes(1);
  });

  it('ignores right clicks and interactive targets', () => {
    const btn = makeNode('button');
    const bar = makeNode('header', {}, [btn]);
    const onStartDragging = vi.fn();
    const onToggleMaximize = vi.fn();

    const handler = createDragMouseDownHandler({ onStartDragging, onToggleMaximize });
    handler({ button: 2, detail: 1, target: bar, currentTarget: bar });
    handler({ button: 0, detail: 1, target: btn, currentTarget: bar });
    handler({ button: 0, detail: 2, target: btn, currentTarget: bar });

    expect(onStartDragging).not.toHaveBeenCalled();
    expect(onToggleMaximize).not.toHaveBeenCalled();
  });
});
