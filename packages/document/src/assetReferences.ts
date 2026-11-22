import { fontAssetsIn, getNodeKind } from '@rea/design';
import type { ComponentProps, ContainerProps, InstanceProps, NodeOverride } from '@rea/design';
import type { ReactElement } from 'react';
import { visualChildren } from './components';

const assetUrls = /url\((['"]?)(assets\/[^)'"\s]+)\1\)/g;

export function remapStyleAssets(value: string, paths: ReadonlyMap<string, string>): string {
  return value.replace(assetUrls, (match, quote: string, path: string) => {
    const next = paths.get(path);
    return next ? `url(${quote}${next}${quote})` : match;
  });
}

export function remapOverrideAssets(override: NodeOverride, paths: ReadonlyMap<string, string>): NodeOverride {
  if (!override.styles) return override;
  const styles = Object.fromEntries(Object.entries(override.styles).map(([key, value]) =>
    [key, typeof value === 'string' ? remapStyleAssets(value, paths) : value]));
  return { ...override, styles };
}

export function collectAssetReferences(root: ReactElement<ContainerProps>, paths = new Set<string>()): Set<string> {
  function scan(value: string) {
    for (const match of value.matchAll(assetUrls)) paths.add(match[2]);
    for (const font of fontAssetsIn(value)) paths.add(font.path);
  }
  function inspectOverrides(overrides: Record<string, NodeOverride> | undefined) {
    for (const override of Object.values(overrides ?? {}))
      for (const value of Object.values(override.styles ?? {}))
        if (typeof value === 'string') scan(value);
  }
  function visit(node: ReactElement<ContainerProps>) {
    const kind = getNodeKind(node);
    const props = node.props as ContainerProps & { src?: string };
    if (kind === 'Image' && props.src) paths.add(props.src);
    if (props.className) scan(props.className);
    if (kind === 'Instance') inspectOverrides((props as InstanceProps).overrides);
    if (kind === 'Component') {
      for (const variant of (props as unknown as ComponentProps).variants ?? []) inspectOverrides(variant.overrides);
    }
    for (const child of visualChildren(props.children)) visit(child);
  }
  visit(root);
  return paths;
}
