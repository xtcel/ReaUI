# REA UI editor guide / 编辑器操作指南

[English](#editing-reference) · [简体中文](#编辑操作)

## Editing reference

| Action | How |
|---|---|
| Documents | Main menu creates, opens, renames, imports and exports. The "Open document…" list supports duplicate and delete (delete asks for confirmation). Click the document name in the top bar to rename in place |
| Pages | Add in the left rail, double-click to rename, drag to reorder. Context or row menu duplicates and deletes (with confirmation. Each document keeps at least one page) |
| Layer navigation | Listed in canvas stacking order, topmost first. Collapse containers or toggle visibility and lock on individual layers. Selecting on canvas expands ancestors and scrolls to the row |
| New frame | Drag with the F tool, or click "New frame" with nothing selected |
| Rect / ellipse / text | Press R / O / T then drag. A single click uses the default size. Works inside a frame or directly on the page |
| Images | "Insert image or SVG…" from the menu or toolbar, multi-select PNG / JPG / GIF / WebP / SVG. You can also drop files on the canvas or paste from the clipboard. Bitmaps are placed at native pixel size, scaled down proportionally when larger than the visible area. A drop lands in the frame under the pointer. With an image selected, the right rail offers "Image" to replace the asset and switch `object-fit` |
| SVG import | An `.svg` becomes an editable `Group` of `Rect` / `Ellipse` / `Vector` / `Text` layers instead of a bitmap asset: transforms are baked into coordinates, single-contour paths open in the pen tool, and fill / stroke / size are editable like any other layer. `<text>` becomes a real Text layer — font size / weight / family / color / anchor are preserved, width and baseline are measured with the real font. Unsupported parts (rotated or mirrored text, textPath, embedded bitmaps, masks, clipping, filters) are reported once |
| Export images | The export bar at the bottom of the right rail's Design tab writes the selected layers as PNG / JPG / WEBP (1x / 2x / 3x, JPG on white, WEBP keeps transparency) or a real vector SVG rebuilt from the layers, with an optional file-name suffix. "Export image…" in the main menu keeps the same formats and scales. Nothing is exported without a selection (the bar is hidden and the menu item is disabled). Multiple layers arrive as one ZIP |
| Select / move | V. A single click selects the deepest layer. Double-click to edit text. The menu beside the move tool switches to "select by hierarchy". Shift-click adds or removes, dragging on empty canvas marquee-selects, ⌘/Ctrl-click selects through. Multi-selection moves as one. Frame titles and layer rows select the whole container |
| Scope navigation | Double-click a container to enter. Enter goes to a child, Shift+Enter selects the parent, Tab / Shift+Tab cycle siblings, Esc clears then walks out level by level, ⌘/Ctrl+A selects everything in the current scope |
| Resize / rotate | Eight handles resize as a group with a 4px minimum. Hold Shift to keep the ratio or Alt to resize from the centre. With a single selection, drag just outside a corner to rotate. Hold Shift to snap to 15° |
| Smart guides | Moving, resizing and drawing snap to sibling and parent edges and centres, 6px on screen. Hold ⌘/Ctrl to suspend snapping. Shift while moving or drawing keeps an 8px grid. Alt-hover shows distances |
| Rulers / guides | `⌃R` or the "View" menu toggles rulers (off by default). **Hovering a ruler previews** the guide that a click would create (top → vertical, left → horizontal, with a coordinate badge). The preview disappears when the pointer leaves. Add a guide by ① **clicking** a ruler, ② dragging out from a ruler, or ③ "Add vertical / horizontal guide" from the View menu or the canvas context menu. Remove one by **dragging it out of the canvas along its normal** (vertical guides left or right, horizontal up or down), or right-click it and choose "Delete this guide". Right-click the top or left ruler to delete all guides of that orientation, and the corner block to clear all. Dragging a guide shows a landing marker on the ruler. Ruler zero is fixed at page world coordinate (0,0). Drag guides out perpendicular to their length. With a selection the ruler marks that layer's span. Guides participate in snapping and are saved in `.reaui` |
| Group / wrap | ⌘/Ctrl+G groups, ⌘/Ctrl+Shift+G ungroups, ⌘/Ctrl+Alt+G wraps in a frame. Selection must be siblings and contiguous |
| Order / parent | ⌘/Ctrl+] and [ move forward and back. Add Alt for front and back. Dragging a layer row shows the insertion point. Dragging on canvas into or out of a container reparents automatically. Hold ⌘/Ctrl to disable it |
| Duplicate / clipboard | ⌘/Ctrl+D duplicates, Alt-drag copies. ⌘/Ctrl+C / X / V copy, cut and paste across pages and documents |
| Edit text inline | With T, type immediately after creating. Double-click text or press Enter to edit. ⌘/Ctrl+Enter or blur commits, Esc discards, Enter inserts a line break. Side handles switch to auto height, corner handles to fixed size |
| Nudge | Arrow keys move 1px, Shift+arrow 10px. Consecutive nudges merge into one history entry |
| Design / Inspect | The right rail's "Design" tab edits properties. "Inspect" shows the selected object's current TSX read-only and lets you copy it, or a page summary when nothing is selected. Output past 200 lines is truncated for display. Copying returns the full snippet |
| Number fields | Enter / Tab / blur commits, Esc reverts. Accepts `100+20`, `(10+5)*2`, `50%`. Arrow keys or dragging the field label adjusts the value, Shift ×10, Alt ×0.1. With a multi-selection, Mixed steps from each node's own value |
| Colour and appearance | Solid, linear-gradient, radial-gradient and image fills, layer blend modes, opacity, the default v4 palette, and recent colours. Other controls include stroke placement, drop and inner shadows, and layer and background blur. Unknown classes appear read-only under "Other styles" |
| Vector icons | The icon's full viewBox is clickable. The right rail edits the SVG path and viewBox plus fill, stroke, position and size. Edits support undo and are saved in `.reaui` |
| Auto layout and text | Frames switch to flex with direction, wrap, gap, four-side padding and 3×3 alignment. Text supports local WOFF2, WOFF, TTF and OTF fonts, plus weight, size, line height, letter spacing, decoration and sizing mode |
| Reusable components | Create a component from a selection and insert linked instances from Assets. Instances can override appearance, change variants, switch definitions, reset overrides or detach |
| Align / distribute | The panel offers six alignments plus horizontal and vertical spacing. Alt+A / D / W / S / H / V align, ignored while a field has focus. A multi-selection change is one undo step |
| Delete / undo / redo | Use Delete to remove, ⌘/Ctrl+Z to undo, and ⌘/Ctrl+Shift+Z to redo. Page operations undo as a whole |
| Pan / zoom canvas | Pan with H, space, middle-drag, or the wheel. Zoom with ⌘/Ctrl+wheel or + and −. Shift+1 fits all, Shift+2 fits the selection, and Shift+0 returns to 100% |
| Save and backup | Debounced autosave to IndexedDB. On desktop ⌘S atomically overwrites the .reaui the document was opened from (a save dialog appears when there is no source file), ⇧⌘S saves as a new file, and the browser build downloads the .reaui. If saving fails, use the export option |
| Page code / shortcuts | Export the current page's `.tsx` from the main menu, or open the shortcut list |
| Workspace layout | Drag the edges of either rail to resize (200–400px, persisted). The page strip collapses and resizes. Below 900px the rails become mutually exclusive drawers opened from the top bar and closed by tapping the scrim |
| Agent sessions | Switch, create and delete sessions inside the leading "Agent" tab of the right rail. Selecting a layer flips the rail back to "Design". Sessions are saved in `.reaui` and cannot be switched mid-generation |
| Reference canvas elements | Use the Agent button on the current selection to add the layer and its subtree to the conversation. See the [reference workflow](local-agent.md#引用画布元素) |

## 编辑操作

| 操作 | 方法 |
|---|---|
| 文档管理 | 顶栏主菜单创建、打开、重命名、导入、导出。「打开文档…」列表支持复制与删除，删除需确认。点击顶栏文档名可就地重命名 |
| 页面管理 | 左栏新增、双击重命名、拖拽排序。右键或行末菜单复制、删除。删除需确认，至少保留一页 |
| 图层导航 | 按画布叠放顺序显示（上层在上）。可折叠容器、切换显隐和锁定。画布选择会展开祖先并定位到对应行 |
| 新建画框 | F 工具拖动，或未选择图层时点击「新增画框」 |
| 矩形 / 椭圆 / 文字 | R / O / T 后拖动绘制。单击使用默认尺寸。可放入画框或直接放在页面上 |
| 插入图片 | 主菜单或工具栏「插入图片或 SVG…」选择 PNG / JPG / GIF / WebP / SVG（可多选）。也可把图片文件拖到画布，或直接粘贴剪贴板图片。位图按原图像素尺寸放置，超出可见范围等比缩小。拖放落在指针所在画框内。选中图片可在右栏「图片」替换资源、切换 `object-fit` 填充方式 |
| SVG 导入 | `.svg` 会变成可编辑的编组（`Rect` / `Ellipse` / `Vector` / `Text`），不再作为位图资源插入：变换烘焙进坐标，单轮廓路径可用钢笔逐点编辑，填充 / 描边 / 尺寸按普通图层修改。`<text>` 落成真正的文字图层——字号 / 字重 / 字体族 / 颜色 / 锚点保留，宽度与基线用真实字体测量。未支持的部分（旋转或镜像的文字、沿路径排版、内嵌位图、蒙版、裁切、滤镜）插入后一次提示 |
| 导出图片 | 右栏「设计」标签底部的导出区按当前选中的图层输出 PNG / JPG / WEBP（1x / 2x / 3x，JPG 白底，WEBP 保留透明）或由图层重建的真矢量 SVG，可填文件名后缀。主菜单「导出图片…」保留同一组格式与倍率。无选区时不导出（导出区不出现、菜单项置灰）。多选各出一份，打成 ZIP |
| 选择 / 移动 | V。默认单击直接选择深层图层，双击文字编辑。移动工具旁菜单可切换「按层级选择」。Shift 单击加选/减选，空白拖动框选，⌘/Ctrl 单击穿透选择。多选整体移动。画框标题或图层栏可选择整个容器 |
| 范围导航 | 双击容器进入。Enter 进入子级，Shift+Enter 选择父级，Tab / Shift+Tab 切换同级，Esc 清空再逐级退出，⌘/Ctrl+A 全选当前范围 |
| 缩放 / 旋转 | 八方向手柄支持整体缩放。Shift 等比，Alt 从中心，最小 4px。单选四角外侧可旋转，Shift 为 15° 步长 |
| 智能参考线 | 移动、缩放、绘制吸附兄弟节点与父级的边/中心。阈值为屏幕 6px，⌘/Ctrl 暂停。Shift 移动或绘制保留 8px 网格。Alt 悬停看距离 |
| 标尺 / 参考线 | `⌃R` 或「视图」菜单开关标尺（默认关闭）。**指针停在标尺上即预览**该处会创建的参考线（顶部→垂直、左侧→水平，带坐标徽标），移开即消失。可在标尺上**单击**（顶部→垂直、左侧→水平）、从标尺向画布拖出，或通过顶栏「视图」及画布右键菜单添加参考线。删除时把参考线**沿法线方向拖出画布**（竖线左右、横线上下）松手即删，或在参考线上右键「删除此参考线」。顶部 / 左侧标尺右键分别「删除所有垂直 / 水平参考线」，左上角块右键「清除所有参考线」。拖动参考线时标尺上显示落点标记。标尺 0 点固定为页面世界坐标 (0,0)，沿标尺轴向拖动不产生任何效果。选中图层时标尺会标出该图层区间。参考线参与吸附并随 `.reaui` 保存 |
| 编组 / 包裹 | ⌘/Ctrl+G 编组，⌘/Ctrl+Shift+G 取消编组，⌘/Ctrl+Alt+G 用画框包裹。需要同级且连续 |
| 层级 / 父级 | ⌘/Ctrl+] / [ 前移/后移，加 Alt 置顶/置底。图层行拖放显示插入位置。画布拖进/拖出容器自动改父级，⌘/Ctrl 禁用 |
| 复制 / 剪贴板 | ⌘/Ctrl+D 重复，Alt 拖动复制。⌘/Ctrl+C / X / V 复制/剪切/粘贴，支持跨页和跨文档 |
| 直接编辑文字 | T 新建后立即输入。双击文字或 Enter 编辑。⌘/Ctrl+Enter 或失焦提交，Esc 放弃，Enter 换行。左右手柄切换自动高度，角手柄切换固定尺寸 |
| 微移 | 方向键 1px，Shift + 方向键 10px。连续微移合并历史 |
| 设计 / 检查 | 右栏「设计」编辑属性。「检查」只读查看并复制所选对象的当前 TSX，未选择时显示页面概要。超过 200 行仅截断显示，复制取得完整片段 |
| 数值输入 | Enter / Tab / 失焦提交，Esc 还原。支持 `100+20`、`(10+5)*2`、`50%`。方向键或拖动字段标签调值，Shift ×10、Alt ×0.1。多选 Mixed 按各节点原值步进 |
| 颜色与外观 | 纯色、线性渐变、径向渐变和图片填充，图层混合模式、透明度、默认 v4 色板与最近颜色。描边内 / 居中 / 外、投影 / 内阴影、图层 / 背景模糊。未知类在「其他样式」只读显示 |
| 矢量图标 | 图标完整视图框可点击选择。右栏可修改 SVG 路径和视图框，以及填充、描边、位置和尺寸。修改支持撤销与 `.reaui` 保存 |
| 自动布局与文字 | Frame 可切换 flex、方向、换行、间距、四边内边距与九宫格对齐。文字可导入本地 WOFF2、WOFF、TTF 和 OTF 字体，也可修改字重、字号、行高、字间距、装饰与尺寸模式 |
| 可复用组件 | 从选区创建组件，在「资源」中插入关联实例。实例支持覆盖外观、切换变体或主组件、重置覆盖与分离 |
| 对齐 / 分布 | 面板提供六种对齐和水平 / 垂直等间距。Alt+A / D / W / S / H / V 对齐，输入框内不触发。多选修改一次撤销 |
| 删除 / 撤销 / 重做 | Delete，⌘/Ctrl+Z，⌘/Ctrl+Shift+Z。页面操作也可整体撤销 |
| 平移 / 缩放画布 | H、空格或中键拖动。滚轮平移。⌘/Ctrl+滚轮缩放。+ / − 缩放。Shift+1 适应全部，Shift+2 适应选中，Shift+0 回到 100% |
| 保存与备份 | IndexedDB 防抖自动保存。桌面版 ⌘S 原子覆盖打开时的 .reaui（无来源文件时选路径），⇧⌘S 另存为，浏览器版 ⌘S 下载 .reaui。保存失败提供导出入口 |
| 页面代码 / 快捷键 | 主菜单导出当前页面 `.tsx`，或打开快捷键一览 |
| 工作区布局 | 拖动左右栏边缘调宽（200–400px，刷新保留）。页面区域可折叠、调高。小于 900px 时通过顶栏打开互斥抽屉，点击遮罩关闭 |
| Agent 会话 | 右栏最前的「Agent」标签内切换、新建、删除会话。选中图层时右栏自动切回「设计」。会话随 `.reaui` 保存，生成期间不可切换 |
| 引用画布元素 | 点击选区右上角的 Agent 按钮，将所选图层及其子树加入对话。详见[引用流程](local-agent.md#引用画布元素) |
