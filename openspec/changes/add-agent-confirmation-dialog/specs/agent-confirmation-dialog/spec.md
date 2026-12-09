## ADDED Requirements

### Requirement: Agent 结构化确认请求协议
Agent 在执行设计任务时，SHALL 能够通过结构化返回字段 `confirmation` 向用户发起确认请求，而不是只能以纯文本结束对话。

#### Scenario: Schema 包含可空 confirmation 字段
- **WHEN** 构建 `workspaceSchema` 或 `apiFilesSchema`
- **THEN** Schema SHALL 包含可空的 `confirmation` 对象属性，包含 `title`、`message`、`options`（含 `id`、`label`、`description`）、`allowInput`、`confirmLabel`、`cancelLabel`

#### Scenario: 无需确认时正常完成
- **WHEN** Agent 返回 `confirmation: null`
- **THEN** 对话流程 SHALL 按原有逻辑完成本轮并展示 `summary`

### Requirement: 确认弹窗展示与交互
当 Agent 返回有效的 `confirmation` 请求时，编辑器 SHALL 弹出类似 Codex / Claude Code 的确认弹窗供用户决策。

#### Scenario: 弹出确认窗口并选择方案
- **WHEN** `confirmation` 包含多个 `options` 且 `allowInput` 为 `true`
- **THEN** 弹窗 SHALL 展示标题、说明、可选方案卡片列表以及补充说明输入框，默认选中第一项并支持确认提交或取消

#### Scenario: 收起弹窗后可重新打开
- **WHEN** 用户按 `Esc` 或点击关闭按钮暂时收起确认弹窗
- **THEN** 当前轮次 SHALL 保持 `awaiting_confirmation` 状态，并在对话记录中显示「打开确认窗口」入口以便稍后继续决策

### Requirement: 确认结果持久化与回传续跑
用户确认后，系统 SHALL 将确认结果持久化到会话记录，并自动提交回 Agent 继续完成当前任务。

#### Scenario: 用户确认并提交给 Agent
- **WHEN** 用户在确认弹窗点击「确认并继续」
- **THEN** 系统 SHALL 将所选方案与补充说明写入 `turn.confirmations`，清除 `pendingConfirmation`，将轮次恢复为 `running`，并将确认信息拼接到上下文后重新发起 Agent 执行直至完成

#### Scenario: 用户取消确认
- **WHEN** 用户在确认弹窗点击「取消」
- **THEN** 系统 SHALL 记录取消决策，清除 `pendingConfirmation`，并将当前轮次状态更新为 `cancelled`
