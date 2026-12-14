# `tauri-plugin-titlebar`

跨平台 **Tauri v2** 自定义拖拽标题栏 / 导航栏插件，兼容 **macOS** 与 **Windows**。配合前端包 `@xtcel/tauri-titlebar`（`packages/tauri-titlebar`）可直接在任意 Tauri v2 项目中复用。

## 核心能力

- **macOS**：原生 Overlay 模式（`FullSizeContentView` + 透明标题栏 + 隐藏原生标题文本），保留原生红绿灯并支持自定义边距 `(x, y)`，在窗口缩放、DPI 切换与焦点变化时自动维持位置，全屏时自动让位系统管理。
- **Windows**：通过 Win32 子类（`SetWindowSubclass`）与 DWM API 恢复无边框自定义标题栏的原生特性：DWM 阴影、Windows 11 圆角、边缘拉伸缩放、Aero 贴边分屏（Work Area 最大化修正）以及 Windows 11 Snap Layouts。

## 在其他项目中使用

### 1. 添加 Rust 依赖 (`src-tauri/Cargo.toml`)

```toml
[dependencies]
tauri-plugin-titlebar = { path = "../crates/tauri-plugin-titlebar" }
```

### 2. 注册插件 (`src-tauri/src/lib.rs`)

```rust
tauri::Builder::default()
    .plugin(
        tauri_plugin_titlebar::Builder::new()
            .macos_traffic_light_inset(14.0, 15.0)
            .macos_titlebar_height(44.0)
            .windows_snap_layout(true)
            .windows_rounded_corners(true)
            .windows_shadow(true)
            .build(),
    )
```

### 3. 开启权限 (`src-tauri/capabilities/main.json` 或 `default.json`)

```json
{
  "permissions": [
    "core:default",
    "titlebar:default"
  ]
}
```

### 4. `tauri.conf.json` 建议配置

macOS 建议保留 `decorations: true` 与 `"titleBarStyle": "Overlay"` / `"hiddenTitle": true`；Windows 上插件会在 `on_window_ready` 时通过 `WM_NCCALCSIZE` 自动移除原生标题栏并保留圆角、阴影与贴边分屏。
