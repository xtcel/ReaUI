import { Children, cloneElement, createElement, isValidElement, useState } from 'react';
import type { ReactElement } from 'react';
import { Component as ComponentIcon, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Instance, Slot, Text, getNodeKind } from '@rea/design';
import type { ComponentProps, ComponentVariant, ContainerProps, IndexedNode, InstanceProps, NodeOverride, Parameter } from '@rea/design';
import { componentRoot, editComponentDefinition, resetOverride, setComponentRoot, sourceNode, switchInstance } from '@rea/document';
import type { DocumentSession, Transaction } from '@rea/document';
import { PROPERTY_GROUPS, readAllProperties } from '@rea/tailwind';
import type { PropertyGroupKey, PropertyInput } from '@rea/tailwind';
import { Button, Dialog, IconButton, NumberField, Select } from '../ui';

type Props={session:DocumentSession;pageId:string;nodes:readonly IndexedNode[];editingComponent?:string|null;onTransaction:(tx:Transaction)=>unknown;onCreate:()=>void;onEdit:(key:string)=>void;onDetach:(id:string)=>void;onNotice:(message:string)=>void;onOpenSource:(key:string)=>void};
const uid=(prefix:string)=>`${prefix}-${crypto.randomUUID().slice(0,12)}`;
function mapTree(root:ReactElement<ContainerProps>,fn:(n:ReactElement<ContainerProps>)=>ReactElement<ContainerProps>):ReactElement<ContainerProps>{const next=cloneElement(root,undefined,...Children.toArray(root.props.children).map(c=>isValidElement<ContainerProps>(c)?mapTree(c,fn):c));return fn(next);}
function snapshot(root: ReactElement<ContainerProps>) {
  const overrides: Record<string, NodeOverride> = {};
  function visit(node: ReactElement<ContainerProps>) {
    const { props } = node;
    const values = readAllProperties(props.className ?? '');
    const styles: NonNullable<NodeOverride['styles']> = {};
    if (['Frame', 'Group', 'Rect', 'Ellipse', 'Polygon', 'Star', 'Slot'].includes(getNodeKind(node) ?? '')) {
      for (const key of ['background-image', 'background-size', 'background-position', 'background-repeat'])
        if (values[key] === undefined) styles[key] = null;
    }
    if (values['mix-blend-mode'] === undefined) styles['mix-blend-mode'] = null;
    for (const [key, value] of Object.entries(values)) {
      if (value === 'conflict') continue;
      const input = value && typeof value === 'object' && 'type' in value ?
        value.type === 'fixed' ? value.value : value.keyword : value;
      try {
        PROPERTY_GROUPS[key as PropertyGroupKey].write(input as PropertyInput);
        styles[key] = input;
      } catch { /* Keep source-only utilities inherited from the definition. */ }
    }
    overrides[props.designId] = { styles, ...(node.type === Text && !(props as { binding?: string }).binding ? { text: String(props.children ?? '') } : {}) };
    for (const child of Children.toArray(props.children)) if (isValidElement<ContainerProps>(child)) visit(child);
  }
  visit(root);
  return overrides;
}

