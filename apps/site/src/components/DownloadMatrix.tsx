import { useEffect, useState } from 'react';
import { ArrowUpRight, Globe, Laptop, Monitor, ShieldCheck } from 'lucide-react';
import type { Locale } from '../i18n/types';

type DetectedOs = 'mac' | 'windows' | 'web';

interface DownloadMatrixProps {
  locale: Locale;
  copy: {
    recommendedBadge: string;
    macTitle: string;
    macDesc: string;
    macButton: string;
    winTitle: string;
    winDesc: string;
    winButton: string;
    webTitle: string;
    webDesc: string;
    webButton: string;
    releaseNotesLink: string;
  };
}

export function DownloadMatrix({ locale, copy }: DownloadMatrixProps) {
  const [detectedOs, setDetectedOs] = useState<DetectedOs>('mac');

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) {
      setDetectedOs('windows');
    } else if (ua.includes('mac')) {
      setDetectedOs('mac');
    } else {
      setDetectedOs('web');
    }
  }, []);

  const cards = [
    {
      id: 'mac' as const,
      icon: Laptop,
      title: copy.macTitle,
      desc: copy.macDesc,
      button: copy.macButton,
      href: 'https://github.com/xtcel/ReaUI/releases',
      external: true,
      meta: 'macOS 12+ · aarch64 DMG',
    },
    {
      id: 'windows' as const,
      icon: Monitor,
      title: copy.winTitle,
      desc: copy.winDesc,
      button: copy.winButton,
      href: 'https://github.com/xtcel/ReaUI/releases',
      external: true,
      meta: 'Windows x64 · .exe / .msi',
    },
    {
      id: 'web' as const,
      icon: Globe,
      title: copy.webTitle,
      desc: copy.webDesc,
      button: copy.webButton,
      href: '/app/#demo',
      external: false,
      meta: locale === 'zh' ? '零安装 · IndexedDB' : 'Zero-install · IndexedDB',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-5 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          const isRecommended = card.id === detectedOs;
          return (
            <div
              key={card.id}
              className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                isRecommended
                  ? 'border-[var(--site-accent)] bg-[var(--site-surface)] ring-1 ring-[var(--site-accent)]/25'
                  : 'border-[var(--site-border)] bg-[var(--site-surface)]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--site-border)] bg-[var(--site-chrome)] text-[var(--site-accent)]">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
                  </span>
                  {isRecommended ? (
                    <span className="rounded bg-[var(--site-selected)] px-2 py-0.5 text-[11px] font-semibold text-[var(--site-accent)]">
                      {copy.recommendedBadge}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-[var(--site-muted)]">{card.meta}</span>
                  )}
                </div>

                <h2 className="mt-4 font-display text-xl font-bold text-[var(--site-ink)]">{card.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--site-ink-secondary)]">{card.desc}</p>
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="font-mono text-[11px] text-[var(--site-muted)]">{card.meta}</div>
                <a
                  href={card.href}
                  target={card.external ? '_blank' : undefined}
                  rel={card.external ? 'noopener noreferrer' : undefined}
                  className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md px-4 text-sm font-medium no-underline transition-colors ${
                    isRecommended
                      ? 'bg-[var(--site-accent)] text-[var(--site-on-accent)] hover:bg-[var(--site-accent-hover)]'
                      : 'border border-[var(--site-border)] bg-[var(--site-chrome)] text-[var(--site-ink)] hover:border-[var(--site-accent)]'
                  }`}
                >
                  <span>{card.button}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--site-border)] bg-[var(--site-chrome)] px-4 py-3 text-xs text-[var(--site-ink-secondary)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--site-success)]" />
          <span>
            {locale === 'zh'
              ? '每个桌面发版标签 (v*) 均由 GitHub Actions 自动构建并附带 SHA256SUMS.txt 校验文件；macOS 包通过 Developer ID 签名与公证。'
              : 'Every tagged desktop release (v*) is built by GitHub Actions with SHA256SUMS.txt checksums; macOS builds are Developer ID signed and notarized.'}
          </span>
        </div>
        <a
          href="https://github.com/xtcel/ReaUI/releases"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[var(--site-accent)] underline underline-offset-4 hover:text-[var(--site-accent-hover)]"
        >
          {copy.releaseNotesLink}
        </a>
      </div>
    </div>
  );
}
