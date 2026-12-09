import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  apiFilesSchema,
  formatConfirmationFeedback,
  parseConfirmation,
  workspaceSchema,
} from './generation';
import { normalizeTurn } from './sessions';
import { AgentConfirmDialog } from './AgentConfirmDialog';

describe('agent confirmation protocol & persistence', () => {
  it('exposes nullable confirmation in workspace and API schemas', () => {
    expect(workspaceSchema.required).toContain('confirmation');
    expect(workspaceSchema.properties.confirmation.type).toEqual(['object', 'null']);
    expect(apiFilesSchema.required).toContain('confirmation');
    expect(apiFilesSchema.properties.confirmation.type).toEqual(['object', 'null']);
  });

  it('parses valid confirmation payloads and applies defaults', () => {
    expect(parseConfirmation(null)).toBeNull();
    expect(parseConfirmation({ title: '', message: '缺少标题' })).toBeNull();

    const parsed = parseConfirmation({
      title: '确认修改范围',
      message: '需要修改顶部导航栏以匹配新布局，是否继续？',
      options: [
        { id: 'allow-header', label: '允许同时修改顶部导航栏', description: '保持导航与内容区一致' },
        { id: 'scope-only', label: '仅修改引用区域', description: '不改动导航栏' },
        { id: '', label: '无效选项' },
      ],
      allowInput: true,
      confirmLabel: '',
      cancelLabel: '',
    });

    expect(parsed).toEqual({
      title: '确认修改范围',
      message: '需要修改顶部导航栏以匹配新布局，是否继续？',
      options: [
        { id: 'allow-header', label: '允许同时修改顶部导航栏', description: '保持导航与内容区一致' },
        { id: 'scope-only', label: '仅修改引用区域', description: '不改动导航栏' },
      ],
      allowInput: true,
      confirmLabel: '确认并继续',
      cancelLabel: '取消',
    });
  });

  it('formats confirmed decisions into agent prompt feedback', () => {
    const request = parseConfirmation({
      title: '选择配色风格',
      message: '请选择主色调方案',
      options: [{ id: 'dark', label: '深色主题' }],
      allowInput: true,
      confirmLabel: '确认',
      cancelLabel: '取消',
    })!;

    const feedback = formatConfirmationFeedback([
      {
        request,
        response: {
          decision: 'confirmed',
          selectedOptionId: 'dark',
          selectedOptionLabel: '深色主题',
          input: '保留品牌蓝色高亮',
        },
      },
      {
        request,
        response: { decision: 'cancelled' },
      },
    ]);

    expect(feedback).toContain('用户确认结果');
    expect(feedback).toContain('[选择配色风格]');
    expect(feedback).toContain('选择「深色主题」');
    expect(feedback).toContain('补充说明：保留品牌蓝色高亮');
    expect(feedback).not.toContain('cancelled');
  });

  it('preserves awaiting_confirmation turns with valid pendingConfirmation and history', () => {
    const pending = parseConfirmation({
      title: '确认替换页面',
      message: '将重写首页结构',
      options: [],
      allowInput: true,
      confirmLabel: '确认替换',
      cancelLabel: '取消',
    })!;

    const restored = normalizeTurn({
      id: 'turn-1',
      text: '重新设计首页',
      context: '默认系统',
      model: 'Codex CLI',
      files: [],
      state: 'awaiting_confirmation',
      events: ['等待用户确认：确认替换页面'],
      pendingConfirmation: pending,
      confirmations: [
        {
          request: pending,
          response: { decision: 'confirmed', input: '保留页脚' },
          decidedAt: '2026-11-24T05:00:00.000Z',
        },
      ],
    });

    expect(restored?.state).toBe('awaiting_confirmation');
    expect(restored?.pendingConfirmation?.title).toBe('确认替换页面');
    expect(restored?.confirmations).toHaveLength(1);
    expect(restored?.confirmations?.[0].response.input).toBe('保留页脚');

    const broken = normalizeTurn({
      id: 'turn-2',
      text: '重新设计首页',
      context: '默认系统',
      model: 'Codex CLI',
      files: [],
      state: 'awaiting_confirmation',
      events: [],
    });
    expect(broken?.state).toBe('cancelled');
  });

  it('renders AgentConfirmDialog with options and custom input', () => {
    const request = parseConfirmation({
      title: '确认设计方向',
      message: '检测到两种布局方式，请选择其一：',
      options: [
        { id: 'cards', label: '卡片网格', description: '适合多项目浏览' },
        { id: 'table', label: '紧凑列表', description: '适合高频数据操作' },
      ],
      allowInput: true,
      confirmLabel: '确认并继续',
      cancelLabel: '暂不修改',
    })!;

    const html = renderToStaticMarkup(
      createElement(AgentConfirmDialog, {
        request,
        onRespond: () => {},
        onDismiss: () => {},
      }),
    );

    expect(html).toContain('确认设计方向');
    expect(html).toContain('检测到两种布局方式');
    expect(html).toContain('卡片网格');
    expect(html).toContain('紧凑列表');
    expect(html).toContain('补充说明（可选）');
    expect(html).toContain('确认并继续');
    expect(html).toContain('暂不修改');
  });
});
