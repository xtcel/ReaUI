---
title: Editor Guide
description: Workspace layout, canvas selection, rulers, manual guides, vector paths, components, and TSX export.
section: Start
order: 2
locale: en
slugKey: editor-guide
---

## Workspace topology

REA UI uses a canvas-first three-pane layout:

- **Top Toolbar (44px):** Document menu, creation tools (`Select`, `Frame`, `Rect`, `Ellipse`, `Polygon`, `Star`, `Pen/Vector`, `Text`, `Image`, `Hand`), undo/redo history, document title, theme switcher, and zoom controls.
- **Left Panel:** Switch between **AI**, **Layers** (pages + layer hierarchy), and **Assets** (reusable components and media).
- **Right Panel:** Switch between **Design** (layout, alignment, position/size, auto-layout, fill, typography, stroke, radius) and **Inspect** (read-only live TSX source and Tailwind classes).

On narrow viewports (`<= 900px`), the left and right panels collapse into mutually exclusive drawers so the central canvas remains usable.

## Canvas selection & manipulation

- **Click** to select top-level frames or layers; **double-click** to drill into nested containers; hold **`Cmd` / `Ctrl`** for direct deep selection.
- **Marquee drag** on empty canvas to multi-select layers; multi-selection shows an aggregate 8-handle bounding box plus individual member outlines.
- **Single-selection rotation:** Hover just outside the four corners of a single-selected layer to rotate.
- **Smart guides & distance callouts:** Dragging snaps against sibling edges and centers with magenta smart guides (`#C52B76`) and displays pixel spacing measurements (`#B43B12`).

## Rulers & manual guides

- Toggle **Rulers** and **Guides** from the View menu or canvas context menu.
- Rulers are fixed 20px strips with origin `(0, 0)` aligned to page world coordinates.
- Drag from the top or left ruler onto the canvas to drop a purple manual guide (`#7C3AED`); drag a guide back onto the ruler strip to delete it.

## Vector paths & reusable components

- Use vector tools (`Pen`, `Line`, `Polygon`, `Star`) or import SVG paths directly into editable `<Vector>` nodes.
- Turn repeated structures into reusable **Components** with variants (`components/*.tsx`) so edits propagate cleanly across instances.

## Exporting TSX & `.reaui`

Every visual adjustment patches the underlying static TSX AST directly:

- Export the active page as React TSX + Tailwind CSS from the main menu or Inspect tab.
- Download the complete project as a portable `.reaui` archive containing all pages, assets, design system tokens, and guides.
