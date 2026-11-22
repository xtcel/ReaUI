## 1. 右栏结构

- [x] 1.1 左栏标签改为「图层 / 资源」，移除会话容器与「AI」标签入口
- [x] 1.2 右栏标签改为「Agent / 设计 / 检查」（Agent 仅在注入 Agent 时出现并排在最前），打开文档默认停在 Agent
- [x] 1.3 Agent 面板挂在右栏标签面板内，用 `hidden` 保留会话状态；设计 / 检查仍为条件渲染
- [x] 1.4 `EditorShell` 右栏宽度统一为一个值（`rea.editor.rightWidth`，默认 320px），切换标签不再改变画布宽度；`rea.editor.agentWidth` 停用
- [x] 1.5 会话面板的无障碍名称、会话切换提示与画布「引用给 Agent」提示统一改为 Agent

## 2. 自动切换

- [x] 2.1 抽出 `rightTabAfterSelection(current, selectedCount, fromAgent)`，集中表达「选中即切回设计」
- [x] 2.2 `setSelection()` 统一包装选区写入：非空选区且当前在 Agent 时切到设计；空选区与已在设计 / 检查时不改标签
- [x] 2.3 Agent 面板的「在画布中定位」用 `agentFocus` ref 跳过该次切换
- [x] 2.4 `panelTabs.test.ts` 覆盖四种情形（Agent + 选中、设计 / 检查 + 选中、Agent 自身定位、清空选区）

## 3. 窄屏入口

- [x] 3.1 顶栏移动端按钮改为「图层 / Agent / 设计」，打开右侧抽屉时停在对应标签
- [x] 3.2 打开文档不再自动展开抽屉（原先在窄屏默认打开左栏）
- [x] 3.3 「加入参考」等需要会话的入口改为切到右栏 Agent 并在窄屏打开右侧抽屉

## 4. 验证

- [x] 4.1 `pnpm typecheck` 通过
- [x] 4.2 `pnpm vitest run`：新增 4 项通过；`packages/storage` 与 `systemMenu` 的 2 项失败为工作区既有改动导致，与本变更无关
- [x] 4.3 `pnpm build` 通过
- [x] 4.4 `node scripts/verify-agent-panel-right.mjs`：15 项全部通过（Agent 排在最前、默认 Agent、选中后自动切设计、Agent 不卸载、320px 下切标签宽度不变、移动端抽屉与入口、无控制台错误）
- [x] 4.5 `openspec validate move-agent-panel-to-right-rail --strict`
- [x] 4.6 `git diff --check`

## 5. 文档

- [x] 5.1 `docs/architecture.md`：外壳段落改为左栏两标签、右栏三标签与统一宽度
- [x] 5.2 `README.md` / `README.zh-CN.md`：生成流程与快捷键表的 Agent 会话位置
- [x] 5.3 `docs/verification.md`：本次 CDP 复核范围与结论
- [x] 5.4 `DESIGN.md`：外壳默认宽度与标签顺序
