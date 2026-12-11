import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';

interface CopyCommandProps {
  command: string;
  copyLabel?: string;
  copiedLabel?: string;
  className?: string;
}

export default function CopyCommand({
  command,
  copyLabel = 'Copy command',
  copiedLabel = 'Copied',
  className = '',
}: CopyCommandProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission is unavailable.
    }
  };

  return (
    <div
      className={`flex w-full max-w-full min-w-0 items-center gap-2 rounded-md border border-[var(--site-border)] bg-[var(--site-surface)] pl-3 pr-1.5 py-1.5 font-mono text-xs text-[var(--site-ink)] sm:inline-flex sm:w-auto ${className}`}
    >
      <Terminal className="size-3.5 shrink-0 text-[var(--site-accent)]" strokeWidth={2} />
      <code className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap select-all">{command}</code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? copiedLabel : copyLabel}
        title={copied ? copiedLabel : copyLabel}
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[11px] font-sans font-medium text-[var(--site-ink-secondary)] transition-colors hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]"
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-[var(--site-success)]" strokeWidth={2.2} />
            <span className="text-[var(--site-success)]">{copiedLabel}</span>
          </>
        ) : (
          <Copy className="size-3.5" strokeWidth={1.8} />
        )}
      </button>
    </div>
  );
}
