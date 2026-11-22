import { isVectorKind } from '@rea/design';
import type { IndexedNode } from '@rea/design';
import type { StylePatch } from '@rea/document';
import { formatGradient, imagePaintPath, parseGradient, readProperty } from '@rea/tailwind';
import type { Gradient, PropertyGroupKey } from '@rea/tailwind';
import type { ColorValue } from '../ui';
import { nodeClass } from './model';

export type ImageFillMode = 'cover' | 'contain' | 'stretch';
export type EditableFill =
  | { kind: 'solid'; color: ColorValue }
  | { kind: 'image'; path: string; mode: ImageFillMode }
  | Gradient;
export type Fill = EditableFill | { kind: 'custom' };

export const colorGroup = (node: IndexedNode): PropertyGroupKey =>
  node.kind === 'Text' ? 'text-color' : isVectorKind(node.kind) ? 'fill' : 'bg';

export const supportsPaint = (node: IndexedNode) =>
  ['Frame', 'Group', 'Rect', 'Ellipse', 'Polygon', 'Star', 'Slot'].includes(node.kind);

export function readFill(node: IndexedNode): Fill {
  const className = nodeClass(node);
  if (supportsPaint(node)) {
    const image = readProperty(className, 'background-image');
    if (typeof image === 'string' && image !== 'none') {
      const path = imagePaintPath(image);
      if (path) {
        const size = readProperty(className, 'background-size');
        return { kind: 'image', path, mode: size === '100%_100%' ? 'stretch' : size === 'contain' ? 'contain' : 'cover' };
      }
      return parseGradient(image) ?? { kind: 'custom' };
    }
  }
  const color = readProperty(className, colorGroup(node));
  const fallback = node.kind === 'Text' ? '#111111' : isVectorKind(node.kind) ? '#000000' : 'transparent';
  return { kind: 'solid', color: color && typeof color === 'object' && 'hex' in color ?
    { hex: color.hex, opacity: color.opacity ?? 100 } : { hex: fallback, opacity: 100 } };
}

export function fillPatch(node: IndexedNode, fill: EditableFill): StylePatch {
  const color = colorGroup(node);
  if (!supportsPaint(node)) return fill.kind === 'solid' ? { [color]: fill.color } : {};
  return {
    [color]: fill.kind === 'solid' ? fill.color : 'transparent',
    'background-image': fill.kind === 'solid' ? null :
      fill.kind === 'image' ? `url(${fill.path})` : formatGradient(fill),
    'background-size': fill.kind === 'image' ? fill.mode === 'stretch' ? '100%_100%' : fill.mode : null,
    'background-position': fill.kind === 'image' ? 'center' : null,
    'background-repeat': fill.kind === 'image' ? 'no-repeat' : null,
  };
}
