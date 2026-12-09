## 1. 真实 DOM 布局诊断核心（`@rea/renderer-dom`）

- [x] 1.1 在 `packages/renderer-dom/src/layoutAudit.ts` 实现只读无副作用的 DOM 布局诊断函数，覆盖 `LAYOUT_TEXT_OVERFLOW`（排除 `truncate`/`line-clamp-*`）、`LAYOUT_OUT_OF_BOUNDS`、`LAYOUT_SIBLING_OVERLAP`、`LAYOUT_CONTRAST_LOW`（WCAG AA 纯色对比度）与 `LAYOUT_ZERO_SIZE`
- [x] 1.2 为每类诊断补充可执行 Tailwind `className` 修复建议（`hint`）与结构化坐标输出
- [x] 1.3 补充 `packages/renderer-dom/test/layoutAudit.test.ts`（或浏览器验证用例），覆盖溢出截断、`truncate` 免误报、越界、重叠、低对比度与 0 尺寸场景

## 2. 离线字体一致性与原生 CDP 截图通道（`@xtcel/reaui-cli`）

- [x] 2.1 更新 `packages/reaui-cli/src/commands/preview.ts` 与预览构建器，在既有 `assets/` 图片和用户字体内联之外，按需解析内置默认离线字体（`builtinFonts.ts`）生成 `@font-face`
- [x] 2.2 在 `packages/reaui-cli/src/browser/cdp.ts` 实现零包体浏览器探测器（`--browser` / `REAUI_CHROME_PATH` → Playwright Chromium 缓存 → 系统 Chrome/Chromium/Edge/Brave）及 Node 22 原生 WebSocket CDP 截图/脚本执行客户端，缺失浏览器时抛出 `BROWSER_NOT_FOUND`
- [x] 2.3 新增 `packages/reaui-cli/src/commands/screenshot.ts` 并在 `cli.ts` 注册 `reaui screenshot`（支持 `--page`、`--artboard`、`--node`、`--scale`、`--out`、`--diagnose`、`--json`、`--browser`）
- [x] 2.4 补充 `packages/reaui-cli/test/screenshot.test.ts`：覆盖浏览器探测优先级、`BROWSER_NOT_FOUND` 结构化错误、内置字体注入以及端到端 CDP 截图与 `--diagnose` 验证（无可用浏览器时跳过真机渲染断言并保留探测单测）

## 3. Live Canvas 复用与 MCP 接入

- [x] 3.1 在编辑器 Live Canvas Bridge 执行器（`packages/editor/src/`）新增画板/节点 PNG 截图导出（1x/2x）与真实 DOM `layoutAudit()` 采集接口
- [x] 3.2 在 `packages/reaui-mcp/src/tools.ts` 注册 `reaui_screenshot`：优先经 Live Bridge 出图并返回 MCP `image` 块与诊断 JSON，未连接编辑器且传入 `path` 时自动回退离线 CDP 通道
- [x] 3.3 补充 `packages/reaui-mcp/test/screenshot.test.ts`：覆盖 Live Canvas 截图响应、离线回退、诊断开关与错误码透传

## 4. 应用内 Agent 布局自检与单轮自动修复闭环

- [x] 4.1 在 `packages/editor/src/agent/useAgentTask.ts` 与 `generation.ts` 中接入生成后自检钩子：静态校验通过并同步上画布后运行 `layoutAudit()`
- [x] 4.2 实现最多 1 轮自动修复流程：命中 `error` 级诊断时附加报告（支持视觉的模型可选附带画板 PNG）请求修复，结果合并入本轮单步撤销记录，且可被用户「停止」随时中断；达到 1 轮上限后停止并如实展示剩余诊断
- [x] 4.3 补充 `packages/editor/src/agent/` 单元测试：验证无错误跳过、命中溢出自动修复 1 轮、单步撤销合并与 1 轮封顶防循环

## 5. 文档与整体验证

- [x] 5.1 更新 `docs/agent-protocol.md`、`docs/local-agent.md` 与 `docs/architecture.md`，记录双通道截图、`BROWSER_NOT_FOUND`、5 类 DOM 布局诊断码及单轮自检修复行为
- [x] 5.2 运行 `pnpm typecheck`、`pnpm test`、`pnpm build` 与 `openspec validate add-visual-screenshot-and-layout-audit --strict` 确认全部通过
