import { useEffect, useRef, useState } from 'react';
import { FilePenLine } from 'lucide-react';
import { DocumentSession } from '@rea/document';
import { ShadowCanvas } from '@rea/renderer-dom';
import type { DocumentSummary, StorageService } from '@rea/storage';
import { fixedValue } from '@rea/tailwind';
import { contentBounds } from '../session/gestures';

async function readCover(storage: StorageService, id: string) {
  const doc = await storage.getDocument(id);
  if (!doc) return;
  const session = new DocumentSession(doc.files);
  const { page } = session.pages.get(session.manifest.pages[0].id)!;
  // A library of large files shouldn't mount multiple editor-sized DOM trees.
  if (page.nodes.size > 1200) return;
  const roots = [...page.nodes.values()].filter(node => node.parentId === page.source.props.designId && !node.hidden);
  if (!roots.length) return;
  const bounds = contentBounds(roots.map(node => {
    const cls = node.element.props.className ?? '';
    return {
      x: fixedValue(cls, 'left') ?? 0, y: fixedValue(cls, 'top') ?? 0,
      width: fixedValue(cls, 'width') ?? 320, height: fixedValue(cls, 'height') ?? 200,
    };
  }));
  const assets = await storage.getAssets(id);
  return { page: page.source, system: session.system, bounds, assets };
}

type Cover = NonNullable<Awaited<ReturnType<typeof readCover>>> & { urls: Record<string, string> };

export function DocumentCover({ doc, storage }: { doc: DocumentSummary; storage: StorageService }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cover, setCover] = useState<Cover>();
  useEffect(() => {
    const node = ref.current!;
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    const resize = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    visibility.observe(node);
    resize.observe(node);
    return () => { visibility.disconnect(); resize.disconnect(); };
  }, []);
  useEffect(() => {
    if (!visible) return;
    let disposed = false;
    const urls: Record<string, string> = {};
    void readCover(storage, doc.id).then(data => {
      if (disposed || !data) return;
      for (const asset of data.assets) urls[asset.path] = URL.createObjectURL(asset.blob);
      setCover({ ...data, urls });
    }).catch(() => { /* An unavailable preview must not prevent opening the file. */ });
    return () => {
      disposed = true;
      setCover(undefined);
      Object.values(urls).forEach(url => URL.revokeObjectURL(url));
    };
  }, [visible, storage, doc.id, doc.revision]);

  const scale = cover ? Math.min(size.width / cover.bounds.width, size.height / cover.bounds.height) : 0;
  return <div className="home-project-preview home-document-cover" ref={ref} aria-hidden="true" inert>
    {cover ? <div style={{
      transform: `scale(${scale}) translate(${-cover.bounds.x - cover.bounds.width / 2}px, ${-cover.bounds.y - cover.bounds.height / 2}px)`,
    }}>
      <ShadowCanvas page={cover.page} system={cover.system} interactive={false} assetUrls={cover.urls} />
    </div> : <FilePenLine size={32} strokeWidth={1.3} />}
  </div>;
}
