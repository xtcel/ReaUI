---
title: 桌面端与自托管部署
description: 获取 macOS Apple Silicon / Windows 桌面端、配置本机 Codex CLI 生成，以及部署静态 Web 版。
section: 工程架构
order: 8
locale: zh
slugKey: desktop-and-self-hosting
---

## Tauri 2 桌面应用

桌面端入口位于仓库 `src-tauri/`，前端复用编辑器源码与 Rust/WASM 几何内核：

- **macOS (Apple Silicon)：** 支持 macOS 12+ (`aarch64-apple-darwin`)，通过 GitHub Release 工作流打包为 `.app` 与 `.dmg`，支持 Developer ID 签名与公证。
- **Windows (x64)：** 提供 NSIS `.exe` 与 `.msi` 安装包（`x86_64-pc-windows-msvc`）。

### 本机 AI 生成配置

在桌面版或本地 `pnpm dev` 中打开 **设置 → 模型与提供商**：
- **本机 Codex CLI：** 直接复用本机已登录的 Codex 环境与模型配置；关联本地工程代码时仅作只读参考，不改动原业务代码。
- **API 提供商：** 可配置自有 API Key 进行生成与迭代。

## 自托管 Web 编辑器

`apps/web` 编译输出纯静态文件，可部署在 GitHub Pages、Vercel、Netlify 或 Cloudflare Pages：

| 配置项 | 值 |
| --- | --- |
| 构建命令 | `pnpm build` |
| 输出目录 | `apps/web/dist` |
| Node 版本 | `22.18+` |
| Rust 目标 | `wasm32-unknown-unknown` |

若部署到子路径（例如 `/app/`），传入环境变量 `REA_BASE=/app/`：

```bash
rustup target add wasm32-unknown-unknown
REA_BASE=/app/ pnpm build
```

Web 编辑器主包约 **1.27 MB**（gzip 约 367 KB），WASM 几何模块仅 **80 KB**（gzip 约 34 KB）。
