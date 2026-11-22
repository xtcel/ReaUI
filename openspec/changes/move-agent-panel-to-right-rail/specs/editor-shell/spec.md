## MODIFIED Requirements

### Requirement: 整体布局

编辑器 SHALL 使用「顶部工具栏 + 左侧栏 + 中央无限画布 + 右侧栏」的布局。左侧栏 MUST 包含页面面板与图层面板，并只保留「图层」「资源」两个标签；Agent 会话 MUST NOT 出现在左栏。右侧栏 MUST 包含「设计」「检查」两个标签，注入了设计 Agent 时 MUST 在最前追加「Agent」标签。系统 MUST NOT 显示底部状态栏，也 MUST NOT 向用户展示实现细节（如 `Rust / WASM`、内部版本号）。左右栏宽度 SHALL 可以拖动调整（200–400px），右栏只有一份宽度、对所有标签一致，刷新后保持。

#### Scenario: 默认布局

- **WHEN** 打开一个注入了设计 Agent 的文档
- **THEN** 左栏只有「图层」「资源」，右栏依次是「Agent」「设计」「检查」，中间是画布，顶部是工具栏

#### Scenario: 没有 Agent 时右栏只有两个标签

- **WHEN** 打开一个没有注入设计 Agent 的文档
- **THEN** 右栏依次是「设计」「检查」，不出现「Agent」标签

#### Scenario: 调整侧栏宽度

- **WHEN** 把右栏拖宽到 340px 后刷新页面
- **THEN** 右栏仍是 340px；切换「Agent」「设计」「检查」任一标签宽度都不变

#### Scenario: 没有实现细节标识

- **WHEN** 查看界面所有可见区域
- **THEN** 不出现 `Rust`、`WASM` 或内部版本号
