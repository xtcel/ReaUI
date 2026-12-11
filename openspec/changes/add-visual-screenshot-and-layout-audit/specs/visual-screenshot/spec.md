## ADDED Requirements

### Requirement: 离线预览与截图字体一致性
`packages/reaui-cli` 的预览与截图渲染管线 SHALL 在既有 `assets/` 图片与 `assets/fonts/` 字体基础上，解析并加载文档所引用的内置默认离线字体（`Inter`、`Noto Sans SC`、`JetBrains Mono` 等），确保离线渲染与编辑器画布的文本折行、基线及容器高度保持一致；未启用远程网络请求时 MUST NOT 发起外部字体或图片下载。

#### Scenario: 渲染包含中文与内置字体类的页面
- **WHEN** 页面节点使用了 `className="font-sans text-[16px] leading-[24px]"` 的中文与英文混排文本
- **THEN** 离线截图渲染出的文本使用对应的内置离线字体而非系统随机回退字体，不发起外部网络请求

### Requirement: 双通道 PNG 视觉截图（CLI 与 MCP）
CLI SHALL 提供 `reaui screenshot <dir|file.reaui>`（支持 `--page`、`--artboard`、`--node`、`--scale 1|2`、`--out`、`--diagnose`、`--json`、`--browser`），MCP SHALL 提供 `reaui_screenshot`（返回 MCP `image` 内容块及可选布局诊断结果）。连接到运行中的 Live Canvas Bridge 时 SHALL 优先复用编辑器画布实时出图；离线执行时 SHALL 通过 Node 原生 CDP 自动探测本机浏览器（优先级：`--browser`/`REAUI_CHROME_PATH` → Playwright Chromium 缓存 → 系统 Chrome/Chromium/Edge/Brave），且 `@xtcel/reaui-cli` MUST NOT 将浏览器二进制打包进 npm 发布物。未找到可用浏览器时 MUST 返回结构化错误码 `BROWSER_NOT_FOUND` 与明确安装指引。

#### Scenario: 连接 Live Canvas 时直接截取当前画板
- **WHEN** 桌面端编辑器已打开并启用 Bridge，外部 Agent 调用 `reaui_screenshot` 请求画板 `desktop-home` 的 `2x` PNG
- **THEN** MCP 直接通过 Bridge 从当前画布返回 `2x` PNG 图像内容块，不额外启动无头浏览器进程

#### Scenario: 离线模式自动探测本机浏览器出图
- **WHEN** 未连接编辑器，用户在命令行执行 `reaui screenshot ./demo --artboard desktop-home --out shot.png` 且本机已安装 Chrome
- **THEN** CLI 自动探测本机 Chrome，等待字体与图片加载完成后生成 `shot.png`

#### Scenario: 无可用浏览器时返回结构化提示
- **WHEN** 未连接编辑器且运行环境中既未指定 `--browser` 也未探测到任何 Chromium 系浏览器
- **THEN** CLI/MCP 返回错误码 `BROWSER_NOT_FOUND` 及安装 Chrome 或设置 `REAUI_CHROME_PATH` 的说明，退出码非零但不崩溃
