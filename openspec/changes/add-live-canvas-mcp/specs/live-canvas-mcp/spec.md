## ADDED Requirements

### Requirement: 编辑器本地 Loopback Bridge 自动发现与安全鉴权
桌面端（Tauri）与本地开发版（Vite dev server）SHALL 提供可开关的本地 Bridge，严格绑定 `127.0.0.1`。启用时 MUST 以 `0600` 权限原子写入 `~/.reaui/bridge.json`（包含 `version`、`pid`、`port`、`token`、`startedAt`），关闭开关或正常退出时删除该文件。Bridge 接收的所有接口请求 MUST 校验 `Authorization: Bearer <token>` 与回环 `Host`，并 MUST 拒绝携带跨域 `Origin` 头的浏览器请求。

#### Scenario: 启动 Bridge 并生成受保护的发现文件
- **WHEN** 用户在桌面端启用 Live Canvas Bridge（或默认开启启动桌面端）
- **THEN** `~/.reaui/bridge.json` 被原子创建且仅当前用户可读写（`0600`），其中包含实际监听端口与随机鉴权 Token

#### Scenario: 拒绝未授权或跨源请求
- **WHEN** 本地其他进程或网页脚本向 Bridge 端口发起缺少正确 Bearer Token 或携带外部 `Origin: https://evil.example` 的请求
- **THEN** Bridge 返回 `401` 或 `403` 拒绝访问，不读取也不修改画布状态

### Requirement: Live Canvas MCP v2 工具集与实时撤销同步
`@xtcel/reaui-mcp` SHALL 保留全部既有 13 个离线工具向后兼容，并新增 `reaui_canvas_status`、`reaui_get_selection`、`reaui_query_nodes`、`reaui_get_node`、`reaui_patch_node`、`reaui_insert_subtree`、`reaui_replace_subtree`、`reaui_delete_node`、`reaui_move_node` 与 `reaui_batch_ops`。连接到运行中的编辑器时，工具操作 MUST 直接作用于当前活跃文档，读取实时选区，并将每次提交（含 `batch_ops`）作为单条记录写入编辑器撤销栈，画布即时刷新并提示外部变更摘要；若当前正在打开目录工作区，更改 SHALL 同步触发目录写回。

#### Scenario: 读取当前画布选区并局部修补样式
- **WHEN** 用户在编辑器画布选中了 `card-summary` 图层，外部 Claude Code 通过 MCP 调用 `reaui_get_selection` 后再调用 `reaui_patch_node` 为其补充 `rounded-xl p-6 bg-[var(--rea-ds-color-surface)]`
- **THEN** 画布实时重绘该卡片样式，用户按下一次 `⌘Z` 即可撤销该次 MCP 修改

#### Scenario: 批量生成并插入模块子树
- **WHEN** 外部 Agent 调用 `reaui_batch_ops` 向页面画框插入顶部导航和卡片列表，且随后执行一次撤销
- **THEN** 画布同步渲染新增子树，且编辑器历史栈中只新增一条可一次性撤销的记录

### Requirement: 自动发现连接与离线文件平滑降级
在 stdio 模式下，MCP 客户端调用实时/节点工具且未指定 `--no-live` 时，SHALL 自动读取 `~/.reaui/bridge.json` 并在连接成功时操作运行中的编辑器；若未发现活跃 Bridge（或指定了 `--no-live`）且提供了有效的离线 `path`，节点级读写工具 SHALL 平滑降级通过 CLI 对离线目录执行同构操作，无 `path` 时返回清晰未连接提示。在 Streamable HTTP 远程模式下，MCP 服务 MUST NOT 读取宿主机 `~/.reaui/bridge.json`，严格维持会话临时目录隔离。

#### Scenario: 未打开编辑器时平滑退回离线目录模式
- **WHEN** 本地未启动桌面编辑器，外部 Agent 传入 `path: "./demo"` 调用 `reaui_query_nodes` 与 `reaui_patch_node`
- **THEN** MCP 自动通过离线 CLI 通道完成查询、校验与目录文件修改，不报错退出

#### Scenario: 远程 HTTP 模式禁止读取本地 Bridge
- **WHEN** `@xtcel/reaui-mcp` 以 `--http` 模式启动服务，且宿主机存在 `~/.reaui/bridge.json`
- **THEN** 远程 MCP 会话忽略本地发现文件，`reaui_canvas_status` 返回未连接本地画布，无法探测或操作宿主机桌面窗口
