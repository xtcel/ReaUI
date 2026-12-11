---
title: 文件格式 (.reaui)
description: 深入理解 .reaui ZIP 容器内的 rea.json、pages/*.page.tsx、组件目录与只读设计系统快照。
section: 核心概念
order: 3
locale: zh
slugKey: file-format
---

## 基于 React TSX 的开放 ZIP 容器

`.reaui` 本质上是一个标准 ZIP 归档文件，核心由纯文本源文件组成——不存在封闭的私有二进制场景树。

```text
MyDesign.reaui (ZIP)
├── rea.json                  # 文档清单与页面索引
├── pages/
│   └── main.page.tsx         # 唯一可编辑的静态 React TSX + Tailwind 页面源码
├── components/               # 可复用组件定义与变体
├── design/
│   └── system.json           # 只读设计系统令牌快照
├── assets/                   # 随文档打包的图片与字体资源
├── editor/
│   └── guides.json           # 非权威编辑器参考线元数据
└── agent/
    └── sessions.json         # 非权威 AI 对话记录元数据
```

## 权威真源与派生数据

- **唯一可编辑设计源：** `rea.json`、`pages/*.page.tsx` 与 `components/*.tsx`。AST、空间索引、React 元素与 DOM 均由这些文本按确定性规则重建。
- **设计系统快照：** `design/system.json` 在渲染和校验时作为 `--rea-ds-*` CSS 变量注入文档 Shadow DOM，不引入第二份布局真源。
- **会话状态隔离：** 当前选区、画布缩放相机、左右栏宽度仅属于编辑器会话状态，绝不会污染 `.page.tsx` 文件。

## 为什么坚持静态 TSX 作为真源

1. **天然适配 Git Diff：** 通过 `npx @xtcel/reaui-cli unpack` 解包后，每次图层修改在 PR 里都是清晰可读的代码变更。
2. **零任意脚本执行风险：** 编辑器通过 Babel AST 静态解析页面子集，不会执行不可信的 JavaScript 代码或副作用。
3. **跨端绝对一致：** 编辑器、CLI 与 MCP 服务端共用完全同一套校验器与解析器。
