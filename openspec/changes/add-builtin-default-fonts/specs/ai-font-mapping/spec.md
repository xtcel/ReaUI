## ADDED Requirements

### Requirement: AI 生成提示词内置可用字体目录与替身映射规则

页面生成提示词（`generation.ts`）、设计系统生成提示词（`DesignSystemPage.tsx`）以及 `docs/agent-protocol.md` SHALL 明确告知 AI 当前软件内置的可用字体清单、推荐的中西文 Tailwind 写法（如 `font-sans`、`font-['Plus_Jakarta_Sans','Noto_Sans_SC']`、`font-['Newsreader','Noto_Serif_SC']`、`font-['JetBrains_Mono','Noto_Sans_SC']`、`font-['Smiley_Sans','Noto_Sans_SC']`），以及常见商业/系统设计稿字体的视觉替身映射策略。

#### Scenario: 复刻含商业或平台私有字体的设计稿
- **WHEN** 用户让 AI 复刻一份原稿使用 `SF Pro` / `PingFang SC`、`Circular` / `Poppins` 或 `Playfair Display` 的界面或设计系统
- **THEN** 生成的提示词上下文包含明确的替身映射引导（映射至 `Inter + Noto Sans SC`、`Plus Jakarta Sans + Noto Sans SC` 或 `Newsreader + Noto Serif SC` 等内置可用字体并附带合适的字重或字距调整），不再无约束地全部退回裸 `system-ui`

### Requirement: 属性面板与设计系统页提供字体与搭配预设选择

属性面板「文字 → 字体」与设计系统规范页「排版 → 字体栈」SHALL 展示内置跨平台字体与中西文搭配预设，并允许一键应用而无需用户记忆内部字体名。

#### Scenario: 在属性面板选择内置字体搭配预设
- **WHEN** 选中文本图层并在属性面板字体下拉中选择内置预设（如 `Plus Jakarta Sans, Noto Sans SC`）或内置创意字体（如 `Smiley Sans`）
- **THEN** 图层 `className` 更新为合法静态类（如 `font-['Plus_Jakarta_Sans','Noto_Sans_SC']` 或 `font-['Smiley_Sans','Noto_Sans_SC']`），画布即时以该内置字体重绘且支持原子撤销

#### Scenario: 在设计系统页应用推荐字体栈预设
- **WHEN** 在设计系统规范页点击内置排版搭配预设（如「编辑杂志」或「数据看板」）
- **THEN** `tokens.typography.family` 更新为对应内置字体栈，右侧实时样本与绑定该系统的画布同步切换字体
