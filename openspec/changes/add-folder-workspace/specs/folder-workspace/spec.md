## ADDED Requirements

### Requirement: 桌面端打开与保存解包设计目录
桌面端（Tauri）主菜单与首页 SHALL 提供「打开文件夹…」与「另存为文件夹…」入口，允许选择并授权包含合法 `rea.json` 的本地目录作为工作区；重复打开同一已授权目录路径时 MUST 复用并激活既有文档记录，不得生成重复副本。前端 `document-files` 与原生 `DocumentPathStore` SHALL 记录 `{ kind: 'archive' | 'folder', path }` 绑定（向后兼容旧纯字符串记录并视为 `archive`）。浏览器版 MUST NOT 呈现「打开文件夹…」与「另存为文件夹…」菜单项。

#### Scenario: 打开合法的设计目录
- **WHEN** 用户在桌面端通过「打开文件夹…」选择一个包含合法 `rea.json` 与 `pages/main.page.tsx` 的本地目录
- **THEN** 编辑器加载全部白名单文件与 `assets/` 资源并进入画布，重启应用后仍保留该目录绑定

#### Scenario: 重复打开同一设计目录
- **WHEN** 文档库中已存在绑定路径为 `/Users/dev/app-design` 的目录文档，用户再次通过「打开文件夹…」选择该目录
- **THEN** 应用直接打开并激活既有文档记录，不会在文档列表中创建带 ` (2)` 后缀的重复条目

#### Scenario: 打开缺少清单的普通目录
- **WHEN** 用户选择一个不包含 `rea.json` 的目录
- **THEN** 编辑器拒绝打开并给出明确错误提示，不写入文档库

#### Scenario: 浏览器版隐藏目录工作区入口
- **WHEN** 用户在普通 Web 浏览器中打开编辑器主菜单或首页
- **THEN** 界面不显示「打开文件夹…」或「另存为文件夹…」入口

### Requirement: 目录读写范围与路径安全受控
原生层读写目录 MUST 仅限经原生文件夹选择器或系统打开事件授权的目录根路径，所有文件读写之前 MUST 执行 `canonicalize()` 校验并拒绝符号链接与 `..` 路径穿越。仅允许读写文档白名单路径（`rea.json`、`pages/*.page.tsx`、`components/main.components.tsx`、`design/system.json`、`agent/sessions.json`、`agent/system-sessions.json`、`editor/guides.json`、`assets/*`），MUST NOT 读取、修改或删除目录内 `.git/`、`README.md` 等其它文件。

#### Scenario: 拒绝越界路径与符号链接
- **WHEN** 网页层请求写入包含 `../secret.txt` 的相对路径，或目标目录内的 `pages/main.page.tsx` 是指向目录外文件的符号链接
- **THEN** 原生层拒绝该读写请求并返回安全错误，目录外文件不受任何影响

#### Scenario: 保护仓库其他文件
- **WHEN** 编辑器向已绑定 Git 仓库子目录保存或删除设计页面
- **THEN** 仅白名单内的设计文件与资源发生变更，同目录下的 `.git/`、`package.json` 和 `README.md` 保持原样

### Requirement: 画布编辑防抖增量原子写回磁盘
绑定目录工作区后，画布或元数据发生变更时，系统 SHALL 通过 500ms 防抖将改动增量写回绑定目录：仅写入内容发生变更或新增的白名单文件并删除已移除的页面/资源，未变化的文件 MUST NOT 重写。每个文件写入 MUST 经过同目录临时文件 → `sync_all()` → `rename()` 原子替换。用户按下 `⌘S` 时 SHALL 立即排空待同步变更并给出短暂成功回执；`⇧⌘S` 与「另存为文件夹…」SHALL 切换绑定目标到新目录。

#### Scenario: 修改单页节点样式后增量写回
- **WHEN** 目录工作区包含 `pages/main.page.tsx` 与 `pages/settings.page.tsx`，用户在画布上把 `main` 页某卡片的 `className` 从 `w-[320px] p-4` 改为 `w-[360px] p-6` 并等待自动保存完成
- **THEN** 仅 `pages/main.page.tsx` 被原子替换更新，`pages/settings.page.tsx` 的修改时间与内容保持不变

#### Scenario: ⌘S 立即落盘与原子保护
- **WHEN** 用户在目录工作区修改画布后立即按下 `⌘S`，且写入过程中磁盘发生权限错误
- **THEN** 原磁盘文件保持上一次完整内容且目录内不残留临时文件，界面提示保存失败原因

### Requirement: 磁盘文件变更热重载与冲突保护
原生层 SHALL 监听当前活跃目录工作区的白名单文件变化（带防抖与编辑器自身写入回声抑制）。当外部工具修改磁盘文件并通过静态校验且本地无未落盘冲突时，编辑器 SHALL 自动热更新 `DocumentSession`，保持当前相机位置与仍存在的 `designId` 选区，并将本次外部同步记为可一步 `⌘Z` 撤销的边界；若外部文件尚未通过静态校验或与本地未落盘编辑冲突，MUST 保留当前画布并展示非阻塞状态条，提供明确的错误定位或冲突解决操作。

#### Scenario: 外部 Agent 修改 TSX 后画布热刷新
- **WHEN** 目录工作区处于打开状态，外部工具在 `pages/main.page.tsx` 中将某 `<Frame>` 的 `className` 修改为 `flex flex-col gap-4 bg-[var(--rea-ds-color-surface)]` 并保存合法文件
- **THEN** 编辑器在防抖窗口后自动校验并刷新画布渲染结果，保留原有相机缩放与位置，且用户可通过 `⌘Z` 撤销此次外部更新

#### Scenario: 外部写入存在语法错误的中间文件
- **WHEN** 外部工具向 `pages/main.page.tsx` 写入了未闭合的 JSX 标签
- **THEN** 编辑器保留当前画布内容不崩溃，并在非阻塞状态条中提示具体的解析错误信息，待磁盘文件恢复合法后自动完成下一次热同步

#### Scenario: 编辑器存在未落盘修改时磁盘发生外部变更
- **WHEN** 画布刚刚完成编辑尚未写回磁盘期间，磁盘文件同时被外部 `git checkout` 改写
- **THEN** 编辑器暂停自动覆写磁盘，弹出非阻塞冲突条让用户选择「以磁盘为准重新加载」或「保留画布并写回磁盘」
