## 背景

当前 `packages/document/src/session.ts` 已经具备完整的 `SourceOperation` 原子事务机制（`set` / `text` / `insert` / `delete` / `replace` / `move` / `wrap` / `unwrap` / `duplicate` / `reorderChildren`），而 `packages/reaui-cli` 已有 `read` 大纲读取命令；但 `packages/reaui-mcp` 的 13 个工具全部通过子进程调用 CLI 读写磁盘目录或 `.reaui` 归档，既没有节点级局部修改工具，也无法连接正在运行的桌面端/本地开发版编辑器。

## 目标

1. 在 `@rea/document` 建立统一的节点查询与局部事务封装，使 CLI 离线编辑与 Live Canvas 实时编辑共用同一套 AST 校验与 Tailwind 修补规则。
2. 在桌面端（Tauri）和本地开发版（Vite dev server）提供本地安全可发现的 Loopback Bridge，支持外部 MCP 客户端实时读取选区并操控画布。
3. 在 `@xtcel/reaui-mcp` 保持既有 13 个工具完全兼容的同时，以约 10 个高内聚工具实现实时画布联动与离线平滑降级。

## 决策

### D1：10 个高内聚工具而非 100+ 零碎原子工具

借鉴 OpenPencil 的 Live Canvas 理念，但不照搬其上百个细粒度图形命令。REA UI 的真源是高表达力的 React TSX + Tailwind：模型更擅长在单次调用里用 `patch_node`（修改多个属性、文本与 `styles`/`className`）或 `insert_subtree`（插入一整块语义化 JSX 子树）完成意图。保持总工具数在 23 个以内能显著降低 LLM 的工具选择错误率与往返延迟。

### D2：所有修改均映射到 `DocumentSession.commit()`

`patch_node`、`insert_subtree`、`replace_subtree`、`delete_node`、`move_node` 与 `batch_ops` 不直接拼接文本，而是翻译为 `@rea/document` 既有的 `SourceOperation` 列表，经 AST 解析、Tailwind 候选项过滤与全文档静态校验后原子提交：
- 通过 Bridge 执行时，调用编辑器 `useDocument` 的 `commit()`，天然进入编辑器 `HistoryEntry` 撤销栈（一次 `batch_ops` 合并为单步 `⌘Z` 撤销），且自动复用 `AutoSaver` 写回 IndexedDB 与目录工作区；
- 在离线 CLI / 离线 MCP 模式下，对目标目录执行同一个 `DocumentSession.commit()` 后按修改文件列表原子落盘。

### D3：Loopback HTTP + 本地发现文件 `~/.reaui/bridge.json`（`0600`）

桌面端（`src-tauri` 轻量回环 HTTP server）与本地开发版（`apps/web/localAgentPlugin.ts` 复用开发服务器端口或独立回环端点）在 Bridge 开启时，原子写入 `~/.reaui/bridge.json`（Unix 权限 `0600`）：
```json
{ "version": 1, "pid": 12345, "port": 49152, "token": "<random-256bit-hex>", "mode": "desktop", "startedAt": "..." }
```
- **安全约束**：仅绑定 `127.0.0.1`；所有请求校验 `Authorization: Bearer <token>`（常量时间比对）、校验 `Host` 为回环地址，并拒绝任何携带跨域 `Origin` 头的浏览器请求，防止网页 CSRF 攻击本地画布。
- **陈旧发现文件处理**：应用退出时清理 `bridge.json`；若因崩溃残留，`@xtcel/reaui-mcp` 在连接超时或校验 `pid` 不可达时忽略该文件并按配置决定是否降级为离线模式。
- **远程隔离**：`@xtcel/reaui-mcp --http`（Streamable HTTP 远程多租户模式）MUST NOT 读取宿主机的 `~/.reaui/bridge.json`，避免远端会话越权控制本地桌面编辑器。

### D4：自动发现与离线平滑降级语义

在 stdio 模式下，新工具按如下路由策略工作：
1. 调用 `reaui_canvas_status` / `reaui_get_selection` 时，若未发现可用 Bridge，返回明确状态 `{ connected: false }` 与连接提示，不抛崩溃异常。
2. 节点级读写工具（`reaui_query_nodes`、`reaui_get_node`、`reaui_patch_node` 等）支持可选 `path` 参数：未传 `path` 且非 `--no-live` 时优先走 Live Bridge 操作当前打开文档；若未连上编辑器且传入了离线目录/`.reaui` 的 `path`，自动退回调用本地 CLI 逻辑操作该离线文件（注意 `.reaui` 归档需按现有规范只读或先 unpack，写操作优先支持目录或显式 `path`）。

### D5：UI 感知与人工接管保护

当画布处于文字内联编辑态或用户正在拖拽手势中（`gesture !== 'idle'`），前端 Bridge 执行器对写操作返回可重试的忙状态（或等待当前手势结束窗口），避免破坏用户鼠标交互；外部修改提交后在画布状态提示条展示来源摘要（如「MCP 已更新 2 个节点 · 可 ⌘Z 撤销」）。

## 风险与取舍

- **[Risk] 桌面版单次同时打开多个开发进程或崩溃残留 `bridge.json`** → 采用 `pid` 校验 + 真实 `/health`（带 token 握手校验）探测；后启动实例可由用户手动接管或提示已有实例占用。
- **[Risk] `patch_node` 传入非法 Tailwind 类或混合变体被静默忽略** → 沿用 `@rea/tailwind` 的候选过滤与诊断机制，向 MCP 调用方如实返回被忽略/有诊断的类列表。
- **[Trade-off] Bridge 请求体经过 Tauri 原生服务转给 WebView 执行** → 比直接在 Rust 里再写一套 TSX AST 引擎少了跨语言状态双写风险，保证了单一真源在前端 `DocumentSession` 中闭环。

## 未决定

- 多窗口编辑器并存时按「最近聚焦窗口」自动切换 `bridge.json` 还是要求显式选择目标窗口，当前先约束为单主窗口。
- `bridge.json` 默认是否在桌面端启动即自动开启，还是首次使用需在设置页一键开启；建议默认开启本地监听（强 Token + 仅 127.0.0.1），并在设置与顶栏提供一键关闭开关。
