import{c as r,j as e}from"./createLucideIcon.F_xGG3yo.js";import{r as l}from"./index.DLkBFFtG.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=[["path",{d:"M4 22h14a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v4",key:"1pf5j1"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"m5 12-3 3 3 3",key:"oke12k"}],["path",{d:"m9 18 3-3-3-3",key:"112psh"}]],h=r("file-code-2",u);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=[["circle",{cx:"15",cy:"19",r:"2",key:"u2pros"}],["path",{d:"M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1",key:"1jj40k"}],["path",{d:"M15 11v-1",key:"cntcp"}],["path",{d:"M15 17v-2",key:"1279jj"}]],v=r("folder-archive",b);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",key:"zw3jo"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",key:"1wduqc"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",key:"kqbvx6"}]],y=r("layers",g);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const j=[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]],k=r("palette",j),o=[{id:"page",path:"pages/home.page.tsx",roleEn:"Authoritative static TSX source. Every canvas edit patches this file directly.",roleZh:"唯一可编辑页面源码。画布中的每次调整都会直接回写此静态 TSX 文件。",content:`import { Page, Frame, Text } from '@rea/design';
import { ActionButton } from '../components/ActionButton';

export default (
  <Page id="main" designId="page-main" name="Home" className="bg-[#f8fafc]">
    <Frame designId="ui-hero" name="Hero" className="absolute left-[40px] top-[40px] w-[640px] h-[360px] rounded-[12px] bg-[#ffffff]">
      <Text designId="ui-title" className="text-[28px] font-bold text-[#0f172a]">{"Design in TSX"}</Text>
      <ActionButton designId="ui-btn" variant="primary" label="Launch" />
    </Frame>
  </Page>
);`},{id:"manifest",path:"rea.json",roleEn:"Document manifest indexing pages, active design system, and format version.",roleZh:"文档清单文件，记录页面索引、关联设计系统与容器格式版本。",content:`{
  "formatVersion": 4,
  "id": "doc_reaui_app",
  "name": "ReaUI_App",
  "pages": [
    { "id": "main", "name": "Home", "path": "pages/home.page.tsx" }
  ],
  "designSystem": "design/system.json"
}`},{id:"component",path:"components/ActionButton.tsx",roleEn:"Reusable component definitions with typed props and visual variants.",roleZh:"可复用的组件定义，支持参数化文案与多状态视觉变体。",content:`import { Frame, Text } from '@rea/design';

export const variants = {
  primary: 'bg-[#356af0] text-[#ffffff]',
  subtle: 'bg-[#eaf0ff] text-[#356af0]',
} as const;`},{id:"system",path:"design/system.json",roleEn:"Read-only design system snapshot injected as --rea-ds-* inside Shadow DOM.",roleZh:"设计系统只读快照，渲染时以 --rea-ds-* 注入文档 Shadow DOM，不污染编辑器外壳。",content:`{
  "id": "studio-default",
  "tokens": {
    "--rea-ds-bg": "#ffffff",
    "--rea-ds-accent": "#356af0",
    "--rea-ds-radius": "10px",
    "--rea-ds-ink": "#11151c"
  }
}`}],d=[{id:"studio",labelEn:"Studio Blue",labelZh:"工作台蓝",bg:"#f8fafc",surface:"#ffffff",border:"#dbe2ee",ink:"#0f172a",muted:"#475569",accent:"#356af0",onAccent:"#ffffff",radius:"10px"},{id:"editorial",labelEn:"Warm Paper",labelZh:"暖调纸感",bg:"#faf6ef",surface:"#fffdf9",border:"#e6dccb",ink:"#221c15",muted:"#6b5f50",accent:"#b43b12",onAccent:"#fffaf5",radius:"4px"},{id:"midnight",labelEn:"Nocturne Spec",labelZh:"夜间极客",bg:"#0f131a",surface:"#171d27",border:"#2d3748",ink:"#f1f5f9",muted:"#94a3b8",accent:"#7fa4ff",onAccent:"#0f131a",radius:"14px"}];function S({locale:f}){const t=f==="zh",[i,x]=l.useState("page"),[c,m]=l.useState("studio"),n=o.find(a=>a.id===i)??o[0],s=d.find(a=>a.id===c)??d[0];return e.jsxs("div",{className:"grid gap-6 lg:grid-cols-[1.15fr_0.85fr]",children:[e.jsxs("div",{className:"min-w-0 overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]",children:[e.jsxs("div",{className:"flex items-center justify-between border-b border-[var(--site-border)] bg-[var(--site-chrome)] px-4 py-2.5",children:[e.jsxs("div",{className:"flex items-center gap-2 text-xs font-medium text-[var(--site-ink)]",children:[e.jsx(v,{className:"h-4 w-4 text-[var(--site-accent)]"}),e.jsx("span",{className:"font-mono",children:"ReaUI_App.reaui"}),e.jsx("span",{className:"rounded border border-[var(--site-border)] bg-[var(--site-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--site-muted)]",children:"ZIP Archive"})]}),e.jsx("span",{className:"font-mono text-[11px] text-[var(--site-muted)]",children:t?"静态 AST 解析":"Static AST only"})]}),e.jsxs("div",{className:"grid sm:grid-cols-[200px_1fr]",children:[e.jsx("div",{className:"border-b border-[var(--site-border)] bg-[var(--site-chrome)]/55 p-2 sm:border-b-0 sm:border-r",children:o.map(a=>{const p=a.id===i;return e.jsxs("button",{type:"button",onClick:()=>x(a.id),className:`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left font-mono text-[11.5px] transition-colors ${p?"bg-[var(--site-selected)] font-medium text-[var(--site-accent)]":"text-[var(--site-ink-secondary)] hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]"}`,children:[e.jsx(h,{className:"h-3.5 w-3.5 shrink-0"}),e.jsx("span",{className:"truncate",children:a.path})]},a.id)})}),e.jsxs("div",{className:"flex min-w-0 flex-col",children:[e.jsx("div",{className:"border-b border-[var(--site-hairline)] bg-[var(--site-surface)] px-4 py-2.5 text-xs text-[var(--site-ink-secondary)]",children:t?n.roleZh:n.roleEn}),e.jsx("pre",{className:"flex-1 overflow-x-auto bg-[var(--site-code-bg)] p-4 font-mono text-[11.5px] leading-[1.65] text-[#dbe5f6]",children:e.jsx("code",{children:n.content})})]})]})]}),e.jsxs("div",{className:"flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)]",children:[e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2 border-b border-[var(--site-border)] bg-[var(--site-chrome)] px-4 py-2.5",children:[e.jsxs("div",{className:"flex items-center gap-2 text-xs font-medium text-[var(--site-ink)]",children:[e.jsx(k,{className:"h-4 w-4 text-[var(--site-accent)]"}),e.jsx("span",{children:t?"Shadow DOM 令牌隔离样本":"Isolated --rea-ds-* Sample"})]}),e.jsx("div",{className:"flex items-center gap-1",children:d.map(a=>e.jsx("button",{type:"button",onClick:()=>m(a.id),className:`rounded px-2 py-1 text-[11px] font-medium transition-colors ${c===a.id?"bg-[var(--site-selected)] text-[var(--site-accent)]":"text-[var(--site-muted)] hover:text-[var(--site-ink)]"}`,children:t?a.labelZh:a.labelEn},a.id))})]}),e.jsxs("div",{className:"flex flex-1 flex-col justify-between p-5 transition-colors duration-200",style:{"--rea-ds-bg":s.bg,"--rea-ds-surface":s.surface,"--rea-ds-border":s.border,"--rea-ds-ink":s.ink,"--rea-ds-muted":s.muted,"--rea-ds-accent":s.accent,"--rea-ds-on-accent":s.onAccent,"--rea-ds-radius":s.radius,backgroundColor:"var(--rea-ds-bg)"},children:[e.jsxs("div",{className:"border p-4 transition-all duration-200",style:{backgroundColor:"var(--rea-ds-surface)",borderColor:"var(--rea-ds-border)",borderRadius:"var(--rea-ds-radius)",color:"var(--rea-ds-ink)"},children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx(y,{className:"h-4 w-4",style:{color:"var(--rea-ds-accent)"}}),e.jsx("span",{className:"font-display text-sm font-semibold",children:t?"文档独立设计令牌":"Document Design Tokens"})]}),e.jsx("span",{className:"px-2 py-0.5 font-mono text-[10px]",style:{border:"1px solid var(--rea-ds-border)",borderRadius:"var(--rea-ds-radius)",color:"var(--rea-ds-muted)"},children:"Shadow DOM"})]}),e.jsx("p",{className:"mt-2.5 text-xs leading-relaxed",style:{color:"var(--rea-ds-muted)"},children:t?"切换上方设计系统时，只有画布内的卡片颜色与圆角变化；周围网站与编辑器外壳的 --rea-* 令牌始终不受影响。":"Switching tokens updates only the document surface inside Shadow DOM. The surrounding editor chrome keeps its own --rea-* palette."}),e.jsxs("div",{className:"mt-4 flex items-center justify-between gap-3",children:[e.jsxs("div",{className:"font-mono text-[10.5px]",style:{color:"var(--rea-ds-muted)"},children:["--rea-ds-accent: ",e.jsx("strong",{style:{color:"var(--rea-ds-ink)"},children:s.accent})]}),e.jsx("span",{className:"inline-flex h-8 items-center px-3 text-xs font-medium",style:{backgroundColor:"var(--rea-ds-accent)",color:"var(--rea-ds-on-accent)",borderRadius:"var(--rea-ds-radius)"},children:t?"实时按钮样本":"Live Specimen"})]})]}),e.jsxs("div",{className:"mt-4 flex items-center justify-between text-[11px]",style:{color:"var(--rea-ds-muted)"},children:[e.jsx("span",{children:t?"支持对话式生成与内联调节":"Generated & tuned conversationally"}),e.jsxs("span",{className:"font-mono",children:["radius: ",s.radius]})]})]})]})]})}export{S as ReauiContainerInspector};
