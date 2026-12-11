---
title: File Format (.reaui)
description: How the .reaui ZIP container organizes rea.json, pages/*.page.tsx, components, assets, and design system snapshots.
section: Core Concepts
order: 3
locale: en
slugKey: file-format
---

## A portable ZIP container around React TSX

A `.reaui` file is a standard ZIP archive built around plain text source files. There is no proprietary binary scene graph—every editable design node lives in TSX.

```text
MyDesign.reaui (ZIP)
├── rea.json                  # Document manifest & page index
├── pages/
│   └── main.page.tsx         # Authoritative static React TSX + Tailwind
├── components/               # Reusable component definitions & variants
├── design/
│   └── system.json           # Read-only design system token snapshot
├── assets/                   # Bundled images and custom fonts
├── editor/
│   └── guides.json           # Non-authoritative ruler guide metadata
└── agent/
    └── sessions.json         # Non-authoritative AI conversation history
```

## Authoritative vs derived metadata

- **Authoritative source:** `rea.json`, `pages/*.page.tsx`, and `components/*.tsx`. AST nodes, spatial indices, rendered React elements, and DOM trees are rebuilt deterministically from these files.
- **Design system snapshot:** `design/system.json` is injected as `--rea-ds-*` CSS custom properties inside the document's isolated Shadow DOM during rendering and validation, without creating a second editable layout model.
- **Session metadata:** Selection state, camera zoom/pan, and left/right sidebar widths belong to the editor session and are never written into page TSX.

## Why static TSX matters

1. **Git-friendly diffs:** Unpack any `.reaui` archive with `npx @xtcel/reaui-cli unpack` to review clean line diffs in pull requests.
2. **Zero runtime risk:** Because pages are statically parsed via Babel AST rather than evaluated as arbitrary JavaScript, untrusted or AI-generated files never execute arbitrary scripts.
3. **Round-trip safety:** The editor, CLI, and MCP server share the exact same parser and validator.
