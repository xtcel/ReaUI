import { describe, expect, it } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import { getNodeSource, queryNodes } from '../src/query';

function createCleanSession() {
  const manifest = createManifest('doc_query', '查询测试', [
    { id: 'main', file: 'pages/main.page.tsx' },
    { id: 'settings', file: 'pages/settings.page.tsx' },
  ]);
  return new DocumentSession({
    'rea.json': JSON.stringify({ ...manifest, version: 3 }, null, 2),
    'components/main.components.tsx': `import { Components, Component, Frame, Text } from '@rea/design';
export default (
  <Components>
    <Component id="primary-button" designId="btn-def" name="主按钮" parameters={{ label: { type: 'string', default: '按钮' } }}>
      <Frame designId="btn-root" className="relative w-[120px] h-[40px] bg-[#356AF0] rounded-lg">
        <Text designId="btn-text" binding="label" className="text-[14px] text-[#ffffff]" />
      </Frame>
    </Component>
  </Components>
);`,
    'pages/main.page.tsx': `import { Page, Frame, Text, Instance } from '@rea/design';
export default (
  <Page id="main" designId="page-main" name="首页">
    <Frame designId="desktop-board" name="桌面画板" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white">
      <Frame designId="hero-card" name="核心卡片" className="absolute left-[40px] top-[60px] w-[320px] p-6 flex flex-col gap-4 bg-[#ffffff]">
        <Text designId="hero-title" name="标题" className="text-[24px] font-medium text-[#111827]">欢迎使用</Text>
      </Frame>
      <Instance designId="btn-cta" name="主按钮" component="primary-button" values={{ label: '开始' }} className="absolute left-[40px] top-[300px]" />
    </Frame>
  </Page>
);`,
    'pages/settings.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default (
  <Page id="settings" designId="page-settings" name="设置">
    <Frame designId="settings-board" name="设置画板" className="absolute left-0 top-0 w-[1440px] h-[900px] bg-white">
      <Text designId="settings-title" name="标题" className="absolute left-[32px] top-[32px] text-[20px]">偏好设置</Text>
    </Frame>
  </Page>
);`,
  });
}

describe('queryNodes & getNodeSource', () => {
  it('filters nodes by className token, component, kind, and parentId with world coordinates', () => {
    const session = createCleanSession();

    const byClass = queryNodes(session, { className: 'p-6' });
    expect(byClass.map(n => n.id)).toEqual(['hero-card']);
    expect(byClass[0].box).toEqual({ x: 40, y: 60, w: 320 });
    expect(byClass[0].ancestors).toEqual(['page-main', 'desktop-board']);

    const byComponent = queryNodes(session, { component: 'primary-button' });
    expect(byComponent.map(n => n.id)).toEqual(['btn-cta']);
    expect(byComponent[0].values).toEqual({ label: '开始' });

    const byPageAndKind = queryNodes(session, { pageId: 'settings', kind: 'Text' });
    expect(byPageAndKind.map(n => n.id)).toEqual(['settings-title']);
  });

  it('returns exact static TSX slice and ancestor breadcrumbs via getNodeSource', () => {
    const session = createCleanSession();
    const res = getNodeSource(session, 'hero-card');
    expect(res.pageId).toBe('main');
    expect(res.pageFile).toBe('pages/main.page.tsx');
    expect(res.ancestors.map(a => a.id)).toEqual(['page-main', 'desktop-board']);
    expect(res.source).toContain('<Frame designId="hero-card"');
    expect(res.source).toContain('欢迎使用');
  });
});
