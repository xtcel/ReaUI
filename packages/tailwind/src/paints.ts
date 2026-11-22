import type { PropertyGroupDef, PropertyGroupKey } from './groups';
import type { ClassToken } from './parser';

export interface GradientStop { hex: string; opacity: number; position: number }
export type Gradient =
  | { kind: 'linear'; angle: number; stops: GradientStop[] }
  | { kind: 'radial'; stops: GradientStop[] };

export const BLEND_MODES = [
  'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge',
  'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion',
  'hue', 'saturation', 'color', 'luminosity', 'plus-lighter',
] as const;

const imagePattern = /^url\((['"]?)(assets\/[a-zA-Z0-9_./-]+)\1\)$/;
export function imagePaintPath(value: string): string | undefined {
  const path = imagePattern.exec(value)?.[2];
  return path && path.split('/').every(part => part && part !== '.' && part !== '..') ? path : undefined;
}

export function parseGradient(value: string): Gradient | undefined {
  const match = /^(linear|radial)-gradient\(([^,]+),(.+)\)$/.exec(value);
  if (!match) return;
  const [, kind, direction, rawStops] = match;
  const angle = /^-?(?:\d+\.?\d*|\.\d+)deg$/.test(direction) ? Number(direction.slice(0, -3)) : NaN;
  if (kind === 'linear' ? !Number.isFinite(angle) : direction !== 'ellipse_at_center') return;
  const stops = rawStops.split(',').map(raw => {
    const stop = /^_?(#[\da-f]{6})([\da-f]{2})?_(\d+(?:\.\d+)?)%$/i.exec(raw);
    if (!stop || Number(stop[3]) > 100) return;
    return { hex: stop[1].toUpperCase(), opacity: stop[2] ? Math.round(parseInt(stop[2], 16) * 100 / 255) : 100, position: Number(stop[3]) };
  });
  if (stops.length < 2 || stops.some(stop => stop === undefined)) return;
  const validStops = stops as GradientStop[];
  if (validStops.some((stop, index) => index > 0 && stop.position < validStops[index - 1].position)) return;
  return kind === 'linear' ? { kind, angle, stops: validStops } : { kind: 'radial', stops: validStops };
}

export function formatGradient(gradient: Gradient): string {
  const precision = (value: number) => Math.round(value * 10_000) / 10_000;
  const direction = gradient.kind === 'linear' ? `${precision(gradient.angle)}deg` : 'ellipse_at_center';
  const stops = [...gradient.stops].sort((a, b) => a.position - b.position).map(stop => {
    const alpha = stop.opacity === 100 ? '' : Math.round(stop.opacity * 255 / 100).toString(16).padStart(2, '0');
    return `${stop.hex}${alpha}_${precision(stop.position)}%`;
  });
  return `${gradient.kind}-gradient(${direction},${stops.join(',')})`;
}

const arbitrary = (token: ClassToken, property: string) =>
  token.utility.startsWith(`[${property}:`) ? token.utility.slice(property.length + 2, -1) : undefined;
const arbitraryBackgroundImage = (token: ClassToken) =>
  token.utility === 'bg' ? /^\[(?:image:)?((?:url|[\w-]+-gradient)\(.+\))\]$/.exec(token.value ?? '')?.[1] : undefined;
const paintKeyword = /^(?:bg-(?:none|gradient-to-[a-z]+|(?:linear|radial|conic)(?:-.+)?))$/;

export function isGradientStopToken(token: ClassToken): boolean {
  return ['from', 'via', 'to'].includes(token.utility) ||
    /^\[--tw-gradient-(?:from|via|to)(?:-position)?:/.test(token.utility);
}

export function installPaintGroups(groups: Record<PropertyGroupKey, PropertyGroupDef>) {
  groups['background-image'] = {
    key: 'background-image',
    matches: token => arbitrary(token, 'background-image') !== undefined || !!arbitraryBackgroundImage(token) ||
      paintKeyword.test(`${token.utility}${token.value ? `-${token.value}` : ''}`),
    read: token => arbitrary(token, 'background-image') ?? arbitraryBackgroundImage(token) ??
      (token.value === 'none' ? 'none' : token.raw),
    write: value => {
      if (value == null) return;
      if (value === 'none') return 'bg-none';
      if (typeof value !== 'string' || !imagePaintPath(value) && !parseGradient(value)) throw new Error('填充参数无效。');
      return `[background-image:${value}]`;
    },
  };
  const choices = {
    'background-size': { cover: 'bg-cover', contain: 'bg-contain', auto: 'bg-auto', '100%_100%': '[background-size:100%_100%]' },
    'background-repeat': { repeat: 'bg-repeat', 'no-repeat': 'bg-no-repeat', 'repeat-x': 'bg-repeat-x', 'repeat-y': 'bg-repeat-y', round: 'bg-repeat-round', space: 'bg-repeat-space' },
    'background-position': { center: 'bg-center', bottom: 'bg-bottom', 'bottom-left': 'bg-bottom-left', 'bottom-right': 'bg-bottom-right', left: 'bg-left', right: 'bg-right', top: 'bg-top', 'top-left': 'bg-top-left', 'top-right': 'bg-top-right' },
    'mix-blend-mode': Object.fromEntries(BLEND_MODES.map(mode => [mode, `mix-blend-${mode}`])),
  };
  for (const [property, values] of Object.entries(choices) as [keyof typeof choices, Record<string, string>][]) {
    const valueOf = (token: ClassToken) => Object.keys(values).find(value => values[value] ===
      (token.value === undefined ? token.utility : `${token.utility}-${token.value}`));
    groups[property] = {
      key: property,
      matches: token => arbitrary(token, property) !== undefined || valueOf(token) !== undefined ||
        (property === 'background-size' && /^size-\[.+\]$/.test(token.value ?? '') && token.utility === 'bg') ||
        (property === 'background-position' && /^position-\[.+\]$/.test(token.value ?? '') && token.utility === 'bg'),
      read: token => arbitrary(token, property) ?? valueOf(token) ?? token.raw,
      write: value => {
        if (value == null) return;
        if (typeof value !== 'string' || !Object.hasOwn(values, value)) throw new Error('样式选项无效。');
        return values[value];
      },
    };
  }
}
