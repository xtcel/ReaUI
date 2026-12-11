## Why

目前 `@xtcel/reaui-mcp` 仅提供文件级别的离线工具（`reaui_init` / `reaui_write_page` / `reaui_pack` 等 13 个工具），外部 AI Agent（如 Claude Code、Cursor、Codex CLI）在修改局部界面时往往需要整页重写 TSX 再手动重新导入编辑器，既无法读取画布当前选区，也无法像 OpenPencil 那样实时操控正在打开的编辑器画布。

为 `@rea/document` 沉淀结构化的节点查询与局部事务原语，并在桌面端/本地开发版提供带 Token 鉴权的本地 Loopback Bridge，可以让外部 Agent 直接检索、局部修改当前画布节点（包括目录工作区、`.reaui` 文档及 IndexedDB 草稿），操作实时渲染并可一键 `⌘Z` 撤销，同时保持对既有离线文件工作流的完全兼容。

## What Changes

- **节点级查询与局部编辑原语（`@rea/document` + `@xtcel/reaui-cli`）**：
  - 新增 `queryNodes`（支持按 `pageId`、`kind`、`name`、`designId`、`className`、组件名与父节点筛选，返回节点摘要与可静态求值的世界坐标）与 `getNodeSource`（按 `designId` 截取精确 TSX 片段及祖先路径）。
  - 复用既有 `DocumentSession.commit()` 的 `SourceOperation`，暴露高内聚节点操作：`patch_node`（修改静态属性、文本与局部修补 Tailwind `className`）、`insert_subtree`、`replace_subtree`、`delete_node`、`move_node` 与原子 `batch_ops`。
- **本地 Loopback Bridge 与自动发现**：
  - 桌面端（`src-tauri`）与本地开发版（`apps/web/localAgentPlugin.ts`）提供可开关的本地回环 HTTP Bridge（严格绑定 `127.0.0.1`），启用时原子写入 `~/.reaui/bridge.json`（Unix 权限 `0600`，含 `port`、`pid`、`token` 等），关闭或退出时清理。
  - 所有 Bridge 请求 MUST 校验 `Authorization: Bearer <token>` 与回环 `Host`，并拒绝携带跨域 `Origin` 的浏览器请求。
  - 编辑器提供开关、连接状态指示、外部修改提示及一键复制 MCP 配置入口；所有经 Bridge 提交的修改均进入编辑器撤销历史（批处理合并为单步 `⌘Z`）。
- **Live Canvas MCP v2（`@xtcel/reaui-mcp`）**：
  - 保留既有 13 个离线文件工具完全向后兼容，新增 10 个高内聚工具：`reaui_canvas_status`、`reaui_get_selection`、`reaui_query_nodes`、`reaui_get_node`、`reaui_patch_node`、`reaui_insert_subtree`、`reaui_replace_subtree`、`reaui_delete_node`、`reaui_move_node`、`reaui_batch_ops`。
  - stdio 模式支持自动发现连接运行中的编辑器；未连接编辑器但传入离线 `path` 时平滑降级为基于 CLI 的离线文件操作；Streamable HTTP 远程模式 MUST NOT 读取 `~/.reaui/bridge.json`。
- **与 `add-folder-workspace` 的协同**：若当前画布打开的是目录工作区，经 Live Canvas MCP 提交的节点改动将通过画布自动防抖写回磁盘；离线模式也可直接操作目录工作区并通过热重载同步到画布。

## Capabilities

### New Capabilities

- `document-node-operations`: 文档级的节点查询、源码片段截取与局部原子操作原语（属性/样式修补、子树插替、移动删除与批量事务），服务于 CLI、MCP 离线模式及 Live Canvas 编辑器。
- `live-canvas-mcp`: 编辑器本地 Loopback Bridge 的自动发现、Token 鉴权与画布同步协议，以及 `@xtcel/reaui-mcp` 对实时画布与离线文件的统一工具接入与平滑降级。

### Modified Capabilities

- 无。`document-outline`（`reaui read` / `reaui_read`）与既有 13 个离线 MCP 工具的输入输出契约保持兼容。

## Impact

- 文档引擎与 CLI：`packages/document/src/`（新增 `query.ts` 与节点操作事务辅助）、`packages/reaui-cli/src/commands/`（新增 `query.ts` / `edit.ts`、`cli.ts` 注册）。
- MCP 服务：`packages/reaui-mcp/src/`（新增 `bridge.ts` 发现与客户端、`tools.ts` 注册 v2 工具集、`cli.ts` 支持 `--no-live`、`server.ts` 协议说明更新）。
- 桌面端与开发服务器：`src-tauri/src/`（回环 HTTP Bridge、`bridge.json` 生命周期与前端事件桥）、`apps/web/localAgentPlugin.ts`（开发态 Bridge 转发）。
- 编辑器：`packages/editor/src/`（Bridge 请求执行器、选区读取、连接开关/状态提示与设置项）。
- 文档与插件：`docs/{agent-protocol,architecture,agents/README}.md`、`packages/reaui-mcp/README.md`。

## 范围说明

不做：引入 100+ 零碎原子图形 API（坚持高内聚 TSX + Tailwind 局部修补）；将 Bridge 暴露到局域网或公网接口；在页面设计文件中执行任意 JS（如 Figma `eval`）；同时连接并路由多个独立编辑器窗口（当前绑定单一活跃编辑器实例）。
