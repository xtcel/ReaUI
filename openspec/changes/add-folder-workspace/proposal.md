## Why

目前 REA UI 编辑器只支持在浏览器 IndexedDB 中维护文档副本，并以单文件 `.reaui`（ZIP 归档）作为磁盘导入/导出载体。虽然设计源本质上是人类可读且支持版本控制的 `rea.json + pages/*.page.tsx + components/ + design/system.json`，但开发者与外部 Coding Agent（如 Claude Code、Codex、Cursor）若想直接在 Git 仓库中修改设计目录，每次仍需手动 `unpack` / `pack` 并重新导入编辑器，无法享受「Design-as-Code 实时热联动」的工作流。

支持桌面端直接打开与保存解包后的本地设计目录（Folder Workspace），并实现画布与磁盘之间的双向热同步，可以让设计文档直接躺在 Git 仓库中接受 `git diff` / PR Review，同时让外部 Agent 或切换分支的改动秒级反映到画布上。

## What Changes

- 桌面端（Tauri）主菜单与首页 SHALL 新增「打开文件夹…」与「另存为文件夹…」入口，允许打开包含合法 `rea.json` 的本地目录。
- 原生路径绑定与前端持久化记录 SHALL 从单一 `.reaui` 文件扩展为带类型的绑定 `{ kind: 'archive' | 'folder', path }`（向后兼容旧字符串路径记录并自动视为 `archive`）；重复打开同一已授权目录路径时 SHALL 复用并激活既有文档记录，避免产生 ` (2)` 重复副本。
- **画布 → 磁盘（增量原子写回）**：复用 `useDocument` 既有 `AutoSaver` 500ms `syncDisk` 通道，对比上次同步快照后，仅对发生字节变更的白名单文档文件执行同目录临时文件 → `sync_all()` → `rename()` 原子替换，并清理已删除的页面或资源文件，未变更文件不重写以保持 `git status` 干净；`⌘S` 立即排空并写回，给出 2.4 秒操作回执。
- **磁盘 → 画布（监听热重载）**：原生侧新增目录文件监听（200–300ms 防抖），结合回声抑制过滤编辑器自身写入；当外部修改磁盘上的白名单文件时重新校验并热更新 `DocumentSession`（尽量保留相机视角及仍存在的 `designId` 选区，并记入撤销历史边界），若遇到非法 TSX、半写文件或未落盘冲突，则保留当前画布并展示非阻塞状态条。
- **严格路径与白名单边界**：仅读写经原生选择器或系统打开事件授权的目录根路径（经 `canonicalize()` 校验、拒绝符号链接与 `..` 穿越），且仅限文档白名单路径，绝不触碰 `.git/` 等仓库其他文件。
- **浏览器端降级**：浏览器版不暴露不可用的「打开本地文件夹」监听菜单项。

## Capabilities

### New Capabilities

- `folder-workspace`: 桌面端直接打开、授权与写回解包设计目录，实现画布编辑与外部磁盘修改之间的双向增量热同步、冲突保护与路径安全边界。

### Modified Capabilities

- 无。`save-reaui-in-place` 既有的 `.reaui` 归档保存与 `document-files` 字符串路径兼容性保持不变。

## Impact

- 原生桌面层：`src-tauri/Cargo.toml`（引入 `notify` 文件监听依赖）、`src-tauri/src/lib.rs`（`DocumentPathStore` 类型化扩展、目录读写、增量原子替换、目录监听与回声抑制、事件推送）。
- 存储与会话层：`packages/storage/src/`（目录快照比较与规范化辅助）、`packages/editor/src/platform.ts`（`pickFolder` / `saveFolder` / `writeFolderFiles` / `listenForFolderChanges`）、`packages/editor/src/session/useDocument.ts`（`{ kind, path }` 绑定迁移、复用同路径文档、防抖增量写回、外部热更新与冲突状态）。
- 界面层：`packages/editor/src/EditorApp.tsx`、`packages/editor/src/home/HomeApp.tsx`（入口菜单、状态条与冲突解决操作）。
- 测试与文档：`src-tauri` 单元测试、`packages/editor/src/platform.test.ts`、`useDocument` 同步测试，以及 `docs/{architecture,desktop,file-format}.md`。

## 范围说明

不做：Git 命令封装（如界面化的 `commit` / `branch` / `push` 操作）；`.reaui` ZIP 归档文件的外部修改监听与热重载；多人实时 CRDT 协同编辑；取消 IndexedDB 作为非目录文档的默认存储介质；在浏览器端通过 File System Access API 模拟后台进程级目录监听。
