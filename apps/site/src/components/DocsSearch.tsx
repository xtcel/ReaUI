import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Search, X } from 'lucide-react';

export interface SearchDocItem {
  title: string;
  description: string;
  section: string;
  href: string;
}

interface DocsSearchProps {
  items: SearchDocItem[];
  buttonLabel: string;
  placeholder: string;
  emptyLabel: string;
}

export function DocsSearch({ items, buttonLabel, placeholder, emptyLabel }: DocsSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-[var(--site-border)] bg-[var(--site-surface)] px-3 text-xs text-[var(--site-muted)] transition-colors hover:border-[var(--site-accent)] hover:text-[var(--site-ink)]"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          <span>{buttonLabel}</span>
        </span>
        <kbd className="rounded border border-[var(--site-border)] bg-[var(--site-chrome)] px-1.5 py-0.5 font-mono text-[10px]">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={buttonLabel}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-20"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] shadow-[var(--site-shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--site-border)] px-3.5 py-2.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--site-muted)]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-transparent text-sm text-[var(--site-ink)] placeholder:text-[var(--site-muted)] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--site-muted)] hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-[var(--site-muted)]">{emptyLabel}</div>
              ) : (
                <ul className="space-y-1">
                  {results.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="flex items-start gap-2.5 rounded-md px-3 py-2 no-underline transition-colors hover:bg-[var(--site-selected)]"
                      >
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--site-accent)]" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-medium text-[var(--site-ink)]">
                              {item.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[var(--site-muted)]">
                              {item.section}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--site-muted)]">
                            {item.description}
                          </p>
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
