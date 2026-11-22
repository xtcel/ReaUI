import type { ReactNode } from 'react';
import { SplitPane, shellWidths, useStoredWidth } from '../ui';
/** 右栏宽度对所有标签统一：切换标签不改变画布宽度，也只有一个拖拽值。 */
export function EditorShell({ toolbar, left, right, children, panel, onClose }: { toolbar: ReactNode; left: ReactNode; right: ReactNode; children: ReactNode; panel: 'layers' | 'inspector' | null; onClose: () => void }) {
  const [layerWidth, setLayerWidth] = useStoredWidth('rea.editor.leftWidth', 240), [rightWidth, setRight] = useStoredWidth('rea.editor.rightWidth', 320);
  return <div className="rea-shell" style={shellWidths(layerWidth, rightWidth)}><header className="rea-toolbar">{toolbar}</header><main className="rea-workspace" data-panel={panel ?? 'none'}>
    {panel && <button type="button" className="rea-backdrop" aria-label="关闭侧边面板" onClick={onClose} />}
    <div className="rea-left">{left}<SplitPane label="调整左栏宽度" value={layerWidth} onChange={setLayerWidth} className="rea-left-resizer" /></div>
    <div className="relative min-h-0 min-w-0 overflow-hidden">{children}</div>
    <div className="rea-right"><SplitPane label="调整右栏宽度" value={rightWidth} onChange={setRight} reverse className="rea-right-resizer" />{right}</div>
  </main></div>;
}
