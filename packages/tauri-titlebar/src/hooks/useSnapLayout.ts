import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { isTauriRuntime, setSnapLayoutRect } from '../core/api';
import type { LogicalRect } from '../core/types';

export interface UseSnapLayoutOptions {
  enabled: boolean;
}

export function useSnapLayout<T extends HTMLElement = HTMLButtonElement>(
  ref: RefObject<T | null>,
  options: UseSnapLayoutOptions,
): void {
  const { enabled } = options;
  const lastSerializedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !isTauriRuntime()) {
      if (lastSerializedRef.current !== null) {
        lastSerializedRef.current = null;
        void setSnapLayoutRect(null);
      }
      return;
    }

    const syncRect = () => {
      const el = ref.current;
      if (!el) return;
      const domRect = el.getBoundingClientRect();
      if (domRect.width <= 0 || domRect.height <= 0) return;

      const rect: LogicalRect = {
        x: Math.round(domRect.left),
        y: Math.round(domRect.top),
        width: Math.round(domRect.width),
        height: Math.round(domRect.height),
      };
      const serialized = `${rect.x},${rect.y},${rect.width},${rect.height}`;
      if (serialized === lastSerializedRef.current) return;
      lastSerializedRef.current = serialized;
      void setSnapLayoutRect(rect);
    };

    syncRect();

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && ref.current) {
      resizeObserver = new ResizeObserver(() => {
        syncRect();
      });
      resizeObserver.observe(ref.current);
      if (typeof document !== 'undefined' && document.documentElement) {
        resizeObserver.observe(document.documentElement);
      }
    }

    window.addEventListener('resize', syncRect);
    window.addEventListener('scroll', syncRect, true);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('scroll', syncRect, true);
      lastSerializedRef.current = null;
      void setSnapLayoutRect(null);
    };
  }, [enabled, ref]);
}
