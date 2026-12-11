import { describe, expect, it, vi } from 'vitest';
import { DocumentSession, createManifest } from '@rea/document';
import type { LayoutIssue } from '@rea/renderer-dom';
import { applyAgentSnapshot } from '../session/agent';
import { decideLayoutRepair, summarizeRemainingLayoutIssues } from './layoutRepair';

function makeOverflowIssue(designId = 'card-bio'): LayoutIssue {
  return {
    code: 'LAYOUT_TEXT_OVERFLOW',
    severity: 'error',
    pageId: 'main',
    artboardId: 'board',
    designId,
    box: { x: 20, y: 20, width: 160, height: 20 },
    message: '文本节点溢出容器',
    hint: '改为 h-auto whitespace-pre-wrap',
  };
}

describe('agent layout self-check & single-round auto-repair', () => {
  it('skips repair when no error-level issues exist and caps repair strictly at 1 round', () => {
    const warningOnly: LayoutIssue = { ...makeOverflowIssue(), severity: 'warning', code: 'LAYOUT_OUT_OF_BOUNDS' };
    expect(decideLayoutRepair([warningOnly], false).shouldRepair).toBe(false);

    const first = decideLayoutRepair([makeOverflowIssue()], false);
    expect(first.shouldRepair).toBe(true);
    expect(first.feedback).toContain('card-bio');
    expect(first.feedback).toContain('LAYOUT_TEXT_OVERFLOW');

    // Second round MUST NOT trigger another automatic repair.
    const second = decideLayoutRepair([makeOverflowIssue()], true);
    expect(second.shouldRepair).toBe(false);
    expect(summarizeRemainingLayoutIssues([makeOverflowIssue()])).toContain('已达单轮自动修复上限');
  });

  it('coalesces initial generation and layout repair under the same turnId into one undo step', () => {
    const manifest = createManifest('doc_repair', '修复测试', [{ id: 'main', file: 'pages/main.page.tsx' }]);
    const initial = new DocumentSession({
      'rea.json': JSON.stringify(manifest, null, 2),
      'pages/main.page.tsx': `import { Page, Frame } from '@rea/design';
export default <Page id="main" designId="page-root"><Frame designId="board" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white" /></Page>;`,
    });

    const round1 = applyAgentSnapshot(
      initial,
      'doc_repair',
      initial.rev,
      {
        ...initial.files,
        'pages/main.page.tsx': `import { Page, Frame, Text } from '@rea/design';
export default <Page id="main" designId="page-root"><Frame designId="board" className="absolute left-0 top-0 w-[1440px] h-[1024px] bg-white"><Text designId="card-bio" className="w-[160px] h-[20px] overflow-hidden text-[14px]">长文本</Text></Frame></Page>;`,
      },
      'turn-abc',
    );

    const auditFn = vi.fn().mockReturnValueOnce([makeOverflowIssue()]).mockReturnValueOnce([]);
    const decision = decideLayoutRepair(auditFn(), false);
    expect(decision.shouldRepair).toBe(true);

    const repaired = applyAgentSnapshot(
      round1,
      'doc_repair',
      round1.rev,
      {
        ...round1.files,
        'pages/main.page.tsx': round1.files['pages/main.page.tsx'].replace(
          'w-[160px] h-[20px] overflow-hidden',
          'w-[240px] h-auto whitespace-pre-wrap',
        ),
      },
      'turn-abc',
    );

    expect(auditFn()).toEqual([]);
    expect(repaired.past).toHaveLength(1);
    expect(repaired.undo().files).toEqual(initial.files);
  });
});
