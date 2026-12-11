---
title: Architecture & Roadmap
description: Single-source React TSX model, Rust/WASM geometry kernel, workspace package layout, and current roadmap boundaries.
section: Engineering
order: 9
locale: en
slugKey: architecture
---

## Architectural principles

1. **Design content lives in TSX; selection and camera belong to the session.** The workspace never writes editor UI state into `.page.tsx`.
2. **One authoritative model:** Rust/WASM computes spatial bounds, alignment snapping, and scale transforms—it never maintains a competing scene graph.
3. **Static AST subset:** Documents are statically parsed and validated without executing arbitrary functions, event handlers, or untrusted modules.

## Workspace structure

```text
apps/
  web/                # Browser & Tauri editor entry
  site/               # Official Astro 5 marketing & docs website
packages/
  design/             # @rea/design primitive definitions
  design-system/      # Token schema and CSS variable mapping
  document/           # Static TSX AST parser, validator, and patcher
  editor/             # Canvas interactions, panels, settings, Design System Studio
  geometry/           # TypeScript wrapper around Rust/WASM geometry kernel
  renderer-dom/       # Isolated DOM / Shadow DOM renderer
  storage/            # IndexedDB and .reaui ZIP container persistence
  tailwind/           # Tailwind v4 class parsing and style patching
  reaui-cli/          # @xtcel/reaui-cli
  reaui-mcp/          # @xtcel/reaui-mcp
crates/               # Rust workspace compiled to wasm32-unknown-unknown
src-tauri/            # Tauri 2 desktop shell
```

## Roadmap & current boundaries

Currently shipped:
- Infinite canvas with frames, rectangles, ellipses, text, vectors, components, rulers, smart & manual guides, undo/redo, `.reaui` packaging, TSX export, CLI, MCP server, and local Codex CLI / API provider generation.

Planned for upcoming milestones:
- Signed Homebrew desktop distribution, broader agent and design-system integrations, document sync, version history, review comments, cloud multiplayer, and plugin ecosystem.
