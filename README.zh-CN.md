# REA UI

[![REA UI 宣传图。通过 AI 生成设计，在画布上编辑图层，同一份设计以 React TSX 保存。](docs/assets/readme-banner.jpg)](https://reaui.xtcel.com/#demo)

REA UI 是一款支持自托管的开源 UI 设计编辑器，面向人和 AI Agent 的协作工作流。让 AI 生成初稿，在画布上逐层细调，再把同一份设计交给 Agent 继续迭代。**React TSX 与 Tailwind CSS 就是可编辑的设计源。**

[在线体验](https://reaui.xtcel.com/#demo) · [构建 macOS 版](docs/desktop.md#开发与打包) · [接入 Agent](docs/agents/README.md) · [English](README.md)

[![Apache 2.0 许可证](https://img.shields.io/badge/license-Apache--2.0-356AF0)](LICENSE)
[![CLI npm 版本](https://img.shields.io/npm/v/@xtcel/reaui-cli?label=CLI)](https://www.npmjs.com/package/@xtcel/reaui-cli)
[![MCP npm 版本](https://img.shields.io/npm/v/@xtcel/reaui-mcp?label=MCP)](https://www.npmjs.com/package/@xtcel/reaui-mcp)

## 从 AI 初稿到可编辑设计

1. **生成初稿。** 在 REA UI 内描述需求，或让外部 Agent 通过 CLI、MCP 创建设计。可以附带设计系统、项目代码或已有的 `.reaui` 文件作为参考。
2. **在画布上细调。** 直接改文案、布局和样式，按页面结构命名与编组图层，复用带变体的组件，或编辑单个 SVG 路径。
3. **用同一份设计继续迭代。** 画布修改会回写 TSX。你可以导出页面源码、分享可继续编辑的 `.reaui` 文件，或让 Agent 修改画布上的指定区域。

## 快速开始

### 在浏览器里体验

打开[在线 Demo](https://reaui.xtcel.com/#demo)，在内置示例中选中任意图层进行修改。编辑结果保存在浏览器中，也可以通过主菜单下载 `.reaui` 或导出当前页面的 TSX。部署方式见 [Web Demo 说明](docs/web-demo.md)。

### 使用 CLI 创建可编辑文件

准备 **Node.js 22.18+**，用 `npx` 即可运行 CLI：

```bash
npx @xtcel/reaui-cli init ./demo --name "我的应用" --page main --page-name 首页
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

将 `demo.reaui` 导入编辑器继续修改，或分享 `preview.html` 供他人离线查看。宣传图里的示例来自 [`ReaUI_App.reaui`](ReaUI_App.reaui)。读取结构、解包和对比设计的命令见 [CLI 使用说明](packages/reaui-cli/README.zh-CN.md)。

### 从源码运行

需要 **Node.js 22.18+**、**pnpm 12.4.1** 和通过 `rustup` 安装的稳定版 Rust 工具链。

```bash
git clone https://github.com/xtcel/ReaUI.git
cd ReaUI
rustup target add wasm32-unknown-unknown
pnpm install --frozen-lockfile
pnpm dev
```

打开 [localhost:5173](http://127.0.0.1:5173)。`pnpm build` 构建 Web 产物，`pnpm test` 和 `pnpm test:rust` 分别运行 TypeScript 和 Rust 测试。Tauri 桌面版面向 **Apple Silicon Mac，支持 macOS 12+**。详见[桌面版开发与打包](docs/desktop.md)。

## AI 与 Agent 接入

| 入口 | 用法 |
| --- | --- |
| 应用内 AI | 在桌面版或本地开发版打开「设置 → 模型与提供商」，配置 Codex CLI 或 API 提供商。见[配置和生成流程](docs/local-agent.md)及[提供商设置](docs/settings.md)。 |
| CLI | 通过 `npx @xtcel/reaui-cli` 创建、校验、打包和预览设计稿。Agent 按[设计协议](docs/agent-protocol.md)生成静态 TSX。 |
| MCP | 按[接入示例](docs/agents/README.md)配置 Claude Code、Cursor、Codex CLI 或 WorkBuddy。[MCP 服务](packages/reaui-mcp/README.md)支持 stdio 与 Streamable HTTP。 |

## 设计源与文档

`.reaui` 是一个 ZIP 容器，以 `rea.json` 和 `pages/*.page.tsx` 为核心，可携带资源、复用组件、设计系统快照和 Agent 会话。编辑器与 CLI 使用同一套规则校验静态 TSX 子集，通过静态解析读取与修改页面。

| 文档 | 内容 |
| --- | --- |
| [编辑器操作指南](docs/editor-guide.md#编辑操作) | 图层、快捷键、布局、矢量和导出 |
| [文件格式](docs/file-format.md) · [Agent 设计协议](docs/agent-protocol.md) | 文档结构、设计原语与校验 |
| [可编辑设计示例](docs/design-editability.md) · [矢量与组件](docs/vector-components.md) | 命名分组、组件复用和可编辑路径 |
| [架构说明](docs/architecture.md) · [设计系统](DESIGN.md) | React / Vite 前端、Rust/WASM 几何内核与项目约定 |

## 路线图

后续计划完善桌面签名、公证与 Homebrew 分发，扩展 Agent 和设计系统集成，并逐步加入文档同步、版本历史和评论。

## 参与贡献

欢迎提交 [Issue](https://github.com/xtcel/ReaUI/issues) 或 PR。请保持文档源码可静态解析，并以 TSX 作为唯一的可编辑设计源。重大架构变更请先开 Issue 讨论。云端协作、插件系统和企业权限属于后续阶段。

## 许可证

[Apache License 2.0](LICENSE)。
