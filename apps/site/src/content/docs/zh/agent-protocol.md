---
title: Agent 设计协议
description: 面向 AI Agent 的静态 TSX 子集契约、@rea/design 允许原语、Tailwind 规则与校验反馈机制。
section: 核心概念
order: 4
locale: zh
slugKey: agent-protocol
---

## 为什么需要确定的静态契约

只有当输出格式边界清晰且可由工具精确校验时，AI Agent 生成 UI 的成功率才会大幅提升。REA UI 的编辑器、CLI 与 MCP 服务（`reaui://protocol` 资源）严格执行同一套静态 TSX 契约。

## 允许使用的原语

页面必须且只能从 `@rea/design` 导入以下原语（禁止使用 `div`、`span`、`img` 等原生标签）：

- `Page` — 页面根画布节点（`id`、`designId`、`name`、`className`）。
- `Frame` — 容器画框，支持绝对定位及 `flex` / `grid` 自动布局、填充、描边与圆角。
- `Group` — 逻辑编组容器。
- `Rect`、`Ellipse` — 基础几何图形。
- `Text` — 文本图层，内容使用字符串字面量（如 `{"标题"}`）。
- `Vector`、`Line`、`Polygon`、`Star` — 可编辑的矢量路径与多边形原语。

## 静态 AST 校验规则

1. **模块结构：** 仅允许静态 `import` 与唯一一个 `export default (...)` JSX 表达式，禁止 `export function` 或条件分支。
2. **静态字面量 Props：** 所有 JSX 属性必须为静态字面量，禁止变量引用、模板字符串、`.map()` 循环或 `onClick` 等事件回调。
3. **Tailwind 样式规范：** 样式统一写在 `className` 中，颜色优先使用明确的六位十六进制值（例如 `bg-[#ffffff] text-[#0f172a] rounded-[12px]`）。
4. **顶层画框约束：** `Page` 下的顶层 `Frame` 必须显式声明定位与宽高（如 `absolute left-[0px] top-[0px] w-[1440px] h-[900px]`）。

## 最小合法页面示例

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

## 提升可编辑性的生成建议

- 按业务区块使用带语义名称的 `Frame` 与 `Group` 组织层级，并使用相对父容器的局部坐标。
- 对重复出现两次以上的列表行或卡片结构，提取为 `components/*.tsx` 组件，通过参数区分文案、通过变体区分状态。
- 保持单页结构清晰（建议软预算约 80 个图层以内），但切勿为了压缩图层数而把图标路径或不同文本记录强行合并。
