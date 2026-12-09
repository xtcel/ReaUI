# 本地 AI UI 生成

首版支持 Codex CLI，复用本机 Codex 登录、提供方和模型配置。生成结果是 REA UI 静态设计图层，可继续选择、修改、撤销和导出 `.reaui`。关联代码只作为生成参考。

## 启动与配置

1. 安装 Codex CLI，在终端运行 `codex login`，确认 `codex --version` 可执行。
2. 使用桌面版，或在本项目运行 `pnpm dev`。本地 Web 开发模式需要 Rust/Cargo；Vite 自动启动共享 Rust 桥接，无需另启服务。
3. 点击首页侧栏「设置」，在「模型与提供商 → 本地 CLI → Codex CLI」中点击「检测连接」。系统自动查找 PATH、Homebrew 和常见安装目录，也可填写可执行文件绝对路径。
4. 模型留空使用 Codex 默认配置；如需指定，在设置的同一处填写账号可用的模型名。首页输入框右侧的提供商按钮可直接打开设置。同一页面还可切换到 API 提供商，见 [设置说明](settings.md)。

桌面版通过 Tauri 直接调用 Rust 运行库，不依赖独立 Node 服务。静态托管版无法运行本地进程，会提示使用桌面版或本地开发模式。开发桥接仅接受回环地址的同源 JSON POST 请求。

## 生成 UI

- 在首页选择设计系统，并按需点击「关联项目」，输入真实绝对路径或在桌面版浏览文件夹。
- 读取项目后可检查参考文件列表，再确认关联。参考涵盖设计规范、主题、样式和组件；跳过隐藏目录、依赖、构建目录和符号链接，限制扫描与上下文大小。
- 加号菜单中的「附加文件」支持 `.reaui`、Markdown、文本、CSS、JSON、TSX 等参考；「引用其他项目」可选择本地设计库中的项目作为参考。附件和引用项目合计最多 6 项，单个 `.reaui` 最大 12MB，文本最大 100KB；`.reaui` 会先通过现有 ZIP 与页面校验。
- 输入需求并提交，先保存一个新项目并立即打开编辑器，再启动生成。右侧「Agent」显示会话、公开操作摘要和校验进度，画布持续接收有效页面；不展示模型内部思维链。
- Agent 在临时目录中读取、编辑清单和静态 TSX 页面，每保存一份完整有效设计即可同步，无需等待任务全部结束。图层和资源标签可以随时切换，任务会继续运行。
- 在编辑器内继续发送需求，会携带当前设计文件和近期会话，修改同一个项目。会话保存在文档内（`agent/sessions.json`），随 `.reaui` 导出、导入和转交；一个文档可新建、切换、删除多条会话，每条保留最近 40 轮，中断的轮次不会自动重复执行。首次需求和参考名称保留在记录中，重试时可重新附加参考文件。
- 无效中间文件不进入画布；最终校验失败会自动修复一次。失败或停止时保留项目和最后有效设计，可修改需求后重试。任务不设总时长上限，只在用户停止、进程退出或校验失败时结束；连续一分钟没有新进度时显示「仍在生成 · 已用时 N 分钟」。
- 同一轮 AI 的多次画布更新合并为一次撤销。生成期间手动编辑、撤销或切换文档会停止旧任务更新，重新发送需求即可从当前设计继续。

## 会话管理

- 右栏「Agent」标签的标题行显示当前会话名，点击可切换、新建或删除会话；生成期间禁用这些操作。选中图层时右栏自动切到「设计」，点回「Agent」即可继续对话。
- 会话随文档保存：导出 `.reaui`、复制文档或转交他人后，打开即可看到原会话。删除的会话只从当前文档移除，设计内容不受影响。
- 会话写入通过 `DocumentSession.withMetadata`，递增 revision 但不进入撤销历史，撤销设计不会回滚对话；文档最多保留 20 条会话，超出按更新时间丢弃最旧的一条。
- 旧版本存在 IndexedDB `meta` 的 `agent-conversation:<docId>` 会在打开文档时迁移为一条会话并写回文件，随后删除旧键。

