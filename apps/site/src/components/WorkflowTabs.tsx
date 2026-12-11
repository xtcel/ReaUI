import { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import type { Locale } from '../i18n/types';

interface WorkflowStep {
  id: string;
  title: string;
  summary: string;
  detail: string;
  codeLabel: string;
  code: string;
}

interface WorkflowTabsProps {
  steps: WorkflowStep[];
  locale: Locale;
}

export function WorkflowTabs({ steps, locale }: WorkflowTabsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const activeStep = steps[activeIndex] ?? steps[0];
  const isZh = locale === 'zh';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeStep.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
      <div role="tablist" aria-label={isZh ? '工作流步骤' : 'Workflow steps'} className="min-w-0 divide-y divide-[var(--site-hairline)] border-y border-[var(--site-border)]">
        {steps.map((step, index) => {
          const active = index === activeIndex;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIndex(index)}
              className={`group flex w-full items-start justify-between gap-4 px-4 py-5 text-left transition-colors ${
                active ? 'bg-[var(--site-surface)]' : 'hover:bg-[var(--site-surface)]/60'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-block h-2 w-2 rounded-full transition-colors ${
                      active ? 'bg-[var(--site-accent)]' : 'bg-[var(--site-border)] group-hover:bg-[var(--site-muted)]'
                    }`}
                  />
                  <span
                    className={`font-display text-base font-semibold ${
                      active ? 'text-[var(--site-ink)]' : 'text-[var(--site-ink-secondary)]'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                <p className="pl-4.5 text-[13.5px] leading-relaxed text-[var(--site-muted)]">{step.summary}</p>
                {active ? (
                  <p className="pl-4.5 pt-1 text-[13px] leading-relaxed text-[var(--site-ink-secondary)]">
                    {step.detail}
                  </p>
                ) : null}
              </div>
              <ArrowRight
                className={`mt-1 h-4 w-4 shrink-0 transition-transform ${
                  active ? 'translate-x-0.5 text-[var(--site-accent)]' : 'text-[var(--site-border)]'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="min-w-0 overflow-hidden rounded-xl border border-[var(--site-code-border)] bg-[var(--site-code-bg)] text-[var(--site-code-ink)]">
        <div className="flex items-center justify-between border-b border-[var(--site-code-border)] px-4 py-2.5 text-xs">
          <span className="font-mono text-[11px] text-[#9ab8ff]">{activeStep.codeLabel}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded border border-[#2c364d] bg-[#161c2a] px-2 py-1 text-[11px] text-[#cbd5e1] transition-colors hover:border-[#7fa4ff] hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#64c493]" />
                <span>{isZh ? '已复制' : 'Copied'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{isZh ? '复制' : 'Copy'}</span>
              </>
            )}
          </button>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-[1.68] text-[#dbe5f6]">
          <code>{activeStep.code}</code>
        </pre>
      </div>
    </div>
  );
}
