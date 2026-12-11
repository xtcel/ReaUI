---
title: Design Systems & Vectors
description: Conversational Design System Studio, --rea-ds-* Shadow DOM token isolation, and vector component workflows.
section: Core Concepts
order: 7
locale: en
slugKey: design-systems
---

## Design System Studio

REA UI separates design-system authoring from page layout:

- **Left conversation rail:** Generate a new design system from a description, extract tokens from a read-only local codebase, or import reference assets. When editing an existing system, conversation turns log exact token diffs (`"Updated N items"`).
- **Right live specification:** A continuous scrollable spec sheet (`Overview`, `Colors`, `Typography`, `Spacing`, `Radius`, `Motion`, `Components`, `Guidelines`, `Versions`) rendered with live UI specimens.
- **Inline value editing:** Click color swatches, hex values, font sizes, or radius steps to edit inline without modal forms.

## Strict token layering (`--rea-*` vs `--rea-ds-*`)

- **Editor shell tokens (`--rea-*`):** Drive the editor chrome, toolbars, rulers, and light/dark UI theme (`localStorage['rea-theme']`).
- **Document design tokens (`--rea-ds-*`):** Derived from `design/system.json` and injected into the document's Shadow DOM `:host` (or `:root` in standalone previews).

Switching the editor between Light and Dark themes flips the outer shell smoothly with a circular View Transitions reveal while leaving your authored design system colors untouched.

## Reusable components & vector graphics

- **Components with variants:** Extract repeated UI blocks into `components/*.tsx` with typed parameters and visual states so instances stay synchronized.
- **Vector tools:** Create and adjust `<Vector>`, `<Line>`, `<Polygon>`, and `<Star>` layers or import SVG artwork directly into editable anchor paths.
