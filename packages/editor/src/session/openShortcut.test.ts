import { describe, expect, it, vi } from 'vitest';
import { bindOpenShortcut } from './openShortcut';

function keyEvent(overrides: Partial<{
  key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean;
  isComposing: boolean; cancelable: boolean;
}> = {}) {
  const event = new Event('keydown', { bubbles: true, cancelable: overrides.cancelable ?? true }) as unknown as KeyboardEvent;
  Object.assign(event, {
    key: overrides.key ?? 'o',
    metaKey: overrides.metaKey ?? true,
    ctrlKey: overrides.ctrlKey ?? false,
    shiftKey: overrides.shiftKey ?? false,
    altKey: overrides.altKey ?? false,
    isComposing: overrides.isComposing ?? false,
  });
  const stopPropagation = vi.fn();
  Object.defineProperty(event, 'stopPropagation', { value: stopPropagation });
  return { event, stopPropagation };
}

describe('open shortcut capture binding', () => {
  it('fires ⌘O and Ctrl+O before a focused field can stop propagation', () => {
    const root = new EventTarget();
    const child = new EventTarget();
    const onOpen = vi.fn();
    const dispose = bindOpenShortcut(root, { onOpen });

    child.addEventListener('keydown', event => event.stopPropagation());
    const { event: open, stopPropagation } = keyEvent({ key: 'o', metaKey: true });
    root.dispatchEvent(open);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(open.defaultPrevented).toBe(true);
    expect(stopPropagation).toHaveBeenCalledOnce();

    root.dispatchEvent(keyEvent({ key: 'O', ctrlKey: true, metaKey: false }).event);
    expect(onOpen).toHaveBeenCalledTimes(2);

    dispose();
    root.dispatchEvent(keyEvent().event);
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('ignores ⇧⌘O, ⌥⌘O, IME composition, plain O, and blocked modals', () => {
    const root = new EventTarget();
    const onOpen = vi.fn();
    let blocked = false;
    const dispose = bindOpenShortcut(root, { onOpen, isBlocked: () => blocked });

    root.dispatchEvent(keyEvent({ shiftKey: true }).event);
    root.dispatchEvent(keyEvent({ altKey: true }).event);
    root.dispatchEvent(keyEvent({ isComposing: true }).event);
    root.dispatchEvent(keyEvent({ metaKey: false }).event);
    blocked = true;
    root.dispatchEvent(keyEvent().event);

    expect(onOpen).not.toHaveBeenCalled();
    dispose();
  });
});
