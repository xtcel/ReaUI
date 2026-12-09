## Context

`rea.ui` 的设计 Agent 通过 `DesignAgentPanel.tsx` → `useAgentTask.ts` → `agentRequest('start' | 'status' | 'cancel')` 与本地 Agent 服务（`crates/local-agent`）通信：
- Codex CLI 模式使用 `codex exec --json --output-schema schema.json --output-last-message result.json`，在临时设计目录执行，最终输出符合 `workspaceSchema` 的 JSON。
- API 提供商模式使用 `provider::generate`，要求模型输出符合 `apiFilesSchema` 的 JSON。

两条链路都天然支持 JSON Schema 约束下的结构化返回，因此把「请求用户确认」建模为 Schema 中的可空 `confirmation` 对象，可以零改动 Rust 进程协议并同时覆盖 Codex CLI 与 OpenAI / Anthropic / Gemini API 模式。

## Goals / Non-Goals

**Goals:**
- Agent 在遇到歧义、多方案选择或越界/高风险改动时，能主动发出结构化确认请求。
- 前端弹出类似 Codex / Claude Code 的确认弹窗，支持单选选项、自定义补充说明、确认提交与取消。
- 用户确认后自动将结构化确认结果提交回 Agent 继续执行，并在会话记录中保留确认轨迹。
- 弹窗支持键盘操作（数字键选选项、`Esc` 收起）且刷新/重开文档后仍能恢复待确认状态。

**Non-Goals:**
- 不改造 `codex exec` 为交互式 PTY 会话（保持 `--ephemeral` 与 `--output-schema` 的确定性）。
- 不为单次普通问答（无 `confirmation` 字段）强行弹窗。

## Decisions

### 1. Schema 与协议设计
在 `workspaceSchema` 与 `apiFilesSchema` 中新增可空字段 `confirmation`：
- 类型：`{ type: ['object', 'null'], additionalProperties: false, required: ['title', 'message', 'options', 'allowInput', 'confirmLabel', 'cancelLabel'], properties: { ... } }`
- 所有字段均设为必填（`options` 可为空数组 `[]`、`confirmLabel` / `cancelLabel` 可为空字符串 `""`），以满足 OpenAI / Codex strict JSON Schema 对 `required` 与 `additionalProperties: false` 的约束。
- 在 `DesignAgentPanel` 收到 `result` 时通过 `parseConfirmation(result.confirmation)` 提取并归一化（空字符串回退默认文案）。

### 2. 多轮确认与续跑机制（同一 Turn 内闭环）
- `DesignAgentPanel.tsx` 将单轮执行抽象为可重入的 `runAgentPass(turnId, promptText, ...)`：
  - 首次发送调用 `runAgentPass`。
  - 若 `result.confirmation` 非空：
    - 更新当前 `AgentTurn`：`state = 'awaiting_confirmation'`、`pendingConfirmation = confirmation`，并打开 `AgentConfirmDialog`。
    - 注意：API 模式下若 `result.confirmation` 非空，跳过「必须返回有效页面文件」的校验报错，避免误判为失败。
  - 用户在 `AgentConfirmDialog` 提交确认后：
    - 将结果追加到 `turn.confirmations`，清空 `pendingConfirmation`，将 `state` 改回 `'running'`。
    - 基于当前最新画布文件（`designSources(current.files)`）与原需求 + 已确认决策上下文（`formatConfirmationFeedback(confirmations)`）再次调用 `runAgentPass`，让 Agent 在已确认的前提下继续完成设计并同步画布。
  - 若用户在弹窗中点击「取消」：
    - 记录 `decision: 'cancelled'`，清空 `pendingConfirmation`，将 `state` 设为 `'cancelled'` 并给出提示文案。
  - 若用户仅按 `Esc` 或点击右上角 `×` 关闭弹窗（未做决定）：
    - 保持 `state = 'awaiting_confirmation'` 与 `pendingConfirmation`，在对话气泡中展示「等待确认」卡片和「打开确认窗口」按钮，允许用户查看画布后再回来确认。

### 3. UI 交互与样式
- 新增 `AgentConfirmDialog.tsx`，复用 `packages/editor/src/ui` 的 `<Dialog>` 与 `<Button>`。
- 选项卡片采用 Codex / Claude Code 风格：左侧序号徽标（`1`、`2`…）、标题与可选描述、选中态高亮；支持鼠标点击与数字键 `1`–`9` 快捷选择（聚焦输入框时不拦截数字键）。
- 遵循 `rea-dialog` 与 `rea-agent-*` CSS 变量规范，支持深浅色主题。

## Risks / Trade-offs

- **Risk**: 某些 API 模型在请求确认时可能仍返回空的 `files` 对象，若沿用旧校验逻辑会触发「模型没有返回可用的设计文件」自动重试。
  - **Mitigation**: 在 `DesignAgentPanel.tsx` 中优先检查 `parseConfirmation(result?.confirmation)`；只要存在有效 `confirmation`，直接进入 `awaiting_confirmation` 流程，不触发空文件校验失败。
- **Risk**: 多轮确认如果无限循环可能消耗较多 token。
  - **Mitigation**: 每次确认都在 `turn.confirmations` 中累计并带入提示词上下文，明确告知 Agent「用户已确认以下决定，请直接执行不再重复询问相同问题」。
