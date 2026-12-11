import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  labelToDark: string;
  labelToLight: string;
}

const THEME_STORAGE_KEY = 'rea-theme';
const REVEAL_DURATION_MS = 520;
const REVEAL_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

function readCurrentTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function applyThemeToDom(next: 'light' | 'dark') {
  document.documentElement.dataset.theme = next;
  document.documentElement.style.colorScheme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', next === 'dark' ? '#0d0f11' : '#f8f9fb');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

export function ThemeToggle({ labelToDark, labelToLight }: ThemeToggleProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setTheme(readCurrentTheme());
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        const stored = event.newValue;
        const resolved =
          stored === 'dark' ||
          (stored !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
            ? 'dark'
            : 'light';
        applyThemeToDom(resolved);
        setTheme(resolved);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  async function handleToggle(event: React.MouseEvent<HTMLButtonElement>) {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    const button = event.currentTarget;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canTransition = typeof document.startViewTransition === 'function' && !reducedMotion;

    if (!canTransition) {
      applyThemeToDom(next);
      setTheme(next);
      return;
    }

    const rect = button.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(ox, window.innerWidth - ox),
      Math.max(oy, window.innerHeight - oy),
    );

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        applyThemeToDom(next);
        setTheme(next);
      });
    });

    try {
      await transition.ready;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${ox}px ${oy}px)`,
            `circle(${radius}px at ${ox}px ${oy}px)`,
          ],
        },
        {
          duration: REVEAL_DURATION_MS,
          easing: REVEAL_EASING,
          pseudoElement: '::view-transition-new(root)',
        },
      );
    } catch {
      // Skipped transition; theme already applied.
    }
  }

  const isDark = theme === 'dark';
  const label = isDark ? labelToLight : labelToDark;

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--site-border)] bg-[var(--site-surface)] text-[var(--site-ink-secondary)] transition-colors hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]"
    >
      {isDark ? <Sun className="h-4 w-4" strokeWidth={1.8} /> : <Moon className="h-4 w-4" strokeWidth={1.8} />}
    </button>
  );
}
