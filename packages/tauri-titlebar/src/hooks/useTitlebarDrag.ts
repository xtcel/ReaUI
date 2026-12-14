import { useMemo } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { startDragging, toggleMaximizeWindow } from '../core/api';
import {
  createDragMouseDownHandler,
  DEFAULT_NO_DRAG_SELECTOR,
} from '../core/drag';

export interface UseTitlebarDragOptions {
  disabled?: boolean;
  enableDoubleClickMaximize?: boolean;
  noDragSelector?: string;
  onStartDragging?: () => void | Promise<void>;
  onToggleMaximize?: () => void | Promise<void>;
}

export interface DragRegionProps {
  'data-tauri-drag-region'?: true;
  onMouseDown?: (event: ReactMouseEvent<HTMLElement>) => void;
}

export function useTitlebarDrag(
  options: UseTitlebarDragOptions = {},
): DragRegionProps {
  const {
    disabled = false,
    enableDoubleClickMaximize = true,
    noDragSelector = DEFAULT_NO_DRAG_SELECTOR,
    onStartDragging = startDragging,
    onToggleMaximize = toggleMaximizeWindow,
  } = options;

  return useMemo(() => {
    if (disabled) {
      return {};
    }

    const handler = createDragMouseDownHandler({
      enableDoubleClickMaximize,
      noDragSelector,
      onStartDragging,
      onToggleMaximize,
    });

    return {
      'data-tauri-drag-region': true,
      onMouseDown: (event: ReactMouseEvent<HTMLElement>) => {
        handler(event);
      },
    };
  }, [
    disabled,
    enableDoubleClickMaximize,
    noDragSelector,
    onStartDragging,
    onToggleMaximize,
  ]);
}
