## ADDED Requirements

### Requirement: 内置 SIL OFL 1.1 跨平台默认字体目录与加载

`@rea/design` MUST 提供统一且无 DOM/二进制依赖的内置免费字体目录，覆盖无衬线 UI、几何无衬线、科技展示、衬线、等宽与中文黑体/宋体/创意展示字体；`apps/web` MUST 随构建静态分发对应的 SIL OFL 1.1 开源 WOFF2 字体分片并在宿主文档 Light DOM 注册规范名称的 `@font-face`（`Inter`、`Plus Jakarta Sans`、`Space Grotesk`、`Newsreader`、`JetBrains Mono`、`Noto Sans SC`、`Noto Serif SC`、`Smiley Sans`），且 MUST NOT 发起任何外部网络请求。

#### Scenario: 宿主文档加载规范字体名
- **WHEN** 启动 Web 编辑器或 Tauri 桌面应用
- **THEN** 主文档样式表中存在 `Inter`、`Plus Jakarta Sans`、`Space Grotesk`、`Newsreader`、`JetBrains Mono`、`Noto Sans SC`、`Noto Serif SC`、`Smiley Sans` 的 `@font-face` 规则，且所有 `url(...)` 均为同源静态资源（满足 `font-src 'self' blob: data:`）

#### Scenario: 无网络环境下正常渲染内置字体
- **WHEN** 在完全断网的桌面应用中使用 `font-['Inter','Noto_Sans_SC']` 或 `font-['Smiley_Sans']` 渲染文本
- **THEN** 编辑器画布与行内文本编辑器均使用对应内置字体渲染，不回退到空白或报错

### Requirement: Tailwind 默认字体栈与扩展字体属性组

`@rea/tailwind` 的运行时编译主题 MUST 将 `font-sans`、`font-serif`、`font-mono` 默认前置对应的内置跨平台字体栈；`font-family` 属性组 SHALL 支持单一字体名、逗号分隔的多字体栈以及设计系统字体令牌引用（`font-[family-name:var(--rea-ds-*)]`）。

#### Scenario: 默认字体类前置内置字体
- **WHEN** 文本节点使用 `font-sans`、`font-serif` 或 `font-mono`
- **THEN** 编译出的 CSS 变量 `--font-sans`、`--font-serif`、`--font-mono` 分别以 `"Inter", "Noto Sans SC"`、`"Newsreader", "Noto Serif SC"`、`"JetBrains Mono", "Noto Sans SC"` 为优先字体

#### Scenario: 读写多字体栈与设计系统令牌
- **WHEN** 属性面板向节点写入 `'Inter, Noto Sans SC'`，或页面源码包含 `font-['Plus_Jakarta_Sans','Noto_Sans_SC']` 或 `font-[family-name:var(--rea-ds-typography-family)]`
- **THEN** `readProperty(className, 'font-family')` 与 `patchClassName()` 正确往返解析，编译结果输出对应 `font-family` 声明且无安全过滤诊断错误

### Requirement: 位图与 SVG 导出保留内置字体

导出 PNG / JPG / WEBP 位图及真矢量 SVG 时，导出管线 SHALL 自动检测导出图层文本实际用到的内置字体与字符范围，仅提取匹配的 `@font-face` 分片并转为 `data:` URI 内联进导出内容，同时 SVG 导出 MUST 保留完整的有效字体回退栈。

#### Scenario: 导出含内置中英文字体的图层为位图
- **WHEN** 导出包含 `font-['Space_Grotesk','Noto_Sans_SC']` 中英文混合文案的卡片为 PNG
- **THEN** `<foreignObject>` 内仅内联命中卡片文本码点的 `Space Grotesk` 与 `Noto Sans SC` `@font-face` `data:font/woff2;base64,...` 规则，导出的位图不退回系统默认字体

#### Scenario: 导出 SVG 保留字体回退链
- **WHEN** 导出使用 `font-['Inter','Noto_Sans_SC']` 的文本图层为 SVG
- **THEN** 生成的 `<g font-family="...">` 保留完整的字体栈而不截断为仅剩 `Inter`
