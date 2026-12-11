import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { cloneElement, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PageRenderer, buildCdpAuditExpression, evaluateLayoutAudit } from '@rea/renderer-dom';
import type { AuditArtboardInput } from '@rea/renderer-dom';
import { TailwindCompiler } from '@rea/tailwind';
import { cssVariables } from '@rea/design-system';
import { FONT_MIME, fontAssetFromPath, fontFaceCss } from '@rea/design';
import { value } from '../args';
import type { Args } from '../args';
import { loadDocument, openSession } from '../document';
import { CliError, describe, printErrors } from '../errors';
import { artboardsOf } from '../preview/artboards';
import { resolveBuiltinFontsCss } from '../preview/fonts';
import { captureHtmlWithCdp } from '../browser/cdp';

function renderMinimalCaptureHtml(bodyMarkup: string, css: string, systemCss: string, width: number, height: number): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<style>
html, body { margin: 0; padding: 0; background: transparent; }
.capture-root { position: relative; width: ${width}px; height: ${height}px; overflow: visible; }
.board-shift { position: relative; }
${systemCss ? `${systemCss.replace(/<\/style/gi, '<\\/style')}\n.capture-root { font-family: var(--rea-ds-typography-family); }` : ''}
</style>
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
<div class="capture-root">${bodyMarkup}</div>
</body>
</html>`;
}

export async function runScreenshot(args: Args): Promise<number> {
  const target = args.positionals[0] ?? '.';
  const json = args.flags.has('json');
  const diagnose = args.flags.has('diagnose');
  const pageWanted = value(args, 'page');
  const artboardWanted = value(args, 'artboard');
  const nodeWanted = value(args, 'node');
  const outFlag = value(args, 'out');
  const browserPath = value(args, 'browser');
  const scaleRaw = value(args, 'scale', '1')!;
  const scale = Number(scaleRaw);

  try {
    if (scale !== 1 && scale !== 2) {
      throw new CliError('USAGE_SCALE', `--scale 仅支持 1 或 2，收到：${scaleRaw}`, target);
    }
    const loaded = await loadDocument(target);
    const session = openSession(loaded.files);
    const pageEntry = pageWanted
      ? session.manifest.pages.find(p => p.id === pageWanted)
      : session.manifest.pages[0];
    if (!pageEntry) {
      throw new CliError('USAGE_PAGE', `页面不存在：${pageWanted}`, target);
    }
    const parsed = session.pages.get(pageEntry.id)!;
    const boards = artboardsOf(parsed.page.source);
    const board = artboardWanted
      ? boards.find(b => b.designId === artboardWanted)
      : nodeWanted
        ? boards.find(b => {
            let cur = parsed.page.nodes.get(nodeWanted);
            while (cur) {
              if (cur.id === b.designId) return true;
              cur = cur.parentId ? parsed.page.nodes.get(cur.parentId) : undefined;
            }
            return false;
          }) ?? boards[0]
        : boards[0];

    if (!board) {
      throw new CliError('USAGE_ARTBOARD', `页面 ${pageEntry.id} 中找不到画板${artboardWanted ? `：${artboardWanted}` : ''}。`, target);
    }
    if (nodeWanted && !parsed.page.nodes.has(nodeWanted)) {
      throw new CliError('USAGE_NODE', `页面 ${pageEntry.id} 中不存在节点：${nodeWanted}`, target);
    }

    const compiler = new TailwindCompiler();
    const classNames: string[] = ['rounded-full', 'max-w-none'];
    for (const node of parsed.page.nodes.values()) {
      if (node.element.props.className) classNames.push(node.element.props.className);
    }
    const { css } = await compiler.build(classNames);
    const mimeTypes: Record<string, string> = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', ...FONT_MIME,
    };
    const assetUrls = Object.fromEntries(loaded.assets.map(asset => {
      const extension = asset.path.split('.').at(-1)?.toLowerCase() ?? '';
      return [asset.path, `data:${mimeTypes[extension] ?? 'application/octet-stream'};base64,${Buffer.from(asset.data).toString('base64')}`];
    }));
    const assetCss = css.replace(/url\((['"]?)(assets\/[^)'"\s]+)\1\)/g, (_m, _q: string, p: string) => `url("${assetUrls[p] ?? 'data:,'}")`);
    const customFontCss = Object.entries(assetUrls).flatMap(([p, url]) => {
      const font = fontAssetFromPath(p);
      return font ? [fontFaceCss(font, url)] : [];
    }).join('\n');
    const builtinFontCss = await resolveBuiltinFontsCss(session, css, 'file');

    const isolatedPage = cloneElement(parsed.page.source, {}, cloneElement(board.frame, {
      className: `${(board.frame.props.className ?? '').replace(/\b(left|top)-\[[^\]]+\]/g, '')} left-0 top-0`.trim(),
    }));
    const markup = renderToStaticMarkup(createElement(PageRenderer, { page: isolatedPage, interactive: false, assetUrls }));
    const systemCss = session.system ? cssVariables(session.system.tokens, ':root') : '';
    const html = renderMinimalCaptureHtml(
      markup,
      [builtinFontCss, customFontCss, assetCss].filter(Boolean).join('\n'),
      systemCss,
      board.width,
      board.height,
    );

    const targetId = nodeWanted ?? board.designId;
    const capture = await captureHtmlWithCdp({
      html,
      targetSelector: `[data-design-id="${targetId}"]`,
      viewportWidth: Math.max(board.width, 100),
      viewportHeight: Math.max(board.height, 100),
      scale: scale as 1 | 2,
      browserPath,
      auditExpression: diagnose ? buildCdpAuditExpression(pageEntry.id, board.designId) : undefined,
    });

    const diagnostics = diagnose && Array.isArray(capture.auditSnapshots)
      ? evaluateLayoutAudit(capture.auditSnapshots as AuditArtboardInput[])
      : undefined;

    const outputPath = outFlag ? path.resolve(outFlag) : (!json ? path.resolve('screenshot.png') : undefined);
    if (outputPath) {
      await mkdir(path.dirname(outputPath), { recursive: true });
      await writeFile(outputPath, capture.pngBuffer);
    }

    if (json) {
      console.log(
        JSON.stringify(
          {
            ok: true,
            channel: 'cdp',
            pageId: pageEntry.id,
            artboardId: board.designId,
            nodeId: targetId,
            width: capture.width,
            height: capture.height,
            scale,
            ...(outputPath ? { out: outputPath } : { base64: capture.pngBuffer.toString('base64') }),
            ...(diagnostics ? { diagnostics } : {}),
            warnings: loaded.warnings,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(`已生成截图：${outputPath}（${capture.width}×${capture.height}，${scale}x）`);
      if (diagnostics) {
        console.log(`布局诊断：${diagnostics.length} 条问题`);
        for (const d of diagnostics) console.log(`  [${d.severity}] ${d.code} (${d.designId}): ${d.message}`);
      }
    }
    return 0;
  } catch (error) {
    printErrors([describe(error, target)], json);
    return 1;
  }
}
