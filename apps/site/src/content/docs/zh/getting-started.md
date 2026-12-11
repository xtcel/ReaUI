---
title: 快速开始
description: 在浏览器里立即体验在线 Demo，用 CLI 创建可编辑的 .reaui 设计稿，或从源码启动本地开发环境。
section: 快速上手
order: 1
locale: zh
slugKey: getting-started
---

## 在浏览器中体验在线编辑器

打开 [在线 Demo](/app/#demo)，即可在预置的 249 图层 `ReaUI_App.reaui` 示例工程中点选和修改任意图层。

- 所有修改都会自动保存在浏览器 **IndexedDB** 中，刷新页面不会丢失。
- 可通过编辑器主菜单下载整份 `.reaui` 归档，或复制/导出当前页面的 React TSX 代码。
- 清除站点浏览器数据即可重置回初始内置示例。

> **关于静态在线 Demo 的 AI 生成说明：** 静态网页托管环境不包含本机 Agent 桥接接口（`/__rea/agent`）。若需使用内置 AI 生成，请下载桌面版、在本地运行 `pnpm dev`，或在设置页配置自有 API Key 提供商。

## 使用 CLI 创建可编辑设计稿

只需准备 **Node.js 22.18+**，通过 `npx` 即可运行 `@xtcel/reaui-cli`（无需浏览器或 Rust 工具链）：

```bash
npx @xtcel/reaui-cli init ./demo --name "我的应用" --page main --page-name 首页
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

你可以把 `demo.reaui` 导入编辑器继续微调，或将零外部依赖的 `preview.html` 发给团队成员离线评审。

## 从源码启动开发环境

准备 **Node.js 22.18+**、**pnpm 12.4.1** 和通过 `rustup` 安装的稳定版 Rust 工具链：

```bash
git clone https://github.com/xtcel/ReaUI.git
cd ReaUI
rustup target add wasm32-unknown-unknown
pnpm install --frozen-lockfile
pnpm dev
```

打开 `http://127.0.0.1:5173`。常用脚本：`pnpm build` 构建 Web 产物，`pnpm test` 运行 TypeScript 测试，`pnpm test:rust` 运行 Rust 测试。
