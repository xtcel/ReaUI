export type PlatformOS = 'macos' | 'windows' | 'linux' | 'unknown';

export interface TrafficLightInset {
  x: number;
  y: number;
}

export interface TrafficLightMetrics {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LogicalRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlatformInfo {
  os: PlatformOS | string;
  trafficLightInset: TrafficLightMetrics | null;
  supportsSnapLayout: boolean;
  usesNativeControls: boolean;
}

export interface WindowStateSnapshot {
  isMaximized: boolean;
  isFullscreen: boolean;
  isFocused: boolean;
  isMinimized: boolean;
  isDecorated: boolean;
  scaleFactor: number;
}

export interface TitlebarApplyOptions {
  macosTrafficLightInset?: TrafficLightInset;
  macosTitlebarHeight?: number;
  windowsSnapLayout?: boolean;
  windowsRoundedCorners?: boolean;
  windowsShadow?: boolean;
  windowsResizeBorder?: number;
}

export interface WindowControlsLabels {
  minimize?: string;
  maximize?: string;
  restore?: string;
  close?: string;
}

export interface TitlebarOptions {
  /** Override detected platform for preview/Storybook/testing. */
  platformOverride?: PlatformOS;
  /** Override macOS traffic light inset when running in Tauri on macOS. */
  trafficLightInset?: TrafficLightInset;
  /** Enable double-clicking empty titlebar areas to toggle maximize. Default: true. */
  enableDoubleClickMaximize?: boolean;
  /** CSS selector for interactive elements excluded from window dragging. */
  noDragSelector?: string;
}
