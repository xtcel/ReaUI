## 1. 文档引擎：节点查询与局部事务封装

- [x] 1.1 在 `packages/document/src/query.ts` 实现 `queryNodes`（按 `pageId` / `kind` / `name` / `designId` / `className` 分词 / `component` / `parentId` 过滤，计算世界坐标）与 `getNodeSource`（截取精确 TSX 源码与父级链路）
- [x] 1.2 在 `packages/document/src/operations.ts` 实现高内聚操作到 `SourceOperation[]` 的翻译与批量执行器（`patchNode`、`insertSubtree`、`replaceSubtree`、`deleteNode`、`moveNode`、`batchOps`），确保与 `DocumentSession.commit()` 共用全量校验和回滚语义
- [x] 1.3 补充 `packages/document/src/query.test.ts` 与 `operations.test.ts`：覆盖精确类/令牌筛选、变体保留修补、锁定节点拦截、批处理失败全量回滚

## 2. CLI 离线节点命令

- [x] 2.1 在 `packages/reaui-cli/src/commands/` 新增 `query.ts` 与 `edit.ts`，并在 `cli.ts` 注册 `query` 与 `edit` 子命令（支持 `--json` 输入输出及目录原子写回）
- [x] 2.2 补充 `packages/reaui-cli/test/query-edit.test.ts`：验证离线目录的节点查询、局部修补、批处理与结构化校验错误输出

## 3. 本地 Loopback Bridge 与编辑器集成

- [x] 3.1 在 `src-tauri/src/` 实现本地回环 HTTP Bridge（绑定 `127.0.0.1`、随机 Token 生成与常量时间比对、`Host`/跨域 `Origin` 校验、原子写入/清理权限 `0600` 的 `~/.reaui/bridge.json`）及请求-响应转发至前端
- [x] 3.2 在 `apps/web/localAgentPlugin.ts` 为本地开发版增加同协议 Loopback Bridge 支持，使 `pnpm dev` 下也能写入发现文件并调试 Live Canvas MCP
- [x] 3.3 在 `packages/editor/src/` 新增 Bridge 执行器：处理状态查询、当前选区读取、节点查询与 `commit()` 事务执行（手势/编辑态保护、合并单步撤销记录、非阻塞外部变更提示条）
- [x] 3.4 在编辑器设置与状态栏增加 Live Canvas Bridge 开关、连接状态指示与一键复制 MCP 配置，并补充 Rust 鉴权/跨源拦截测试与前端 Bridge 执行器单元测试

## 4. MCP Server v2 与平滑降级

- [x] 4.1 在 `packages/reaui-mcp/src/bridge.ts` 实现 `~/.reaui/bridge.json` 自动发现（校验进程存活与 Token 握手）、`--no-live` 支持，以及 Streamable HTTP 模式下严格禁用本地 Bridge 发现
- [x] 4.2 在 `packages/reaui-mcp/src/tools.ts` 注册 10 个新工具（`reaui_canvas_status`、`reaui_get_selection`、`reaui_query_nodes`、`reaui_get_node`、`reaui_patch_node`、`reaui_insert_subtree`、`reaui_replace_subtree`、`reaui_delete_node`、`reaui_move_node`、`reaui_batch_ops`），实现「Live Bridge 优先、无连接时携带 `path` 平滑降级至离线 CLI」路由
- [x] 4.3 更新 `packages/reaui-mcp/src/server.ts`（`reaui://protocol` 补充新工具用法）、`packages/reaui-mcp/README.md` 与 `docs/agents/README.md`
- [x] 4.4 补充 `packages/reaui-mcp/test/live-canvas.test.ts`：覆盖模拟 Bridge 实时连接、单步撤销事务、未启动编辑器时平滑降级离线目录、HTTP 模式禁止读取 `bridge.json`

## 5. 整体验证

- [x] 5.1 运行 `cargo test --workspace`、`pnpm typecheck`、`pnpm test`、`pnpm build` 与 `openspec validate add-live-canvas-mcp --strict` 确认全部通过
