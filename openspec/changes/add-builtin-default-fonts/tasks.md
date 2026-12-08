> 任务按依赖顺序排列：1 内置字体目录与静态分发 → 2 Tailwind 与画布字体栈 → 3 导出字体内联与 SVG 测量 → 4 属性面板、设计系统与 AI 提示词 → 5 文档同步与严格校验。

## 1. 内置字体目录与宿主 Light DOM 加载

- [x] 1.1 新建 `packages/design/src/builtinFonts.ts` 并在 `packages/design/src/index.ts` 导出：定义 `BUILTIN_FONTS`、`FONT_PAIRINGS`、`FONT_SUBSTITUTIONS`、`DEFAULT_SANS_STACK`、`DEFAULT_SERIF_STACK`、`DEFAULT_MONO_STACK` 与 `formatFontStack()` / `parseFontStack()` / `fontPromptCatalog()` 等纯元数据辅助函数（无 DOM / 二进制依赖）
- [x] 1.2 为 `@rea/design` 编写 `packages/design/src/builtinFonts.test.ts`：覆盖目录元数据完整性、OFL-1.1 授权声明、字体栈解析/格式化及常见商业/平台字体替身映射查询
- [x] 1.3 在 `apps/web/package.json` 安装 `@fontsource-variable/inter`、`@fontsource-variable/plus-jakarta-sans`、`@fontsource-variable/space-grotesk`、`@fontsource-variable/newsreader`、`@fontsource-variable/jetbrains-mono`、`@fontsource-variable/noto-sans-sc`、`@fontsource-variable/noto-serif-sc` 与 `@chinese-fonts/dyh`（锁定版本并保持本地 `.pnpm-store` 一致）
- [x] 1.4 新建 `apps/web/src/builtinFonts.ts`（逐包导入各内置字体 CSS，确保 Vite dev / build 均触发 `transform`）并在 `apps/web/src/main.tsx` 引入，同时在 `apps/web/vite.config.ts` 增加 `builtinFontsCssPlugin()`（含 `transform` 与 `generateBundle` 规范化），将 `@fontsource-variable/*` 与 `@chinese-fonts/dyh` 的 `@font-face` `font-family` 统一改写为规范设计名并去除不确定的 `local(...)` 前缀

## 2. Tailwind 字体栈与画布默认字体

- [x] 2.1 更新 `packages/tailwind/src/compiler.ts`：在运行时 `@theme` 中将 `--font-sans`、`--font-serif`、`--font-mono` 前置为内置跨平台默认字体栈（保留系统字体回退）
- [x] 2.2 更新 `packages/tailwind/src/extended.ts` 的 `font-family` 属性组：支持单字体名、逗号分隔的多字体栈（`Inter, Noto Sans SC` ↔ `font-['Inter','Noto_Sans_SC']`）与设计系统字体令牌（`var(--rea-ds-*)` ↔ `font-[family-name:var(--rea-ds-*)]`）双向读写
- [x] 2.3 更新 `packages/tailwind/test/properties.test.ts`：补全 `font-sans` / `font-serif` / `font-mono` 内置字体栈编译、多字体栈往返、设计系统字体令牌往返与非法注入拦截测试
- [x] 2.4 更新 `packages/design-system/src/types.ts`（`DEFAULT_TOKENS.typography.family`）与 `packages/renderer-dom/src/ShadowCanvas.tsx`（`:host` 默认字体与 `document.fonts.ready` / `loadingdone` 就绪回调）

## 3. 导出内置字体内联与度量校准

- [x] 3.1 新建 `packages/editor/src/export/fonts.ts`：实现 `unicode-range` 解析与码点匹配、`document.styleSheets` 同源 `CSSFontFaceRule` 扫描（安全跳过跨域样式表）、`.woff2` URL 到 `data:` URI 的缓存转码，以及按导出树实测文本收集需内联的内置字体 `@font-face`
- [x] 3.2 编写 `packages/editor/src/export/fonts.test.ts`：覆盖 `unicode-range` 单点/区间/通配符解析、字符切片命中筛选与字体栈提取逻辑
- [x] 3.3 更新 `packages/editor/src/export/raster.ts` 与 `packages/editor/src/export/run.ts`：在保留原有 `assets/fonts/rea-font-*` 内联的基础上，同步按文本实际字符集内联命中的内置字体 `@font-face` 分片
- [x] 3.4 更新 `packages/editor/src/export/vector.ts`（`snapshotOf` 保留完整有效字体栈而非仅取第一项，同步更新 `vector.test.ts`）与 `packages/editor/src/session/svgImport.ts`（浏览器端触发并校准字体度量）

## 4. 属性面板、设计系统与 AI 提示词引导

- [x] 4.1 更新 `packages/editor/src/inspector/PropertyPanel.tsx`：升级「文字 → 字体」建议列表，纳入推荐中西文搭配预设、内置跨平台单字体、文档自定义字体与系统通用族，支持直接选择搭配预设并写出多字体栈类，同时在 `packages/editor/src/inspector/model.test.tsx` 补测
- [x] 4.2 更新 `packages/editor/src/agent/DesignSystemPage.tsx`（排版「字体栈」快捷内置搭配预设选择 + `systemPrompt` 内置字体引导）与 `apps/web/src/system.css`
- [x] 4.3 更新 `packages/editor/src/agent/generation.ts`：在 `FORMAT_RULES` 与 `systemContext` 注入内置可用字体目录、推荐 Tailwind 中西文搭配类及外部商业/系统字体替身映射表，并在测试中验证提示词包含字体映射引导

## 5. 文档同步与全量校验

- [x] 5.1 同步更新 `docs/agent-protocol.md`、`docs/styling-reference.md` 与 `docs/verification.md`
- [x] 5.2 运行 `pnpm typecheck`、`pnpm test`、`pnpm build`、`openspec validate add-builtin-default-fonts --strict` 与 `git diff --check` 并核对构建产物中的内置字体 `@font-face` 与切片输出
