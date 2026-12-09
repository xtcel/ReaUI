# macOS 桌面版

REA UI 使用 Tauri 2 提供 macOS 12+、Apple Silicon（arm64）桌面应用。原生入口位于 `src-tauri/`，前端复用 `apps/web/` 和现有编辑器包，几何计算继续使用 Rust 编译的 WASM。

## 开发与打包

在已安装 Xcode 命令行工具的 Apple Silicon Mac 上，准备 Node.js 22.18+、pnpm 12.4.1 与 Rust 稳定工具链（1.90+）：

```bash
rustup target add wasm32-unknown-unknown aarch64-apple-darwin
pnpm install
pnpm desktop:dev
```

`desktop:dev` 自动运行 `pnpm dev`，先编译 WASM，再启动 Vite 和原生窗口。生产构建自动运行 `pnpm build`，完成 WASM、TypeScript 检查和 Web 构建后封装应用。

```bash
pnpm desktop:build:mac  # 指定 aarch64-apple-darwin，输出 app、dmg
pnpm desktop:build      # 使用当前主机架构；macOS 配置同样输出 app、dmg
```

打包产物：

| 产物 | 路径 |
|---|---|
| 应用 | `target/aarch64-apple-darwin/release/bundle/macos/ReaUI.app` |
| 安装镜像 | `target/aarch64-apple-darwin/release/bundle/dmg/ReaUI_<版本>_aarch64.dmg` |

桌面安装包版本以 git tag 为准：`v0.2.0` 打出 `0.2.0`，不需要每次改 `package.json`。`pnpm desktop:build*` 先按 `REAUI_VERSION` 环境变量 → GitHub tag → HEAD 上的 `v*` tag → 根 `package.json` 的顺序解析版本（见 `scripts/app-version.mjs`），去掉 `v` 前缀后通过 `tauri build --config '{"version":"…"}'` 覆盖打包配置，并注入 `REAUI_VERSION` 让关于页显示同一版本；`desktop:build:mac:signed` 复用同一解析器。未打 tag 的本地构建回退 `package.json` 的 `version`；GitHub Actions 在 tag 推送时把 tag 名传给 `REAUI_VERSION`。

macOS 的应用与 DMG 卷图标只取自 `src-tauri/icons/icon.icns`（源图 `designs/reaui-desktop-logo/png/reaui-app-icon-1024.png`）。换图标必须重新打包，`tauri build` 会把该文件原样复制到 `ReaUI.app/Contents/Resources/icon.icns`。

可从 Finder 打开 `.app`；DMG 内提供应用安装入口。`pnpm desktop:build:mac` 仍用于本机快速构建（无 Apple Developer ID 签名）；对外分发请使用下方的 Developer ID 签名与公证流程（Bundle ID：`com.xtcel.reaui`）。

## Apple Developer ID 签名与公证

桌面端在 [tauri.conf.json](../src-tauri/tauri.conf.json) 中配置了 Bundle ID `com.xtcel.reaui` 与 `hardenedRuntime: true`。注意切换 Bundle ID 后，本机应用数据目录将从 `com.reaui.desktop` 迁移到 `com.xtcel.reaui`。

### 1. 一键自动化配置（推荐，基于 `asc`）

