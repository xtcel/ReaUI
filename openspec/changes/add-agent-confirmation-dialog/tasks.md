## 1. 协议与会话模型

- [x] 1.1 在 `packages/editor/src/agent/generation.ts` 中为 `workspaceSchema` 和 `apiFilesSchema` 添加 `confirmation` 字段，新增 `AgentConfirmationOption` / `AgentConfirmationRequest` / `parseConfirmation` / `formatConfirmationFeedback`，并更新 `workspacePrompt` 与 `apiWorkspacePrompt` 指引
- [x] 1.2 在 `packages/editor/src/agent/sessions.ts` 中扩展 `AgentTurnState`（新增 `awaiting_confirmation`）、`AgentConfirmationRecord`、`pendingConfirmation` 与 `confirmations`，并在 `normalizeTurn` 中完成校验与向后兼容

## 2. 确认弹窗与面板集成

- [x] 2.1 新增 `packages/editor/src/agent/AgentConfirmDialog.tsx`，基于 `<Dialog>` 实现 Codex / Claude Code 风格的确认弹窗（选项卡片、数字快捷键、补充说明输入、确认与取消操作）
- [x] 2.2 在 `packages/editor/src/agent/DesignAgentPanel.tsx` 中重构单轮执行为可续跑流程：收到 `confirmation` 时暂停为 `awaiting_confirmation` 并弹窗，用户确认后自动将结果提交回 Agent 续跑；在对话卡片中展示待确认入口与已确认记录
- [x] 2.3 在样式文件中补充 `AgentConfirmDialog` 与待确认/已确认卡片的样式

## 3. 测试与验证

- [x] 3.1 更新 `generation.test.ts` 与 `sessions.test.ts`，并新增确认解析、回传格式化及弹窗组件交互测试
- [x] 3.2 运行 `pnpm typecheck`、相关 vitest 测试及 `openspec validate add-agent-confirmation-dialog --strict` 验证通过
