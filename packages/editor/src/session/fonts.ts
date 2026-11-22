import { FONT_MIME, fontAssetFromFamily } from '@rea/design';
import type { AssetRecord } from '@rea/storage';
import { contentDigest } from './images';

export const FONT_ACCEPT = '.woff2,.woff,.ttf,.otf';
const MAX_FONT_BYTES = 16 * 1024 * 1024;

export async function prepareFont(docId: string, file: File) {
  if (!file.size || file.size > MAX_FONT_BYTES) throw new Error('请选择非空且不超过 16 MB 的字体文件。');
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const header = String.fromCharCode(...bytes.subarray(0, 4));
  const extension = header === 'wOF2' ? 'woff2' : header === 'wOFF' ? 'woff' :
    header === 'OTTO' ? 'otf' : header === '\x00\x01\x00\x00' || header === 'true' ? 'ttf' : undefined;
  if (!extension) throw new Error('请选择 WOFF2、WOFF、TTF 或 OTF 字体。');

  const label = file.name.replace(/\.[^.]+$/, '').trim() || '自定义字体';
  const labelBytes = new TextEncoder().encode([...label].slice(0, 32).join(''));
  const encodedLabel = [...labelBytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  const family = `rea-font-${await contentDigest(bytes)}-${extension}-${encodedLabel}`;
  try { await new FontFace(family, buffer).load(); }
  catch { throw new Error(`字体「${file.name}」无法加载，请检查文件是否损坏。`); }

  const { path } = fontAssetFromFamily(family)!;
  const type = FONT_MIME[extension];
  const asset: AssetRecord = { docId, path, type, blob: new Blob([buffer], { type }) };
  return { asset, family };
}
