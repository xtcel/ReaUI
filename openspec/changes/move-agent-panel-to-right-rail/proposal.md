## Why

AI 会话原本挤在左栏的标签里，和「图层 / 资源」争同一列：用户在画布上选中图层想改属性时，视线要跨过整个画布去看右栏；写需求时又要把左栏切回会话，图层树随之被藏起来。参考 Framer 的做法，属性面板与 Agent 会话应该同处右侧，左侧始终留给页面、图层与资源；而「选中图层」这个动作本身就说明用户要改属性，右栏应当自动回到设计面板。

## What Changes

- 左栏 SHALL 只保留「图层」「资源」两个标签，Agent 会话 MUST NOT 再出现在左栏。
- 右栏 SHALL 提供「Agent」「设计」「检查」三个标签，共用同一列，「Agent」MUST 排在最前；注入设计 Agent 时才出现「Agent」标签。
- 打开文档时右栏 SHALL 默认停在「Agent」（没有 Agent 时停在「设计」）。
- 用户选中图层时（画布点选、图层树选择、键盘导航、新建 / 粘贴 / 编组后的自动选中），若右栏停在「Agent」SHALL 自动切到「设计」；Agent 面板自己的「在画布中定位」MUST NOT 触发切换。
- 标签切换 MUST 只隐藏、不卸载：Agent 会话、输入草稿、滚动位置与执行状态在往返切换后保持。
- 右栏宽度 SHALL 对所有标签统一（默认 320px，200–400px 可调），切换标签 MUST NOT 改变右栏或画布宽度。
- 小于 900px 时 Agent 与设计共用右侧抽屉；顶栏 SHALL 提供「图层」「Agent」「设计」三个入口，打开抽屉时 SHOULD 停在对应的标签。

## Capabilities

### New Capabilities

- `agent-panel-placement`：Agent 面板在右侧栏中的位置与排序、默认标签、选中图层时的自动切换与状态保留。

### Modified Capabilities

- `editor-shell`：整体布局要求从「右栏两个标签、左栏含会话」改为「左栏只含图层与资源、右栏含 Agent / 设计 / 检查」，右栏宽度改为统一一份。

## Impact

`packages/editor/src/EditorApp.tsx`（右栏标签与排序、选中即切换、移动端入口）、`packages/editor/src/components/EditorShell.tsx`（右栏单一宽度）、`packages/editor/src/ui/index.tsx`（Tabs 的 aria-label 改为「面板标签」）、`packages/editor/src/agent/DesignAgentPanel.tsx`（会话面板的无障碍名称改为 Agent）、`packages/editor/src/components/Canvas.tsx`（引用元素的提示改为「给 Agent」）、`packages/editor/src/session/panelTabs.ts` 与 `panelTabs.test.ts`（自动切换规则与单测）、`scripts/verify-agent-panel-right.mjs`（CDP 回归）、`docs/architecture.md`、`docs/verification.md`、`DESIGN.md`、`README.md` / `README.zh-CN.md`。

## 范围说明

不做：把 Agent 做成可拖出的浮动窗口或左右停靠；保留「按标签分别记忆宽度」；在移动端并排显示多个面板；改动 Agent 会话的存储格式、生成流程或「引用元素」的语义。左栏「资源」标签与首页的 AI 入口文案不变。
