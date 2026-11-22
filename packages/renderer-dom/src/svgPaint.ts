import type { Gradient } from '@rea/tailwind';

export interface PaintBox { x: number; y: number; width: number; height: number }
export interface PaintSize { width: number; height: number }

export function svgGradient(gradient: Gradient, box: PaintBox, size: PaintSize) {
  const origin = `translate(${box.x} ${box.y})`;
  const gradientUnits = 'userSpaceOnUse' as const;
  if (gradient.kind === 'radial') return {
    tag: 'radialGradient' as const,
    attrs: { gradientUnits, gradientTransform: `${origin} scale(${box.width} ${box.height})`, cx: .5, cy: .5, r: Math.SQRT1_2 },
  };
  const radians = gradient.angle * Math.PI / 180;
  const x = Math.sin(radians), y = -Math.cos(radians);
  const half = (Math.abs(size.width * x) + Math.abs(size.height * y)) / 2;
  return {
    tag: 'linearGradient' as const,
    attrs: {
      gradientUnits, gradientTransform: `${origin} scale(${box.width / size.width} ${box.height / size.height})`,
      x1: size.width / 2 - x * half, y1: size.height / 2 - y * half,
      x2: size.width / 2 + x * half, y2: size.height / 2 + y * half,
    },
  };
}

export function svgImagePattern(box: PaintBox, size: PaintSize, fit: string | undefined) {
  return {
    pattern: { ...box, patternUnits: 'userSpaceOnUse' as const, viewBox: `0 0 ${size.width} ${size.height}`, preserveAspectRatio: 'none' },
    image: { width: size.width, height: size.height, preserveAspectRatio: fit === 'contain' ? 'xMidYMid meet' : fit === '100%_100%' ? 'none' : 'xMidYMid slice' },
  };
}