## 引用画布元素

- 在画布上选中图层后，选区右上角会出现 Agent 按钮；单击即把选中的图层（多选时按顶层节点合并）加入引用，再点一次取消。引用成功后右栏自动切到 Agent。
- 引用显示在对话输入框内部的顶部，与附件、引用项目同处一行胶囊区；有引用时输入区自动下移，胶囊可移除，最多同时引用 8 个。
- 引用包含整个子树：发送时转换为 designId、父级路径、子级清单、className、文本与源码片段注入提示词，节点本身及其全部子级共同构成本轮唯一可改范围。
- 生成完成后用节点指纹对比前后快照：命中引用范围的改动列为「本轮修改」，点击可在画布定位并高亮；范围外改动只提示不拦截，可用 ⌘/Ctrl+Z 撤销本轮。
- 引用在发送后清空，历史轮次保留引用名称；已不存在的 designId 会被跳过，并在执行过程里说明。

## 设计系统

在「设计系统」中新建，或打开内置系统：

- **AI 生成或调整**：描述品牌风格，或关联本地代码提取已有规范；结果先作为草稿供检查。
- **基础样式**：配置主色、背景、表面、正文、次要文字、边框、字体、正文字号、间距基数与圆角。
- **组件规范**：配置按钮、输入框、卡片和自定义组件的视觉与使用规则。
- **使用指南**：记录布局、状态和设计规则，随令牌一起传给 Agent。
- **实时预览**：查看配色、排版、按钮、输入、复选框和卡片。内置组件示例可交互；额外组件以规范文字展示，不运行项目组件代码。
- **启用与默认使用**：启用后可在首页选择；点击「设为新建默认」会保存、启用并选为新建默认。选择刷新后仍保留。内置系统修改后保存为自定义副本。
- **发布版本**：把当前令牌与组件规范写成一个不可变版本（`revision` 递增、内容相同拒绝）。内置系统只读，发布时会先复制为自定义系统；版本列表显示 `vN`、hash 前缀与日期，并标出当前记录对应的版本。

独立系统库草稿保存在 IndexedDB `design-system-drafts`；旧 `rea-home:systems` 会一次性迁移并保留原数据。全局选择仅作为新建默认，不改变已有项目。发布版本仍存于 `design-system-versions`。

编辑器的「设计系统」对话框可以采用库草稿或已发布版本、预览变更和取消固定，也提供项目内编辑入口。采用系统不发布库版本；项目首次保存就携带 v4 清单和完整 `design/system.json`。项目内人工或 AI 编辑使用可撤销事务，首次修改建立独立项目身份并记录 origin；另存到库创建独立草稿。页面仍引用令牌时不能取消固定。

页面生成把项目快照（`format` / `schemaVersion` / `revision` / `hash` / `tokens` / `components` / `guidelines`）按稳定 JSON 下发，并附带规则——颜色 / 间距 / 圆角 / 阴影引用已声明 `var(--rea-ds-*)`，位置与尺寸继续用 px，组件规范按 `key` 引用。采用未发布库草稿后，项目内同样拥有合法快照；这不代表来源库已经发布。每轮在 `agent/sessions.json` 的 turn 中记录实际消费的 `system: { id, revision, hash, draft }`，无系统时不伪造引用。

页面生成只使用当前项目的 `DocumentSession.system`，无系统时传 null 并沿用现有页面和用户要求，不回退全局默认。AI 可写文件不含系统快照，但宿主在校验前补回快照，拒绝未知令牌、替换系统或修改项目身份。API 模式读取完整宿主文档后提取页面，不会独立解析缺少快照的令牌页面。项目系统编辑会话保存在 `agent/system-sessions.json`，随文件往返。