借助 [asc](https://asccli.sh/)（`brew install asc`），无需在 Apple 后台和 GitHub 网页端手动配置证书与 Secrets：

1. 在 App Store Connect「用户和访问 → 集成 → App Store Connect API」生成具备 **Admin / Account Holder** 权限的 API Key，记录 `Key ID`、`Issuer ID` 并保存下载的 `AuthKey_<KeyID>.p8`。
2. 如需同步 CI Secrets，确保本机已登录 GitHub CLI（`gh auth status`）。
3. 运行一键配置脚本（或在 `.env.apple.local` 中填好 `APPLE_API_KEY`、`APPLE_API_ISSUER`、`APPLE_API_KEY_PATH` 后直接运行）：

   ```bash
   brew install asc
   pnpm desktop:setup:mac:signing \
     --key-id YOUR_KEY_ID \
     --issuer-id YOUR_ISSUER_ID \
     --key-path ~/Downloads/AuthKey_YOUR_KEY_ID.p8
   ```

   该脚本会自动登录 `asc`、注册 `com.xtcel.reaui` Bundle ID（如尚未存在）、申请 `DEVELOPER_ID_APPLICATION` 证书并导出 `.p12` 备份到 `~/.asc/reaui/`、导入登录钥匙串、更新 `.env.apple.local`，并自动通过 `gh secret set` 同步全部 6 个 GitHub Actions Secrets（重复运行默认复用本地 `.p12` 备份，不会重复消耗 Apple 证书配额；如需重新申请可加 `--force-new-cert`）。

   > 如果 `asc` 因非 Account Holder 权限无法直接创建 `Developer ID Application` 证书，由 Account Holder 在网页端签发并导出 `.p12` 后，可加 `--reuse-local-p12 <p12路径>`（配合 `APPLE_CERTIFICATE_PASSWORD`）直接完成钥匙串导入、`.env.apple.local` 更新与 GitHub Secrets 同步。

### 2. 本地签名与公证打包

若已按上方完成一键配置，或手动导入了 **Developer ID Application** 证书并配置好 `.env.apple.local`（可参考 `.env.apple.example` 复制创建）：

```bash
pnpm desktop:check:mac:signing           # 检查 Developer ID 证书与公证凭据
pnpm desktop:build:mac:signed            # 构建、签名、公证并自动校验 .app 与 .dmg
pnpm desktop:verify:mac                  # 单独复验已有产物（跳过公证检查可加 --skip-notarize）
```

如需仅本地测试签名、暂不提交公证，可运行 `node scripts/build-mac-signed.mjs --skip-notarize`。

### 3. GitHub Actions 自动发布（手动配置参考）

打 `v*` 标签触发 [desktop-release.yml](../.github/workflows/desktop-release.yml) 时，macOS job 会导入临时钥匙串、完成签名与公证并校验产物。请在仓库 **Settings → Secrets and variables → Actions** 中配置以下 Secrets：

| Secret | 必填 | 说明 |
|---|---|---|
| `APPLE_CERTIFICATE` | 是 | 从钥匙串导出的 `Developer ID Application` `.p12` 文件的 Base64 编码 |
| `APPLE_CERTIFICATE_PASSWORD` | 是 | 导出 `.p12` 时设置的密码 |
| `APPLE_SIGNING_IDENTITY` | 否 | 证书完整名称（`.p12` 中仅包含 1 张 `Developer ID Application` 证书时可留空） |
| `APPLE_API_KEY` | 是 | App Store Connect API Key ID |
| `APPLE_API_ISSUER` | 是 | App Store Connect API Issuer ID（UUID） |
| `APPLE_API_KEY_P8` | 是 | `AuthKey_<KeyID>.p8` 文件内容或其 Base64 编码 |

导出 Base64 参考命令：

```bash
base64 -i DeveloperID.p12 | pbcopy
base64 -i AuthKey_YOUR_KEY_ID.p8 | pbcopy
```

## 打开和编辑应用设计稿

[ReaUI_App.reaui](../ReaUI_App.reaui) 是当前首页和编辑器界面的可编辑复刻，包含两个 1440 × 960 画框、249 个图层。文字、矩形、椭圆、容器和矢量图标均为编辑器原生图层；画稿中的按钮和输入框用于界面参考，不执行应用交互。

![可编辑应用界面预览](assets/reaui-app-preview.jpg)

1. 首次启动桌面版后，在首页项目中打开 `ReaUI_App`。内置示例在同一份应用数据中只导入一次，保留已有项目。
2. 左栏切换「首页 · 工作空间」与「编辑器 · 画布与属性」，按 `Shift+1` 适应全部画框。
3. 默认在画布单击即可直接选中深层文字、形状与图标，双击文字进入输入；移动工具旁菜单可切换「按层级选择」。画框标题和图层栏可选择整个容器。在右栏「设计」中修改位置、尺寸、文字和外观；矢量图标还可修改 SVG 路径与视图框；「检查」可查看、复制当前 TSX。
4. 用 `⌘S` 保存：从 Finder 打开的 `.reaui` 会被直接覆盖更新；没有来源文件时弹出系统保存框。`⇧⌘S` 或主菜单「另存为 .reaui…」总是另存为新文件，之后的 `⌘S` 指向新路径；「导出当前页面代码 (.tsx)」单独保存页面源码。

安装新版桌面应用后，Finder 双击 `.reaui` 或「打开方式 → REA UI」会读取文档并直接进入编辑器，支持应用首次启动和运行中打开。启动期间的请求会保留至本地存储和编辑器就绪，多文件请求依次打开；读取或解析失败时显示具体文件名和原因，并保留当前文档。macOS 文件关联由安装后的应用包注册，旧安装包需要替换。

浏览器版不会自动安装该示例。手动导入时，先从首页打开或新建项目进入编辑器，再打开主菜单「导入 .reaui…」，在文件选择器中选择仓库根目录的 `ReaUI_App.reaui`。删除内置示例后也可用此方法重新导入。

可读源码位于 `examples/ReaUI_App/`，包含 `rea.json` 与 `pages/*.page.tsx`。修改生成脚本 `scripts/build-app-design.mjs` 后运行：

```bash
pnpm design:app
```

此命令会重建根目录 `.reaui` 和示例源码；已导入的本地文档需要手动重新导入更新。

## 保存与数据位置

桌面首页现支持本机 Codex CLI。设置中可检测安装与登录、指定路径和模型；「关联项目」打开系统文件夹选择器，读取项目作为设计参考。设计系统与 AI 生成的配置、测试方式见 [本地 AI 生成说明](local-agent.md)。运行模块已编入 Tauri，无需另启桥接服务。

编辑内容自动保存到应用 WebView 的 IndexedDB，与浏览器中的文档库相互独立。跨桌面版与浏览器版传递文档时，使用 `.reaui` 导出、导入。

桌面版 `⌘S` 会把整份文档（含资源）写回当初从 Finder 打开的那个 `.reaui`：先写同目录临时文件、`fsync`，再 `rename` 原子替换，写入中途失败不会留下半份文档。`⇧⌘S` 与主菜单「另存为 .reaui…」始终打开系统保存对话框，选定的新路径会成为之后的 `⌘S` 目标。新建、手动导入或 AI 生成、没有来源文件的文档首次 `⌘S` 也会弹保存框。导出 `.tsx`、图片与会话内的其它文件仍走原来的系统对话框，取消对话框不会写入。

写回权限刻意收窄：原生侧只接受「系统打开事件给出的路径」和「原生文件/文件夹选择器或保存对话框刚选中的路径」，网页层传来的其它路径一律拒绝，因此新增的保存入口不会扩大可写范围。路径记在应用数据目录的 `document-paths.json` 与文档库 `meta` 的 `document-files`（`{ kind: 'archive' | 'folder', path }`，兼容旧纯字符串归档记录），重启后 `⌘S` 与自动写回仍指向同一目标。来源文件在应用外被移动或删除时，`⌘S` 不会在旧路径重建文件，而是退回系统保存对话框。

桌面版还支持「打开文件夹…」与「另存为文件夹…」直接以解包目录（含 `rea.json` 与 `pages/*.page.tsx`）作为工作区，重复打开同一目录会复用既有文档记录而不产生 ` (2)` 副本；画布编辑按 500ms 防抖增量原子写回白名单文件，外部工具或 `git checkout` 修改磁盘文件后自动经静态校验热刷新画布并支持 `⌘Z` 撤销，遇到非法中间文件或未落盘冲突时保留画布并展示非阻塞提示条。

通过 Finder 打开仍会创建一份本地文档副本（同名的后续导入会带 ` (2)` 后缀），`⌘S` 更新的是原文件，不会把副本写进文档库目录。导入也支持旧 `.design.tsx` 文档迁移，这类文档没有 `.reaui` 来源路径，首次 `⌘S` 会弹保存框。

编辑器关闭窗口前会等待自动保存完成；保存失败时保留窗口并提示导出备份。该保护针对窗口关闭请求，尚未验证覆盖 `⌘Q` 退出应用。

## 验证与视觉延续

此前桌面版已验证原生启动、内置设计稿、系统对话框导出 ZIP、浏览器导入及 `.reaui` 导出再导入。

文件打开与编辑修复已通过 TypeScript 检查、253 项 TypeScript 测试和 3 项桌面端 Rust 测试，覆盖冷启动请求、运行中请求串行处理、坏文件恢复、深层选择、SVG 命中、应用两页的文字和矢量修改、撤销与文件往返。实际在 macOS Finder 双击测试文件，已确认首次启动直接进入编辑器、运行中切换文档、坏文件提示并保留当前文档、单击深层图层和双击编辑中文。实际将图标描边从 1.65 改为 2.5，通过系统对话框导出、退出应用并双击导出文件重开后，描边数值和无填充状态均保留。

本次 `.app` 生产构建成功；DMG 打包的 `hdiutil create` 遇到本机“设备未配置”错误，可直接使用构建出的 `.app`。

桌面版和设计稿沿用既有白灰表面、蓝色状态、系统字体及轮廓图标。对照现有 `DESIGN.md`、主题与实现后，本次保留 `DESIGN.md` 和 `.impeccable/design.json`，不新增全局视觉令牌。最终审查结论为可交付，原生窗口及两页画稿的复查截图位于 `.impeccable/review/desktop/`。
