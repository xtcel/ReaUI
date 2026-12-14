# `@xtcel/tauri-titlebar`

跨平台 **Tauri v2** 自定义拖拽标题栏 / 导航栏前端库（React 组件 + Headless Hooks + 框架无关 Core），配合 Rust 插件 [`tauri-plugin-titlebar`](../../crates/tauri-plugin-titlebar/README.md) 使用，兼容 **macOS** 与 **Windows**。

## 快速使用

### 1. 开箱即用 `<Titlebar />`

```tsx
import '@xtcel/tauri-titlebar/styles.css';
import { Titlebar } from '@xtcel/tauri-titlebar';

export function AppHeader() {
  return (
    <Titlebar
      height={44}
      trafficLightInset={{ x: 14, y: 15 }}
      left={<button type="button">返回</button>}
      center={<input placeholder="搜索…" />}
      right={<button type="button">设置</button>}
      controlsLabels={{
        minimize: '最小化',
        maximize: '最大化',
        restore: '向下还原',
        close: '关闭',
      }}
    />
  );
}
```

### 2. Headless Hook 自定义布局

```tsx
import { useTitlebar, WindowControls } from '@xtcel/tauri-titlebar';

export function CustomToolbar() {
  const {
    showTrafficLightSpacer,
    trafficLightSpacerWidth,
    showWindowsControls,
    windowState,
    dragProps,
    maximizeButtonRef,
    minimize,
    toggleMaximize,
    close,
  } = useTitlebar({ desktopOnly: true });

  return (
    <header
      {...dragProps}
      style={{ paddingLeft: showTrafficLightSpacer ? trafficLightSpacerWidth : 8 }}
    >
      <button type="button">新建</button>
      <div style={{ flex: 1 }} />
      {showWindowsControls && (
        <WindowControls
          isMaximized={windowState.isMaximized}
          maximizeButtonRef={maximizeButtonRef}
          onMinimize={minimize}
          onToggleMaximize={toggleMaximize}
          onClose={close}
        />
      )}
    </header>
  );
}
```

### 3. 仅使用框架无关 Core

```ts
import {
  createDragMouseDownHandler,
  getPlatformInfo,
  setSnapLayoutRect,
  startDragging,
  toggleMaximizeWindow,
} from '@xtcel/tauri-titlebar/core';
```

### 4. CSS 主题变量

```css
:root {
  --tauri-titlebar-height: 40px;
  --tauri-titlebar-bg: #ffffff;
  --tauri-titlebar-bg-unfocused: #f5f5f5;
  --tauri-titlebar-fg: #111827;
  --tauri-titlebar-border: rgba(0, 0, 0, 0.08);
  --tauri-titlebar-control-hover-bg: rgba(0, 0, 0, 0.06);
  --tauri-titlebar-close-hover-bg: #c42b1c;
}
```