流程参考 [Claude Design 设计系统官方说明](https://support.claude.com/en/articles/14604397-set-up-your-design-system-in-claude-design) 中的代码提取、基础样式/组件/布局审核、配置预览与启用。设计系统生成使用 `exec --json --sandbox read-only --output-schema`；设计文件编辑使用临时设计目录下的 `workspace-write` 模式，最终结构化回复仅包含修改摘要。

`--output-schema` 会原样作为模型 API 的 `response_format`，按严格结构化输出校验，因此 schema 必须封闭：每个对象声明 `properties` 且 `additionalProperties: false`，`required` 覆盖全部属性，不能有可选属性，也不能用 `additionalProperties` 表达开放映射。开放的角色集合（`tokens.color`、`typography.roles`）因此以 `[{ role, ... }]` 数组下发，由 `parseGeneratedSystem()` 折回编辑器使用的记录；对象形态仍被接受，API 提供商通道不受影响。

失败提示以子进程返回的原因为准：Codex 把真实原因写在 stdout 的 `error` / `turn.failed` 事件里，stderr 通常只有启动横幅和 `codex_models_manager` 的模型刷新警告。本地 Agent 在进程退出后先排空两条管道再判定结果，过滤上述噪音，并把已知原因（schema 不兼容、模型不被账号支持、登录失效、限流、超时）映射成可操作的中文提示。

## 文件交互与边界

`.reaui` 继续由现有 storage 层解包/封包。Agent 只接收 `rea.json`、`pages/*.page.tsx` 与可选 `components/main.components.tsx`，规则通过提示词与工作区 `AGENTS.md` 注入；图片字节仍由宿主保存，`agent/sessions.json` 属于文档元数据，不进入工作区。工作区最多 12 页，单文件 500KB，快照合计 2MB；目录和文件不接受符号链接或越界路径。前端用 `DocumentSession` 验证 AST 后原子提交，保留项目身份、资源与历史。关联项目代码只作为已读取的上下文，不设为 Agent 的可写工作目录。

进度按文件保存同步，前端约每 800ms 查询；不把未闭合的逐 token TSX 放入画布。生成通过静态校验并首次渲染到画布后，编辑器自动运行真实 DOM 布局自检（检测文本溢出、越界、兄弟重叠、低对比度与 0 尺寸塌缩）；若命中 `error` 级问题，自动触发最多 1 轮修复并合并入同一条撤销记录（可随时点击停止）。外部 Agent 可通过 `@xtcel/reaui-mcp` 自动发现 `~/.reaui/bridge.json` 与运行中的编辑器建立 Live Canvas 联动（支持节点查询、局部修补与画布截图）。

## 验证与复测

```bash
pnpm test
cargo test --workspace
pnpm build

# 调用真实本机 Codex；读取本项目代码与 ReaUI_App.reaui
REA_CODEX_SMOKE=1 pnpm exec vitest run packages/editor/src/agent/codex.smoke.test.ts --reporter=verbose

# 调用真实 Codex 直接编辑临时文件，检查运行中更新、静态校验与单轮撤销
REA_WORKSPACE_SMOKE=1 pnpm exec vitest run packages/editor/src/agent/workspace.smoke.test.ts --reporter=verbose
```

真实测试依次提取设计系统、生成单页工作台，静态校验后输出到 `examples/ai-generated/`：`design-system.json`、`result.json`、`Codex_Workspace.reaui`。常规测试跳过这一项，以免每次测试都调用模型。

共享运行库位于 `crates/local-agent/`，Tauri 调用 `local_agent_request`，开发环境通过 `apps/web/localAgentPlugin.ts` 使用 stdio JSON 协议。前端的生成格式、参考解析与校验位于 `packages/editor/src/agent/`。

本次测试产物、截图和验证边界见 [验证记录](local-agent-verification.md)。

编辑器文件会话的提案和验收见 [OpenSpec 变更](../openspec/changes/add-editor-agent-workspace/proposal.md) 与 [工作区验证记录](editor-agent-workspace-verification.md)。
