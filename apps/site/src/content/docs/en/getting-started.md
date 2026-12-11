---
title: Getting Started
description: Try REA UI in your browser, generate an editable .reaui archive with the CLI, or run the workspace from source.
section: Start
order: 1
locale: en
slugKey: getting-started
---

## Try the Web Editor in a browser

Open the [Web Editor Demo](/app/#demo) and click any layer inside the preloaded 249-layer `ReaUI_App.reaui` project.

- Edits persist locally in your browser's **IndexedDB**—refreshing does not lose changes.
- Use the editor menu to export the design as a `.reaui` archive or copy/export the current page's React TSX source.
- Clearing site data resets the demo workspace back to the initial `ReaUI_App.reaui` sample.

> **Note on AI generation in the static Web Demo:** The browser demo does not include a local Codex CLI bridge (`/__rea/agent`). To generate UI with local AI, use the Desktop app, run `pnpm dev` locally, or configure an API provider in **Settings → Models & providers**.

## Create an editable design with the CLI

With **Node.js 22.18+**, run `@xtcel/reaui-cli` directly through `npx` (no Rust toolchain or browser required):

```bash
npx @xtcel/reaui-cli init ./demo --name "My App" --page main --page-name Home
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

Import `demo.reaui` into the editor to refine layers visually, or open `preview.html` offline for stakeholder review.

## Run from source

Install **Node.js 22.18+**, **pnpm 12.4.1**, and a stable **Rust** toolchain via `rustup`:

```bash
git clone https://github.com/xtcel/ReaUI.git
cd ReaUI
rustup target add wasm32-unknown-unknown
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://127.0.0.1:5173`. Use `pnpm build` for a production Web build, `pnpm test` for the TypeScript suite, and `pnpm test:rust` for Rust tests.
