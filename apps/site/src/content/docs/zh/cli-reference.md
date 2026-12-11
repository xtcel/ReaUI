---
title: CLI 命令行参考 (@xtcel/reaui-cli)
description: 在终端完成 .reaui 设计文档的初始化、校验、打包、解包、对比与离线预览。
section: Agent 与 CLI
order: 6
locale: zh
slugKey: cli-reference
---

## 零安装使用

准备 **Node.js 22.18+**，直接通过 `npx` 执行：

```bash
npx @xtcel/reaui-cli --help
```

如需全局安装以省略每次冷启动耗时：

```bash
npm install -g @xtcel/reaui-cli
```

## 常用命令

### `init`

初始化一个新的解包工作目录：

```bash
npx @xtcel/reaui-cli init ./demo --name "我的应用" --page main --page-name 首页
```

### `validate`

运行与编辑器完全一致的静态 AST 与 Tailwind 校验，加上 `--json` 可输出结构化错误列表：

```bash
npx @xtcel/reaui-cli validate ./demo --json
npx @xtcel/reaui-cli validate ./demo.reaui --json
```

### `pack` 与 `unpack`

在工作目录与 `.reaui` ZIP 归档之间无损转换：

```bash
npx @xtcel/reaui-cli pack ./demo --out demo.reaui
npx @xtcel/reaui-cli unpack demo.reaui --out ./demo-unpacked
```

### `preview`

生成单文件 `preview.html`（无外部网络请求），方便在未安装编辑器时快速查看效果：

```bash
npx @xtcel/reaui-cli preview ./demo --out preview.html
```

### `diff`

比较两个版本设计稿的结构性差异：

```bash
npx @xtcel/reaui-cli diff ./v1.reaui ./v2.reaui --json
```
