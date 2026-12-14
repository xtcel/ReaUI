import type { CSSProperties, RefObject } from 'react';
import type { WindowControlsLabels } from '../core/types';

export interface WindowControlsProps {
  isMaximized?: boolean;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  maximizeButtonRef?: RefObject<HTMLButtonElement | null>;
  labels?: WindowControlsLabels;
  className?: string;
  style?: CSSProperties;
}

const DEFAULT_LABELS: Required<WindowControlsLabels> = {
  minimize: 'Minimize',
  maximize: 'Maximize',
  restore: 'Restore',
  close: 'Close',
};

export function WindowControls({
  isMaximized = false,
  onMinimize,
  onToggleMaximize,
  onClose,
  maximizeButtonRef,
  labels,
  className,
  style,
}: WindowControlsProps) {
  const mergedLabels = { ...DEFAULT_LABELS, ...labels };
  const rootClassName = ['tauri-titlebar-controls', className]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={rootClassName}
      style={style}
      data-no-drag="true"
      data-tauri-no-drag="true"
    >
      <button
        type="button"
        className="tauri-titlebar-control-btn tauri-titlebar-control-btn--minimize"
        aria-label={mergedLabels.minimize}
        title={mergedLabels.minimize}
        onClick={onMinimize}
        data-no-drag="true"
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden="true"
        >
          <path d="M1 5h8" stroke="currentColor" strokeWidth="1" />
        </svg>
      </button>

      <button
        ref={maximizeButtonRef}
        type="button"
        className="tauri-titlebar-control-btn tauri-titlebar-control-btn--maximize"
        aria-label={isMaximized ? mergedLabels.restore : mergedLabels.maximize}
        title={isMaximized ? mergedLabels.restore : mergedLabels.maximize}
        onClick={onToggleMaximize}
        data-no-drag="true"
      >
        {isMaximized ? (
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 1.5h5.5v5.5M1.5 3h5.5v5.5H1.5V3Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        ) : (
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="1.5"
              y="1.5"
              width="7"
              height="7"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        )}
      </button>

      <button
        type="button"
        className="tauri-titlebar-control-btn tauri-titlebar-control-btn--close"
        aria-label={mergedLabels.close}
        title={mergedLabels.close}
        onClick={onClose}
        data-no-drag="true"
      >
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M1.5 1.5 8.5 8.5M8.5 1.5 1.5 8.5"
            stroke="currentColor"
            strokeWidth="1.1"
          />
        </svg>
      </button>
    </div>
  );
}
