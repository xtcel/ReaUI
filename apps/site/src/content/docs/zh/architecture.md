---
title: 架构与路线图
description: React TSX 单一真源原则、Rust/WASM 几何内核分工、Monorepo 包结构与当前迭代边界。
section: 工程架构
order: 9
locale: zh
slugKey: architecture
---

## 核心工程原则

1. **设计内容来自 TSX，选区与相机属于会话：** 画布缩放、选中状态与面板宽度绝不写入 `.page.tsx`。
2. **唯一权威模型：** Rust/WASM 仅负责计算实际包围盒、吸附线与缩放几何，不在 Rust 内另建第二套权威场景模型。
3. **静态 AST 子集：** 文档不提供任意 React 运行入口，避免安全隐患并保证设计树随时可逆向回写。

## Monorepo 目录结构

```text
apps/
  web/                # 浏览器在线版与 Tauri 桌面前端入口
  site/               # Astro 5 官方品牌官网与文档站
packages/
  design/             # @rea/design 原语定义
  design-system/      # 设计系统令牌规范与变量映射
  document/           # 静态 TSX AST 解析、校验与增量修补
  editor/             # 画布交互、图层/检查面板、设计系统页与设置
  geometry/           # Rust/WASM 几何内核的 TypeScript 封装
  renderer-dom/       # 基于 Shadow DOM 隔离的文档渲染器
  storage/            # IndexedDB 与 .reaui ZIP 容器持久化
  tailwind/           # Tailwind v4 类名解析与局部样式修补
  reaui-cli/          # @xtcel/reaui-cli
  reaui-mcp/          # @xtcel/reaui-mcp
crates/               # 编译为 wasm32-unknown-unknown 的 Rust 几何包
src-tauri/            # Tauri 2 桌面端原生壳
```

## 路线图与边界

当前版本已交付：
- 无限画布、画框/基础图形/文本/矢量路径、标尺与手动参考线、智能吸附、组件变体、撤销重做、`.reaui` 打包与 TSX 导出、CLI、MCP 服务以及本机 Codex CLI / API 提供商生成。

后续规划里程碑：
- Homebrew 与更完善的签名分发、更多 Agent 与设计系统生态集成，以及后续阶段的文档同步、版本历史、审阅评论、云端协作与插件系统。
