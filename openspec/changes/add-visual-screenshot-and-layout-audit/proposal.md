## Why

目前不管是应用内 AI 还是外部通过 CLI/MCP 协作的 Agent，在生成和修改设计稿时都处于「盲写」状态：`reaui validate` 只校验静态语法与协议，`reaui audit` 只做静态 AST 启发式检查，而 `reaui preview`（虽然在 `preview.ts` 中已内联 `assets/` 图片与用户上传字体）尚未解析内置默认离线字体（`builtinFonts.ts`），且无法直接输出 PNG 截图或真实的浏览器渲染盒模型反馈。模型无法感知文字截断、元素超出画板、同级非预期遮挡、对比度不足等真实渲染问题。

REA UI 的核心架构优势是画布直接运行在真实浏览器 DOM 中：通过双通道渲染截图（Live Canvas 复用编辑器画布 + 离线自动探测本机浏览器 CDP）与真实 DOM 布局诊断，我们可以同时获得比纯 Skia 截图工具更精确的盒模型诊断能力，并在应用内实现「生成 → 布局自检 → 自动修复」闭环。

## What Changes

- **预览与截图字体一致性**：升级 `packages/reaui-cli/src/commands/preview.ts` 与渲染管道，在既有 `assets/` 图片及 `assets/fonts/` 内联基础上，按需解析并内联内置默认离线字体（`packages/design/src/builtinFonts.ts`），保证离线预览与编辑器画布字形度量一致。
- **双通道截图引擎（零 npm 包体膨胀）**：
  - **Live Canvas 快速通道**（依赖 `add-live-canvas-mcp` Bridge）：连接到运行中的编辑器时直接复用当前 Shadow DOM 画布生成指定画板或节点的 PNG（1x/2x）与实时 DOM 布局采集，零额外浏览器开销。
  - **离线无头 CDP 通道**：`@xtcel/reaui-cli` 不打包 Chromium 二进制或 Playwright 运行时，按优先级探测本机浏览器（`--browser` / `REAUI_CHROME_PATH` → Playwright Chromium 缓存 → 系统 Chrome/Chromium/Edge/Brave），使用 Node 22 原生 WebSocket 直连 CDP 渲染自包含页面并截图；找不到浏览器时返回结构化 `BROWSER_NOT_FOUND` 错误与指引。
- **真实 DOM 布局诊断（`dom-layout-audit`）**：基于真实 `getBoundingClientRect()` 与 `getComputedStyle()` 检测并报告五类渲染问题：`LAYOUT_TEXT_OVERFLOW`、`LAYOUT_OUT_OF_BOUNDS`、`LAYOUT_SIBLING_OVERLAP`、`LAYOUT_CONTRAST_LOW`、`LAYOUT_ZERO_SIZE`，返回定位坐标与 Tailwind `className` 修复建议。
- **CLI、MCP 与应用内 Agent 自检闭环**：
  - CLI 新增 `reaui screenshot`；MCP 新增 `reaui_screenshot`（返回 MCP `image` 块及可选诊断 JSON）。
  - 应用内 Agent（`packages/editor/src/agent/`）在生成通过 `validate` 并渲染上画布后自动执行一轮 DOM 布局诊断；命中 `error` 级问题时触发**最多 1 轮**自动修复（合并入本轮单步撤销，且可随时停止）。

## Capabilities

### New Capabilities

- `visual-screenshot`: 双通道视觉渲染截图能力（Live Canvas 复用 + 离线无头 CDP 探测与渲染），覆盖 CLI `reaui screenshot`、MCP `reaui_screenshot` 与内置离线字体一致性。
- `dom-layout-audit`: 基于真实浏览器渲染盒模型与计算样式的布局诊断引擎，以及应用内 Agent 生成后最多 1 轮的自动视觉/布局自检修复闭环。

### Modified Capabilities

- 无。`reaui preview` 的原有 HTML 导出入口与参数保持兼容，仅补齐内置离线字体解析。

## Impact

- 渲染与诊断核心：`packages/renderer-dom/src/`（新增浏览器侧无副作用 `layoutAudit.ts` 诊断脚本，供编辑器画布与离线 CDP 共用）。
- CLI 与 CDP 通道：`packages/reaui-cli/src/commands/preview.ts`、`packages/reaui-cli/src/commands/screenshot.ts`（新增）、`packages/reaui-cli/src/browser/cdp.ts`（新增）、`packages/reaui-cli/src/cli.ts`。
- MCP 服务：`packages/reaui-mcp/src/tools.ts`（注册 `reaui_screenshot`、`live-canvas` 桥接调用与离线回退）。
- 应用内 Agent：`packages/editor/src/agent/{generation,useAgentTask,DesignAgentPanel}.ts*`、`packages/editor/src/`（画布快照截图与诊断采集挂钩）。
- 测试与文档：`packages/renderer-dom/test/`、`packages/reaui-cli/test/`、`packages/reaui-mcp/test/`、`packages/editor/src/agent/` 测试及 `docs/{agent-protocol,local-agent,architecture}.md`。

## 范围说明

不做：把 Chromium 或 Playwright 浏览器二进制打包进 npm 发布包；跨 Figma / 历史版本像素级 Visual Regression Diff 工具；超过 1 轮的无上限自动循环修复（严格限制最多 1 轮以防死循环和 Token 浪费）；在页面设计源码中执行任何用户脚本（诊断脚本由宿主以只读方式注入）。
