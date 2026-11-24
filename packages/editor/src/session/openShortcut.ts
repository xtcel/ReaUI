export interface OpenShortcutTarget {
  addEventListener(type: string, listener: EventListener, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, listener: EventListener, options?: boolean | EventListenerOptions): void;
}

export interface OpenShortcutOptions {
  onOpen: () => void;
  /** Menus, modals and inline renaming already own the keyboard; ⌘O must not stack another dialog on top. */
  isBlocked?: () => boolean;
}

/**
 * Bind ⌘/Ctrl+O in the capture phase so a focused field cannot swallow it. Shift and Alt are left
 * alone for future commands (⇧⌘O / ⌥⌘O), matching how ⌘S only claims its own combination.
 */
export function bindOpenShortcut(target: OpenShortcutTarget, options: OpenShortcutOptions): () => void {
  const capture: AddEventListenerOptions = { capture: true };
  function onKeyDown(raw: Event) {
    const event = raw as KeyboardEvent;
    if (event.defaultPrevented || event.isComposing || event.shiftKey || event.altKey) return;
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'o') return;
    if (options.isBlocked?.()) return;
    event.preventDefault();
    event.stopPropagation();
    options.onOpen();
  }
  target.addEventListener('keydown', onKeyDown, capture);
  return () => target.removeEventListener('keydown', onKeyDown, capture);
}
