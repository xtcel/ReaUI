import type { SiteDictionary } from './types';

export const zh: SiteDictionary = {
  locale: 'zh',
  htmlLang: 'zh-CN',
  ogLocale: 'zh_CN',
  brandName: 'REA UI',
  nav: [
    { key: 'home', label: '概览', href: '/zh' },
    { key: 'agents', label: 'Agent 与 MCP', href: '/zh/agents' },
    { key: 'docs', label: '文档', href: '/zh/docs' },
    { key: 'compare', label: '对比', href: '/zh/vs/figma' },
    { key: 'download', label: '下载', href: '/zh/download' },
  ],
  actions: {
    openEditor: '打开在线编辑器',
    downloadDesktop: '下载桌面版',
    tryInBrowser: '浏览器在线体验',
    readDocs: '阅读完整文档',
    exploreAgents: '查看 Agent 接入指南',
    copy: '复制',
    copied: '已复制',
    viewOnGithub: 'GitHub',
    switchLocaleLabel: 'English',
    themeToDark: '切换为深色外观',
    themeToLight: '切换为浅色外观',
    backHome: '返回首页',
    searchDocs: '搜索文档',
    searchPlaceholder: '搜索文档（入门、CLI、MCP、.reaui 文件格式）…',
    noSearchResults: '没有找到匹配的文档内容。',
    onThisPage: '本页目录',
    previousDoc: '上一篇',
    nextDoc: '下一篇',
    menu: '菜单',
  },
  meta: {
    homeTitle: 'REA UI — 以 React TSX 与 Tailwind 为唯一设计源的开源 AI 设计编辑器',
    homeDescription:
      '让 AI Agent 生成初稿，在 Rust/WASM 驱动的画布上逐层精调，并将 React TSX + Tailwind CSS 作为同一份可编辑设计源持续迭代。',
    downloadTitle: '下载 REA UI — macOS 桌面版、Windows 安装包、CLI 与自托管 Web 编辑器',
    downloadDescription:
      '获取已签名公证的 macOS Apple Silicon 与 Windows 桌面版 REA UI，免安装体验在线编辑器，或通过 @xtcel/reaui-cli 在终端使用。',
    agentsTitle: '接入 AI Agent — 为 Claude Code、Cursor 与 Codex 提供 MCP 服务与 CLI',
    agentsDescription:
      '通过 @xtcel/reaui-mcp 让 Claude Code、Cursor、Codex CLI 与 WorkBuddy 直接生成、校验并迭代可编辑的 .reaui 设计文档。',
    docsIndexTitle: '文档中心 — REA UI',
    docsIndexDescription:
      '涵盖 REA UI 画布操作、.reaui 文件结构、@rea/design Agent 协议、CLI 工具、MCP 服务与自托管部署的完整技术文档。',
  },
  hero: {
    title: 'AI 生成初稿，画布精细调优。',
    subtitle:
      '一款支持自托管的开源 UI 设计编辑器。React TSX 与 Tailwind CSS 就是唯一的可编辑设计源——让 AI 搭好结构，你在画布上逐层细调，再把同一份文件交回 Agent 继续迭代。',
    cliLabel: 'CLI 快速创建',
    cliCommand: 'npx @xtcel/reaui-cli init ./demo --name "我的应用" --page main',
    trustFacts: [
      'Apache-2.0 开源协议',
      'Rust/WASM 几何内核 (80 KB)',
      '原生 MCP 与 CLI',
      'macOS · Windows · Web',
    ],
  },
  workflow: {
    title: '从提示词到画布，再回到同一份源码',
    subtitle:
      '纯对话生图工具让你反复抽卡微调像素，传统设计软件又把布局锁在私有二进制里。REA UI 让人类设计师与 AI Agent 共用同一棵静态 TSX 节点树。',
    steps: [
      {
        id: 'generate',
        title: '01 · 生成结构化初稿',
        summary: '在 REA UI 内直接描述需求，或让 Claude Code、Cursor、Codex CLI 通过 MCP 创建规范的 .reaui 文档。',
        detail:
          '页面使用受控的 @rea/design 静态原语子集。校验器会返回精确到节点路径的错误码与修复提示，让 Agent 快速收敛而不是盲目重写整页。',
        codeLabel: 'MCP 调用 → reaui_create_design',
        code: `import { Page, Frame, Text } from '@rea/design';

export default (
  <Page id="main" designId="page-root" name="Pricing" className="bg-[#f8fafc]">
    <Frame designId="ui-card" name="TierPro" className="absolute left-[48px] top-[48px] w-[360px] h-[420px] rounded-[12px] bg-[#ffffff]">
      <Text designId="ui-title" name="Heading" className="absolute left-[28px] top-[28px] w-[220px] h-[32px] text-[22px] font-bold text-[#11151c]">{"专业版工作区"}</Text>
    </Frame>
  </Page>
);`,
      },
      {
        id: 'refine',
        title: '02 · 在专业画布上直接精调',
        summary: '点选任意图层，配合智能参考线拖动对齐、修改圆角与间距、编辑矢量路径或微调设计系统令牌。',
        detail:
          'Rust 编译的 WASM 几何内核负责 60fps 命中、标尺、手动参考线、间距标注与多选缩放；每一次画布操作都直接修补对应节点的 className 与 JSX。',
        codeLabel: '画布操作 → 静态 TSX 局部修补',
        code: `// 在画布中拖拽位置、调整尺寸与圆角，直接回写原文件
- className="absolute left-[48px] top-[48px] w-[360px] h-[420px] rounded-[12px] bg-[#ffffff]"
+ className="absolute left-[72px] top-[48px] w-[384px] h-[420px] rounded-[16px] bg-[#ffffff] border border-[#356af0]"`,
      },
      {
        id: 'handoff',
        title: '03 · 交付给工程或下一轮 Agent',
        summary: '导出干净的页面 TSX、使用 reaui diff 对比结构改动，或指定某个命名图层让 Agent 继续修改。',
        detail:
          '因为 .reaui 本质上是包含可读 pages/*.page.tsx 的标准 ZIP 容器，代码 Diff、离线 preview.html 评审和后续 AI 迭代都能无损衔接。',
        codeLabel: 'CLI 校验、对比与离线预览',
        code: `$ npx @xtcel/reaui-cli validate ./Pricing.reaui --json
$ npx @xtcel/reaui-cli diff ./Pricing.v1.reaui ./Pricing.v2.reaui
$ npx @xtcel/reaui-cli preview ./Pricing.reaui --out review.html`,
      },
    ],
  },
  canvasSection: {
    title: 'Rust、WASM 与 React 构筑的精密设计工作台',
    subtitle:
      '为真实精修而生，而不是简化版预览玩具。标尺、智能吸附线、矢量锚点、带变体的组件以及只读 TSX 检查面板共存于同一个紧凑工作区。',
    imageAlt: 'REA UI 编辑器工作区截图：左侧页面与图层树，中央画布选中状态与尺寸标牌，右侧布局与属性检查面板',
    specs: [
      {
        label: '几何计算内核',
        value: 'Rust → wasm32',
        note: '仅 80 KB（gzip 34 KB）的 WASM 模块负责包围盒、吸附与间距测算，TSX 始终保持唯一设计真源。',
      },
      {
        label: '静态 AST 解析',
        value: '零任意代码执行',
        note: '设计文档通过静态 AST 子集解析与渲染，不执行未知脚本或副作用，AI 输出安全且可审计。',
      },
      {
        label: '内置示例工程',
        value: '249 个可编辑图层',
        note: '打开在线 Demo 即可体验完整的 ReaUI_App.reaui，编辑状态保存在浏览器 IndexedDB，无需登录。',
      },
      {
        label: 'Shadow DOM 隔离',
        value: '--rea-* 与 --rea-ds-*',
        note: '编辑器外壳样式与文档自身的设计系统令牌严格分层，深浅主题切换绝不污染设计稿内容。',
      },
    ],
  },
  containerSection: {
    title: '解剖开放的 .reaui 容器与隔离设计系统',
    subtitle:
      '每一份设计稿都是可移植的 ZIP 归档，核心由 rea.json、pages/*.page.tsx 与只读 design/system.json 组成。点击切换文件结构或实时预览设计系统令牌。',
  },
  agentsSection: {
    title: '为 AI 编程 Agent 原生打造的工作流',
    subtitle:
      '通过 @xtcel/reaui-mcp 将 REA UI 接入 Claude Code、Cursor、Codex CLI 或 WorkBuddy。Agent 先读取 reaui://protocol 契约，在打包前即可通过结构化校验纠偏。',
    toolsTitle: '8 个 MCP 工具与协议资源',
    cta: '查看完整 Agent 与 MCP 接入文档',
  },
  compareSection: {
    title: 'REA UI 在现代研发工作流中的位置',
    subtitle:
      '不同工具面向不同场景。下表展示 REA UI 与传统云端设计软件、纯对话 AI 生码工具的核心差异。',
    columns: ['维度', 'Figma / Sketch', 'v0 / Lovable', 'REA UI'],
    rows: [
      ['设计真源', '私有二进制或云端文件', '对话历史与生成的整站应用', '开放 .reaui ZIP + 静态 React TSX 与 Tailwind'],
      ['画布视觉精调', '完整矢量与排版画布', '几乎没有（依赖继续发提示词抽卡）', 'Rust/WASM 精密画布：图层、标尺、参考线与矢量路径'],
      ['Agent 双向协作', '以读取上下文为主的插件或 API', '封闭在各自云端网页内', '原生 MCP 与 CLI，直接接入 Claude Code / Cursor / Codex'],
      ['部署与数据主权', '依赖官方云端订阅', '依赖官方云端平台', 'Apache-2.0 开源，提供本地桌面端并支持静态自托管'],
      ['设计系统管理', 'Variables（需插件转换导出）', '依赖提示词上下文维持', '对话式规范工作室 + --rea-ds-* Shadow DOM 实时样本'],
    ],
    deepDiveLabel: '深度对比评测：',
    links: [
      { label: 'REA UI vs Figma', href: '/zh/vs/figma' },
      { label: 'REA UI vs v0', href: '/zh/vs/v0' },
      { label: 'REA UI vs Lovable', href: '/zh/vs/lovable' },
    ],
  },
  closingCta: {
    title: '十秒钟打开可编辑的 TSX 画布',
    subtitle:
      '立即在浏览器里体验内置的 249 图层设计稿，下载 macOS 或 Windows 桌面端，或者将 @xtcel/reaui-mcp 接入你的终端 Agent。',
  },
  footer: {
    tagline: '开源、可自托管的 AI UI 设计编辑器，让 React TSX 与 Tailwind CSS 成为唯一可编辑的设计源。',
    groups: [
      {
        heading: '产品入口',
        links: [
          { label: '浏览器在线体验', href: '/app/#demo' },
          { label: '下载桌面版', href: '/zh/download' },
          { label: 'Agent 与 MCP 中心', href: '/zh/agents' },
          { label: '示例工程 ReaUI_App.reaui', href: 'https://github.com/xtcel/ReaUI/blob/main/ReaUI_App.reaui', external: true },
        ],
      },
      {
        heading: '技术文档',
        links: [
          { label: '快速开始', href: '/zh/docs/getting-started' },
          { label: '编辑器操作指南', href: '/zh/docs/editor-guide' },
          { label: '文件格式 (.reaui)', href: '/zh/docs/file-format' },
          { label: 'Agent 设计协议', href: '/zh/docs/agent-protocol' },
        ],
      },
      {
        heading: '选型对比',
        links: [
          { label: 'REA UI vs Figma', href: '/zh/vs/figma' },
          { label: 'REA UI vs v0', href: '/zh/vs/v0' },
          { label: 'REA UI vs Lovable', href: '/zh/vs/lovable' },
          { label: 'CLI (npm)', href: 'https://www.npmjs.com/package/@xtcel/reaui-cli', external: true },
        ],
      },
      {
        heading: '开源社区',
        links: [
          { label: 'GitHub 仓库', href: 'https://github.com/xtcel/ReaUI', external: true },
          { label: 'MCP 服务 (npm)', href: 'https://www.npmjs.com/package/@xtcel/reaui-mcp', external: true },
          { label: 'Issue 与路线图', href: 'https://github.com/xtcel/ReaUI/issues', external: true },
          { label: 'Apache 2.0 许可证', href: 'https://github.com/xtcel/ReaUI/blob/main/LICENSE', external: true },
        ],
      },
    ],
    legal: '基于 Apache-2.0 协议开源。使用 React、TypeScript、Tailwind CSS 与 Rust/WASM 构建。',
  },
  downloadPage: {
    title: '下载与自托管 REA UI',
    subtitle:
      '支持 Apple Silicon macOS 与 Windows 原生桌面端、免安装浏览器在线版，以及基于 GitHub Pages / Vercel / Cloudflare Pages 的私有静态部署。',
    recommendedBadge: '已匹配你当前的系统',
    macTitle: 'macOS (Apple Silicon)',
    macDesc: '基于 Tauri 2 构建，面向 macOS 12+ (arm64)。GitHub Release 提供签名并公证的 DMG 安装包，支持本机 Codex CLI 桥接。',
    macButton: '前往 GitHub Releases 获取 macOS DMG',
    winTitle: 'Windows (x64)',
    winDesc: '提供 Windows x86_64 的 .exe (NSIS) 与 .msi 安装包，完整支持本地 .reaui 文件读写与模型配置。',
    winButton: '前往 Releases 获取 Windows 安装包',
    webTitle: 'Web 在线编辑器',
    webDesc: '无需安装、无需 Rust 环境，直接加载 80 KB WASM 内核与 IndexedDB 本地存储，随时导出 .reaui 或 TSX。',
    webButton: '立即启动在线版 (/app/#demo)',
    releaseNotesLink: '查看 SHA256SUMS 校验与发版说明',
    matrixTitle: '桌面版 vs 在线 Demo 能力边界',
    matrixSubtitle: '如实标注各端边界，便于你选择最合适的运行方式。',
    matrixRows: [
      ['画布编辑、图层管理、标尺与矢量路径', '完整支持（本地文件与 IndexedDB）', '完整支持（浏览器 IndexedDB 持久化）'],
      ['本机 Codex CLI / 本地 Agent 桥接', '支持本机桥接与模型配置', '纯静态站无本地桥接（需桌面版或 pnpm dev）'],
      ['自定义 API Key 提供商配置', '支持「设置 → 模型与提供商」', '支持在设置页配置提供商'],
      ['.reaui 打包导出与页面 TSX 导出', '原生文件系统读写与导出', '一键下载 .reaui 或复制页面 TSX'],
    ],
    cliTitle: '命令行工具 (@xtcel/reaui-cli)',
    cliSubtitle: '仅需 Node.js 22.18+，无需浏览器或 Rust 工具链即可完成文档初始化、校验、打包与离线 HTML 预览。',
    selfHostTitle: '自托管或从源码构建',
    selfHostSubtitle: '静态 Web 版可部署到任意静态托管服务；完整开发构建需 Node.js 22.18+、pnpm 12.4.1 与稳定版 Rust 工具链。',
  },
  agentsPage: {
    title: '为 AI Agent 接入 REA UI',
    subtitle:
      '不要再让编程 Agent 在普通 JSX 里盲猜绝对坐标。@xtcel/reaui-mcp 为 Claude Code、Cursor、Codex CLI 和 WorkBuddy 提供与编辑器一致的校验器与 .reaui 打包能力。',
    remoteTitle: '远程 Streamable HTTP 模式',
    remoteSubtitle:
      '当你的 Agent 运行在云端容器或远程沙箱时，可直接以 HTTPS 暴露 MCP 服务；会话结束后临时工作区自动清理，不在服务端留存设计稿。',
    validationTitle: '为什么“服务端校验”比“写长提示词”更稳定',
    validationSubtitle:
      'MCP 服务复用编辑器同一套静态 AST 校验器。每次格式不合规都会返回精确的 code、path、message 与 hint，Agent 可定位修复单一节点。',
    minimalPageTitle: '最小合法 @rea/design 页面示例',
    toolsHeading: '全部 8 个 MCP 工具与协议资源',
    tools: [
      { name: 'reaui_create_design', role: '一步到位：初始化项目、写入全部页面、执行静态校验并打包为 .reaui。' },
      { name: 'reaui_init', role: '初始化一个解包状态的 .reaui 工作目录与默认页面。' },
      { name: 'reaui_write_page', role: '写入或更新指定的 pages/*.page.tsx 文件，并同步检查静态规则。' },
      { name: 'reaui_validate', role: '对目录或 .reaui 压缩包运行 AST 与 Tailwind 类名校验。' },
      { name: 'reaui_pack', role: '将目录打包为可分享、可直接用编辑器打开的 .reaui ZIP 容器。' },
      { name: 'reaui_unpack', role: '解包现有 .reaui 文件，方便 Agent 读取页面源码并做局部迭代。' },
      { name: 'reaui_preview', role: '生成零外部请求的独立 preview.html，供离线评审。' },
      { name: 'reaui_diff', role: '在结构层面对比两版设计稿的图层、文本与样式差异。' },
    ],
  },
  docsPage: {
    title: 'REA UI 文档中心',
    subtitle: '涵盖画布交互、.reaui 容器格式、Agent 设计协议、CLI/MCP 集成以及桌面端与自托管指南。',
    sectionOrder: ['快速上手', '核心概念', 'Agent 与 CLI', '工程架构'],
  },
  comparisons: {
    figma: {
      id: 'figma',
      competitor: 'Figma',
      title: 'REA UI vs Figma — 开放 React TSX 设计源对比私有云端设计工具',
      description:
        '深度对比 REA UI 与 Figma：开放 .reaui React TSX + Tailwind 设计源、原生 MCP Agent 协同与自托管能力。',
      headline: 'REA UI vs Figma',
      summary:
        'Figma 擅长多人云端实时协同与传统设计资产沉淀；REA UI 则专为“AI 生成 + 人类画布精调 + React TSX 源码直出”的现代研发流打造。',
      verdictTitle: '一句话看清本质区别',
      verdictBody:
        '在 Figma 中，“代码导出”是设计完成后的有损翻译；而在 REA UI 中，静态 React TSX 与 Tailwind 类名本身就是画布读写的数据源。',
      rows: [
        { feature: '设计文件格式', reaui: '开放 .reaui ZIP（内含 rea.json 与 pages/*.page.tsx）', other: '私有云端 .fig 文件格式' },
        { feature: '与前端代码的关系', reaui: '单一真源：画布拖拽与样式修改直接写回 TSX', other: 'Dev Mode 仅作属性标注，代码需二次转换' },
        { feature: 'AI Agent 写入能力', reaui: '原生 MCP 与 CLI 直接创建、校验并打包可编辑设计稿', other: '以读取设计上下文的 MCP/插件生态为主' },
        { feature: '私有化与本地文件', reaui: 'Apache-2.0 开源，提供本地桌面版与自托管方案', other: '纯云端商业 SaaS 订阅' },
        { feature: '设计系统隔离', reaui: '对话式设计系统页，基于 --rea-ds-* Shadow DOM 实时预览', other: 'Figma Variables 与团队组件库' },
        { feature: '多人实时协作与评论', reaui: '路线图规划中（当前侧重单机编辑与 Git/文件交换）', other: '成熟的多人实时光标、分支与评论体系' },
      ],
      chooseReaui: [
        '你希望 Claude Code、Cursor、Codex 等 AI Agent 直接产出能在画布上继续细调的设计稿。',
        '你厌倦了“设计稿还原像素”的反复对齐，希望 Tailwind 类名与 TSX 层级就是设计结果。',
        '团队重视开源可控、.reaui 文件进 Git 仓库管理或内网自托管部署。',
      ],
      chooseOther: [
        '团队当前强依赖 20 人以上实时在线协同、成熟的品牌插画插件生态或复杂交互原型连线。',
      ],
      faqs: [
        {
          q: 'REA UI 能替代 Figma 吗？',
          a: '如果你的核心交付物是 React / Tailwind 产品界面、后台或 AI 辅助开发的前端页面，REA UI 可以消除设计与代码间的转换断层；若重度依赖多人云端评审或复杂矢量插画，Figma 目前仍更成熟。',
        },
        {
          q: 'REA UI 的画布功能是否够专业？',
          a: '内置 Rust/WASM 几何内核，提供多选框选、智能吸附与间距标注、标尺与手动参考线、SVG 矢量路径编辑以及带变体的组件复用。',
        },
      ],
    },
    v0: {
      id: 'v0',
      competitor: 'v0',
      title: 'REA UI vs v0 — 可视化画布精调与开放 MCP 对比纯对话生码',
      description:
        '对比 REA UI 与 Vercel v0：Rust/WASM 画布直接操控、开放 .reaui 归档与多 Agent MCP 支持 vs 云端对话生成。',
      headline: 'REA UI vs v0',
      summary:
        'v0 让“对话生成 React 界面”成为主流；REA UI 补齐了纯对话框缺失的一环——给你一块真正的精密画布去直接拖拽、对齐和改样式，同时开放给任意本地 Agent。',
      verdictTitle: '别再为了把按钮左移 12px 而重写五轮提示词',
      verdictBody:
        '提示词擅长搞定前 70% 的页面骨架，但最后 30% 的留白节奏、图层编组、字号阶梯和精准对齐，在画布上拖一下比写自然语言快十倍。',
      rows: [
        { feature: '细节精修方式', reaui: '画布直接拖拽、缩放、对齐、改样式 + AI 局部协同', other: '主要依赖多轮对话提示词或手改代码' },
        { feature: 'Agent 与模型自由度', reaui: '原生接入 Claude Code、Cursor、Codex CLI、WorkBuddy 或自有 API', other: '绑定 v0 官方云端模型与额度体系' },
        { feature: '可移植设计资产', reaui: '本地 .reaui 归档，自带设计系统快照与离线 preview.html', other: '云端历史版本与导出代码片段' },
        { feature: '几何与排版工具', reaui: 'Rust/WASM 智能吸附、标尺、参考线、矢量锚点编辑', other: '网页渲染预览与基础元素点选' },
        { feature: '开源与成本', reaui: 'Apache-2.0 开源免费，复用你已有的开发工具与模型订阅', other: '商业 SaaS 按席位与积分计费' },
      ],
      chooseReaui: [
        '你希望 AI 生成后能直接在类似 Figma 的画布里拖动图层、调色、编辑 SVG 路径。',
        '你已经在使用 Claude Code、Cursor 或 Codex CLI，希望它们直接生成标准化的设计文件。',
        '你需要离线桌面端或内网自托管，不希望设计资产锁在第三方云端。',
      ],
      chooseOther: [
        '你需要云端一站式直接部署带后端路由的临时演示站点。',
      ],
      faqs: [
        {
          q: 'REA UI 如何与我常用的编程 Agent 配合？',
          a: '在 Claude Code、Cursor 或 Codex CLI 中配置 @xtcel/reaui-mcp 后，Agent 会调用 reaui_create_design 生成 .reaui，你在画布修改后再交给它继续迭代。',
        },
        {
          q: '画布上修改完之后如何用回项目里？',
          a: '随时在编辑器导出当前页面的 React TSX 代码，或者解包 .reaui 读取 pages/*.page.tsx。',
        },
      ],
    },
    lovable: {
      id: 'lovable',
      competitor: 'Lovable',
      title: 'REA UI vs Lovable — 专注 UI 设计画布的开源工具对比全栈对话建站平台',
      description:
        '对比 REA UI 与 Lovable：面向真实工程仓库的开放 TSX 设计画布与设计系统工作室 vs 云端全栈应用生成平台。',
      headline: 'REA UI vs Lovable',
      summary:
        'Lovable 试图通过自然语言帮你生成并托管整套全栈 Web 应用；REA UI 则专注于前端与 UI 设计本身的工艺，成为你现有工程仓库里的开放式 TSX 画布。',
      verdictTitle: '嵌入真实研发仓库，而不是把业务锁进对话平台',
      verdictBody:
        '成熟团队通常已经有自己的后端、鉴权与架构规范，他们需要的是一个尊重现有代码库与设计系统的专业 UI 设计画布，而不是另一套托管全栈平台。',
      rows: [
        { feature: '核心定位', reaui: '面向人与 AI 的可视化 UI 设计编辑器（TSX 单一真源）', other: '云端对话式全栈应用构建与托管平台' },
        { feature: '画布与组件精细度', reaui: '图层树、命名编组、组件变体、矢量编辑、标尺参考线', other: '面向预览的简单元素点击修改' },
        { feature: '设计系统管理', reaui: '独立全屏设计系统页（对话调整 + 实时令牌规格表）', other: '随整体应用提示词调整样式' },
        { feature: '运行环境', reaui: '桌面端 (macOS/Windows)、CLI、MCP 与自托管 Web', other: '云端 SaaS 平台' },
        { feature: '开源属性', reaui: 'Apache-2.0 开源', other: '闭源商业平台' },
      ],
      chooseReaui: [
        '你的项目已经有成熟的工程代码库，需要专业、可控的 UI 设计画布与设计系统工具。',
        '你需要把 .reaui 与 TSX 纳入团队 Git 流程与本地 Agent 协作链路。',
      ],
      chooseOther: [
        '你需要从零快速生成一个包含数据库与账号登录的云端全栈原型。',
      ],
      faqs: [
        {
          q: 'REA UI 可以参考我本地现有的前端代码吗？',
          a: '可以。REA UI 支持只读关联本地项目代码与已有 .reaui 文件作为参考，再生成独立的可编辑设计稿。',
        },
      ],
    },
  },
};
