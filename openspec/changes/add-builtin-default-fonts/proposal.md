## Why

目前 REA UI 虽然已经支持在单份文档内手动导入自定义字体（`assets/fonts/rea-font-*`），但软件本身没有内置任何可跨平台一致渲染的默认免费字体：属性面板的 `systemFonts` 列表仅提供字符串名称（`Inter`、`Noto Sans SC` 等），若用户本机未安装这些字体就会退回系统默认字体；Tailwind `font-family` 属性组也不支持多字体回退栈（如 `font-['Inter','Noto_Sans_SC']`）和设计系统字体令牌；位图/矢量导出也仅内联文档资产字体。结果是使用 AI 复刻设计稿时，经常出现无法还原目标字体气质、中英文混排回退割裂、以及“画布上对了、导出或换机器又变回系统字体”的问题。

## What Changes

- **内置开源默认字体包与注册表**：在 `@rea/design` 新增纯静态 `builtinFonts` 注册表（仅元数据与映射表，零二进制依赖），覆盖 UI 无衬线、几何无衬线、科技标题、衬线展示、等宽代码与中文黑体/宋体/创意展示字体（全部采用 SIL OFL 1.1 开源字体：`Inter`、`Plus Jakarta Sans`、`Space Grotesk`、`Newsreader`、`JetBrains Mono`、`Noto Sans SC`、`Noto Serif SC`、`Smiley Sans`），并通过 `@fontsource-variable/*` 与 `@chinese-fonts/dyh` 在 `apps/web` 宿主文档 Light DOM 注册规范名称的 `@font-face`（`unicode-range` 分片按需加载，保持 Tauri CSP `font-src 'self' blob: data:` 合规、离线可用）。
- **Tailwind 字体能力扩展**：在 `@rea/tailwind` 中将运行时默认 `@theme` 的 `--font-sans` / `--font-serif` / `--font-mono` 升级为内置跨平台字体栈；扩展 `font-family` 属性组以支持多字体栈（如 `Inter, Noto Sans SC` ↔ `font-['Inter','Noto_Sans_SC']`）以及设计系统字体令牌引用（`font-[family-name:var(--rea-ds-*)]`）。
- **渲染、导出与文本度量一致性**：`ShadowCanvas` 默认画布根字体使用内置默认字体栈；`rasterize()` 位图导出与 `exportFiles()` SVG 导出除继续内联 `assets/fonts/` 自定义字体外，同步按实际使用字符范围采集宿主样式表中的内置 `@font-face` 分片并以 `data:` URI 内联，保证导出像素与画布一致；`svgImport.ts` 字体测量在浏览器端优先触发或等待相关字体加载；`vector.ts` 保留完整有效字体栈而非截断为单一西文字体名。
- **AI 字体映射与编辑体验升级**：更新页面 AI 生成与设计系统生成提示词以及 `docs/agent-protocol.md` / `docs/styling-reference.md`，注入内置可用字体清单与常见商业/平台字体（如 `SF Pro`、`PingFang SC`、`Circular`、`Poppins`、`Playfair Display`、`DIN` 等）的气质替身映射与中西文搭配规则；属性面板与设计系统页提供内置字体、推荐中西文搭配预设及文档自定义字体分组选择。

## Capabilities

### New Capabilities

- `builtin-font-catalog`: 内置免费开源字体目录、宿主 Light DOM `@font-face` 加载、Tailwind `@theme` 与多字体栈/令牌解析，以及位图/SVG 导出的内置字体按需 `data:` 内联。
- `ai-font-mapping`: AI 页面与设计系统生成提示词中的内置字体清单与外部字体替身映射规则，以及属性面板、设计系统页的内置字体/搭配预设选择。

### Modified Capabilities

无。既有单文档自定义字体导入（`assets/fonts/rea-font-*`）、`.reaui` 打包校验与属性面板其它属性组语义保持兼容不变。

## Impact

- `@rea/design`：新增 `builtinFonts.ts`（内置字体目录、搭配预设、外部字体替身映射、字体栈格式化与解析）。
- `@rea/tailwind`：更新 `compiler.ts`（默认 `@theme` 字体栈）与 `extended.ts`（`font-family` 支持多字体栈与 `font-[family-name:var(--rea-ds-*)]`）。
- `@rea/design-system`：更新 `types.ts` 中的 `DEFAULT_TOKENS.typography.family` 为包含内置默认字体的跨平台字体栈。
- `@rea/renderer-dom`：更新 `ShadowCanvas.tsx` 默认 `:host` 字体栈。
- `@rea/editor`：新增导出字体切片内联 helper，更新 `export/raster.ts`、`export/run.ts`、`export/vector.ts`、`inspector/PropertyPanel.tsx`、`agent/generation.ts`、`agent/DesignSystemPage.tsx`、`session/svgImport.ts`。
- `apps/web`：新增 `@fontsource-variable/*` 与 `@chinese-fonts/dyh` 依赖，在 `vite.config.ts` 中标准化内置 `@font-face` 家族名，并在 `main.tsx` 引入 `builtinFonts.ts`。
- `docs/`：`agent-protocol.md`、`styling-reference.md`、`verification.md`。
- 不改变 `.reaui` 容器格式版本、Rust/WASM 几何内核、Tauri 权限边界与 CSP 网络策略。

## 范围说明

不做：
- 不把商业或操作系统私有字体（如苹方 `PingFang SC`、微软雅黑、`SF Pro`）的字体文件打包进软件或仓库。
- 不连接 Google Fonts 等外部在线字体 CDN，不放宽 Tauri `font-src` 到外部域名。
- 本期不实现运行期“在线字体商店”远程下载与磁盘缓存管理器，也不实现 Rust 端枚举操作系统全部本地字体列表或 `.reaui` 打包时自动对用户导入的 TTF 做静态字符子集裁剪。
- 不将大型中文字体二进制文件打包进 `@xtcel/reaui-cli` / `@xtcel/reaui-mcp` npm 单文件产物（`reaui preview` 继续保持轻量，仅保留系统/内置字体栈名称声明与已有文档 `assets/fonts/` 内联）。
