## ADDED Requirements

### Requirement: 节点查询与精准源码读取
`@rea/document` SHALL 提供 `queryNodes` 与 `getNodeSource` 原语：支持按 `pageId`、`kind`、`name`、`designId`、`className`（按空白分词精确匹配类或令牌名）、`component` 及 `parentId` 查询节点，并返回节点 `designId`、类型、名称、父级链路、`className`、可静态求值的世界坐标以及文本/组件参数摘要；`getNodeSource` SHALL 返回指定节点在页面中的精确静态 TSX 源码片段与祖先面包屑，不截断或改写源码。

#### Scenario: 按样式类名与组件名筛选节点
- **WHEN** 页面包含 `<Frame designId="hero-card" className="w-[320px] p-6 bg-[var(--rea-ds-color-surface)]">` 与 `<Instance designId="btn-cta" component="primary-button" />`，调用方按 `className: "p-6"` 或 `component: "primary-button"` 调用 `queryNodes`
- **THEN** 查询分别准确返回 `hero-card` 与 `btn-cta` 节点及其页面、父级路径和完整 `className`

#### Scenario: 获取指定节点的源码片段
- **WHEN** 调用方对 `designId: "hero-card"` 调用 `getNodeSource`
- **THEN** 返回该节点完整的静态 JSX 源码片段、所在页面文件路径及从 `<Page>` 到父容器的 `designId` 链路

### Requirement: 基于既有事务的节点级局部修改与批量原子提交
`@rea/document` 与 `@xtcel/reaui-cli` SHALL 基于 `DocumentSession.commit()` 提供高内聚节点操作：`patch_node`（修改静态属性、文本内容及通过 `patchClassNames` 局部修补或替换 Tailwind `className`）、`insert_subtree`（在指定容器插入静态 TSX 片段并自动补充缺失 `@rea/design` 导入）、`replace_subtree`、`delete_node`、`move_node` 以及 `batch_ops`（多操作打包为单次 `Transaction`）。所有操作 MUST 经过完整的静态 AST 与校验闸门；任一步失败时整批事务 MUST 回滚且不得改变文档文件或历史。

#### Scenario: 局部修补节点样式同时保留交互变体
- **WHEN** 节点原 `className` 为 `w-[280px] p-4 bg-[#ffffff] hover:bg-[#f8fafc]`，调用 `patch_node` 将样式更新为 `w-[320px] p-6 flex flex-col gap-4`
- **THEN** 基础属性组被局部替换为 `w-[320px] p-6 flex flex-col gap-4`，原有的 `hover:bg-[#f8fafc]` 变体得以保留，且节点 `designId` 保持不变

#### Scenario: 批量操作校验失败时全量回滚
- **WHEN** 调用 `batch_ops` 包含合法的 `patch_node` 与非法的 `insert_subtree`（例如包含 `<div>` 或 `onClick`）
- **THEN** 整批事务被拒绝并返回结构化校验错误，第一条合法修改也不会生效或写入磁盘

#### Scenario: 向锁定容器插入子节点被拒绝
- **WHEN** 目标父容器或其祖先设置了 `locked={true}`，调用方尝试执行 `insert_subtree` 或 `delete_node`
- **THEN** 操作返回节点锁定错误，文档保持未变更状态
