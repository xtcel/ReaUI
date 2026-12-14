import type { HTMLAttributes, ReactNode } from 'react';
import { useTitlebarDrag } from '../hooks/useTitlebarDrag';

export interface DragRegionProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  disabled?: boolean;
  enableDoubleClickMaximize?: boolean;
  noDragSelector?: string;
}

export function DragRegion({
  children,
  disabled = false,
  enableDoubleClickMaximize = true,
  noDragSelector,
  className,
  onMouseDown,
  ...rest
}: DragRegionProps) {
  const dragProps = useTitlebarDrag({
    disabled,
    enableDoubleClickMaximize,
    noDragSelector,
  });

  const mergedClassName = ['tauri-titlebar-drag-region', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      className={mergedClassName}
      data-tauri-drag-region={dragProps['data-tauri-drag-region']}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        if (!event.defaultPrevented) {
          dragProps.onMouseDown?.(event);
        }
      }}
    >
      {children}
    </div>
  );
}

export interface NoDragProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
}

export function NoDrag({ children, className, ...rest }: NoDragProps) {
  const mergedClassName = ['tauri-titlebar-no-drag', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      className={mergedClassName}
      data-no-drag="true"
      data-tauri-no-drag="true"
    >
      {children}
    </div>
  );
}
