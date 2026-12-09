## 1. 原生桌面层：目录授权、增量原子读写与文件监听

- [x] 1.1 在 `src-tauri/Cargo.toml` 引入 `notify`（含跨平台防抖/事件支持），扩展 `DocumentPathStore` 支持带类型的路径绑定 `{ kind: 'archive' | 'folder', path }` 并兼容读取旧纯字符串记录
- [x] 1.2 在 `src-tauri/src/lib.rs` 实现白名单路径校验（`canonicalize()`、禁止符号链接与 `..` 穿越）以及 `pick_folder` / `read_folder_document` / `save_folder_delta` / `save_folder_as` 原生命令
- [x] 1.3 实现增量原子写回与删除清理：仅对变更或新增的白名单文件执行 `.{name}.{pid}.tmp` → `sync_all()` → `rename()`，清理已移除页面与资源，记录写入摘要用于回声抑制
- [x] 1.4 实现目录文件监听（250ms 防抖）：仅监听白名单路径，通过写锁与内容摘要比对过滤编辑器自身写入，向前端推送 `reaui-folder-changed` 事件
- [x] 1.5 补充 `src-tauri` 单元测试：白名单校验、符号链接/越界拦截、增量写入保持未变更文件 `mtime` 不变、写入失败不残留临时文件、回声抑制过滤自身写入

## 2. 存储与平台适配层

- [x] 2.1 在 `packages/storage/src/` 新增目录快照差异计算辅助函数（比较文本与资源字节，输出 `upsert` 与 `remove` 清单）及对应 Vitest 单元测试
- [x] 2.2 在 `packages/editor/src/platform.ts` 封装桌面端 `pickFolder`、`saveFolderAs`、`syncFolderDelta`、`listenForFolderChanges` 及类型化来源路径记录（浏览器端返回不支持或空操作）
- [x] 2.3 补充 `packages/editor/src/platform.test.ts`：覆盖 `{ kind, path }` 旧数据迁移、同路径目录绑定透传与浏览器端降级

## 3. 文档会话双向热同步与界面集成

- [x] 3.1 更新 `packages/editor/src/session/useDocument.ts`：支持按目录路径去重激活既有文档、复用 `AutoSaver` 500ms `syncDisk` 执行增量写回、`⌘S` 立即同步并显示 2.4 秒回执、`⇧⌘S` 切换目录绑定
- [x] 3.2 在 `useDocument.ts` 接入磁盘变更事件：防抖重读后走 `new DocumentSession(files)` 静态校验，无冲突时以可撤销边界热更新画布并保留相机与有效选区，语法错误或本地存在未落盘编辑时进入非阻塞错误/冲突状态
- [x] 3.3 更新 `packages/editor/src/EditorApp.tsx` 与 `HomeApp.tsx`：桌面端增加「打开文件夹…」与「另存为文件夹…」入口（浏览器端隐藏），新增非阻塞热重载错误提示条与冲突解决操作（「以磁盘为准重新加载」/「保留画布并写回磁盘」）
- [x] 3.4 补充 `useDocument` 双向热同步单元测试：模拟画布改样式增量写回、外部修改合法 TSX 热刷新并可 `⌘Z` 撤销、外部写入非法 TSX 保留画布、未落盘冲突分支

## 4. 文档与整体验证

- [x] 4.1 更新 `docs/architecture.md`、`docs/desktop.md` 与 `docs/file-format.md`，记录目录工作区数据流、白名单边界、增量同步与冲突处理说明
- [x] 4.2 运行 `cargo test -p rea-ui-desktop`、`pnpm typecheck`、`pnpm test`、`pnpm build` 与 `openspec validate add-folder-workspace --strict` 确认全部通过
