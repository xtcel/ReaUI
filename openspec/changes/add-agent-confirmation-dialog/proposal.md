## Why

当前 REA UI 的设计 Agent 对话（`DesignAgentPanel` + `useAgentTask` + `crates/local-agent`）只支持「单次提示 → 轮询状态 → 返回 `summary` 或失败」的单向闭环：

1. **没有结构化的确认协议**：`workspaceSchema` 只有 `summary`，`apiFilesSchema` 只有 `summary` 和 `files`。当 Agent 遇到需要用户确认的场景（例如：引用节点缺失、需要修改画布引用范围之外的区域、存在多种可行设计方案、或需要高风险大范围替换）时，提示词只能要求它「在 `summary` 里停下询问」，导致本轮直接结束为 `completed`。
2. **没有类似 Codex / Claude Code 的确认弹窗与回传机制**：用户无法在弹窗中直接查看原因、选择方案或填写补充说明，也无法一键将确认结果提交回 Agent 继续执行，只能手动重新输入下一轮对话。

## What Changes

- **结构化确认请求协议（`generation.ts`）**：
  - `workspaceSchema` 与 `apiFilesSchema` SHALL 增加可空字段 `confirmation`（含 `title`、`message`、`options`、`allowInput`、`confirmLabel`、`cancelLabel`），并同步提供 `parseConfirmation` 校验与规范化逻辑。
  - `workspacePrompt` 与 `apiWorkspacePrompt` SHALL 明确指导 Agent：在需要用户决策、范围外修改授权或存在歧义时返回 `confirmation` 且保持现有文件不被破坏（`confirmation` 非空时 `apiWorkspacePrompt` 可返回空 `files` 对象 `{}`，等待确认后再输出完整修改），无需确认时返回 `confirmation: null`。
- **会话状态与持久化（`sessions.ts`）**：
  - `AgentTurnState` SHALL 新增 `'awaiting_confirmation'` 状态；`AgentTurn` 新增 `pendingConfirmation`（待确认请求）与 `confirmations`（已完成的确认记录列表），并在 `normalizeTurn` 中校验与保留。
- **确认弹窗组件（`AgentConfirmDialog.tsx`）**：
  - 基于现有 `<Dialog>` 实现类似 Codex / Claude Code 风格的确认弹窗：展示标题、说明、可选的选项卡片列表（支持点击及 `1`–`9` 数字键快速选择）、可选的补充说明输入框，以及「取消 / 拒绝」与「确认并提交」操作。
- **确认提交与自动续跑（`DesignAgentPanel.tsx`）**：
  - 当 Agent 返回 `confirmation` 时，当前轮次 SHALL 转为 `'awaiting_confirmation'`，自动弹出 `AgentConfirmDialog`，并在对话气泡内展示待确认提示与「打开确认窗口」按钮（弹窗被 `Esc` 或关闭按钮收起时仍可随时重新打开）。
  - 用户点击「确认并提交」后，前端 SHALL 记录该次确认结果、将轮次恢复为 `'running'`，并把用户的选择与补充说明作为结构化确认上下文自动提交回 Agent 继续执行本轮任务；点击「取消」则记录取消状态并结束本轮。

## Capabilities

### New Capabilities

- `agent-confirmation-dialog`：Agent 对话中的结构化确认请求、Codex/Claude Code 风格确认弹窗交互、确认结果持久化与自动回传续跑流程。

### Modified Capabilities

无。现有本地 Agent 启动/轮询/取消机制与画布静默同步逻辑保持兼容。

## Impact

`packages/editor/src/agent/generation.ts`、`packages/editor/src/agent/sessions.ts`、`packages/editor/src/agent/AgentConfirmDialog.tsx`（新增）、`packages/editor/src/agent/DesignAgentPanel.tsx`、`packages/editor/src/styles/`（或面板样式文件）、`packages/editor/src/agent/generation.test.ts`、`packages/editor/src/agent/sessions.test.ts`、`packages/editor/src/agent/confirmation.test.ts`（新增）。

## 范围说明

- 本次聚焦于**网页端编辑器与本地 Agent（Codex CLI / HTTP API）之间的结构化确认闭环**，不需要修改 Rust `crates/local-agent` 的 `--output-schema` 透传逻辑即可同时兼容 Codex CLI 与所有 API 提供商。
- 不做：实时拦截 Codex CLI 内部终端 `stdin` 的 shell 权限审批（当前 `codex exec --sandbox workspace-write` 运行在受限临时设计工作区中，不开放宿主机自由写权限）。
