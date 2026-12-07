## Context

REA UI 当前已经在单文档层实现了自定义字体导入流程：
- [fontAssets.ts](file:///Users/zhangyong/workspace/rea.ui/packages/design/src/fontAssets.ts) 与 [fonts.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/session/fonts.ts) 支持将用户手动选择的 `.woff2/.woff/.ttf/.otf` 存为 `assets/fonts/rea-font-<digest>-<ext>-<hexlabel>.*`。
- [ShadowCanvas.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/renderer-dom/src/ShadowCanvas.tsx) 在宿主 `ownerDocument.fonts` 注册这些文档资产字体；[raster.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/export/raster.ts) 与 [run.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/export/run.ts) 会把 `rea-font-*` 转成 `data:` URI 内联进导出图；[tauri.conf.json](file:///Users/zhangyong/workspace/rea.ui/src-tauri/tauri.conf.json) 的 CSP 为 `font-src 'self' blob: data:`。

但工程仍缺少「开箱即用的内置默认免费字体体系」，存在四个直接断点：
1. **无内置字体资源**：[PropertyPanel.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/inspector/PropertyPanel.tsx) 里的 `systemFonts` 只有字符串名称（`Inter`、`Noto Sans SC` 等），没有任何随软件分发的字体文件；[types.ts](file:///Users/zhangyong/workspace/rea.ui/packages/design-system/src/types.ts) 的 `DEFAULT_TOKENS.typography.family` 与 [ShadowCanvas.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/renderer-dom/src/ShadowCanvas.tsx) 的 `:host` 也仅使用系统字体栈。
2. **Tailwind 字体能力受限**：[compiler.ts](file:///Users/zhangyong/workspace/rea.ui/packages/tailwind/src/compiler.ts) 的 `--font-sans` / `--font-serif` / `--font-mono` 未绑定内置字体；[extended.ts](file:///Users/zhangyong/workspace/rea.ui/packages/tailwind/src/extended.ts) 的 `font-family` 只识别单个字体名（`font-['Inter']`），不识别逗号分隔的多字体回退栈（如 `font-['Inter','Noto_Sans_SC']`），也不识别设计系统字体令牌（注意在 Tailwind v4 中必须使用 `font-[family-name:var(--rea-ds-*)]`，裸写 `font-[var(...)]` 会被编译成 `font-weight`）。
3. **导出链路只内联 `rea-font-*`**：使用内置默认字体或 `font-sans` 时，[raster.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/export/raster.ts) 的 `<foreignObject>` 离屏文档无法加载页面的同源 `/assets/*.woff2`，导致画布正常而导出 PNG/JPG 退回系统字体；[vector.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/export/vector.ts) 的 `snapshotOf()` 仅取 `.split(',')[0]`，丢失了中文字体回退链。
4. **AI 不知道可用字体与替身策略**：[generation.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/agent/generation.ts) 与 [DesignSystemPage.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/agent/DesignSystemPage.tsx) 未向模型提供内置可用字体目录及外部商业/系统字体（如 `SF Pro`、`PingFang SC`、`Circular`、`Playfair`、`DIN` 等）的替身映射规则。

## Goals / Non-Goals

**Goals:**
- 为 REA UI 内置一套全部基于 **SIL OFL 1.1** 开源协议、可随 Apache-2.0 软件与仓库安全分发的跨平台默认字体库（`Inter`、`Plus Jakarta Sans`、`Space Grotesk`、`Newsreader`、`JetBrains Mono`、`Noto Sans SC`、`Noto Serif SC`、`Smiley Sans`）。
- 保证编辑器画布（Web 与 Tauri 桌面端）、`TextEditor`、设计系统预览、PNG/JPG/WEBP 位图导出与 SVG 导出渲染的内置字体完全一致、100% 离线可用且遵守现有 CSP。
- 打通 Tailwind 默认字体栈、`font-family` 多字体栈与设计系统字体令牌读写。
- 为 AI 页面生成与设计系统生成注入明确的可用字体与外部设计稿字体替身映射规则，并在属性面板与设计系统页提供字体与中西文搭配预设选择。

**Non-Goals:**
- 不在 Git 仓库提交十余 MB 二进制字体文件，也不打包任何商业或操作系统私有字体（如苹方、微软雅黑、SF Pro）。
- 不依赖外部在线字体 CDN，不实现运行期联网下载字体缓存管理器或 Rust 枚举操作系统全部本机字体。
- 不把大型中文字体资源打进 `@xtcel/reaui-cli` / `@xtcel/reaui-mcp` 单文件包，也不改变 `.reaui` 容器格式版本。

## Decisions

### D1. 纯元数据在 `@rea/design`，字体文件通过 npm 包在 `apps/web` 按分片加载

- `@rea/design` 新增纯 TypeScript 模块 `builtinFonts.ts`，导出内置字体目录（`BUILTIN_FONTS`）、中西文搭配预设（`FONT_PAIRINGS`）、外部常见字体替身映射表（`FONT_SUBSTITUTIONS`）及字体栈规范化/查询 helper。它不导入 `.woff2` 或 CSS，确保 Node CLI（`@xtcel/reaui-cli`）、MCP（`@xtcel/reaui-mcp`）和单元测试保持轻量。
- `apps/web` 通过 `pnpm` 引入 `@fontsource-variable/inter`、`@fontsource-variable/plus-jakarta-sans`、`@fontsource-variable/space-grotesk`、`@fontsource-variable/newsreader`、`@fontsource-variable/jetbrains-mono`、`@fontsource-variable/noto-sans-sc`、`@fontsource-variable/noto-serif-sc` 以及 `@chinese-fonts/dyh`（Smiley Sans 得意黑）。
- 由于 `@fontsource-variable/*` CSS 默认声明 `'Inter Variable'`、`'Noto Sans SC Variable'` 等名称，而 `@chinese-fonts/dyh` 默认声明 `"Smiley Sans Oblique"` 且带有 `local(...)`，在 `apps/web/vite.config.ts` 中新增轻量 CSS 转换插件 `builtinFontsCssPlugin()`，把这批内置字体包 CSS 中的 `font-family` 统一改写为规范设计名（`Inter`、`Plus Jakarta Sans`、`Space Grotesk`、`Newsreader`、`JetBrains Mono`、`Noto Sans SC`、`Noto Serif SC`、`Smiley Sans`）并去除不确定的 `local(...)` 前缀；由 `apps/web/src/builtinFonts.ts` 通过 JS 模块分别导入各字体样式表并由 `apps/web/src/main.tsx` 在宿主 **Light DOM** 引入，确保 dev 与生产构建中均经过 Vite 转换插件与 `generateBundle` 规范化。
- **替代方案与取舍**：曾对比过用 `fontTools.subset` 预生成单文件子集放到 `apps/web/public/fonts/`，但它会向 Git 引入二进制大文件且可能遗漏生僻汉字；采用 Fontsource / cn-font-split 的 `unicode-range` 分片方案后，Git 仅记录 `package.json` 与 `pnpm-lock.yaml`，浏览器端按字符区间按需拉取几十 KB 分片，Tauri 桌面打包时所有分片随 `apps/web/dist` 本地打包，完全满足离线与 `'self'` CSP。

### D2. Light DOM 注册 `@font-face` + 升级 Tailwind 默认字体栈与属性组解析

- 在 Chromium 与 WebKit（Tauri macOS WKWebView）中，Shadow DOM `<style>` 内部声明的 `@font-face` 存在加载失效问题；将内置字体 `@font-face` 全部挂载到主文档 Light DOM 后，[ShadowCanvas.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/renderer-dom/src/ShadowCanvas.tsx) 内的所有文字节点与 Shadow DOM 外的 `TextEditor` 均可无缝使用。
- [compiler.ts](file:///Users/zhangyong/workspace/rea.ui/packages/tailwind/src/compiler.ts) 的 `TailwindCompiler` 在 `@theme` 中将 `--font-sans`、`--font-serif`、`--font-mono` 分别前置内置字体栈（`Inter + Noto Sans SC`、`Newsreader + Noto Serif SC`、`JetBrains Mono + Noto Sans SC`），再回退到系统默认字体；[ShadowCanvas.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/renderer-dom/src/ShadowCanvas.tsx) 的 `:host` 根字体与 [types.ts](file:///Users/zhangyong/workspace/rea.ui/packages/design-system/src/types.ts) 的 `DEFAULT_TOKENS.typography.family` 同步前置 `"Inter", "Noto Sans SC"`。
- [extended.ts](file:///Users/zhangyong/workspace/rea.ui/packages/tailwind/src/extended.ts) 的 `font-family` 属性组扩展支持：
  1. 单字体与逗号分隔多字体栈双向读写：`Inter, Noto Sans SC` ↔ `font-['Inter','Noto_Sans_SC']`；
  2. 设计系统字体令牌读写：`var(--rea-ds-typography-family)` / `var(--rea-ds-type-*-family)` ↔ `font-[family-name:var(--rea-ds-...)]`。

### D3. 位图与 SVG 导出按实际字符切片内联内置 `@font-face`

- 封装纯解析/匹配 helper（`unicodeRange.ts` 与 `export/fonts.ts`）：给定导出 DOM 子树上文本节点的 `computed.fontFamily` 和文本字符集，在 `ownerDocument.styleSheets` 中扫描同源可读的 `CSSFontFaceRule`（如遇到跨域样式表捕获 `SecurityError` 后安全跳过）。
- 仅筛选出 `font-family` 命中导出所用字体（含内置字体与 `rea-font-*` 自定义字体）且 `unicode-range` 覆盖文本中至少一个码点的 `@font-face` 规则，将其 `src` 中的 `.woff2` URL 拉取并缓存为 `data:font/woff2;base64,...`，把内联后的 `@font-face` 样式写入 `raster.ts` 的 `<foreignObject>` `<style>` 与 `export/run.ts` 的 `<svg><style>`。
- [vector.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/export/vector.ts) 的 `snapshotOf()` 保留完整字体栈（归一化引号与逗号分隔，不再只保留第一个字体名），使 SVG 在其它设计工具中仍保留中文字体回退。
- [ShadowCanvas.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/renderer-dom/src/ShadowCanvas.tsx) 监听 `document.fonts.ready` / `loadingdone` 触发 `onReady?.()`，确保文字排版测量与画布高亮同步刷新；[svgImport.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/session/svgImport.ts) 在测量前辅助触发所需内置字体加载。

### D4. AI 提示词、设计系统页与属性面板协同引导

- 在 [generation.ts](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/agent/generation.ts)（页面生成 `FORMAT_RULES`）和 [DesignSystemPage.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/agent/DesignSystemPage.tsx)（`systemPrompt`）以及 [agent-protocol.md](file:///Users/zhangyong/workspace/rea.ui/docs/agent-protocol.md) 中补充「内置可用字体与外部字体替身映射规范」：明确列出 8 款内置字体、推荐的中西文搭配写法（如 `font-sans`、`font-['Plus_Jakarta_Sans','Noto_Sans_SC']`、`font-['Newsreader','Noto_Serif_SC']`、`font-['JetBrains_Mono','Noto_Sans_SC']`、`font-['Smiley_Sans','Noto_Sans_SC']`），以及针对 `SF Pro` / `PingFang SC` / `Circular` / `Poppins` / `Playfair Display` / `DIN` 等外部设计稿字体的替身选择与 `tracking` / 字重微调建议。
- 更新 [PropertyPanel.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/inspector/PropertyPanel.tsx) 字体区：支持展示推荐搭配预设（如 `Inter + Noto Sans SC`）、内置单字体与当前文档导入字体，选中后直接写出合法 Tailwind 字体栈类；同时在 [DesignSystemPage.tsx](file:///Users/zhangyong/workspace/rea.ui/packages/editor/src/agent/DesignSystemPage.tsx) 排版「字体栈」输入框下方增加一键应用内置搭配预设的快捷按钮。

## Risks / Trade-offs

- **构建产物体积增长**：引入全量 `Noto Sans SC` 与 `Noto Serif SC` 可变字体分片后，`apps/web/dist/assets/` 会新增约 12–13 MB 静态 `.woff2` 文件（Tauri `.app` / `.dmg` 安装包会随之增大）。**缓解**：这些文件全部分离为静态字体切片，不进入 `index.js` 主 JS bundle；Web 端借助 `unicode-range` 仅按当前页面实际出现的汉字按需加载，不影响首屏加载速度。
- **Vite CSS 字体名改写依赖外部包声明格式**：`builtinFontsCssPlugin()` 依赖 `@fontsource-variable/*` 与 `@chinese-fonts/dyh` CSS 中的 `font-family` 字符串匹配。**缓解**：通过 `pnpm-lock.yaml` 锁定包版本，并在单元测试或构建验证脚本中校验产出的 CSS 含有目标规范 `font-family` 名称，防止升级依赖时静默失效。
- **导出的 `preview.html` 离线中文字体依赖**：为避免把十余 MB 中文字体打入 `@xtcel/reaui-cli` 单文件 npm 包，`reaui preview` 仍保持系统/内置栈声明而不硬嵌入全部中文字体切片（仅内联文档自有的 `assets/fonts/rea-font-*`）。这是 CLI 体积与离线独立性之间的有意取舍。
- **非开源国产商用字体暂不内置**：`HarmonyOS Sans`、`MiSans`、`阿里巴巴普惠体` 等因第三方开源仓库再分发授权限制，本次不纳入软件内置，在 AI 映射规则中自动映射到最接近的 `Noto Sans SC` / `Inter` / `Plus Jakarta Sans` 等组合。

## Open Questions

- 后续版本是否需要在设置页提供「扩展字体本地缓存」（允许桌面版/Web 用户按需从镜像下载 `HarmonyOS Sans` / `MiSans` 到本机缓存，并结合 Rust `font-kit`/CoreText 枚举操作系统本机已安装字体）？本期先完成核心 SIL OFL 1.1 内置字体底座与 AI 映射闭环。
