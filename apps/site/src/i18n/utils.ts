import { en } from './en';
import { zh } from './zh';
import type { Locale, SiteDictionary } from './types';

export function getDictionary(locale: Locale): SiteDictionary {
  return locale === 'zh' ? zh : en;
}

/** Normalize path to never have trailing slash except root '/' */
export function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

/** Map any route between EN (no prefix) and ZH (/zh prefix) */
export function switchLocalePath(pathname: string, targetLocale: Locale): string {
  const clean = normalizePath(pathname);
  const withoutZh = clean === '/zh' ? '/' : clean.startsWith('/zh/') ? clean.slice(3) : clean;
  if (targetLocale === 'en') {
    return withoutZh;
  }
  return withoutZh === '/' ? '/zh' : `/zh${withoutZh}`;
}

export function localeHref(locale: Locale, path: string): string {
  const clean = normalizePath(path);
  if (locale === 'en') return clean;
  return clean === '/' ? '/zh' : `/zh${clean}`;
}
