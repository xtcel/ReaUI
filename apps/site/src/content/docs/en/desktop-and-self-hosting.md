---
title: Desktop & Self-Hosting
description: Run the signed macOS or Windows Tauri desktop app, configure local Codex CLI generation, or self-host the Web Editor.
section: Engineering
order: 8
locale: en
slugKey: desktop-and-self-hosting
---

## Tauri Desktop App

REA UI provides native desktop builds powered by **Tauri 2** (`src-tauri/`):

- **macOS (Apple Silicon):** Supports macOS 12+ (`aarch64-apple-darwin`), packaged as `.app` and `.dmg`, with GitHub Actions release workflows for Developer ID signing and notarization.
- **Windows (x64):** Packaged as NSIS `.exe` and `.msi` (`x86_64-pc-windows-msvc`).

### Local AI generation

In the desktop app or local `pnpm dev` server, open **Settings → Models & providers** to connect:
- **Local Codex CLI** (reuses your existing local Codex login and model config; linked project codebases are read-only reference).
- **API Providers** configured with your own API key.

## Self-hosting the Web Editor

The static Web Editor (`apps/web`) builds cleanly for GitHub Pages, Vercel, Netlify, or Cloudflare Pages.

| Setting | Value |
| --- | --- |
| Build command | `pnpm build` |
| Output directory | `apps/web/dist` |
| Node.js | `22.18+` |
| Rust target | `wasm32-unknown-unknown` |

If deploying under a subpath (such as `/app/`), pass `REA_BASE=/app/` during build:

```bash
rustup target add wasm32-unknown-unknown
REA_BASE=/app/ pnpm build
```

For the main bundle, `apps/web` ships roughly **1.27 MB** JS (~367 KB gzip) plus an **80 KB** WASM geometry module (~34 KB gzip).
