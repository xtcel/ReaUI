import type { SiteDictionary } from './types';

export const en: SiteDictionary = {
  locale: 'en',
  htmlLang: 'en',
  ogLocale: 'en_US',
  brandName: 'REA UI',
  nav: [
    { key: 'home', label: 'Overview', href: '/' },
    { key: 'agents', label: 'Agents & MCP', href: '/agents' },
    { key: 'docs', label: 'Docs', href: '/docs' },
    { key: 'compare', label: 'Compare', href: '/vs/figma' },
    { key: 'download', label: 'Download', href: '/download' },
  ],
  actions: {
    openEditor: 'Open Web Editor',
    downloadDesktop: 'Download Desktop',
    tryInBrowser: 'Try in Browser',
    readDocs: 'Read Documentation',
    exploreAgents: 'Explore Agent Setup',
    copy: 'Copy',
    copied: 'Copied',
    viewOnGithub: 'GitHub',
    switchLocaleLabel: '简体中文',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    backHome: 'Back to Home',
    searchDocs: 'Search docs',
    searchPlaceholder: 'Search documentation (guides, CLI, MCP, .reaui)...',
    noSearchResults: 'No matching documentation pages.',
    onThisPage: 'On this page',
    previousDoc: 'Previous',
    nextDoc: 'Next',
    menu: 'Menu',
  },
  meta: {
    homeTitle: 'REA UI — Open-source AI design editor powered by React TSX & Tailwind',
    homeDescription:
      'Generate UI designs with AI agents, refine every layer on a Rust/WASM canvas, and keep React TSX + Tailwind CSS as the single editable design source.',
    downloadTitle: 'Download REA UI — macOS, Windows, CLI & Self-Hosted Web Editor',
    downloadDescription:
      'Download signed macOS Apple Silicon and Windows desktop builds for REA UI, run the zero-install web editor, or install @xtcel/reaui-cli.',
    agentsTitle: 'Connect AI Agents to REA UI — MCP Server & CLI for Claude Code, Cursor & Codex',
    agentsDescription:
      'Give Claude Code, Cursor, Codex CLI, and WorkBuddy the ability to create, validate, and iterate on editable .reaui React TSX design documents.',
    docsIndexTitle: 'Documentation — REA UI',
    docsIndexDescription:
      'Guides for the REA UI canvas editor, .reaui file format, @rea/design agent protocol, CLI, MCP server, and desktop self-hosting.',
  },
  hero: {
    title: 'Generate with AI. Refine on canvas.',
    subtitle:
      'An open-source, self-hostable UI design editor where React TSX and Tailwind CSS are the editable source. Draft with AI agents, adjust every layer visually, and hand the exact same file back.',
    cliLabel: 'CLI quick start',
    cliCommand: 'npx @xtcel/reaui-cli init ./demo --name "My App" --page main',
    trustFacts: [
      'Apache-2.0 Open Source',
      'Rust/WASM Geometry Kernel (80 KB)',
      'Native MCP & CLI',
      'macOS · Windows · Web',
    ],
  },
  workflow: {
    title: 'One design source from prompt to canvas and back',
    subtitle:
      'Most AI tools trap you in chat re-rolls, while traditional design tools lock your layout in a proprietary file. REA UI keeps both humans and agents editing the same static TSX tree.',
    steps: [
      {
        id: 'generate',
        title: '01 · Generate a structured draft',
        summary: 'Start from a prompt inside REA UI or let Claude Code, Cursor, or Codex CLI create a .reaui document through MCP.',
        detail:
          'Pages follow a deterministic static TSX subset using @rea/design primitives. The validator returns exact line-level codes and hints so agents converge instead of hallucinating broken layouts.',
        codeLabel: 'MCP call → reaui_create_design',
        code: `import { Page, Frame, Text } from '@rea/design';

export default (
  <Page id="main" designId="page-root" name="Pricing" className="bg-[#f8fafc]">
    <Frame designId="ui-card" name="TierPro" className="absolute left-[48px] top-[48px] w-[360px] h-[420px] rounded-[12px] bg-[#ffffff]">
      <Text designId="ui-title" name="Heading" className="absolute left-[28px] top-[28px] w-[220px] h-[32px] text-[22px] font-bold text-[#11151c]">{"Pro Workspace"}</Text>
    </Frame>
  </Page>
);`,
      },
      {
        id: 'refine',
        title: '02 · Refine directly on the canvas',
        summary: 'Select any layer, drag with smart guides, adjust spacing, edit vector paths, and tune design system tokens.',
        detail:
          'A Rust/WASM geometry kernel powers 60fps hit-testing, rulers, manual guides, distance callouts, and multi-select transforms while every change patches the underlying className and JSX.',
        codeLabel: 'Canvas edit → static TSX patch',
        code: `// Direct manipulation on canvas updates className in place
- className="absolute left-[48px] top-[48px] w-[360px] h-[420px] rounded-[12px] bg-[#ffffff]"
+ className="absolute left-[72px] top-[48px] w-[384px] h-[420px] rounded-[16px] bg-[#ffffff] border border-[#356af0]"`,
      },
      {
        id: 'handoff',
        title: '03 · Hand the same file back to code or agent',
        summary: 'Export clean TSX, diff revisions with reaui diff, or ask your coding agent to modify a specific named layer.',
        detail:
          'Because .reaui stores readable pages/*.page.tsx inside a standard ZIP container, design reviews, Git diffs, offline preview HTML exports, and subsequent AI turns never lose fidelity.',
        codeLabel: 'CLI inspection & handoff',
        code: `$ npx @xtcel/reaui-cli validate ./Pricing.reaui --json
$ npx @xtcel/reaui-cli diff ./Pricing.v1.reaui ./Pricing.v2.reaui
$ npx @xtcel/reaui-cli preview ./Pricing.reaui --out review.html`,
      },
    ],
  },
  canvasSection: {
    title: 'Precision canvas built on Rust, WASM, and React',
    subtitle:
      'Designed for tactile craft rather than toy previews. Rulers, smart alignment guides, vector path anchors, reusable component variants, and a live TSX inspect tab share one workspace.',
    imageAlt: 'REA UI editor workspace showing layer hierarchy, selected frame bounds on canvas, and right-hand layout inspector',
    specs: [
      {
        label: 'Geometry Engine',
        value: 'Rust → wasm32',
        note: '80 KB WASM binary (34 KB gzipped) handles bounds, snapping, and distance math while TSX stays the sole source of truth.',
      },
      {
        label: 'Static AST Parser',
        value: 'Zero arbitrary code execution',
        note: 'Pages are statically parsed and validated without executing untrusted runtime scripts, making AI outputs safe and inspectable.',
      },
      {
        label: 'Built-in Sample',
        value: '249 editable layers',
        note: 'Open the browser demo to inspect ReaUI_App.reaui immediately—stored locally in IndexedDB with zero sign-up.',
      },
      {
        label: 'Shadow DOM Boundary',
        value: '--rea-* vs --rea-ds-*',
        note: 'Editor chrome tokens never leak into your design document, and document design systems render in an isolated Shadow DOM.',
      },
    ],
  },
  containerSection: {
    title: 'Inspect the open .reaui container and live design tokens',
    subtitle:
      'Every project is a portable ZIP archive containing rea.json, pages/*.page.tsx, and a read-only design/system.json snapshot. Switch files or test design system token isolation below.',
  },
  agentsSection: {
    title: 'Built for AI coding agents out of the box',
    subtitle:
      'Connect REA UI to Claude Code, Cursor, Codex CLI, or WorkBuddy via @xtcel/reaui-mcp. Agents read the reaui://protocol contract and receive structured validation errors before saving.',
    toolsTitle: '8 MCP tools + protocol resource',
    cta: 'View complete Agent & MCP guide',
  },
  compareSection: {
    title: 'Where REA UI fits in your stack',
    subtitle:
      'Different tools optimize for different workflows. Here is how REA UI compares against cloud design suites and prompt-only code generators.',
    columns: ['Dimension', 'Figma / Sketch', 'v0 / Lovable', 'REA UI'],
    rows: [
      ['Source of truth', 'Proprietary binary / cloud doc', 'Chat history + generated React app', 'Open .reaui ZIP + static React TSX & Tailwind'],
      ['Visual canvas editing', 'Full vector & layout canvas', 'Limited or none (prompt re-rolls)', 'Rust/WASM canvas: layers, rulers, guides, vectors'],
      ['AI agent interoperability', 'Read-heavy API / MCP plugins', 'Locked inside vendor web app', 'Native MCP server + CLI for Claude Code, Cursor, Codex'],
      ['Hosting & privacy', 'Vendor cloud only', 'Vendor cloud only', 'Apache-2.0 open source, desktop app & self-hostable web'],
      ['Design system tokens', 'Variables (proprietary export)', 'Prompt instructions', 'Conversational studio + CSS --rea-ds-* Shadow DOM'],
    ],
    deepDiveLabel: 'Detailed comparisons:',
    links: [
      { label: 'REA UI vs Figma', href: '/vs/figma' },
      { label: 'REA UI vs v0', href: '/vs/v0' },
      { label: 'REA UI vs Lovable', href: '/vs/lovable' },
    ],
  },
  closingCta: {
    title: 'Open the canvas in ten seconds',
    subtitle:
      'Test the 249-layer sample workspace right in your browser, install the macOS or Windows desktop app, or wire @xtcel/reaui-mcp into your coding agent.',
  },
  footer: {
    tagline: 'Open-source AI design editor where React TSX and Tailwind CSS stay the single source of truth.',
    groups: [
      {
        heading: 'Product',
        links: [
          { label: 'Web Editor Demo', href: '/app/#demo' },
          { label: 'Download Desktop', href: '/download' },
          { label: 'Agents & MCP Hub', href: '/agents' },
          { label: 'ReaUI_App.reaui Sample', href: 'https://github.com/xtcel/ReaUI/blob/main/ReaUI_App.reaui', external: true },
        ],
      },
      {
        heading: 'Documentation',
        links: [
          { label: 'Quick Start', href: '/docs/getting-started' },
          { label: 'Editor Guide', href: '/docs/editor-guide' },
          { label: 'File Format (.reaui)', href: '/docs/file-format' },
          { label: 'Agent Design Protocol', href: '/docs/agent-protocol' },
        ],
      },
      {
        heading: 'Compare & Ecosystem',
        links: [
          { label: 'REA UI vs Figma', href: '/vs/figma' },
          { label: 'REA UI vs v0', href: '/vs/v0' },
          { label: 'REA UI vs Lovable', href: '/vs/lovable' },
          { label: 'CLI on npm', href: 'https://www.npmjs.com/package/@xtcel/reaui-cli', external: true },
        ],
      },
      {
        heading: 'Open Source',
        links: [
          { label: 'GitHub Repository', href: 'https://github.com/xtcel/ReaUI', external: true },
          { label: 'MCP Server on npm', href: 'https://www.npmjs.com/package/@xtcel/reaui-mcp', external: true },
          { label: 'Issues & Roadmap', href: 'https://github.com/xtcel/ReaUI/issues', external: true },
          { label: 'Apache 2.0 License', href: 'https://github.com/xtcel/ReaUI/blob/main/LICENSE', external: true },
        ],
      },
    ],
    legal: 'Released under the Apache-2.0 License. Built with React, TypeScript, Tailwind CSS, and Rust/WASM.',
  },
  downloadPage: {
    title: 'Download & self-host REA UI',
    subtitle:
      'Run REA UI natively on Apple Silicon macOS or Windows, launch the zero-install Web Editor in your browser, or self-host static builds on your own infrastructure.',
    recommendedBadge: 'Detected for your platform',
    macTitle: 'macOS (Apple Silicon)',
    macDesc: 'Tauri 2 native desktop app for macOS 12+ (arm64). Signed and notarized DMG releases with local Codex CLI AI bridge.',
    macButton: 'Get macOS DMG on GitHub Releases',
    winTitle: 'Windows (x64)',
    winDesc: 'Tauri 2 desktop installers (.exe NSIS & .msi) for Windows x86_64 with full offline .reaui editing and local agent support.',
    winButton: 'Get Windows Installer on Releases',
    webTitle: 'Web Editor Demo',
    webDesc: 'Runs entirely in your browser with the 80 KB Rust/WASM geometry kernel and IndexedDB storage. Export .reaui or TSX anytime.',
    webButton: 'Launch Web Editor (/app/#demo)',
    releaseNotesLink: 'Verify SHA256SUMS & release notes',
    matrixTitle: 'Desktop vs Web Demo vs CLI',
    matrixSubtitle: 'Clear boundaries so you know exactly which surface fits your workflow.',
    matrixRows: [
      ['Canvas editing, layers, rulers & vector paths', 'Full support (local files & IndexedDB)', 'Full support (IndexedDB persistence)'],
      ['Built-in AI generation (Codex CLI / local bridge)', 'Supported via local bridge & API settings', 'Requires desktop app or local pnpm dev'],
      ['Custom API key provider configuration', 'Supported in Settings → Models & providers', 'Supported in Settings'],
      ['.reaui export & page TSX export', 'Native file system + export dialogs', 'Download .reaui archive or copy TSX'],
    ],
    cliTitle: 'Command-line interface (@xtcel/reaui-cli)',
    cliSubtitle: 'Requires Node.js 22.18+. No browser or Rust toolchain needed for CLI validation, packing, and HTML preview.',
    selfHostTitle: 'Self-host or build from source',
    selfHostSubtitle: 'Deploy the static Web Editor anywhere or compile the full workspace locally with Node.js 22.18+, pnpm 12.4.1, and Rust.',
  },
  agentsPage: {
    title: 'Connect AI agents to REA UI',
    subtitle:
      'Stop asking coding agents to guess pixel coordinates in raw JSX. @xtcel/reaui-mcp gives Claude Code, Cursor, Codex CLI, and WorkBuddy a strict validator and .reaui packager.',
    remoteTitle: 'Remote Streamable HTTP mode',
    remoteSubtitle:
      'Host the MCP server behind HTTPS when your coding agent runs in a cloud container or remote sandbox. Temporary session workspaces clean up automatically.',
    validationTitle: 'Why structured validation converges',
    validationSubtitle:
      'The MCP server uses the exact same static AST validator as the desktop editor. Every rejection returns a machine-readable code, node path, message, and hint.',
    minimalPageTitle: 'Minimal valid @rea/design page',
    toolsHeading: 'Available MCP tools & protocol resource',
    tools: [
      { name: 'reaui_create_design', role: 'Create project, write all pages, validate, and pack into a .reaui archive in one call.' },
      { name: 'reaui_init', role: 'Initialize an unpacked .reaui workspace directory with rea.json and an initial page.' },
      { name: 'reaui_write_page', role: 'Create or update a specific pages/*.page.tsx source file with static validation.' },
      { name: 'reaui_validate', role: 'Run static AST and Tailwind class checks against a directory or .reaui archive.' },
      { name: 'reaui_pack', role: 'Package an unpacked workspace into a portable .reaui ZIP container.' },
      { name: 'reaui_unpack', role: 'Extract an existing .reaui archive so an agent can inspect and revise pages.' },
      { name: 'reaui_preview', role: 'Render a self-contained offline preview.html with zero external requests.' },
      { name: 'reaui_diff', role: 'Structurally compare two design documents to review exact layer and style edits.' },
    ],
  },
  docsPage: {
    title: 'REA UI Documentation',
    subtitle: 'Everything you need to edit on canvas, author .reaui documents, connect AI agents via MCP, and self-host.',
    sectionOrder: ['Start', 'Core Concepts', 'Agents & CLI', 'Engineering'],
  },
  comparisons: {
    figma: {
      id: 'figma',
      competitor: 'Figma',
      title: 'REA UI vs Figma — Open React TSX Source vs Proprietary Cloud Design',
      description:
        'Compare REA UI and Figma: open .reaui React TSX + Tailwind design sources, AI agent MCP integration, and self-hosting vs proprietary cloud files.',
      headline: 'REA UI vs Figma',
      summary:
        'Figma excels at large multiplayer brand teams living in a proprietary cloud format. REA UI is built for teams and AI agents who want React TSX + Tailwind CSS to be the single editable design file.',
      verdictTitle: 'The architectural difference in one sentence',
      verdictBody:
        'In Figma, code export is a lossy translation step at the end. In REA UI, static React TSX and Tailwind classes are what the canvas reads and writes on every drag, resize, and color change.',
      rows: [
        { feature: 'Design File Format', reaui: 'Open .reaui ZIP containing rea.json + pages/*.page.tsx', other: 'Proprietary .fig cloud document' },
        { feature: 'Code Relationship', reaui: 'Single source of truth: canvas edits patch TSX directly', other: 'Dev Mode inspects properties; codegen is separate' },
        { feature: 'AI Agent Writing', reaui: 'Native MCP server & CLI write and validate editable designs', other: 'Mostly read-oriented context MCP / plugin ecosystem' },
        { feature: 'Self-Hosting & Local Files', reaui: 'Apache-2.0 open source, desktop app & local workspace files', other: 'Cloud-hosted SaaS subscription' },
        { feature: 'Design System Isolation', reaui: 'Conversational Design System Studio with --rea-ds-* Shadow DOM', other: 'Figma Variables & team libraries' },
        { feature: 'Real-time Multiplayer & Comments', reaui: 'Planned on roadmap (currently single-editor & Git/file exchange)', other: 'Mature real-time multiplayer, branching, and comments' },
      ],
      chooseReaui: [
        'You want AI coding agents (Claude Code, Cursor, Codex) to generate and iterate on editable UI files.',
        'You want zero handoff translation: Tailwind classes and React JSX structure live in the design source.',
        'You prefer open-source tooling, local `.reaui` files in Git, or self-hosted internal deployment.',
      ],
      chooseOther: [
        'Your priority is 20-person real-time cursor multiplayer, threaded review comments, and enterprise org governance today.',
        'Your workflow relies heavily on complex vector illustration, prototyping variables, or mature Figma plugin marketplaces.',
      ],
      faqs: [
        {
          q: 'Can REA UI replace Figma for developer-led teams?',
          a: 'For product UI, internal tools, and AI-assisted frontend workflows where React and Tailwind are the target stack, yes—because the design file already is TSX.',
        },
        {
          q: 'Does REA UI support rulers, smart guides, vector paths, and components?',
          a: 'Yes. REA UI includes a Rust/WASM geometry kernel with snapping, smart guides, manual ruler guides, vector path editing, and reusable components with variants.',
        },
      ],
    },
    v0: {
      id: 'v0',
      competitor: 'v0',
      title: 'REA UI vs v0 — Visual Canvas Control & Open MCP vs Chat-Only Generation',
      description:
        'Compare REA UI and Vercel v0: tactile Rust/WASM canvas editing, open local .reaui files, and multi-agent MCP workflows vs prompt-only generation.',
      headline: 'REA UI vs v0',
      summary:
        'v0 popularized prompt-to-React generation in the browser. REA UI adds what prompt boxes miss: direct spatial manipulation on a real design canvas plus open MCP integration for your local coding agent.',
      verdictTitle: 'Stop re-rolling prompts just to move a button 12 pixels',
      verdictBody:
        'Prompting is great for the first 70% of a UI. For the last 30%—alignment, spacing rhythm, layer hierarchy, typography tweaks, and design system consistency—dragging on a canvas beats writing five follow-up prompts.',
      rows: [
        { feature: 'Fine-Tuning Workflow', reaui: 'Direct canvas manipulation (drag, resize, align, inspect) + AI', other: 'Primarily chat prompts and manual code editing' },
        { feature: 'AI Model & Agent Lock-In', reaui: 'Works with Claude Code, Cursor, Codex CLI, WorkBuddy, or custom API', other: 'Tied to v0 hosted model & credit platform' },
        { feature: 'Portable Design Archive', reaui: 'Local .reaui files with design system snapshot & offline preview.html', other: 'Hosted project / exported code snippets' },
        { feature: 'Geometry & Layout Tooling', reaui: 'Rust/WASM snapping, rulers, manual guides, vector paths', other: 'Browser preview + DOM inspection' },
        { feature: 'Licensing & Cost', reaui: 'Apache-2.0 open source; bring your own model or CLI', other: 'Commercial SaaS subscription & usage credits' },
      ],
      chooseReaui: [
        'You want to visually drag, align, resize, and re-group AI-generated layers on a real canvas.',
        'You already pay for Claude Code, Cursor, or Codex CLI and want them to output editable UI documents.',
        'You need open-source, self-hostable infrastructure with predictable static TSX contracts.',
      ],
      chooseOther: [
        'You want a hosted cloud sandbox that immediately deploys full-stack Next.js routes and backend integrations from chat.',
      ],
      faqs: [
        {
          q: 'Can I still use my favorite coding agent with REA UI?',
          a: 'Yes. Install @xtcel/reaui-mcp in Claude Code, Cursor, Codex CLI, or WorkBuddy and your agent creates .reaui files directly in your repository.',
        },
        {
          q: 'Does REA UI execute arbitrary generated React code?',
          a: 'No. REA UI validates and renders a deterministic static TSX subset, keeping design inspection fast, safe, and reversible.',
        },
      ],
    },
    lovable: {
      id: 'lovable',
      competitor: 'Lovable',
      title: 'REA UI vs Lovable — Dedicated Open Design Editor vs Full-Stack App Builder',
      description:
        'Compare REA UI and Lovable: focused visual UI design canvas and .reaui TSX source vs hosted full-stack prompt app builder.',
      headline: 'REA UI vs Lovable',
      summary:
        'Lovable aims to generate and host entire full-stack web apps from prompts. REA UI focuses deeply on UI design craft—giving designers, engineers, and AI agents a shared TSX canvas before or alongside application logic.',
      verdictTitle: 'Built for UI design precision inside real engineering repos',
      verdictBody:
        'Instead of wrapping your entire database and deployment stack inside a closed prompt builder, REA UI fits cleanly into your existing codebase workflow as an open `.reaui` design editor.',
      rows: [
        { feature: 'Primary Focus', reaui: 'Visual UI design canvas + static React TSX/Tailwind source', other: 'Prompt-driven full-stack app generation & hosting' },
        { feature: 'Canvas & Vector Craft', reaui: 'Layers, groups, components, vector paths, rulers, smart guides', other: 'Live app preview with basic element selection' },
        { feature: 'Design System Authoring', reaui: 'Dedicated Design System Studio (chat + live --rea-ds-* spec)', other: 'Global prompt & Tailwind theme edits' },
        { feature: 'Self-Hosting & Offline', reaui: 'Desktop app (macOS/Windows), local CLI, self-hosted static web', other: 'Cloud SaaS platform' },
        { feature: 'Open Source', reaui: 'Yes (Apache-2.0)', other: 'Proprietary platform' },
      ],
      chooseReaui: [
        'You have an existing engineering repository and want a specialized visual UI editor for TSX + Tailwind.',
        'You value granular layer control, component variants, and design system consistency over one-click cloud hosting.',
      ],
      chooseOther: [
        'You are a non-technical founder wanting a hosted full-stack CRUD app with auth and database provisioned automatically.',
      ],
      faqs: [
        {
          q: 'Can I bring an existing codebase or design system into REA UI?',
          a: 'Yes. REA UI supports referencing local project code (read-only) and generating or configuring design systems with live previews.',
        },
      ],
    },
  },
};
