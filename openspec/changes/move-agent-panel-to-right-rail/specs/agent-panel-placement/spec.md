## ADDED Requirements

### Requirement: Agent 会话位于右侧栏并排在最前

设计 Agent 的会话面板 SHALL 作为右栏的「Agent」标签呈现，排在「设计」「检查」之前；它 MUST 渲染在右侧栏内，MUST NOT 出现在左侧栏。打开文档时右栏 SHALL 默认停在「Agent」；没有注入设计 Agent 时 MUST 停在「设计」。

#### Scenario: 打开文档默认停在 Agent

- **WHEN** 从工作台带着一个已提交的需求进入编辑器
- **THEN** 右栏依次显示「Agent」「设计」「检查」，「Agent」处于选中态，设计 Agent 的会话面板占据右栏

#### Scenario: 左栏不再提供会话入口

- **WHEN** 查看左侧栏的标签
- **THEN** 只有「图层」「资源」，没有任何进入 Agent 会话的入口

### Requirement: 右栏宽度对所有标签统一

右栏 SHALL 只有一个宽度值（默认 320px，可在 200–400px 内拖动），并 MUST 在所有标签下保持一致；切换标签 MUST NOT 改变右栏或画布宽度。该宽度存于 localStorage 的 `rea.editor.rightWidth`，不写入设计文档。

#### Scenario: 切换标签不改变宽度

- **WHEN** 在「Agent」标签把右栏拖到 340px，然后依次切到「设计」与「检查」
- **THEN** 右栏始终是 340px，画布宽度不跳变

### Requirement: 选中图层时自动回到设计面板

用户在画布或图层树中选中图层、用快捷键切换选区，或某个事务提交后自动选中新图层时，若右栏正停在「Agent」，系统 SHALL 自动切到「设计」。设计 Agent 面板内的「在画布中定位」操作 SHALL 只改变选区与相机，MUST NOT 切换右栏标签。

#### Scenario: 选中图层后看到属性

- **WHEN** 右栏停在「Agent」，用户点击画布上的一个矩形
- **THEN** 右栏切到「设计」，显示该矩形的位置、尺寸与填充字段；会话被隐藏但保留

#### Scenario: Agent 定位图层不抢面板

- **WHEN** 右栏停在「Agent」，用户点击某轮回复里的「在画布中定位」
- **THEN** 画布选中并聚焦该图层，右栏仍停在「Agent」

#### Scenario: 已经停在设计或检查时不被改动

- **WHEN** 右栏停在「检查」，用户选中另一个图层
- **THEN** 右栏仍停在「检查」，只更新所选节点的代码片段

### Requirement: 标签切换保留会话状态

右栏切换标签 MUST 只隐藏面板、不卸载它。Agent 会话的对话记录、输入草稿、滚动位置与正在执行轮次的状态 SHALL 在「Agent → 设计 → Agent」往返后保持不变。

#### Scenario: 往返切换后草稿仍在

- **WHEN** 在 Agent 输入框里写了半句需求，切到「设计」看了一眼属性，再切回「Agent」
- **THEN** 输入框里仍是那半句需求，对话记录与滚动位置不变

#### Scenario: 生成过程中查看属性

- **WHEN** 一轮生成正在执行，用户选中一个图层切到「设计」
- **THEN** 生成继续推进，切回「Agent」能看到完整的执行过程，不会重新开始

### Requirement: 窄屏上的会话入口

视口小于 900px 时，Agent 与设计 SHALL 共用右侧抽屉。顶栏 SHALL 提供「图层」「Agent」「设计」三个入口：点「图层」打开左侧抽屉，点「Agent」或「设计」打开右侧抽屉并停在对应标签；打开文档时 MUST NOT 自动展开任何抽屉。

#### Scenario: 手机上打开 Agent

- **WHEN** 在 480px 宽的视口里点顶栏的 Agent 按钮
- **THEN** 右侧抽屉滑出并停在「Agent」，画布被遮罩覆盖；点遮罩关闭抽屉

#### Scenario: 手机上从 Agent 切到设计

- **WHEN** 右侧抽屉停在「Agent」，用户点抽屉内的「设计」标签
- **THEN** 同一抽屉切换为设计面板，抽屉不关闭
