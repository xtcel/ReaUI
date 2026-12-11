---
title: CLI Reference (@xtcel/reaui-cli)
description: Create, validate, pack, unpack, diff, and preview .reaui design documents from the terminal.
section: Agents & CLI
order: 6
locale: en
slugKey: cli-reference
---

## Installation & zero-install usage

Run directly via `npx` with **Node.js 22.18+**:

```bash
npx @xtcel/reaui-cli --help
```

Or install globally:

```bash
npm install -g @xtcel/reaui-cli
```

## Core commands

### `init`

Initialize a new unpacked `.reaui` workspace:

```bash
npx @xtcel/reaui-cli init ./demo --name "My App" --page main --page-name Home
```

### `validate`

Run the exact same static AST and Tailwind checks used by the editor. Pass `--json` for machine-readable output:

```bash
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli validate ./demo.reaui --json
```

### `pack` & `unpack`

Convert between an unpacked workspace directory and a portable `.reaui` ZIP file:

```bash
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli unpack demo.reaui --out ./demo-unpacked
```

### `preview`

Generate a self-contained `preview.html` with no external network requests for offline review:

```bash
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

### `diff`

Inspect structural changes between two versions of a design document:

```bash
npx @xtcel/reaui-cli diff ./v1.reaui ./v2.reaui --json
```
