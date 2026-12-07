# REA UI

[![REA UI — Generate with AI, refine on canvas. The editor shows a selected layer from its React TSX design source.](docs/assets/readme-banner.jpg)](https://reaui.xtcel.com/#demo)

REA UI is an open-source, self-hostable UI design editor for working with AI agents. Generate a design, refine individual layers on the canvas, then give the same design back to your agent. **React TSX and Tailwind CSS are the editable source.**

[Try the web demo](https://reaui.xtcel.com/#demo) · [Build for macOS](docs/desktop.md#开发与打包) · [Connect an agent](docs/agents/README.md) · [简体中文](README.zh-CN.md)

[![Apache 2.0 license](https://img.shields.io/badge/license-Apache--2.0-356AF0)](LICENSE)
[![CLI on npm](https://img.shields.io/npm/v/@xtcel/reaui-cli?label=CLI)](https://www.npmjs.com/package/@xtcel/reaui-cli)
[![MCP on npm](https://img.shields.io/npm/v/@xtcel/reaui-mcp?label=MCP)](https://www.npmjs.com/package/@xtcel/reaui-mcp)

## From prompt to canvas and back

1. **Generate a design.** Start in REA UI or use your agent with the CLI or MCP. Bring a design system, a codebase, or an existing `.reaui` file as reference.
2. **Refine it on the canvas.** Edit text, layout, and styles. Organize layers into named groups, reuse components with variants, and adjust individual SVG paths.
3. **Keep working from the same source.** Visual edits update the TSX. Export page code, share an editable `.reaui` file, or ask the agent to revise a selected part of the design.

## Quick start

### Try the editor in a browser

Open the [web demo](https://reaui.xtcel.com/#demo) and change a layer in the sample project. Edits are saved in your browser. Use the editor menu to download the design as `.reaui` or export the current page as TSX. See the [demo and self-hosting guide](docs/web-demo.md).

### Create an editable file with the CLI

With **Node.js 22.18+**, you can run the CLI through `npx`:

```bash
npx @xtcel/reaui-cli init ./demo --name "My App" --page main --page-name Home
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

Import `demo.reaui` into the editor to keep editing, or share `preview.html` for offline review. Open [`ReaUI_App.reaui`](ReaUI_App.reaui) to explore the design source shown in the banner. See the [CLI reference](packages/reaui-cli/README.md) for inspection, unpacking, and diffs.

### Run from source

Install **Node.js 22.18+**, **pnpm 12.4.1**, and a stable Rust toolchain with `rustup`.

```bash
git clone https://github.com/xtcel/ReaUI.git
cd ReaUI
rustup target add wasm32-unknown-unknown
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://127.0.0.1:5173). Run `pnpm build` for a production Web build, `pnpm test` for the TypeScript suite, or `pnpm test:rust` for Rust tests. The Tauri desktop build targets **macOS 12+ on Apple Silicon**. See [desktop development and packaging](docs/desktop.md).

## AI and agent integrations

| Entry point | Usage |
| --- | --- |
| Built-in AI | In the desktop app or local dev server, open **Settings → Models & providers** to configure Codex CLI or an API provider. See [setup and generation](docs/local-agent.md) and [provider settings](docs/settings.md). |
| CLI | Use `npx @xtcel/reaui-cli` to create, validate, pack, and preview designs. Agents can generate static TSX against the [design protocol](docs/agent-protocol.md). |
| MCP | Connect Claude Code, Cursor, Codex CLI, or WorkBuddy with [the setup recipes](docs/agents/README.md). The [MCP server](packages/reaui-mcp/README.md) supports stdio and Streamable HTTP. |

## The design source

A `.reaui` file is a ZIP archive built around `rea.json` and `pages/*.page.tsx`. Assets, reusable components, design system snapshots, and agent sessions can travel with the design. The editor and CLI validate the same static TSX subset, so page source can be inspected and changed without executing document code.

| Guide | What it covers |
| --- | --- |
| [Editor guide](docs/editor-guide.md#editing-reference) | Layers, shortcuts, layout, vectors, and export |
| [File format](docs/file-format.md) · [Agent protocol](docs/agent-protocol.md) | Document schema, design primitives, and validation |
| [Editable design example](docs/design-editability.md) · [Vector components](docs/vector-components.md) | Named groups, reusable components, and editable paths |
| [Architecture](docs/architecture.md) · [Design system](DESIGN.md) | React and Vite frontend, Rust/WASM geometry, and project conventions |

## Roadmap

Desktop distribution via signed and notarized builds and Homebrew, broader agent and design-system integrations, and future document sync, version history, and comments.

## Contributing

[Issues](https://github.com/xtcel/ReaUI/issues) and PRs are welcome. Keep document code statically parseable and use TSX as the single editable source. Open an issue first to discuss major architectural changes. Cloud collaboration, a plugin system, and enterprise permissions are planned for later milestones.

## License

[Apache License 2.0](LICENSE).
