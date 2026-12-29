import type { ReactNode } from 'react';
import { useTitlebar, WindowControls } from '@xtcel/tauri-titlebar';
import { SplitPane, shellWidths, useStoredWidth } from '../ui';

const WINDOW_LABELS = {
  minimize: '最小化',
  maximize: '最大化',
  restore: '向下还原',
  close: '关闭',
};

/** 右栏宽度对所有标签统一：切换标签不改变画布宽度，也只有一个拖拽值。 */
interface EditorShellProps {
  fileTools: ReactNode;
  documentName: ReactNode;
  drawingTools: ReactNode;
  viewTools: ReactNode;
  left: ReactNode;
  right: ReactNode;
  children: ReactNode;
  panel: 'layers' | 'inspector' | null;
  onClose: () => void;
}

export function EditorShell({ fileTools, documentName, drawingTools, viewTools, left, right, children, panel, onClose }: EditorShellProps) {
  const [layerWidth, setLayerWidth] = useStoredWidth('rea.editor.leftWidth', 240);
  const [rightWidth, setRight] = useStoredWidth('rea.editor.rightWidth', 312);
  const titlebar = useTitlebar({ desktopOnly: true });
  return <div className="rea-shell" style={shellWidths(layerWidth, rightWidth)}>
    {titlebar.showWindowsControls && <div className="rea-window-bar" {...titlebar.dragProps}>
      <WindowControls isMaximized={titlebar.windowState.isMaximized} maximizeButtonRef={titlebar.maximizeButtonRef}
        onMinimize={titlebar.minimize} onToggleMaximize={titlebar.toggleMaximize} onClose={titlebar.close} labels={WINDOW_LABELS} />
    </div>}
    <main className="rea-workspace" data-panel={panel ?? 'none'}>
      <header className="rea-file-tools" {...titlebar.dragProps}>
        {titlebar.showTrafficLightSpacer && <div className="tauri-titlebar-traffic-spacer" style={{ width: titlebar.trafficLightSpacerWidth }} aria-hidden="true" />}
        {fileTools}
      </header>
      <div className="rea-document-bar" {...titlebar.dragProps}>{documentName}</div>
      <div className="rea-view-tools" {...titlebar.dragProps}>{viewTools}</div>
      {panel && <button type="button" className="rea-backdrop" aria-label="关闭侧边面板" onClick={onClose} />}
      <div className="rea-left">{left}<SplitPane label="调整左栏宽度" value={layerWidth} onChange={setLayerWidth} className="rea-left-resizer" /></div>
      <div className="rea-stage">
        {drawingTools}
        {children}
      </div>
      <div className="rea-right"><SplitPane label="调整右栏宽度" value={rightWidth} onChange={setRight} reverse className="rea-right-resizer" />{right}</div>
    </main>
  </div>;
}
