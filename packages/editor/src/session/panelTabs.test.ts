import { describe, expect, it } from 'vitest';
import { rightTabAfterSelection } from './panelTabs';

describe('rightTabAfterSelection', () => {
  it('Agent 面板在用户选中图层后让位给设计', () => {
    expect(rightTabAfterSelection('agent', 1, false)).toBe('design');
    expect(rightTabAfterSelection('agent', 3, false)).toBe('design');
  });

  it('已经停在设计或检查时不改标签', () => {
    expect(rightTabAfterSelection('design', 1, false)).toBe('design');
    expect(rightTabAfterSelection('inspect', 2, false)).toBe('inspect');
  });

  it('Agent 面板自己定位图层时不切走', () => {
    expect(rightTabAfterSelection('agent', 1, true)).toBe('agent');
  });

  it('清空选区不改变标签', () => {
    expect(rightTabAfterSelection('agent', 0, false)).toBe('agent');
  });
});
