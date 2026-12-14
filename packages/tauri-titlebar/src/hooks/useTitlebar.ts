import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { isTauriRuntime, setTrafficLightInset } from '../core/api';
import type {
  PlatformInfo,
  PlatformOS,
  TitlebarOptions,
  TrafficLightInset,
  WindowStateSnapshot,
} from '../core/types';
import { useSnapLayout } from './useSnapLayout';
import { useTitlebarDrag } from './useTitlebarDrag';
import type { DragRegionProps } from './useTitlebarDrag';
import { useWindowState } from './useWindowState';

export interface UseTitlebarOptions extends TitlebarOptions {
  /** Whether window control buttons (Windows) are rendered. Default: true. */
  showControls?: boolean;
  /** Disable dragging on the titlebar container. Default: false. */
  disableDrag?: boolean;
  /**
   * When true, titlebar dragging, macOS spacer, and Windows window controls are
   * only activated inside a Tauri desktop WebView (or when `platformOverride` is set).
   * Useful for dual web+desktop apps like ReaUI so browser views remain unchanged.
   */
  desktopOnly?: boolean;
}

export interface UseTitlebarResult {
  os: PlatformOS;
  isDesktop: boolean;
  isActive: boolean;
  isMacOS: boolean;
  isWindows: boolean;
  isLinux: boolean;
  platformInfo: PlatformInfo;
  windowState: WindowStateSnapshot;
  isReady: boolean;
  /** True when left-side spacer should be reserved for macOS traffic lights. */
  showTrafficLightSpacer: boolean;
  /** Recommended left spacer width in CSS px for macOS traffic lights. */
  trafficLightSpacerWidth: number;
  /** True when custom Windows Fluent window controls should be rendered on the right. */
  showWindowsControls: boolean;
  /** Props to spread onto the draggable titlebar root element. */
  dragProps: DragRegionProps;
  /** Ref to attach to the Windows Maximize/Restore button to enable Win11 Snap Layouts. */
  maximizeButtonRef: RefObject<HTMLButtonElement | null>;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  refresh: () => Promise<void>;
}

const DEFAULT_INSET: TrafficLightInset = { x: 14, y: 12 };

export function useTitlebar(
  options: UseTitlebarOptions = {},
): UseTitlebarResult {
  const {
    platformOverride,
    trafficLightInset,
    enableDoubleClickMaximize = true,
    noDragSelector,
    showControls = true,
    disableDrag = false,
    desktopOnly = false,
  } = options;

  const runtimeDesktop = isTauriRuntime();
  const isActive = !desktopOnly || Boolean(platformOverride) || runtimeDesktop;

  const {
    platformInfo,
    os,
    windowState,
    isReady,
    isDesktop,
    refresh,
    minimize,
    toggleMaximize,
    close,
  } = useWindowState({ platformOverride, enabled: isActive });

  const isMacOS = os === 'macos';
  const isWindows = os === 'windows';
  const isLinux = os === 'linux';

  const maximizeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (
      !isActive ||
      !trafficLightInset ||
      !isMacOS ||
      !runtimeDesktop ||
      platformOverride
    ) {
      return;
    }
    void setTrafficLightInset(trafficLightInset);
  }, [
    isActive,
    trafficLightInset?.x,
    trafficLightInset?.y,
    isMacOS,
    runtimeDesktop,
    platformOverride,
  ]);

  useSnapLayout(maximizeButtonRef, {
    enabled:
      isActive &&
      showControls &&
      isWindows &&
      platformInfo.supportsSnapLayout &&
      !platformOverride,
  });

  const dragProps = useTitlebarDrag({
    disabled: disableDrag || !isActive,
    enableDoubleClickMaximize,
    noDragSelector,
    onToggleMaximize: toggleMaximize,
  });

  const effectiveInset = trafficLightInset ??
    (platformInfo.trafficLightInset
      ? {
          x: platformInfo.trafficLightInset.x,
          y: platformInfo.trafficLightInset.y,
        }
      : DEFAULT_INSET);

  const metricsWidth = platformInfo.trafficLightInset?.width ?? 68;
  const showTrafficLightSpacer = isActive && isMacOS && !windowState.isFullscreen;
  const trafficLightSpacerWidth = showTrafficLightSpacer
    ? Math.max(0, effectiveInset.x + metricsWidth)
    : 0;

  const showWindowsControls = isActive && showControls && !isMacOS;

  return {
    os,
    isDesktop,
    isActive,
    isMacOS,
    isWindows,
    isLinux,
    platformInfo,
    windowState,
    isReady,
    showTrafficLightSpacer,
    trafficLightSpacerWidth,
    showWindowsControls,
    dragProps,
    maximizeButtonRef,
    minimize,
    toggleMaximize,
    close,
    refresh,
  };
}
