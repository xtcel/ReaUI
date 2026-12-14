export const DEFAULT_NO_DRAG_SELECTOR = [
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'option',
  '[role="button"]',
  '[role="menuitem"]',
  '[role="tab"]',
  '[contenteditable="true"]',
  '[data-no-drag]',
  '[data-tauri-no-drag]',
].join(', ');

export interface ElementLike {
  closest: (selector: string) => ElementLike | null;
  contains?: (other: ElementLike | null) => boolean;
}

function toElementLike(target: unknown): ElementLike | null {
  if (!target || typeof target !== 'object') {
    return null;
  }
  const candidate = target as {
    closest?: unknown;
    parentElement?: unknown;
  };
  if (typeof candidate.closest === 'function') {
    return candidate as ElementLike;
  }
  if (
    candidate.parentElement &&
    typeof (candidate.parentElement as { closest?: unknown }).closest === 'function'
  ) {
    return candidate.parentElement as ElementLike;
  }
  return null;
}

/**
 * Checks whether an event target (or any ancestor within `boundary`) matches an interactive
 * control that must handle pointer clicks instead of dragging the window.
 */
export function isInteractiveElement(
  target: EventTarget | ElementLike | null,
  boundary?: Element | ElementLike | null,
  selector: string = DEFAULT_NO_DRAG_SELECTOR,
): boolean {
  const el = toElementLike(target);
  if (!el) return false;

  const matched = el.closest(selector);
  if (!matched) return false;

  const boundaryEl = toElementLike(boundary);
  if (!boundaryEl) {
    return true;
  }

  return (
    boundaryEl === matched ||
    (typeof boundaryEl.contains === 'function' && boundaryEl.contains(matched))
  );
}

export interface DragMouseDownOptions {
  enableDoubleClickMaximize?: boolean;
  noDragSelector?: string;
  onStartDragging: () => void | Promise<void>;
  onToggleMaximize?: () => void | Promise<void>;
}

export interface MinimalMouseEventLike {
  button: number;
  detail: number;
  defaultPrevented?: boolean;
  target: EventTarget | ElementLike | null;
  currentTarget: EventTarget | ElementLike | null;
  preventDefault?: () => void;
}

export function createDragMouseDownHandler(options: DragMouseDownOptions) {
  const {
    enableDoubleClickMaximize = true,
    noDragSelector = DEFAULT_NO_DRAG_SELECTOR,
    onStartDragging,
    onToggleMaximize,
  } = options;

  return (event: MinimalMouseEventLike): void => {
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;

    const boundary = toElementLike(event.currentTarget);
    if (isInteractiveElement(event.target, boundary, noDragSelector)) {
      return;
    }

    // Do NOT start dragging on double click so native/custom maximize toggle works cleanly.
    if (event.detail === 2) {
      if (enableDoubleClickMaximize && onToggleMaximize) {
        void onToggleMaximize();
      }
      return;
    }

    if (event.detail === 1 || event.detail === 0) {
      void onStartDragging();
    }
  };
}
