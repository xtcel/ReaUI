import type { LayoutIssue } from '@rea/renderer-dom';

export function formatLayoutFeedback(issues: readonly LayoutIssue[]): string {
  const lines = issues.map(
    (issue, idx) =>
      `${idx + 1}. [${issue.code}] 节点 ${issue.designId}（画板 ${issue.artboardId}，位置 ${issue.box.x},${issue.box.y} 尺寸 ${issue.box.width}×${issue.box.height}）：${issue.message} 建议：${issue.hint}`,
  );
  return `\n\n画布真实 DOM 布局自检发现以下必须修复的问题（最多自动修复 1 轮，请保留现有 designId 并仅修复问题节点）：\n${lines.join('\n')}`;
}

export function summarizeRemainingLayoutIssues(issues: readonly LayoutIssue[]): string {
  if (!issues.length) return '';
  const items = issues.slice(0, 5).map(i => `- [${i.code}] ${i.designId}: ${i.message}`);
  const extra = issues.length > 5 ? `\n- 另有 ${issues.length - 5} 项布局提示` : '';
  return `\n\n布局自检提示（已达单轮自动修复上限，以下问题需人工微调）：\n${items.join('\n')}${extra}`;
}

export interface LayoutRepairDecision {
  shouldRepair: boolean;
  feedback: string;
  errors: LayoutIssue[];
}

export function decideLayoutRepair(issues: readonly LayoutIssue[], alreadyAttempted: boolean): LayoutRepairDecision {
  const errors = issues.filter(i => i.severity === 'error');
  if (!errors.length || alreadyAttempted) {
    return { shouldRepair: false, feedback: '', errors };
  }
  return {
    shouldRepair: true,
    feedback: formatLayoutFeedback(errors),
    errors,
  };
}
