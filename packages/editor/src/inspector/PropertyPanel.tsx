import { useState } from 'react';
import type { ReactNode } from 'react';
import { AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal, AlignStartVertical, AlignCenterVertical, AlignEndVertical, AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter, ChevronDown, ChevronRight, Plus, Minus, Link, Unlink, RotateCw } from 'lucide-react';
import type { IndexedNode, InspectedPage, VectorProps } from '@rea/design';
import { BUILTIN_FONTS, FONT_PAIRINGS, fontAssetFromFamily, fontAssetFromPath, formatFontStackClass, textContent, isVectorKind } from '@rea/design';
import type { PropertyGroupKey, PropertyInput, ShadowValue, SizeMode, StrokeValue, TextSizing } from '@rea/tailwind';
import { BLEND_MODES, formatShadows, parseShadows, propertyNumber, readProperty, readStroke, sizeModePatch, strokePatch, readTextSizing, textSizingPatch } from '@rea/tailwind';
import type { StylePatch, Transaction } from '@rea/document';
import { ColorField, IconButton, NumberField, Segmented, Select } from '../ui';
import type { ColorValue } from '../ui';
import { alignmentReason, alignmentTransaction, bounds, fieldDescriptor, fieldTransaction, layoutTransaction, mergeField, nodeClass, nodeRect, placementRect, numericTransaction, textFieldPresentation, otherStyles, sectionVisibility, stylesTransaction } from './model';
import type { Alignment, Measurements } from './model';
import { FillEditor } from './FillEditor';
import type { EditableFill } from './fill';
const blendLabels = ['正常', '正片叠底', '滤色', '叠加', '变暗', '变亮', '颜色减淡', '颜色加深', '强光', '柔光', '差值', '排除', '色相', '饱和度', '颜色', '明度', '线性减淡'];
const fontSuggestions = [
  ...FONT_PAIRINGS.filter(p => p.value !== 'system-ui').map(p => p.value),
  ...BUILTIN_FONTS.map(f => f.family),
  'system-ui',
  'serif',
  'monospace',
];
const collapsed=new Set<string>(['其他样式']);
function PropertySection({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}) {const [closed,setClosed]=useState(collapsed.has(title));return <section className="rea-property-section"><header><button type="button" aria-expanded={!closed} onClick={()=>{if(closed)collapsed.delete(title);else collapsed.add(title);setClosed(!closed);}}>{closed?<ChevronRight size={12}/>:<ChevronDown size={12}/>}<h3>{title}</h3></button>{action}</header>{!closed&&<div className="rea-property-body">{children}</div>}</section>;}
const options=(pairs:readonly (readonly [string,string])[])=>pairs.map(([value,label])=>({value,label}));
const axes=options([['fixed','固定'],['hug','包裹'],['fill','填充']]);
const presets=[
  ['手机','iPhone 15',393,852],['手机','iPhone 15 Pro Max',430,932],['手机','Android Compact',360,800],
  ['平板','iPad Mini',744,1133],['平板','iPad Pro 11',834,1194],['平板','iPad Pro 12.9',1024,1366],
  ['桌面','MacBook Air 13',1280,832],['桌面','Desktop 1440×900',1440,900],['桌面','Desktop 1920×1080',1920,1080],
  ['纸张','A4',794,1123],['纸张','A5',559,794],['纸张','Letter',816,1056],
] as const;
const num=(n:IndexedNode,key:PropertyGroupKey,fallback=0)=>propertyNumber(readProperty(nodeClass(n),key))??fallback;
const textNodes=(n:IndexedNode)=>n.kind==='Text';
const defaultStroke:StrokeValue={width:1,color:{hex:'#000000'},position:'inside',style:'solid'};
const defaultShadow=(inset:boolean):ShadowValue=>({inset,x:0,y:4,blur:12,spread:0,color:'rgba(0,0,0,0.25)'});
function same<T>(values:readonly T[]):T|'mixed'|undefined{return !values.length?undefined:values.every(v=>JSON.stringify(v)===JSON.stringify(values[0]))?values[0]:'mixed';}
export function PropertyPanel({nodes,page,measurements,onTransaction,onPreview,onCreateBoard,onEditVector,onReplaceImage,onImportFillImage,onImportFont,assetUrls}:{nodes:readonly IndexedNode[];page:InspectedPage;measurements:Measurements;onTransaction:(transaction:Transaction)=>unknown;onPreview:(transaction:Transaction|null)=>void;onCreateBoard:()=>void;onEditVector?:(id:string)=>void;onReplaceImage?:(id:string)=>void;onImportFillImage?:(nodes:readonly IndexedNode[])=>void;onImportFont?:(nodes:readonly IndexedNode[])=>void;assetUrls?:Readonly<Record<string,string>>}) {
  const [ratio,setRatio]=useState(false),[corners,setCorners]=useState(false),[paddingSides,setPaddingSides]=useState(false);
  const [savedFills]=useState(()=>new Map<string,EditableFill>()),[savedEffects]=useState(()=>new Map<string,PropertyInput>());
  const visibility=sectionVisibility(nodes,page),editable=nodes.filter(n=>!n.locked),disabled=!editable.length;
  const target=nodes[0],idKey=nodes.map(n=>n.id).sort().join(',');
  function commit(tx:Transaction,coalesce=true){if(tx.ops.length)onTransaction(coalesce?tx:{...tx,coalesceKey:undefined});}
  function patch(group:string,fn:Parameters<typeof stylesTransaction>[2],subset:readonly IndexedNode[]=nodes,preview=false){const tx=stylesTransaction(subset,group,fn);if(preview)onPreview(tx);else commit(tx);}
  function write(group:PropertyGroupKey,value:PropertyInput,appliesTo:(n:IndexedNode)=>boolean=()=>true){commit(fieldTransaction(nodes,fieldDescriptor(group,appliesTo),value));}
  function merged(group:PropertyGroupKey,subset:readonly IndexedNode[]=nodes){return mergeField(subset,fieldDescriptor(group));}
  function number(group:PropertyGroupKey,label:string,{min,max,fallback=0,subset=nodes,scale=1,enabled=true}:{min?:number;max?:number;fallback?:number;subset?:readonly IndexedNode[];scale?:number;enabled?:boolean}={}) {
    const values=subset.map(n=>{const v=readProperty(nodeClass(n),group);return v==='conflict'?'conflict':(propertyNumber(v)??fallback)*scale;});
    const value=values.includes('conflict')?'conflict':same(values);
    function change(n:IndexedNode,v:number){const val=v/scale;const p:Partial<Record<PropertyGroupKey,PropertyInput>>={[group]:val};if(ratio&&(group==='width'||group==='height')){const r=nodeRect(n,page,measurements);p[group==='width'?'height':'width']=val*(group==='width'?r.height/r.width:r.width/r.height);}return p;}
    function transaction(value:number|((n:IndexedNode)=>number)){return stylesTransaction(subset,group,n=>change(n,typeof value==='function'?value(n):value));}
    const clamp=(n:number)=>Math.max(min??-Infinity,Math.min(max??Infinity,n));
    return <NumberField key={`${idKey}:${group}`} label={label} value={value as number|'mixed'|'conflict'|undefined} min={min} max={max} disabled={!enabled||!subset.some(n=>!n.locked)} hint={!enabled?'位置由容器布局决定':value==='conflict'?'存在多个基础类，输入数值以解决冲突':undefined} onCommit={n=>commit(transaction(n))} onStep={delta=>commit(transaction(n=>clamp((num(n,group,fallback)*scale)+delta)))} onPreviewStep={delta=>onPreview(delta===null?null:transaction(n=>clamp((num(n,group,fallback)*scale)+delta)))} />;
  }
  function compositeNumber(label:string,group:string,read:(n:IndexedNode)=>number,write:(n:IndexedNode,value:number)=>StylePatch,subset:readonly IndexedNode[],min=-Infinity) {
    const value=same(subset.map(read));
    const tx=(action:{value:number}|{delta:number})=>numericTransaction(subset,group,read,write,action,min);
    return <NumberField label={label} value={value} min={min} disabled={!subset.some(n=>!n.locked)} onCommit={value=>commit(tx({value}))} onStep={delta=>commit(tx({delta}))} onPreviewStep={delta=>onPreview(delta===null?null:tx({delta}))}/>;
  }
  function textField(group:'font-family'|'leading',label:string,fallback:string) {
    const value=merged(group,texts),font = group==='font-family' && typeof value==='string' ? fontAssetFromFamily(value) : undefined;
    const presentation=textFieldPresentation(font?.label??value,fallback);
    return <input className="rea-input" aria-label={label} list={group==='font-family'?'rea-fonts':undefined} key={`${idKey}:${group}:${String(value)}`} defaultValue={presentation.value} placeholder={presentation.placeholder} disabled={!texts.some(n=>!n.locked)} onKeyDown={e=>{e.stopPropagation();if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){e.currentTarget.value=presentation.value;e.currentTarget.blur();}}} onBlur={e=>{
      const next=e.target.value.trim();if(!next||next===presentation.value){e.target.value=presentation.value;return;}
      const imported = group==='font-family' ? fonts.find(item=>item.label===next) : undefined;
      if(imported)write(group,imported.family,textNodes);
      else if(group==='font-family'&&formatFontStackClass(next))write(group,next,textNodes);
      else if(group==='leading'&&/^\d+(\.\d+)?px$/.test(next)&&parseFloat(next)>0)write(group,next,textNodes);
      else if(group==='leading'&&Number.isFinite(Number(next))&&Number(next)>0)write(group,Number(next),textNodes);
      else e.target.value=presentation.value;
    }}/>;
  }
  function select(group:PropertyGroupKey,label:string,pairs:readonly (readonly [string,string])[],fallback?:string,subset:readonly IndexedNode[]=nodes){const value=merged(group,subset);return <Select label={label} value={typeof value==='string'&&value!=='mixed'&&value!=='conflict'?value:value===undefined?fallback:undefined} options={options(pairs)} disabled={!subset.some(n=>!n.locked)} onChange={v=>commit(fieldTransaction(subset,fieldDescriptor(group),v))}/>;}
  function segmented(group:PropertyGroupKey,label:string,pairs:readonly (readonly [string,string])[],fallback?:string,subset:readonly IndexedNode[]=nodes){const value=merged(group,subset);return <Segmented label={label} value={typeof value==='string'&&value!=='mixed'&&value!=='conflict'?value:value===undefined?fallback:undefined} options={options(pairs)} disabled={!subset.some(n=>!n.locked)} onChange={v=>commit(fieldTransaction(subset,fieldDescriptor(group),v))}/>;}
  if(!nodes.length){
    const root = page.nodes.get(page.source.props.designId)!;
    const value = readProperty(nodeClass(root), 'bg');
    const background = value && typeof value==='object' && 'hex' in value ? value : { hex: '#FFFFFF' };
    const change = (color:ColorValue,preview=false) => patch('页面背景',()=>({bg:color}),[root],preview);
    return <div className="rea-property-panel"><PropertySection title="页面背景"><ColorField label="页面背景" value={background} disabled={root.locked} onCommit={v=>change(v)} onPreview={v=>v?change(v,true):onPreview(null)}/><p className="rea-field-help">页面是无限画布，可以放置画框或直接绘制图层。</p><button className="rea-button w-full" type="button" onClick={onCreateBoard}><Plus size={14}/>新增画框</button></PropertySection></div>;
  }
  const fills = [...new Map(nodes.map(node=>{
    let visual = node;
    while(visual.kind==='Instance' && visual.children.length) {
      const child=page.nodes.get(visual.children[0]);
      if(!child)break;
      visual=child;
    }
    return [visual.id,visual] as const;
  })).values()];
  const fonts = Object.keys(assetUrls??{}).flatMap(path=>fontAssetFromPath(path)??[]).sort((a,b)=>a.label.localeCompare(b.label));
  const box=bounds(nodes.map(n=>placementRect(n,page,measurements))),hasFlow=nodes.some(n=>n.position!=='absolute');
  function position(group:'left'|'top',label:string){const axis=group==='left'?'x':'y';const value=nodes.length>1?box[axis]:num(target,group);
    function tx(v:number){const delta=v-value;return stylesTransaction(nodes,group,n=>({[group]:num(n,group)+delta}));}
    return <NumberField label={label} value={value} disabled={disabled||hasFlow} hint={hasFlow?'位置由容器布局决定':undefined} onCommit={v=>commit(tx(v))} onStep={delta=>commit(tx(value+delta))} onPreviewStep={delta=>onPreview(delta===null?null:tx(value+delta))}/>;
  }
  const frames=nodes.filter(n=>n.kind==='Frame'),topFrames=frames.filter(n=>n.parentId===page.source.props.designId),texts=nodes.filter(textNodes),shapes=nodes.filter(n=>!['Text','Page'].includes(n.kind));
  const enabledLayout=frames.length>0&&frames.every(n=>readProperty(nodeClass(n),'display')==='flex');
  const direction=frames.length?readProperty(nodeClass(frames[0]),'flex-direction')??'row':'row';
  const layoutBlocked=frames.some(n=>n.children.some(id=>page.nodes.get(id)?.locked));
  const strokes=shapes.map(n=>readStroke(nodeClass(n),isVectorKind(n.kind))),hasStroke=strokes.some(Boolean);
  function updateStroke(update:Partial<StrokeValue>,preview=false){patch('stroke',n=>strokePatch({...readStroke(nodeClass(n),isVectorKind(n.kind))??defaultStroke,...update},isVectorKind(n.kind)),shapes,preview);}
  const strokeValue=strokes.find(Boolean)??defaultStroke;
  const strokeColorMixed=same(strokes.map(s=>s?.color))==='mixed';
  const strokePosition=same(strokes.map(s=>s?.position??defaultStroke.position)),strokeStyle=same(strokes.map(s=>s?.style??defaultStroke.style));
  const shadowList=(n:IndexedNode)=>{const value=readProperty(nodeClass(n),'shadow');return typeof value==='string'&&value!=='conflict'?parseShadows(value):[];};
  function shadowSection(inset:boolean){const title=inset?'内阴影':'投影';const current=shapes.map(n=>shadowList(n)?.find(s=>s.inset===inset)),exists=current.some(Boolean),first=current.find(Boolean)??defaultShadow(inset);
    function change(update:Partial<ShadowValue>,preview=false){patch(title,n=>{const list=shadowList(n);if(!list)return{};const next={...list.find(s=>s.inset===inset)??defaultShadow(inset),...update};return{shadow:formatShadows([...list.filter(s=>s.inset!==inset),next])};},shapes,preview);}
    const saved=shapes.some(n=>savedEffects.has(`${n.id}:${title}`));
    return <div className="rea-effect" key={title}><div className="flex items-center gap-2"><span className="flex-1 text-xs">{title}</span><label className="rea-toggle"><input type="checkbox" aria-label={`显示${title}`} disabled={disabled||(!exists&&!saved)} checked={exists} onChange={e=>{const enabled=e.target.checked;patch(title,n=>{const list=shadowList(n);if(!list)return{};const key=`${n.id}:${title}`;if(enabled){const raw=savedEffects.get(key);const restored=typeof raw==='string'?parseShadows(raw)?.[0]:undefined;return{shadow:formatShadows([...list,restored??defaultShadow(inset)])};}const own=list.find(s=>s.inset===inset);if(own)savedEffects.set(key,formatShadows([own]));return{shadow:formatShadows(list.filter(s=>s.inset!==inset))};},shapes);}}/>显示</label><IconButton label={exists?`移除${title}`:`添加${title}`} disabled={disabled} onClick={()=>{if(exists)patch(title,n=>({shadow:formatShadows((shadowList(n)??[]).filter(s=>s.inset!==inset))}),shapes);else change({});}}>{exists?<Minus size={13}/>:<Plus size={13}/>}</IconButton></div>
    {exists&&<><div className="grid grid-cols-2 gap-2">{(['x','y','blur','spread'] as const).map(key=><div key={key}>{compositeNumber(`${title}${{x:' X',y:' Y',blur:'模糊',spread:'扩展'}[key]}`,`${title}:${key}`,n=>shadowList(n)?.find(s=>s.inset===inset)?.[key]??defaultShadow(inset)[key],(n,value)=>{const list=shadowList(n);if(!list)return{};const own=list.find(s=>s.inset===inset)??defaultShadow(inset);return{shadow:formatShadows([...list.filter(s=>s.inset!==inset),{...own,[key]:value}])};},shapes,key==='blur'?0:-Infinity)}</div>)}</div><ColorField label={`${title}颜色`} value={shadowColor(first.color)} mixed={same(current.map(v=>v?.color))==='mixed'} disabled={disabled} onCommit={v=>change({color:rgba(v)})} onPreview={v=>v?change({color:rgba(v)},true):onPreview(null)}/></>}
    </div>;
  }
  const imageFitValue=merged('object-fit',nodes);
  const imageFit=typeof imageFitValue==='string'&&imageFitValue!=='mixed'&&imageFitValue!=='conflict'?imageFitValue:'fill';
  return <div className="rea-property-panel" key={page.id}>
    {nodes.length===1&&isVectorKind(target.kind)&&<PropertySection title="形状与路径">
      {['Polygon','Star'].includes(target.kind)&&<NumberField label={target.kind==='Star'?'角数':'边数'} value={Number((target.element.props as unknown as Record<string,unknown>).count??(target.kind==='Star'?5:3))} min={3} max={100} disabled={disabled} onCommit={count=>commit({label:'修改形状',ops:[{type:'set',pageId:page.id,id:target.id,props:{count:Math.round(count)}}]},false)}/>}
      {target.kind==='Star'&&<NumberField label="内半径 %" value={Number((target.element.props as unknown as Record<string,unknown>).innerRatio??.38)*100} min={1} max={100} disabled={disabled} onCommit={v=>commit({label:'修改星形内半径',ops:[{type:'set',pageId:page.id,id:target.id,props:{innerRatio:v/100}}]},false)}/>}
      {target.kind==='Line'&&(['startArrow','endArrow'] as const).map((key,i)=><label className="rea-toggle" key={key}><input type="checkbox" aria-label={i?'终点箭头':'起点箭头'} checked={Boolean((target.element.props as unknown as Record<string,unknown>)[key])} disabled={disabled} onChange={e=>commit({label:'修改箭头',ops:[{type:'set',pageId:page.id,id:target.id,props:{[key]:e.target.checked}}]},false)}/>{i?'终点箭头':'起点箭头'}</label>)}
      {onEditVector&&<button type="button" className="rea-button w-full" disabled={disabled} onClick={()=>onEditVector(target.id)}>{target.kind==='Vector'?'编辑锚点':'转换为路径并编辑'}</button>}
    </PropertySection>}
    {nodes.length===1&&target.kind==='Image'&&<PropertySection title="图片">
      <Select label="适应方式" value={imageFit} options={options([['fill','拉伸填充'],['contain','等比适应'],['cover','等比裁切'],['none','原始尺寸'],['scale-down','适应或原始']])} disabled={disabled} onChange={value=>write('object-fit',value)}/>
      <button type="button" className="rea-button w-full" disabled={disabled||!onReplaceImage||!!page.origins?.has(target.id)} onClick={()=>onReplaceImage?.(target.id)}>替换图片…</button>
    </PropertySection>}
    <div className="rea-property-summary"><strong>{nodes.length===1?target.name:`${nodes.length} 个图层`}</strong>{nodes.some(n=>n.locked)&&<p className="rea-field-help">已锁定图层会跳过修改。</p>}{nodes.length===1&&<input className="rea-input" aria-label="图层名称" key={`${target.id}:${target.name}`} disabled={target.locked} defaultValue={target.name} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){e.currentTarget.value=target.name;e.currentTarget.blur();}}} onBlur={e=>{const name=e.target.value.trim();if(name&&name!==target.name)commit({label:'重命名图层',ops:[{type:'set',pageId:page.id,id:target.id,props:{name}}]},false);}}/>}</div>
    <PropertySection title="对齐"><div className="rea-align-buttons">{([
      ['left','左对齐',AlignStartVertical],['center-x','水平居中',AlignCenterVertical],['right','右对齐',AlignEndVertical],['top','顶对齐',AlignStartHorizontal],['center-y','垂直居中',AlignCenterHorizontal],['bottom','底对齐',AlignEndHorizontal],['distribute-x','水平等间距',AlignHorizontalDistributeCenter],['distribute-y','垂直等间距',AlignVerticalDistributeCenter],
    ] as const).map(([mode,label,Icon])=><IconButton key={mode} label={label} title={alignmentReason(nodes,page,mode.startsWith('distribute'))??(nodes.some(n=>n.locked)?'锁定节点会被跳过':label)} disabled={!!alignmentReason(nodes,page,mode.startsWith('distribute'))} onClick={()=>commit(alignmentTransaction(nodes,page,mode as Alignment,measurements),false)}><Icon size={15}/></IconButton>)}</div>{hasFlow&&<p className="rea-field-help">位置由容器布局决定。</p>}</PropertySection>
    {visibility.frame&&<PropertySection title="画框"><Select label="预设尺寸" options={presets.map(([group,label,w,h])=>({group,label,value:`${w}x${h}`}))} disabled={!topFrames.some(n=>!n.locked)} onChange={value=>{const [width,height]=value.split('x').map(Number);patch('preset',()=>({width,height}),topFrames);}}/><button className="rea-button w-full" type="button" disabled={disabled} onClick={()=>patch('orientation',n=>{const r=nodeRect(n,page,measurements);return{width:r.height,height:r.width};},topFrames)}><RotateCw size={13}/>横竖屏互换</button><label className="rea-toggle"><input type="checkbox" aria-label="裁切内容" checked={topFrames.every(n=>readProperty(nodeClass(n),'overflow')==='hidden')} disabled={disabled} onChange={e=>patch('overflow',()=>({overflow:e.target.checked?'hidden':null}),topFrames)}/>裁切内容</label></PropertySection>}
    <PropertySection title="位置与尺寸" action={<IconButton label={ratio?'解锁宽高比':'锁定宽高比'} active={ratio} onClick={()=>setRatio(!ratio)}>{ratio?<Link size={13}/>:<Unlink size={13}/>}</IconButton>}><div className="grid grid-cols-2 gap-2">{position('left','X')}{position('top','Y')}{number('width','W',{min:1,fallback:target?nodeRect(target,page,measurements).width:100})}{number('height','H',{min:1,fallback:target?nodeRect(target,page,measurements).height:100})}{number('rotate','旋转',{min:-360,max:360})}</div>
      {nodes.length===1&&target.parentId!==page.source.props.designId&&(['width','height'] as const).map(axis=>{const parent=page.nodes.get(target.parentId!);if(!parent)return null;const main=(readProperty(nodeClass(parent),'flex-direction')??'row')==='row'?axis==='width':axis==='height';const mode=readProperty(nodeClass(target),main?'flex-size':'self')===(main?'1':'stretch')?'fill':(readProperty(nodeClass(target),axis) as {keyword?:string})?.keyword==='fit'?'hug':'fixed';return <Select key={axis} label={axis==='width'?'宽度模式':'高度模式'} value={mode} options={axes.filter(o=>o.value!=='fill'||readProperty(nodeClass(parent),'display')==='flex')} disabled={disabled} onChange={mode=>patch(axis,n=>sizeModePatch(axis,mode as SizeMode,main,nodeRect(n,page,measurements)[axis]))}/>;})}
      {shapes.length>0&&<><div className="flex items-center gap-2">{!corners&&number('rounded','圆角',{min:0,subset:shapes})}<button type="button" className="rea-button ml-auto" aria-expanded={corners} onClick={()=>setCorners(!corners)}>{corners?'统一圆角':'四角圆角'}</button><IconButton label="清除圆角" disabled={disabled} onClick={()=>patch('rounded',()=>({rounded:null}),shapes)}><Minus size={12}/></IconButton></div>{corners&&<div className="grid grid-cols-2 gap-2">{(['rounded-tl','rounded-tr','rounded-br','rounded-bl'] as const).map((group,i)=>number(group,['左上','右上','右下','左下'][i],{min:0,subset:shapes,fallback:num(shapes[0],'rounded')}))}</div>}</>}
    </PropertySection>
    {visibility.layout&&<PropertySection title="自动布局"><label className="rea-toggle" title={layoutBlocked?'子节点已锁定，请先解锁':undefined}><input type="checkbox" aria-label="开启自动布局" checked={enabledLayout} disabled={!frames.some(n=>!n.locked)||layoutBlocked} onChange={e=>commit(layoutTransaction(frames,page,e.target.checked,direction==='col'?'col':'row',measurements),false)}/>开启自动布局</label>{nodes.some(n=>n.kind==='Group')&&<p className="rea-field-help">Group 不支持自动布局，请使用 Frame。</p>}
      {enabledLayout&&<>{segmented('flex-direction','布局方向',[['row','横向'],['col','纵向']],'row',frames)}<label className="rea-toggle"><input type="checkbox" aria-label="换行" checked={frames.every(n=>readProperty(nodeClass(n),'flex-wrap')==='wrap')} disabled={disabled} onChange={e=>patch('wrap',()=>({'flex-wrap':e.target.checked?'wrap':null}),frames)}/>换行</label>{number('gap','间距',{min:0,subset:frames})}<div className="flex gap-2">{!paddingSides&&number('padding','内边距',{min:0,subset:frames})}<button className="rea-button ml-auto" type="button" aria-expanded={paddingSides} onClick={()=>setPaddingSides(!paddingSides)}>{paddingSides?'统一内边距':'四边内边距'}</button></div>{paddingSides&&<div className="grid grid-cols-2 gap-2">{(['padding-top','padding-right','padding-bottom','padding-left'] as const).map((group,i)=>number(group,['上','右','下','左'][i],{min:0,subset:frames,fallback:num(frames[0],'padding')}))}</div>}
      <div className="rea-alignment-grid" role="group" aria-label="布局对齐">{['start','center','end'].flatMap((vertical,y)=>['start','center','end'].map((horizontal,x)=>{const row=direction!=='col',items=row?vertical:horizontal,justify=row?horizontal:vertical,selected=frames.every(n=>(readProperty(nodeClass(n),'items')??'stretch')===items&&(readProperty(nodeClass(n),'justify')??'start')===justify);return <button type="button" key={`${x}${y}`} aria-label={`${['上','中','下'][y]}${['左','中','右'][x]}对齐`} aria-pressed={selected} disabled={disabled} onClick={()=>patch('layout-align',()=>({items,justify}),frames)}><span/></button>;}))}</div></>}
    </PropertySection>}
    <PropertySection title="图层">{number('opacity','透明度 %',{min:0,max:100,scale:100,fallback:1})}{select('mix-blend-mode','混合模式',BLEND_MODES.map((mode,index)=>[mode,blendLabels[index]] as const),'normal')}<label className="rea-toggle"><input type="checkbox" aria-label="显示图层" checked={nodes.every(n=>!n.element.props.hidden)} disabled={disabled} onChange={e=>commit({label:'显示 / 隐藏图层',ops:editable.map(n=>({type:'set',pageId:page.id,id:n.id,props:{hidden:!e.target.checked}}))},false)}/>显示图层</label></PropertySection>
    {nodes.length===1&&target.kind==='Vector'&&!(target.element.props as unknown as VectorProps).path&&<PropertySection title="矢量路径">{(['d','viewBox'] as const).map(property=>{
      const value=(target.element.props as unknown as VectorProps)[property]??'',label=property==='d'?'SVG 路径':'SVG 视图框';
      return <label className="rea-select-label flex-col! items-stretch!" key={`${target.id}:${property}:${value}`}>{label}<textarea className="rea-input min-w-0 resize-y font-mono text-xs" aria-label={label} rows={property==='d'?4:2} defaultValue={value} disabled={target.locked} onKeyDown={event=>{
        if(event.key==='Escape'){event.currentTarget.value=value;event.currentTarget.blur();}
        if((event.metaKey||event.ctrlKey)&&event.key==='Enter')event.currentTarget.blur();
      }} onBlur={event=>{const next=event.currentTarget.value.trim();if(next!==value)commit({label:`修改${label}`,ops:[{type:'set',pageId:page.id,id:target.id,props:{[property]:next}}]},false);}}/></label>;
    })}<p className="rea-field-help">修改路径或视图框后移开焦点提交；Esc 还原。</p></PropertySection>}
    <PropertySection title={fills.every(textNodes)?'文字颜色':'填充'}>
      <FillEditor nodes={fills} assetUrls={assetUrls} savedFills={savedFills}
        onChange={(styles,preview)=>patch('填充',styles,fills,preview)} onCancelPreview={()=>onPreview(null)}
        onPickImage={onImportFillImage ? ()=>onImportFillImage(fills) : undefined}/>
    </PropertySection>
    {visibility.appearance&&<PropertySection title="描边" action={<IconButton label={hasStroke?'移除描边':'添加描边'} disabled={disabled} onClick={()=>patch('stroke',n=>strokePatch(hasStroke?null:defaultStroke,isVectorKind(n.kind)),shapes)}>{hasStroke?<Minus size={13}/>:<Plus size={13}/>}</IconButton>}>{hasStroke?<><ColorField label="描边颜色" value={strokeValue.color} mixed={strokeColorMixed} disabled={disabled} onCommit={v=>updateStroke({color:v})} onPreview={v=>v?updateStroke({color:v},true):onPreview(null)}/>{compositeNumber('描边粗细','stroke:width',n=>readStroke(nodeClass(n),isVectorKind(n.kind))?.width??defaultStroke.width,(n,width)=>strokePatch({...readStroke(nodeClass(n),isVectorKind(n.kind))??defaultStroke,width},isVectorKind(n.kind)),shapes,0)}{shapes.some(n=>!isVectorKind(n.kind))&&<Select label="描边位置" value={strokePosition==='mixed'?undefined:strokePosition} options={options([['inside','内'],['center','居中'],['outside','外']])} disabled={disabled} onChange={position=>updateStroke({position:position as StrokeValue['position']})}/>}<Select label="描边样式" value={strokeStyle==='mixed'?undefined:strokeStyle} options={options([['solid','实线'],['dashed','虚线'],['dotted','点线']])} disabled={disabled||shapes.every(n=>isVectorKind(n.kind))} onChange={style=>updateStroke({style:style as StrokeValue['style']})}/></>:<p className="rea-field-help">添加一个描边</p>}</PropertySection>}
    {visibility.appearance&&<PropertySection title="效果">{shapes.some(n=>shadowList(n)===undefined)&&<p className="rea-field-help">已有阴影无法安全解析，请在检查标签中查看。</p>}{shadowSection(false)}{shadowSection(true)}{(['blur','backdrop-blur'] as const).map(group=>{const title=group==='blur'?'图层模糊':'背景模糊',exists=shapes.some(n=>readProperty(nodeClass(n),group)!==undefined),saved=shapes.some(n=>savedEffects.has(`${n.id}:${group}`));return <div className="rea-effect" key={group}><div className="flex items-center gap-2"><span className="flex-1 text-xs">{title}</span><label className="rea-toggle"><input type="checkbox" aria-label={`显示${title}`} checked={exists} disabled={disabled||(!exists&&!saved)} onChange={e=>{const enabled=e.target.checked;patch(group,n=>{const key=`${n.id}:${group}`;if(!enabled)savedEffects.set(key,num(n,group));return{[group]:enabled?savedEffects.get(key)??8:null};},shapes);}}/>显示</label><IconButton label={exists?`移除${title}`:`添加${title}`} disabled={disabled} onClick={()=>patch(group,()=>({[group]:exists?null:8}),shapes)}>{exists?<Minus size={13}/>:<Plus size={13}/>}</IconButton></div>{exists&&number(group,`${title}半径`,{min:0,subset:shapes})}</div>;})}</PropertySection>}
    {visibility.text&&<PropertySection title="文字">{texts.length===1&&<textarea className="rea-input min-h-20 resize-y" aria-label="文本内容" key={`${texts[0].id}:${textContent(texts[0].element.props.children)}`} defaultValue={textContent(texts[0].element.props.children)} disabled={texts[0].locked} onBlur={e=>{if(e.target.value!==textContent(texts[0].element.props.children))commit({label:'修改文字',ops:[{type:'text',pageId:page.id,id:texts[0].id,text:e.target.value}]},false);}}/>}
      <label className="rea-select-label">字体{textField('font-family','字体','system-ui')}<datalist id="rea-fonts">{[...new Set([...fontSuggestions,...fonts.map(font=>font.label)])].map(v=><option key={v} value={v}/>)}</datalist></label>
      <Select label="搭配预设" value={(() => { const v = merged('font-family', texts); return v === undefined ? 'system-ui' : typeof v === 'string' && FONT_PAIRINGS.some(p => p.value === v) ? v : ''; })()} options={FONT_PAIRINGS.map(p => ({ value: p.value, label: p.name }))} disabled={!texts.some(n => !n.locked)} onChange={v => write('font-family', v, textNodes)} />
      {onImportFont&&<button className="rea-button w-full" type="button" disabled={!texts.some(n=>!n.locked)} onClick={()=>onImportFont(texts)}>导入字体…</button>}
      <Select label="字重" value={String(propertyNumber(merged('font-weight',texts))??(merged('font-weight',texts)==='mixed'?'':400))} options={[100,200,300,400,500,600,700,800,900].map(n=>({value:String(n),label:String(n)}))} disabled={!texts.some(n=>!n.locked)} onChange={v=>write('font-weight',Number(v),textNodes)}/>
      <div className="grid grid-cols-2 gap-2">{number('text-size','字号',{min:1,fallback:16,subset:texts})}{number('tracking','字间距 em',{subset:texts})}</div>
      <label className="rea-select-label">行高{textField('leading','行高','1.5')}</label>
      {segmented('text-align','文字对齐',[['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端']],'left',texts)}
      <div className="flex gap-3">{['underline','line-through'].map((decoration,i)=><label key={decoration} className="rea-toggle"><input type="checkbox" aria-label={i===0?'下划线':'删除线'} checked={texts.every(n=>String(readProperty(nodeClass(n),'decoration')??'').includes(decoration))} disabled={!texts.some(n=>!n.locked)} onChange={e=>patch('decoration',n=>{const current=String(readProperty(nodeClass(n),'decoration')??'').split(' ').filter(v=>['underline','line-through'].includes(v));const next=e.target.checked?[...new Set([...current,decoration])]:current.filter(v=>v!==decoration);return{decoration:next.sort().reverse().join(' ')||null};},texts)}/>{i===0?'下划线':'删除线'}</label>)}</div>
      {select('text-case','大小写',[['none','原样'],['uppercase','大写'],['lowercase','小写'],['capitalize','首字母大写']],'none',texts)}
      <Select label="文字尺寸模式" value={same(texts.map(n=>readTextSizing(nodeClass(n)))) as string} options={options([['auto-width','自动宽度'],['auto-height','自动高度'],['fixed','固定尺寸']])} disabled={!texts.some(n=>!n.locked)} onChange={mode=>patch('text-size-mode',n=>{const r=nodeRect(n,page,measurements);return textSizingPatch(mode as TextSizing,r.width,r.height);},texts)}/>
    </PropertySection>}
    {nodes.length===1&&otherStyles(target).length>0&&<PropertySection title="其他样式"><ul className="rea-other-styles">{otherStyles(target).map((cls,i)=><li key={`${cls}:${i}`}><code>{cls}</code></li>)}</ul></PropertySection>}
  </div>;
}
function shadowColor(color:string):ColorValue {if(color.startsWith('#'))return{hex:color,opacity:100};const c=color.slice(color.indexOf('(')+1,-1).split(',').map(Number);return{hex:'#'+c.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join(''),opacity:Math.round((c[3]??1)*100)};}
function rgba(color:ColorValue){return `rgba(${[1,3,5].map(i=>parseInt(color.hex.slice(i,i+2),16)).join(',')},${(color.opacity??100)/100})`;}
