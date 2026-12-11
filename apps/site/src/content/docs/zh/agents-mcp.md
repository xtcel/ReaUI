---
title: AI Agent 与 MCP 接入
description: 通过 stdio 或远程 Streamable HTTP 将 REA UI 接入 Claude Code、Cursor、Codex CLI 与 WorkBuddy。
section: Agent 与 CLI
order: 5
locale: zh
slugKey: agents-mcp
---

## 概述

`@xtcel/reaui-mcp` 将 REA UI 的文档生成、静态校验与打包能力封装为标准 MCP 服务。只需 **Node.js 22.18+** 即可运行，无需安装 Rust 工具链或注册账号。

## 常见客户端配置

### Claude Code

```bash
claude mcp add reaui -- npx -y @xtcel/reaui-mcp --root "$(pwd)/designs"
```

如需全局生效，加上 `-s user`。建议在仓库根目录的 `CLAUDE.md` 中提醒 Claude Code 在写第一个页面前先读取 `reaui://protocol` 资源。

### Cursor

在项目内创建 `.cursor/mcp.json`：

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

写入 `~/.codex/config.toml`（建议显式设置 `startup_timeout_sec = 30`，避免首次 `npx` 拉取依赖超过默认 10 秒超时）：

```toml
[mcp_servers.reaui]
command = "npx"
args = ["-y", "@xtcel/reaui-mcp", "--root", "/absolute/path/to/designs"]
cwd = "/absolute/path/to/designs"
startup_timeout_sec = 30
```

### WorkBuddy

在 `~/.workbuddy/mcp.json` 中添加服务配置，然后在 WorkBuddy 的连接器菜单中点击 **信任 (Trust)** 即可使用。

## 远程 Streamable HTTP 模式

当 Agent 运行在云端容器或远程沙箱时，可使用带 Bearer Token 鉴权的 HTTP 模式：

```bash
npx @xtcel/reaui-mcp --http --port 8787 --token "$REAU_MASTER_TOKEN"
```

每个远程会话都会分配独立临时工作区，并在会话结束时自动销毁。

## 暴露的 8 个工具

| 工具名 | 职责 |
| --- | --- |
| `reaui_create_design` | 一步创建工程、写入全部页面、校验并打包为 `.reaui` |
| `reaui_init` | 初始化解包状态的文档工作目录 |
| `reaui_write_page` | 写入或更新 `pages/*.page.tsx` 并同步返回校验结果 |
| `reaui_validate` | 对目录或 `.reaui` 归档执行静态规则校验 |
| `reaui_pack` | 将目录打包为便携式 `.reaui` 文件 |
| `reaui_unpack` | 解包现有 `.reaui` 文件供 Agent 读取与局部迭代 |
| `reaui_preview` | 生成零外部请求的离线 `preview.html` |
| `reaui_diff` | 结构化对比两版设计稿的图层与样式变化 |