export function ComponentInspector({session,pageId,nodes,editingComponent,onTransaction,onCreate,onEdit,onDetach,onNotice,onOpenSource}:Props){
  const [pendingSwitch,setPendingSwitch]=useState<{component:string;count:number}|null>(null);
  const [propertyDialog,setPropertyDialog]=useState(false),[variantDialog,setVariantDialog]=useState(false),[slotDialog,setSlotDialog]=useState(false);
  const parsed=session.pages.get(pageId)??[...session.componentPages.values()].find(p=>p.page.id===pageId),selected=nodes.length===1?nodes[0]:undefined;
  const origin=selected&&parsed?.page.origins?.get(selected.id),instanceId=origin?.instanceId??(selected?.kind==='Instance'&&!selected.id.includes('/')?selected.id:undefined);
  const nestedInstance=selected?.kind==='Instance'&&origin?selected:undefined;
  const raw=instanceId&&parsed?sourceNode(parsed.source,instanceId):undefined,ip=(nestedInstance?.element??raw)?.props as InstanceProps|undefined;
  const key=editingComponent??ip?.component,def=key?session.components.get(key):undefined,root=def?componentRoot(def):undefined;
  const writable=!!editingComponent&&!def?.props.library;
  const instanceLocked=!!selected?.locked;
  const overrideTarget=!nestedInstance ? origin?.target??root?.props.designId : undefined;
  function safe(action:()=>void){try{action();}catch(error){onNotice(error instanceof Error?error.message:String(error));}}
  function instanceProps(props:Record<string,unknown>){if(instanceId)onTransaction({label:'编辑组件实例',ops:[{type:'set',pageId,id:nestedInstance?.id??instanceId,props}]});}
  function setValue(name:string,value:unknown){
    const exposed=nestedInstance&&origin?.bindings?.[`value:${name}`];
    if(exposed&&raw){
      const parent=raw.props as InstanceProps;
      onTransaction({label:'编辑暴露属性',ops:[{type:'set',pageId,id:instanceId!,props:{values:{...parent.values,[exposed]:value}}}]});
    }else instanceProps({values:{...ip?.values,[name]:value}});
  }
  function resetInstance(){
    if(nestedInstance&&origin&&raw){
      const overrides={...(raw.props as InstanceProps).overrides};
      for(const target of Object.keys(overrides))if(target===origin.target||target.startsWith(origin.target+'/'))delete overrides[target];
      onTransaction({label:'重置嵌套实例',ops:[{type:'set',pageId,id:origin.instanceId,props:{overrides}}]});
    }else if(instanceId)onTransaction(resetOverride(session,pageId,instanceId));
  }
  function chooseComponent(component:string, confirmed=false) {
    if(!instanceId||component===ip?.component)return;
    if(nestedInstance) {
      instanceProps({component,values:undefined,variant:undefined});
      return;
    }
    const {transaction,discardedSlots}=switchInstance(session,pageId,instanceId,component);
    if(discardedSlots&&!confirmed){setPendingSwitch({component,count:discardedSlots});return;}
    if(onTransaction(transaction))setPendingSwitch(null);
  }
  function setVariant(variant: InstanceProps['variant']) {
    instanceProps({variant:variant??(nestedInstance?{}:undefined)});
  }
  function parameterDefault(name:string,p:Parameter,value:unknown){if(key&&def)onTransaction(editComponentDefinition(session,key,{parameters:{...def.props.parameters,[name]:{...p,default:value as Parameter['default']}}}));}
  function control(name:string,p:Parameter,value:unknown,change:(value:unknown)=>void){const label=p.name??name;return p.type==='boolean'?<label className="rea-toggle"><input type="checkbox" aria-label={label} disabled={editingComponent?!writable:instanceLocked} checked={Boolean(value)} onChange={e=>change(e.target.checked)}/>{label}</label>:p.type==='number'?<NumberField disabled={editingComponent?!writable:instanceLocked} label={label} value={Number(value??0)} onCommit={change}/>:p.type==='enum'||p.type==='instance'?<Select disabled={editingComponent?!writable:instanceLocked} label={label} value={String(value??'')} options={p.type==='enum'?(p.options??[]).map(v=>({value:v,label:v})):[...session.components].map(([k,d])=>({value:k,label:d.props.name??k}))} onChange={change}/>:<label className="rea-component-label">{label}<input disabled={editingComponent?!writable:instanceLocked} className="rea-input" aria-label={label} key={`${instanceId??key}:${name}:${String(value)}`} defaultValue={String(value??'')} onBlur={e=>{if(e.target.value!==String(value??''))change(e.target.value);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/></label>;}
  if(!def)return <section className="rea-component-section"><Button disabled={!nodes.length||nodes.some(n=>n.locked||n.id.includes('/'))} onClick={onCreate}><ComponentIcon size={14}/>创建组件</Button></section>;
  return <section className="rea-component-section" aria-label={editingComponent?'主组件设置':'实例设置'}>
    <div className="rea-component-heading"><ComponentIcon size={15}/><strong>{def.props.name??def.props.id}</strong><span>{editingComponent?'主组件':'实例'}</span></div>
    {def.props.library&&<p className="rea-field-help">{def.props.library.name} · v{def.props.library.version} · 固定版本</p>}
    <div className="rea-component-buttons">{!editingComponent&&<><Button onClick={()=>onEdit(key!)}>查看主组件</Button><Button disabled={!!nestedInstance||instanceLocked} onClick={()=>instanceId&&onDetach(instanceId)}>分离实例</Button></>}{def.props.library&&<Button onClick={()=>onOpenSource(key!)}>打开库源文件</Button>}{instanceId&&<Button disabled={instanceLocked} onClick={()=>safe(resetInstance)}><RotateCcw size={12}/>重置实例</Button>}</div>
    {!editingComponent&&<Select label="切换组件" value={ip?.component} disabled={instanceLocked} options={[...session.components].map(([value,d])=>({value,label:d.props.name??value}))} onChange={component=>safe(()=>chooseComponent(component))}/>}
    {editingComponent&&<label className="rea-component-label">组件名称<input className="rea-input" aria-label="组件名称" defaultValue={def.props.name??def.props.id} key={key+String(def.props.name)} disabled={!writable} onBlur={e=>{if(e.target.value.trim())onTransaction(editComponentDefinition(session,key!,{name:e.target.value.trim()}));}}/></label>}
    <div className="rea-component-subheading"><strong>组件属性</strong>{writable&&<IconButton label="新增组件属性" onClick={()=>setPropertyDialog(true)}><Plus size={13}/></IconButton>}</div>
    {Object.entries(def.props.parameters??{}).map(([name,p])=><div key={name} className="rea-component-property">{control(name,p,editingComponent?p.default:ip?.values?.[name]??p.default,value=>safe(()=>{if(editingComponent)parameterDefault(name,p,value);else setValue(name,value);}))}{instanceId&&(!p.required||p.default!==undefined)&&Object.hasOwn(ip?.values??{},name)&&<IconButton disabled={instanceLocked} label={`重置 ${p.name??name}`} onClick={()=>{const values={...ip?.values};delete values[name];instanceProps({values});}}><RotateCcw size={12}/></IconButton>}{writable&&<IconButton label={`删除属性 ${p.name??name}`} onClick={()=>safe(()=>{const parameters={...def.props.parameters};delete parameters[name];const next=mapTree(root!,n=>{if((n.props as {binding?:string}).binding===name)return cloneElement(n,{binding:undefined,children:String(p.default??'')} as never);const bindings=Object.fromEntries(Object.entries(n.props.bindings??{}).filter(([,v])=>v!==name));return cloneElement(n,{bindings:Object.keys(bindings).length?bindings:undefined});});onTransaction(editComponentDefinition(session,key!,{parameters,children:next}));})}><Trash2 size={12}/></IconButton>}</div>)}
    {!Object.keys(def.props.parameters??{}).length&&<p className="rea-field-help">在主组件中选中图层，可暴露文字、显示、尺寸或嵌套属性。</p>}
    <div className="rea-component-subheading"><strong>变体</strong>{writable&&<IconButton label="新增变体" onClick={()=>setVariantDialog(true)}><Plus size={13}/></IconButton>}</div>
    {instanceId&&(def.props.variants?.length??0)>0&&<Select label="选择变体" disabled={instanceLocked} value={def.props.variants?.find(v=>JSON.stringify(Object.entries(v.axes).sort())===JSON.stringify(Object.entries(ip?.variant??{}).sort()))?.name??''} options={[{value:'',label:'基础组件'},...(def.props.variants??[]).map(v=>({value:v.name,label:`${v.name} · ${Object.entries(v.axes).map(([k,v])=>`${k}=${v}`).join('，')}`}))]} onChange={name=>setVariant(def.props.variants?.find(v=>v.name===name)?.axes)}/>}
    {writable&&(def.props.variants??[]).map((v,i)=><div className="rea-component-row" key={v.name}><div><strong>{v.name}</strong><small>{Object.entries(v.axes).map(([k,v])=>`${k}：${v}`).join(' · ')}</small></div><Button onClick={()=>safe(()=>onTransaction(editComponentDefinition(session,key!,{variants:def.props.variants!.map((old,j)=>j===i?{...old,overrides:snapshot(root!)}:old)})))}>更新外观</Button><IconButton label={`删除变体 ${v.name}`} onClick={()=>safe(()=>onTransaction(editComponentDefinition(session,key!,{variants:def.props.variants!.filter((_,j)=>j!==i)})))}><Trash2 size={12}/></IconButton></div>)}
    {instanceId&&(def.props.variants?.length??0)>0&&Object.keys(def.props.variants![0].axes).map(axis=>{const value=ip?.variant?.[axis]??'',values=[...new Set(def.props.variants!.map(v=>v.axes[axis]))];return <Select key={axis} label={axis} value={value} disabled={instanceLocked} options={[{value:'',label:'基础值'},...values.map(value=>({value,label:value}))]} onChange={value=>{const variants=def.props.variants!.filter(variant=>variant.axes[axis]===value);const matching=variants.find(variant=>Object.entries(ip?.variant??{}).every(([key,current])=>key===axis||variant.axes[key]===current));setVariant((matching??variants[0])?.axes);}}/>;})}
    <div className="rea-component-subheading"><strong>插槽</strong>{writable&&<IconButton label="将选中容器设为插槽" disabled={!selected||!['Frame','Group'].includes(selected.kind)||selected.id.includes('/')} onClick={()=>setSlotDialog(true)}><Plus size={13}/></IconButton>}</div>
    {writable&&selected?.kind==='Slot'&&<Button onClick={()=>setSlotDialog(true)}>编辑插槽</Button>}
    {instanceId&&<p className="rea-field-help">双击进入实例后，选择插槽即可添加内容。插槽外的结构由主组件维护。</p>}
    {instanceId&&!nestedInstance&&Children.toArray(ip?.children).filter(isValidElement).map(child=>{const p=child.props as {designId:string;slotId:string};return <div key={p.designId} className="rea-component-row"><span>已填充插槽</span><Button onClick={()=>onTransaction({label:'重置插槽',ops:[{type:'delete',pageId,id:p.designId}]})}>恢复默认内容</Button></div>;})}
    {overrideTarget&&instanceId&&Object.entries(ip?.overrides?.[overrideTarget]??{}).flatMap(([kind,value])=>kind==='styles'||kind==='props'?Object.keys(value as object).map(property=>({key:kind==='props'?`props:${property}`:property,label:property})):[{key:kind,label:kind==='text'?'文字':kind}]).map(property=><div className="rea-component-row" key={property.key}><span>{property.label} 已覆盖</span><IconButton label={`重置覆盖 ${property.label}`} disabled={instanceLocked} onClick={()=>safe(()=>onTransaction(resetOverride(session,pageId,instanceId,overrideTarget,property.key)))}><RotateCcw size={12}/></IconButton></div>)}
    {pendingSwitch&&<Dialog title="切换组件实例" onClose={()=>setPendingSwitch(null)}>
      <p className="rea-field-help">目标组件无法接收 {pendingSwitch.count} 个已填充插槽。继续会清除这些内容，可用撤销恢复。</p>
      <div className="rea-dialog-actions"><Button onClick={()=>setPendingSwitch(null)}>取消</Button><Button onClick={()=>safe(()=>chooseComponent(pendingSwitch.component,true))}>切换组件</Button></div>
    </Dialog>}
    {propertyDialog&&root&&<PropertyDialog session={session} def={def} targetId={selected&&!selected.id.includes('/')?selected.id:root.props.designId} onClose={()=>setPropertyDialog(false)} onApply={props=>safe(()=>{onTransaction(editComponentDefinition(session,key!,props));setPropertyDialog(false);})}/>}
    {variantDialog&&<VariantDialog onClose={()=>setVariantDialog(false)} onApply={(name,axes)=>safe(()=>{const variant:ComponentVariant={name,axes,overrides:snapshot(root!)};onTransaction(editComponentDefinition(session,key!,{variants:[...def.props.variants??[],variant]}));setVariantDialog(false);})}/>}
    {slotDialog&&selected&&<SlotDialog initial={selected.element.props as unknown as {name?:string;accepts?:string[]}} onClose={()=>setSlotDialog(false)} onApply={(name,accepts)=>safe(()=>{const target=sourceNode(root!,selected.id);if(!target)throw new Error('请选择主组件中的容器。');const next=mapTree(root!,n=>n.props.designId===selected.id?createElement(Slot,{...n.props,name,slotId:(n.props as {slotId?:string}).slotId??uid('slot'),accepts}):n);onTransaction(setComponentRoot(session,key!,next));setSlotDialog(false);})}/>}
  </section>;
}

function PropertyDialog({session,def,targetId,onClose,onApply}:{session:DocumentSession;def:ReactElement<ComponentProps>;targetId:string;onClose:()=>void;onApply:(props:Partial<ComponentProps>)=>void}){
  const root=componentRoot(def),target=sourceNode(root,targetId)??root,nested=target.type===Instance?session.components.get((target.props as InstanceProps).component):undefined;
  const fields=[...(target.type===Text?[{value:'text',label:'文字内容'}]:[]),{value:'visible',label:'显示 / 隐藏'},{value:'style:width',label:'宽度'},{value:'style:height',label:'高度'},{value:'style:opacity',label:'透明度'},...(nested?[{value:'component',label:'替换嵌套组件'},...Object.entries(nested.props.parameters??{}).map(([key,p])=>({value:`value:${key}`,label:`嵌套属性：${p.name??key}`}))]:[])];
  const [field,setField]=useState(fields[0].value),[name,setName]=useState('新属性'),[text,setText]=useState(String(target.props.children??'')),[enumOptions,setEnumOptions]=useState('默认,选项二'),[asEnum,setAsEnum]=useState(false);
  const nestedParam=field.startsWith('value:')?nested?.props.parameters?.[field.slice(6)]:undefined,type:Parameter['type']=nestedParam?.type??(field==='visible'?'boolean':field==='component'?'instance':field.startsWith('style:')?'number':asEnum?'enum':'string');
  const [number,setNumber]=useState(()=>{const width=readAllProperties(target.props.className??'').width;return width&&typeof width==='object'&&'value'in width?Number(width.value):100;}),[boolean,setBoolean]=useState(true),[component,setComponent]=useState([...session.components.keys()][0]??'');
  function apply(){const key=uid('property'),options=type==='enum'?(nestedParam?.options??enumOptions.split(/[,，]/).map(v=>v.trim()).filter(Boolean)):undefined,defaultValue=type==='boolean'?boolean:type==='number'?number:type==='instance'?component:type==='enum'?options![0]:text;
    const param:Parameter={name:name.trim()||'新属性',type,default:defaultValue,...(options?{options}:{})};
    const next=mapTree(root,n=>{if(n.props.designId!==target.props.designId)return n;return field==='text'?cloneElement(n,{binding:key,children:undefined} as never):cloneElement(n,{bindings:{...n.props.bindings,[field]:key}});});
    onApply({parameters:{...def.props.parameters,[key]:param},children:next});
  }
  return <Dialog title="暴露组件属性" onClose={onClose}><p className="rea-field-help">将「{target.props.name??'选中图层'}」的可变部分放到实例属性面板。</p><label className="rea-component-label">属性名称<input className="rea-input" value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></label><Select label="控制内容" value={field} options={fields} onChange={value=>{setField(value);if(value.startsWith('style:')){const current=readAllProperties(target.props.className??'')[value.slice(6) as 'width'];setNumber(typeof current==='number'?current:current&&typeof current==='object'&&'value'in current?Number(current.value):100);}else if(value==='component')setComponent((target.props as InstanceProps).component);else if(value.startsWith('value:')){const key=value.slice(6),param=nested?.props.parameters?.[key],current=(target.props as InstanceProps).values?.[key]??param?.default;if(typeof current==='string'){setText(current);setComponent(current);}else if(typeof current==='number')setNumber(current);else if(typeof current==='boolean')setBoolean(current);}}}/>{field==='text'&&<label className="rea-toggle"><input type="checkbox" checked={asEnum} onChange={e=>setAsEnum(e.target.checked)}/>使用固定选项</label>}{type==='string'?<label className="rea-component-label">默认文字<input className="rea-input" value={text} onChange={e=>setText(e.target.value)}/></label>:type==='boolean'?<label className="rea-toggle"><input type="checkbox" checked={boolean} onChange={e=>setBoolean(e.target.checked)}/>默认显示</label>:type==='number'?<NumberField label="默认数值" value={number} onCommit={setNumber}/>:type==='enum'?<label className="rea-component-label">选项，用逗号分隔<input className="rea-input" value={enumOptions} onChange={e=>setEnumOptions(e.target.value)}/></label>:<Select label="默认组件" value={component} options={[...session.components].map(([value,d])=>({value,label:d.props.name??value}))} onChange={setComponent}/>}<div className="rea-dialog-actions"><Button onClick={onClose}>取消</Button><Button disabled={!name.trim()||type==='enum'&&!enumOptions.trim()} onClick={apply}>创建属性</Button></div></Dialog>;
}
function VariantDialog({onClose,onApply}:{onClose:()=>void;onApply:(name:string,axes:Record<string,string>)=>void}){
  const [name,setName]=useState('新变体'),[axes,setAxes]=useState('尺寸=默认,状态=默认'),[error,setError]=useState('');
  return <Dialog title="保存为组件变体" onClose={onClose}><p className="rea-field-help">保存当前主组件的外观。多个维度可以组合，例如「尺寸=小,状态=禁用」。</p><label className="rea-component-label">变体名称<input className="rea-input" value={name} onChange={e=>setName(e.target.value)}/></label><label className="rea-component-label">维度与取值<input className="rea-input" value={axes} onChange={e=>setAxes(e.target.value)}/></label>{error&&<p role="alert" className="rea-component-error">{error}</p>}<div className="rea-dialog-actions"><Button onClick={onClose}>取消</Button><Button onClick={()=>{const result:Record<string,string>={};for(const part of axes.split(/[,，]/)){const pair=part.split('=');if(pair.length!==2||!pair[0].trim()||!pair[1].trim()||Object.hasOwn(result,pair[0].trim())){setError('请填写不重复的“维度=取值”，用逗号分隔。');return;}result[pair[0].trim()]=pair[1].trim();}onApply(name.trim()||'新变体',result);}}>保存变体</Button></div></Dialog>;
}
function SlotDialog({initial,onClose,onApply}:{initial?:{name?:string;accepts?:string[]};onClose:()=>void;onApply:(name:string,accepts:string[])=>void}){const[name,setName]=useState(initial?.name??'内容插槽'),[accepts,setAccepts]=useState<string[]>(initial?.accepts??['Frame','Group','Text','Image','Vector','Line','Polygon','Star','Instance']);return <Dialog title="创建组件插槽" onClose={onClose}><label className="rea-component-label">插槽名称<input className="rea-input" value={name} onChange={e=>setName(e.target.value)}/></label><p className="rea-field-help">容器里的当前内容会作为默认内容。实例可以在插槽内添加、删除和重排。</p><fieldset className="rea-slot-types"><legend>允许的内容</legend>{[['Frame','画框'],['Group','编组'],['Text','文字'],['Image','图片'],['Vector','路径'],['Line','线条'],['Polygon','多边形'],['Star','星形'],['Instance','组件实例']].map(([value,label])=><label className="rea-toggle" key={value}><input type="checkbox" checked={accepts.includes(value)} onChange={e=>setAccepts(e.target.checked?[...accepts,value]:accepts.filter(v=>v!==value))}/>{label}</label>)}</fieldset><div className="rea-dialog-actions"><Button onClick={onClose}>取消</Button><Button disabled={!name.trim()||!accepts.length} onClick={()=>onApply(name.trim(),accepts)}>创建插槽</Button></div></Dialog>;}
