/**
 * 右栏承载「Agent / 设计 / 检查」。用户选中图层即进入编辑，Agent 面板让位给设计面板；
 * Agent 面板里的「在画布中定位」只是带用户看刚生成的改动，不该把对话挤出视野。
 */
export function rightTabAfterSelection(current: string, selectedCount: number, fromAgent: boolean): string {
  return selectedCount > 0 && !fromAgent && current === 'agent' ? 'design' : current;
}
