---
title: AI Agents & MCP
description: Connect Claude Code, Cursor, Codex CLI, or WorkBuddy to REA UI over stdio or Streamable HTTP.
section: Agents & CLI
order: 5
locale: en
slugKey: agents-mcp
---

## Overview

`@xtcel/reaui-mcp` exposes REA UI's document builder and static validator as an MCP server. Any MCP-compatible agent can create, inspect, validate, diff, preview, and pack `.reaui` files with **Node.js 22.18+**—no Rust toolchain or browser required.

## Client setup

### Claude Code

```bash
claude mcp add reaui -- npx -y @xtcel/reaui-mcp --root "$(pwd)/designs"
```

Add `-s user` to register globally. Add a short note in `CLAUDE.md` telling Claude Code to read `reaui://protocol` before generating its first page.

### Cursor

Create `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "reaui": {
      "command": "npx",
      "args": ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
    }
  }
}
```

### Codex CLI

Add to `~/.codex/config.toml` (include `startup_timeout_sec = 30` so cold `npx` downloads do not hit Codex's 10-second default timeout):

```toml
[mcp_servers.reaui]
command = "npx"
args = ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
cwd = "/absolute/path/to/designs"
startup_timeout_sec = 30
```

### WorkBuddy

Add to `~/.workbuddy/mcp.json`, then click **Trust** on the `reaui` connector inside WorkBuddy.

## Remote Streamable HTTP mode

Run `@xtcel/reaui-mcp` as an authenticated HTTP server for remote sandboxes or cloud agents:

```bash
npx @xtcel/reaui-mcp --http --port 8787 --token "$REAU_MASTER_TOKEN"
```

Each session receives an isolated temporary workspace that is deleted when the session closes.

## Available tools

| Tool | Purpose |
| --- | --- |
| `reaui_create_design` | Create project, write pages, validate, and pack `.reaui` in one step |
| `reaui_init` | Initialize an unpacked workspace directory |
| `reaui_write_page` | Write or update a `pages/*.page.tsx` file with validation |
| `reaui_validate` | Validate a workspace directory or `.reaui` file |
| `reaui_pack` | Pack an unpacked directory into `.reaui` |
| `reaui_unpack` | Extract `.reaui` so the agent can inspect and edit pages |
| `reaui_preview` | Render a self-contained offline `preview.html` |
| `reaui_diff` | Structurally diff two design versions |
