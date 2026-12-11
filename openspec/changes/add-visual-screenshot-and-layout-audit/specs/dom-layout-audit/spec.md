## ADDED Requirements

### Requirement: 基于真实 DOM 盒模型与计算样式的布局诊断
`packages/renderer-dom` SHALL 提供只读无副作用的 `dom-layout-audit` 诊断逻辑，可在编辑器 Shadow DOM 与离线 CDP 渲染页中共用。基于浏览器真实渲染后的 `getBoundingClientRect()` 与 `getComputedStyle()`，诊断器 SHALL 检测五类视觉问题并输出 `{ code, severity, pageId, artboardId, designId, box, message, hint }`：
- `LAYOUT_TEXT_OVERFLOW`：文本内容超出其容器可见尺寸（`scrollWidth > clientWidth + 1` 或 `scrollHeight > clientHeight + 1`），排除显式使用 `truncate` 或 `line-clamp-*` 的节点；
- `LAYOUT_OUT_OF_BOUNDS`：可见节点渲染区域超出所属顶层画板 `Frame` 边界（遵守祖先 `overflow-hidden` 裁切语义）；
- `LAYOUT_SIBLING_OVERLAP`：同级可见图层发生非预期显著重叠（如两段 `Text` 相互压盖）；
- `LAYOUT_CONTRAST_LOW`：静态纯色背景上的文本与合成背景对比度低于 WCAG AA 阈值（普通正文 `< 4.5:1`，大字 `< 3:1`）；
- `LAYOUT_ZERO_SIZE`：非 `Line`、非 `hidden` 的可见图层宽高塌缩为 `< 1px`。

每条诊断的 `hint` SHALL 给出可执行的 Tailwind `className` 调整建议（如 `h-auto whitespace-pre-wrap`、`w-[320px]`、`text-[#1f2937]`）。

#### Scenario: 检出固定尺寸文本框内容溢出
- **WHEN** 页面中有节点 `<Text designId="bio" className="w-[160px] h-[20px] overflow-hidden text-[14px]">这是一段明显超出二十像素高度的多行介绍文字</Text>`
- **THEN** 布局诊断报告 `LAYOUT_TEXT_OVERFLOW`（包含节点 `designId: "bio"` 与实测 `box`），并在 `hint` 中建议改为 `h-auto whitespace-pre-wrap` 或增大容器尺寸

#### Scenario: 检出文字与容器背景对比度过低
- **WHEN** 某 `<Frame className="bg-[#f3f4f6]">` 内有 `<Text designId="muted-tip" className="text-[#e5e7eb] text-[13px]">提示信息</Text>`
- **THEN** 布局诊断报告 `LAYOUT_CONTRAST_LOW`，指出实测对比度不足 `4.5:1` 并给出深色文字类名建议（如 `text-[#4b5563]`）

#### Scenario: 显式截断类不产生误报
- **WHEN** 单行列表标题使用 `className="w-[140px] truncate text-[14px]"`
- **THEN** 即使文字超出 `140px` 触发省略号，诊断器也不将其误报为 `LAYOUT_TEXT_OVERFLOW`

### Requirement: 应用内 AI 生成后的布局自检与单轮自动修复闭环
应用内 Agent（`packages/editor/src/agent/`）在生成设计通过静态 `validate` 并首次同步渲染到画布后，SHALL 自动执行一次 `dom-layout-audit` 诊断。若未发现 `error` 级别布局问题，则直接结束轮次；若命中 `error` 级别问题，Agent SHALL 自动发起最多 1 轮修复请求（附带结构化诊断报告，且在支持视觉输入的模型下可附带画板 PNG 截图），修复结果经过校验并渲染上画布后即停止，且全部变更 MUST 合并入本轮单次撤销历史中，并允许用户随时手动停止。

#### Scenario: 自动检出并单轮修复溢出问题
- **WHEN** 应用内 Agent 首轮生成的卡片标题因固定宽度发生 `LAYOUT_TEXT_OVERFLOW`（`error` 级）
- **THEN** 系统自动执行一轮修复调整该节点 `className`（例如扩展宽度或改为 `h-auto whitespace-pre-wrap`），重新校验并更新画布；用户只需按一次 `⌘Z` 即可撤销整轮生成与修复

#### Scenario: 达到单轮上限后停止不再循环
- **WHEN** 经过 1 轮自动修复后画布仍残留布局诊断提示
- **THEN** Agent 停止自动修复并如实向用户展示剩余诊断摘要，不继续发起第 2 轮自动请求
