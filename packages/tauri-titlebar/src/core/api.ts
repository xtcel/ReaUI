import type {
  LogicalRect,
  PlatformInfo,
  PlatformOS,
  TitlebarApplyOptions,
  TrafficLightInset,
  WindowStateSnapshot,
} from './types';

const PLUGIN_PREFIX = 'plugin:titlebar|';

export function isTauriRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)
  );
}

export function detectBrowserPlatform(): PlatformOS {
  if (typeof navigator === 'undefined') {
    return 'unknown';
  }
  const ua = (
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  ).toLowerCase();

  if (ua.includes('mac')) return 'macos';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return 'unknown';
}

export function normalizePlatformOS(os: string | undefined | null): PlatformOS {
  const value = (os || '').toLowerCase();
  if (value === 'macos' || value === 'darwin') return 'macos';
  if (value === 'windows' || value === 'win32') return 'windows';
  if (value === 'linux') return 'linux';
  return 'unknown';
}

async function invokePlugin<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(`${PLUGIN_PREFIX}${command}`, args);
}

export function getFallbackPlatformInfo(
  platformOverride?: PlatformOS,
): PlatformInfo {
  const os = platformOverride ?? detectBrowserPlatform();
  return {
    os,
    trafficLightInset:
      os === 'macos' ? { x: 14, y: 12, width: 68, height: 14 } : null,
    supportsSnapLayout: os === 'windows',
    usesNativeControls: os === 'macos',
  };
}

export function getFallbackWindowState(): WindowStateSnapshot {
  const isFocused =
    typeof document !== 'undefined' && typeof document.hasFocus === 'function'
      ? document.hasFocus()
      : true;
  return {
    isMaximized: false,
    isFullscreen: false,
    isFocused,
    isMinimized: false,
    isDecorated: false,
    scaleFactor: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
  };
}

export async function getPlatformInfo(
  platformOverride?: PlatformOS,
): Promise<PlatformInfo> {
  if (platformOverride) {
    return getFallbackPlatformInfo(platformOverride);
  }
  if (!isTauriRuntime()) {
    return getFallbackPlatformInfo();
  }
  try {
    return await invokePlugin<PlatformInfo>('get_platform_info');
  } catch {
    return getFallbackPlatformInfo();
  }
}

export async function getWindowState(): Promise<WindowStateSnapshot> {
  if (!isTauriRuntime()) {
    return getFallbackWindowState();
  }
  try {
    return await invokePlugin<WindowStateSnapshot>('get_window_state');
  } catch {
    return getFallbackWindowState();
  }
}

export async function applyTitlebar(
  options?: TitlebarApplyOptions,
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invokePlugin<void>('apply_titlebar', { options: options ?? null });
}

export async function setTrafficLightInset(
  inset: TrafficLightInset,
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invokePlugin<void>('set_traffic_light_inset', {
    x: inset.x,
    y: inset.y,
  });
}

export async function setSnapLayoutRect(
  rect: LogicalRect | null,
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invokePlugin<void>('set_snap_layout_rect', { rect });
}

export async function minimizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invokePlugin<void>('window_minimize');
  } catch {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().minimize();
  }
}

export async function toggleMaximizeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invokePlugin<void>('window_toggle_maximize');
  } catch {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().toggleMaximize();
  }
}

export async function closeWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invokePlugin<void>('window_close');
  } catch {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().close();
  }
}

export async function startDragging(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invokePlugin<void>('window_start_dragging');
  } catch {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().startDragging();
  }
}

export interface WindowEventCallbacks {
  onStateChange: (snapshot: WindowStateSnapshot) => void;
}

export async function subscribeWindowEvents(
  callbacks: WindowEventCallbacks,
): Promise<() => void> {
  const unlisteners: Array<() => void> = [];
  let disposed = false;

  const refresh = async () => {
    if (disposed) return;
    const next = await getWindowState();
    if (!disposed) {
      callbacks.onStateChange(next);
    }
  };

  if (isTauriRuntime()) {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const current = getCurrentWindow();
      const unlistenResize = await current.onResized(() => {
        void refresh();
      });
      const unlistenFocus = await current.onFocusChanged(() => {
        void refresh();
      });
      if (disposed) {
        unlistenResize();
        unlistenFocus();
        return () => {};
      }
      unlisteners.push(unlistenResize, unlistenFocus);
    } catch {
      // Fallback to DOM events below
    }
  }

  if (typeof window !== 'undefined') {
    const onResize = () => {
      void refresh();
    };
    const onFocus = () => {
      void refresh();
    };
    const onBlur = () => {
      void refresh();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('focus', onFocus);
    window.addEventListener('blur', onBlur);
    unlisteners.push(() => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('blur', onBlur);
    });
  }

  return () => {
    disposed = true;
    for (const unlisten of unlisteners) {
      try {
        unlisten();
      } catch {
        // Ignore cleanup errors
      }
    }
  };
}
