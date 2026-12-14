import { describe, expect, it } from 'vitest';
import {
  closeWindow,
  getPlatformInfo,
  getWindowState,
  isTauriRuntime,
  minimizeWindow,
  normalizePlatformOS,
  startDragging,
  toggleMaximizeWindow,
} from './api';

describe('core API outside Tauri runtime', () => {
  it('reports isTauriRuntime() as false in Node test environment', () => {
    expect(isTauriRuntime()).toBe(false);
  });

  it('normalizes OS strings cleanly', () => {
    expect(normalizePlatformOS('macos')).toBe('macos');
    expect(normalizePlatformOS('darwin')).toBe('macos');
    expect(normalizePlatformOS('windows')).toBe('windows');
    expect(normalizePlatformOS('win32')).toBe('windows');
    expect(normalizePlatformOS('linux')).toBe('linux');
    expect(normalizePlatformOS('other')).toBe('unknown');
  });

  it('returns fallback platformInfo and windowState without throwing', async () => {
    const macInfo = await getPlatformInfo('macos');
    expect(macInfo.os).toBe('macos');
    expect(macInfo.usesNativeControls).toBe(true);
    expect(macInfo.trafficLightInset).not.toBeNull();

    const winInfo = await getPlatformInfo('windows');
    expect(winInfo.os).toBe('windows');
    expect(winInfo.usesNativeControls).toBe(false);
    expect(winInfo.supportsSnapLayout).toBe(true);

    const state = await getWindowState();
    expect(state.isMaximized).toBe(false);
    expect(state.isFullscreen).toBe(false);
    expect(typeof state.scaleFactor).toBe('number');
  });

  it('gracefully no-ops window action helpers outside Tauri', async () => {
    await expect(minimizeWindow()).resolves.toBeUndefined();
    await expect(toggleMaximizeWindow()).resolves.toBeUndefined();
    await expect(closeWindow()).resolves.toBeUndefined();
    await expect(startDragging()).resolves.toBeUndefined();
  });
});
