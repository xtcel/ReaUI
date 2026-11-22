import { expect, it } from 'vitest';
import { formatGradient, imagePaintPath, parseGradient, patchClassNames, readProperty, TailwindCompiler } from './index';

it('round-trips gradient stops and replaces only the base paint utilities', async () => {
  const gradient = {
    kind: 'linear' as const, angle: 135,
    stops: [{ hex: '#112233', position: 0, opacity: 50 }, { hex: '#445566', position: 100, opacity: 100 }],
  };
  const brush = formatGradient(gradient);
  const className = patchClassNames(
    'w-20 bg-linear-to-r from-blue-400 to-white hover:bg-linear-to-l hover:from-red-500',
    { 'background-image': brush, 'mix-blend-mode': 'multiply' },
  );
  expect(parseGradient(String(readProperty(className, 'background-image')))).toEqual(gradient);
  expect(className).toContain('w-20');
  expect(className).toContain('hover:bg-linear-to-l hover:from-red-500');
  expect(className.split(' ')).not.toContain('from-blue-400');
  const { css, diagnostics } = await new TailwindCompiler().build([className]);
  expect(diagnostics).toEqual([]);
  expect(css).toContain('linear-gradient(135deg,');
  expect(css).toContain('mix-blend-mode: multiply');
});

it('accepts only document asset paths for image fills', () => {
  const image = 'url(assets/imports/my_image.webp)';
  const className = patchClassNames('bg-none', { 'background-image': image, 'background-size': '100%_100%' });
  expect(imagePaintPath(String(readProperty(className, 'background-image')))).toBe('assets/imports/my_image.webp');
  expect(readProperty(className, 'background-size')).toBe('100%_100%');
  for (const url of ['url(https://example.com/x.png)', 'url(assets/../x.png)', 'url(assets/a//x.png)']) {
    expect(() => patchClassNames('', { 'background-image': url })).toThrow('填充参数');
  }
});
