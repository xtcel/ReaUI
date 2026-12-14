import type { CSSProperties, ReactNode } from 'react';
import type {
  PlatformOS,
  TrafficLightInset,
  WindowControlsLabels,
} from '../core/types';
import { useTitlebar } from '../hooks/useTitlebar';
import { WindowControls } from './WindowControls';

export interface TitlebarProps {
  /** Optional title text shown in center slot if `center` and `children` are omitted. */
  title?: ReactNode;
  /** Left slot rendered after the macOS traffic-light spacer. */
  left?: ReactNode;
  /** Center slot (typically title, search bar, or primary nav tabs). */
  center?: ReactNode;
  /** Right slot rendered before the Windows window control buttons. */
  right?: ReactNode;
  /** Freeform children replacing the standard left/center/right slots. */
  children?: ReactNode;
  /** Height of the titlebar in px or CSS length. Default: 38. */
  height?: number | string;
  /** Whether to show Windows window controls on Windows/Linux. Default: true. */
  showControls?: boolean;
  /** Custom macOS traffic light inset (x, y). */
  trafficLightInset?: TrafficLightInset;
  /** Override platform detection for previews or tests. */
  platformOverride?: PlatformOS;
  /** Override fullscreen state (useful for tests/previews). */
  fullscreenOverride?: boolean;
  /** Only activate desktop drag/controls inside Tauri (unless `platformOverride` is set). */
  desktopOnly?: boolean;
  /** Enable double-clicking empty titlebar areas to toggle maximize. Default: true. */
  enableDoubleClickMaximize?: boolean;
  /** CSS selector for interactive elements excluded from window dragging. */
  noDragSelector?: string;
  /** Localized accessible labels for Windows window control buttons. */
  controlsLabels?: WindowControlsLabels;
  className?: string;
  style?: CSSProperties;
}

export function Titlebar({
  title,
  left,
  center,
  right,
  children,
  height = 38,
  showControls = true,
  trafficLightInset,
  platformOverride,
  fullscreenOverride,
  desktopOnly = false,
  enableDoubleClickMaximize = true,
  noDragSelector,
  controlsLabels,
  className,
  style,
}: TitlebarProps) {
  const {
    os,
    isActive,
    isMacOS,
    windowState,
    showTrafficLightSpacer,
    trafficLightSpacerWidth,
    showWindowsControls,
    dragProps,
    maximizeButtonRef,
    minimize,
    toggleMaximize,
    close,
  } = useTitlebar({
    platformOverride,
    trafficLightInset,
    enableDoubleClickMaximize,
    noDragSelector,
    showControls,
    desktopOnly,
  });

  const isFullscreen = fullscreenOverride ?? windowState.isFullscreen;
  const effectiveSpacerWidth =
    isActive && isMacOS && !isFullscreen ? trafficLightSpacerWidth : 0;

  const resolvedHeight =
    typeof height === 'number' ? `${height}px` : height;

  const mergedStyle = {
    ...style,
    '--tauri-titlebar-height': resolvedHeight,
  } as CSSProperties;

  const rootClassName = ['tauri-titlebar', className].filter(Boolean).join(' ');

  return (
    <header
      className={rootClassName}
      style={mergedStyle}
      data-platform={os}
      data-maximized={windowState.isMaximized ? 'true' : 'false'}
      data-fullscreen={isFullscreen ? 'true' : 'false'}
      data-focused={windowState.isFocused ? 'true' : 'false'}
      data-tauri-drag-region={dragProps['data-tauri-drag-region']}
      onMouseDown={dragProps.onMouseDown}
    >
      {isActive && isMacOS && (showTrafficLightSpacer || fullscreenOverride === false) ? (
        <div
          className="tauri-titlebar-traffic-spacer"
          style={{ width: `${effectiveSpacerWidth}px` }}
          aria-hidden="true"
        />
      ) : isActive && isMacOS ? (
        <div
          className="tauri-titlebar-traffic-spacer"
          style={{ width: '0px' }}
          aria-hidden="true"
        />
      ) : null}

      {children ? (
        <div
          className="tauri-titlebar-content"
          data-tauri-drag-region={isActive ? 'true' : undefined}
        >
          {children}
        </div>
      ) : (
        <>
          <div
            className="tauri-titlebar-left"
            data-tauri-drag-region={isActive ? 'true' : undefined}
          >
            {left}
          </div>

          <div
            className="tauri-titlebar-center"
            data-tauri-drag-region={isActive ? 'true' : undefined}
          >
            {center ??
              (title !== undefined ? (
                <span className="tauri-titlebar-title">{title}</span>
              ) : null)}
          </div>

          <div
            className="tauri-titlebar-right"
            data-tauri-drag-region={isActive ? 'true' : undefined}
          >
            {right}
          </div>
        </>
      )}

      {showWindowsControls && (
        <WindowControls
          isMaximized={windowState.isMaximized}
          onMinimize={minimize}
          onToggleMaximize={toggleMaximize}
          onClose={close}
          maximizeButtonRef={maximizeButtonRef}
          labels={controlsLabels}
        />
      )}
    </header>
  );
}
