## 背景

当前 `packages/reaui-cli/src/commands/preview.ts` 已经能将 `assets/` 图片和用户上传的 `assets/fonts/` 字体以 `data:` URL 内联至自包含 HTML，但仍缺少两个关键拼图：
1. 内置默认离线字体（`packages/design/src/builtinFonts.ts`，如 `Inter`、`Noto Sans SC`、`JetBrains Mono` 等）尚未进入 CLI 预览包体解析，离线渲染时回退到系统字体，导致文本换行与宽高测算失真。
2. 既没有从 CLI/MCP 输出 PNG 视觉截图的能力，也没有面向浏览器真实渲染盒模型的自动布局诊断，Agent 生成或改稿无法闭环验证视觉质量。

## 目标

1. 实现不膨胀 `@xtcel/reaui-cli` / `@xtcel/reaui-mcp` npm 包体积的双通道 PNG 截图能力。
2. 利用 REA UI 原生运行于真实 DOM 的优势，建立统一的 `dom-layout-audit` 诊断引擎（同一份无副作用审计逻辑在编辑器 Shadow DOM 与离线 CDP 页面中共同复用）。
3. 在应用内 Agent 中形成「静态校验 → 画布渲染 → 真实布局诊断 → 最多 1 轮自动修复」闭环。

## 决策

### D1：双通道截图路由（Live Canvas 优先 + 离线零依赖 CDP）

- **通道 A（Live Canvas 快速通道）**：当连接了运行中的编辑器 Bridge（来自 `add-live-canvas-mcp`）且未指定离线 `path` 时，直接复用编辑器当前渲染画布节点执行截图（沿用编辑器既有的 `foreignObject` + `<canvas>` 位图导出管线）并在宿主页面内采集 DOM 布局诊断，零启动开销、毫秒级返回。
- **通道 B（离线无头 CDP 通道）**：CLI/MCP 不把 Playwright 或 Chromium 写入 npm 依赖。按固定优先级探测本机浏览器可执行文件：
  1. 显式传入的 `--browser <path>` 或环境变量 `REAUI_CHROME_PATH`；
  2. 本机用户缓存中的 Playwright Chromium 可执行文件；
  3. macOS / Linux / Windows 标准安装路径下的 Chrome / Chromium / Edge / Brave。
  通过 Node 22 原生 `WebSocket` 直接与无头浏览器 `--remote-debugging-port=0` 通信，加载内联了内置离线字体、图片与设计系统变量的渲染页，等待 `document.fonts.ready` 与图片 `decode()` 后截取目标画板或节点 PNG，并执行同源的 DOM 布局诊断脚本。
- **备选方案**：直接将 `playwright` 作为必需依赖安装。但由于自动下载数百 MB 浏览器二进制会导致 `npx @xtcel/reaui-cli` 极慢且与当前「零运行时重依赖」理念冲突，因此采用轻量原生 CDP 协议直连本机浏览器。

### D2：预览与截图的内置离线字体按需解析

`preview.ts`（以及复用的截图渲染器）根据页面/组件实际使用或默认字体栈，从内置离线字体目录解析对应 `.woff2` 文件并生成 `@font-face`（`data:font/woff2;base64,...`）注入样式。为控制单文件体积，优先按页面声明到的字体族按需内联，避免把全部全量中文字体无差别打进单页 `preview.html`。

### D3：五类真实 DOM 布局诊断规则与误报抑制

`packages/renderer-dom/src/layoutAudit.ts` 以纯浏览器 DOM 只读遍历实现以下五类检测：
1. `LAYOUT_TEXT_OVERFLOW`：对 `Text` 节点检查 `scrollWidth > clientWidth + 1` 或 `scrollHeight > clientHeight + 1`（排除单行刻意省略 `truncate`/`line-clamp-*` 的节点），给出如改用 `h-auto whitespace-pre-wrap` 或放宽 `w-[…]` 的提示。
2. `LAYOUT_OUT_OF_BOUNDS`：计算子节点包围盒相对所属顶层画板 `Frame` 的越界距离；若祖先容器显式设置了 `overflow-hidden` / `overflow-clip` 且该子节点非关键 `Text`，降级或跳过裁切误报。
3. `LAYOUT_SIBLING_OVERLAP`：在同一流式或自由容器的可见直接子图层之间检测交叠；仅在重叠面积占比显著（例如超过较小节点面积 15%）且涉及 `Text` 或未声明负外边距/显式叠放意图的兄弟元素时报警，避免把徽章角标、叠加头像或装饰背景误判为错误。
4. `LAYOUT_CONTRAST_LOW`：解析文本计算前景色与沿祖先链向上合成的不透明背景色（含透明度混合），按 WCAG AA 标准检查（普通字 `< 4.5:1`，大号/粗体 `< 3:1`）；遇到渐变或图片底时标记为无法静态/纯色判定而非盲目报红。
5. `LAYOUT_ZERO_SIZE`：检查非 `Line`、非 `hidden` 节点的渲染宽高是否 `< 1px`。

### D4：应用内 Agent 最多 1 轮自动自检修复

在 `packages/editor/src/agent/` 中，新生成或大改页面完成静态 `validate` 并首次同步上画布后，等待一帧渲染完成执行 `layoutAudit`：
- 仅当存在 `severity: 'error'` 诊断项（如文字被截断、关键文字明显溢出画板或 0 尺寸塌缩）时，自动发起**最多 1 轮**修复请求，携带结构化诊断报告（若当前模型支持多模态视觉输入，可一并附带该画板 PNG 截图）。
- 修复结果经过同样校验后提交，并按既有轮次合并策略纳入同一条 `HistoryEntry`（用户一次 `⌘Z` 即可撤销整轮含自检修复）。
- 严格封顶 1 轮自动修复，且用户点击「停止」可立即中断。

## 风险与取舍

- **[Risk] 用户极简服务器或 CI 容器内未安装任何 Chrome/Edge/Playwright** → 离线截图无法凭空渲染，必须清晰返回 `BROWSER_NOT_FOUND` 错误码及可复制的安装提示（如安装 Chrome 或设置 `REAUI_CHROME_PATH`），同时保持静态 `validate`、`read`、`audit` 完全可用。
- **[Risk] 兄弟节点重叠（`LAYOUT_SIBLING_OVERLAP`）在有叠层卡片/角标设计时产生误报** → 将典型装饰性绝对定位图标或显式负 `margin` 纳入降噪规则，默认将部分场景标为 `warning` 而非阻断性 `error`，只在 `Text` 与 `Text` 直接压字等高置信度场景标为 `error`。
- **[Trade-off] Live Canvas 复用 `foreignObject` 截图在极少数跨源外链资源下会污染画布** → REA UI 协议已禁止远程图片与远程字体 URL，所有资产均来自本地 `assets/` data/blob URL，天然免疫 `tainted canvas`。

## 未决定

- 多画板页面调用 `reaui_screenshot` 未指定 `--artboard` 时，默认返回第一个主画板截图还是拼接多画板网格图；初步倾向于默认输出第一张主画板（或按 `--page` 全画板分页返回多张图片），具体输出阈值可在实现任务中微调。
- 内置离线字体中文字体体积较大（数 MB 级），在 CLI `preview.html` 与 CDP 渲染中按 `unicode-range` 分片还是本机磁盘 `file://` URL 直读；CDP 离线截图场景可直接从包内路径引用本地字体文件以大幅降低内存与序列化耗时，`preview.html` 可按需开关字体内联。
