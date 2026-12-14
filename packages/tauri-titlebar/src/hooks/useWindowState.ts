import { useCallback, useEffect, useState } from 'react';
import {
  closeWindow,
  getFallbackPlatformInfo,
  getFallbackWindowState,
  getPlatformInfo,
  getWindowState,
  isTauriRuntime,
  minimizeWindow,
  normalizePlatformOS,
  subscribeWindowEvents,
  toggleMaximizeWindow,
} from '../core/api';
import type {
  PlatformInfo,
  PlatformOS,
  WindowStateSnapshot,
} from '../core/types';

export interface UseWindowStateOptions {
  platformOverride?: PlatformOS;
  /** Skip subscribing to Tauri window events when running in plain browser mode. */
  enabled?: boolean;
}

export interface UseWindowStateResult {
  platformInfo: PlatformInfo;
  os: PlatformOS;
  windowState: WindowStateSnapshot;
  isReady: boolean;
  isDesktop: boolean;
  refresh: () => Promise<void>;
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
}

export function useWindowState(
  options: UseWindowStateOptions = {},
): UseWindowStateResult {
  const { platformOverride, enabled = true } = options;
  const isDesktop = isTauriRuntime();

  const [platformInfo, setPlatformInfo] = useState<PlatformInfo>(() =>
    getFallbackPlatformInfo(platformOverride),
  );
  const [windowState, setWindowState] = useState<WindowStateSnapshot>(() =>
    getFallbackWindowState(),
  );
  const [isReady, setIsReady] = useState(false);

  const refresh = useCallback(async () => {
    const [info, snapshot] = await Promise.all([
      getPlatformInfo(platformOverride),
      getWindowState(),
    ]);
    setPlatformInfo(info);
    setWindowState(snapshot);
    setIsReady(true);
  }, [platformOverride]);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    let unlisten: (() => void) | undefined;

    Promise.all([getPlatformInfo(platformOverride), getWindowState()]).then(
      ([info, snapshot]) => {
        if (!active) return;
        setPlatformInfo(info);
        setWindowState(snapshot);
        setIsReady(true);
      },
    );

    subscribeWindowEvents({
      onStateChange: (snapshot) => {
        if (active) {
          setWindowState(snapshot);
        }
      },
    }).then((dispose) => {
      if (active) {
        unlisten = dispose;
      } else {
        dispose();
      }
    });

    return () => {
      active = false;
      unlisten?.();
    };
  }, [platformOverride, enabled]);

  const minimize = useCallback(async () => {
    await minimizeWindow();
  }, []);

  const toggleMaximize = useCallback(async () => {
    await toggleMaximizeWindow();
    const next = await getWindowState();
    setWindowState(next);
  }, []);

  const close = useCallback(async () => {
    await closeWindow();
  }, []);

  return {
    platformInfo,
    os: normalizePlatformOS(platformInfo.os),
    windowState,
    isReady,
    isDesktop,
    refresh,
    minimize,
    toggleMaximize,
    close,
  };
}
