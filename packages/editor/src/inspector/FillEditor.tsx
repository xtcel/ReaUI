import { Minus, Plus } from 'lucide-react';
import type { IndexedNode } from '@rea/design';
import { formatGradient, readProperty } from '@rea/tailwind';
import type { Gradient, GradientStop } from '@rea/tailwind';
import type { StylePatch } from '@rea/document';
import { ColorField, IconButton, NumberField, Select } from '../ui';
import { colorGroup, fillPatch, readFill, supportsPaint } from './fill';
import type { EditableFill, ImageFillMode } from './fill';
import { nodeClass } from './model';

const types = [
  { value: 'solid', label: '纯色' },
  { value: 'linear', label: '线性渐变' },
  { value: 'radial', label: '径向渐变' },
  { value: 'image', label: '图片' },
] as const;
const imageModes = [
  { value: 'cover', label: '等比裁切' },
  { value: 'contain', label: '等比适应' },
  { value: 'stretch', label: '拉伸填充' },
] as const;
const solid = { kind: 'solid', color: { hex: '#FFFFFF', opacity: 100 } } as const;
const noFill: EditableFill = { kind: 'solid', color: { hex: 'transparent', opacity: 100 } };
const isHidden = (fill: ReturnType<typeof readFill>) => fill.kind === 'solid' && fill.color.hex === 'transparent';

interface FillEditorProps {
  nodes: readonly IndexedNode[];
  assetUrls?: Readonly<Record<string, string>>;
  savedFills: Map<string, EditableFill>;
  onChange: (patch: (node: IndexedNode) => StylePatch, preview?: boolean) => void;
  onCancelPreview: () => void;
  onPickImage?: () => void;
}

export function FillEditor({ nodes, assetUrls, savedFills, onChange, onCancelPreview, onPickImage }: FillEditorProps) {
  const fills = nodes.map(readFill);
  const first = fills[0];
  const mixed = fills.some(fill => JSON.stringify(fill) !== JSON.stringify(first));
  const commonKind = fills.every(fill => fill.kind === first.kind) ? first.kind : undefined;
  const disabled = nodes.every(node => node.locked);
  const advanced = nodes.every(supportsPaint);
  const textOnly = nodes.every(node => node.kind === 'Text');
  const hidden = nodes.filter(node => node.kind !== 'Text').every(node => isHidden(readFill(node)));
  const color = first.kind === 'solid' ? first.color : solid.color;
  const conflict = nodes.some(node => readProperty(nodeClass(node), colorGroup(node)) === 'conflict');
  const apply = (fill: EditableFill, preview = false) => onChange(node => fillPatch(node, fill), preview);
  const changeGradient = (update: (gradient: Gradient) => Gradient, preview = false) => onChange(node => {
    const fill = readFill(node);
    return fill.kind === 'linear' || fill.kind === 'radial' ? fillPatch(node, update(fill)) : {};
  }, preview);

  function chooseType(kind: string) {
    if (kind === 'image') { onPickImage?.(); return; }
    if (kind === 'solid') {
      onChange(node => {
        const fill = readFill(node);
        return fillPatch(node, fill.kind === 'linear' || fill.kind === 'radial' ? { kind, color: fill.stops[0] } : solid);
      });
      return;
    }
    const stops = first.kind === 'linear' || first.kind === 'radial' ? first.stops : [
      { hex: '#3B82F6', opacity: 100, position: 0 },
      { hex: '#8B5CF6', opacity: 100, position: 100 },
    ];
    if (kind === 'linear') apply({ kind, angle: 90, stops });
    if (kind === 'radial') apply({ kind, stops });
  }

  function toggle(visible: boolean) {
    onChange(node => {
      if (node.kind === 'Text') return {};
      const key = `${node.pageId}:${node.id}`;
      if (visible) return fillPatch(node, savedFills.get(key) ?? solid);
      const fill = readFill(node);
      if (fill.kind !== 'custom' && !isHidden(fill)) savedFills.set(key, fill);
      return fillPatch(node, noFill);
    });
  }

  return <>
    {advanced && <Select label="填充类型" value={commonKind} disabled={disabled} onChange={chooseType}
      options={[...types.filter(option => option.value !== 'image' || onPickImage), ...(commonKind === 'custom' ? [{ value: 'custom', label: '源码填充' }] : [])]}/>}
    {(!advanced || commonKind === 'solid') && <ColorField label={textOnly ? '文字颜色' : '填充颜色'} value={color} mixed={mixed}
      conflict={conflict} disabled={disabled} onCommit={value => apply({ kind: 'solid', color: value })}
      onPreview={value => value ? apply({ kind: 'solid', color: value }, true) : onCancelPreview()}/>}
    {(first.kind === 'linear' || first.kind === 'radial') && commonKind === first.kind &&
      <GradientFields gradient={first} mixed={mixed} disabled={disabled} change={changeGradient} cancel={onCancelPreview}/>}
    {first.kind === 'image' && commonKind === 'image' && <>
      <div className="flex min-w-0 items-center gap-2">
        {!mixed && assetUrls?.[first.path] && <img className="rea-paint-thumbnail" src={assetUrls[first.path]} alt=""/>}
        <button className="rea-button min-w-0 flex-1" type="button" onClick={onPickImage} disabled={disabled || !onPickImage}>替换填充图片</button>
      </div>
      {!mixed && !assetUrls?.[first.path] && <p className="rea-field-help">找不到填充图片，请重新选择。</p>}
      <Select label="图片适应方式" value={fills.every(fill => fill.kind === 'image' && fill.mode === first.mode) ? first.mode : undefined}
        options={imageModes} disabled={disabled} onChange={value => onChange(node => {
          const fill = readFill(node);
          return fill.kind === 'image' ? fillPatch(node, { ...fill, mode: value as ImageFillMode }) : {};
        })}/>
    </>}
    {!textOnly && <label className="rea-toggle"><input type="checkbox" aria-label="显示填充" checked={!hidden}
      disabled={disabled || fills.some(fill => fill.kind === 'custom')} onChange={event => toggle(event.target.checked)}/>显示填充</label>}
  </>;
}

