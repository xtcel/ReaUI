import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Titlebar } from './Titlebar';

describe('<Titlebar />', () => {
  it('renders macOS layout with traffic light spacer and without Windows controls', () => {
    const html = renderToStaticMarkup(
      <Titlebar
        platformOverride="macos"
        title="My Workspace"
        left={<button type="button">Sidebar</button>}
        right={<button type="button">Settings</button>}
      />,
    );

    expect(html).toContain('data-platform="macos"');
    expect(html).toContain('data-tauri-drag-region="true"');
    expect(html).toContain('tauri-titlebar-traffic-spacer');
    expect(html).toContain('width:82px');
    expect(html).toContain('My Workspace');
    expect(html).toContain('Sidebar');
    expect(html).not.toContain('tauri-titlebar-controls');
  });

  it('collapses macOS traffic light spacer when fullscreen', () => {
    const html = renderToStaticMarkup(
      <Titlebar
        platformOverride="macos"
        fullscreenOverride={true}
        title="Fullscreen App"
      />,
    );

    expect(html).toContain('data-fullscreen="true"');
    expect(html).toContain('width:0px');
  });

  it('renders Windows layout with localized Minimize, Maximize, and Close controls', () => {
    const html = renderToStaticMarkup(
      <Titlebar
        platformOverride="windows"
        title="Windows App"
        controlsLabels={{
          minimize: '最小化',
          maximize: '最大化',
          close: '关闭',
        }}
      />,
    );

    expect(html).toContain('data-platform="windows"');
    expect(html).not.toContain('tauri-titlebar-traffic-spacer');
    expect(html).toContain('tauri-titlebar-controls');
    expect(html).toContain('aria-label="最小化"');
    expect(html).toContain('aria-label="最大化"');
    expect(html).toContain('aria-label="关闭"');
    expect(html).toContain('data-no-drag="true"');
  });

  it('stays inactive when desktopOnly is enabled outside Tauri without platformOverride', () => {
    const html = renderToStaticMarkup(
      <Titlebar desktopOnly title="Web Mode" />,
    );

    expect(html).not.toContain('data-tauri-drag-region="true"');
    expect(html).not.toContain('tauri-titlebar-controls');
    expect(html).not.toContain('tauri-titlebar-traffic-spacer');
  });
});
