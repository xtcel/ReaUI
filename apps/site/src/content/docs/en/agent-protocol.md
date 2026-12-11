---
title: Agent Design Protocol
description: Static TSX subset rules, @rea/design primitives, Tailwind conventions, and structured validation codes.
section: Core Concepts
order: 4
locale: en
slugKey: agent-protocol
---

## Why a deterministic TSX subset

AI agents are far more reliable when the output format is explicit and machine-validated. Every `.page.tsx` file in REA UI obeys one shared static AST contract enforced by the editor, CLI, and MCP server (`reaui://protocol`).

## Allowed primitives

Pages import layout and shape primitives strictly from `@rea/design`:

- `Page` — Root infinite canvas surface for the page (`id`, `designId`, `name`, `className`).
- `Frame` — Rectangular container supporting absolute coordinates, auto-layout (`flex`/`grid`), fills, borders, and radius.
- `Group` — Logical grouping wrapper around child nodes.
- `Rect`, `Ellipse` — Geometric shape primitives.
- `Text` — Text layer holding string literal content (`{"Hello"}`).
- `Vector`, `Line`, `Polygon`, `Star` — Editable vector path and polygon primitives.

Native HTML tags (`div`, `span`, `img`, `svg`) and arbitrary external React components are rejected on `.page.tsx` design documents.

## Static AST rules

1. **Module structure:** One static `import { ... } from '@rea/design'` (plus local `../components/*` imports) and one `export default (...)` JSX expression. No `export function`, no conditional branches.
2. **Literal props only:** All JSX props must be static literals (`string`, `number`, `boolean`). Variables, template literals, `.map()` loops, and event handlers (`onClick`) are disallowed.
3. **Tailwind styling:** Visual styles live in `className` using Tailwind utilities and explicit hex values (e.g., `bg-[#ffffff] text-[#0f172a] rounded-[12px]`).
4. **Top-level Frames:** Every top-level `Frame` inside `Page` declares explicit positioning and size (`absolute left-[0px] top-[0px] w-[1440px] h-[900px]`).

## Minimal valid page

```tsx
import { Page, Frame, Text } from '@rea/design';

export default (
  <Page id="main" designId="page-root" name="Home" className="bg-[#f8fafc]">
    <Frame
      designId="ui-hero"
      name="Hero"
      className="absolute left-[0px] top-[0px] w-[1440px] h-[640px] bg-[#ffffff]"
    >
      <Text
        designId="ui-title"
        name="Title"
        className="absolute left-[120px] top-[260px] w-[600px] h-[48px] text-[36px] leading-[48px] text-[#0f172a] font-bold"
      >
        {"Design, not code"}
      </Text>
    </Frame>
  </Page>
);
```

## Editability best practices

- Organize layers into semantic named `Frame` and `Group` containers using local coordinates.
- Extract repeating structures (such as table rows or pricing cards) into `components/*.tsx` with props and variants rather than duplicating dozens of flat layers.
- Keep target page complexity reasonable (~80 layers soft budget per generated page) without collapsing distinct icons or text records together.