function GradientFields({ gradient, mixed, disabled, change, cancel }: {
  gradient: Gradient; mixed: boolean; disabled: boolean;
  change: (update: (gradient: Gradient) => Gradient, preview?: boolean) => void; cancel: () => void;
}) {
  const { stops } = gradient;
  function changeStop(index: number, patch: Partial<GradientStop>, preview = false) {
    change(own => ({ ...own, stops: own.stops.map((stop, i) => i === index ? { ...stop, ...patch } : stop) }), preview);
  }
  function addStop(own: Gradient): Gradient {
    const { stops } = own;
    if (stops.length >= 16) return own;
    let index = 0;
    for (let i = 1; i < stops.length - 1; i++)
      if (stops[i + 1].position - stops[i].position > stops[index + 1].position - stops[index].position) index = i;
    const [left, right] = stops.slice(index, index + 2);
    const color = [1, 3, 5].map(offset => {
      const channel = (hex: string) => parseInt(hex.slice(offset, offset + 2), 16);
      return Math.round((channel(left.hex) + channel(right.hex)) / 2).toString(16).padStart(2, '0');
    }).join('');
    const stop = { hex: `#${color}`, opacity: Math.round((left.opacity + right.opacity) / 2), position: (left.position + right.position) / 2 };
    return { ...own, stops: [...stops.slice(0, index + 1), stop, ...stops.slice(index + 1)] };
  }
  const changeAngle = (angle: number, preview = false) => change(own => own.kind === 'linear' ? { ...own, angle } : own, preview);
  return <>
    <div className="rea-paint-preview" role="img" aria-label="渐变预览" style={{ backgroundImage: formatGradient(gradient).replaceAll('_', ' ') }}/>
    {gradient.kind === 'linear' && <NumberField label="角度 °" value={mixed ? 'mixed' : gradient.angle} min={-360} max={360} disabled={disabled}
      onCommit={angle => changeAngle(angle)} onPreview={angle => angle === null ? cancel() : changeAngle(angle, true)}/>}
    {stops.map((stop, index) => <div className="rea-paint-stop" key={index}>
      <ColorField label={`色标 ${index + 1} 颜色`} value={stop} mixed={mixed} disabled={disabled}
        onCommit={color => changeStop(index, { ...color, hex: color.hex === 'transparent' ? stop.hex : color.hex, opacity: color.hex === 'transparent' ? 0 : color.opacity ?? 100 })}
        onPreview={color => color ? changeStop(index, { hex: color.hex === 'transparent' ? stop.hex : color.hex, opacity: color.hex === 'transparent' ? 0 : color.opacity ?? 100 }, true) : cancel()}/>
      <NumberField label={`色标 ${index + 1} 位置 %`} displayLabel="%" value={mixed ? 'mixed' : stop.position} min={0} max={100} disabled={disabled}
        onCommit={position => changeStop(index, { position })} onPreview={position => position === null ? cancel() : changeStop(index, { position }, true)}/>
      <IconButton label={`移除色标 ${index + 1}`} disabled={disabled || stops.length <= 2}
        onClick={() => change(own => own.stops.length > 2 ? { ...own, stops: own.stops.filter((_, i) => i !== index) } : own)}><Minus size={13}/></IconButton>
    </div>)}
    <button className="rea-button" type="button" disabled={disabled || stops.length >= 16} onClick={() => change(addStop)}><Plus size={13}/>添加色标</button>
  </>;
}
