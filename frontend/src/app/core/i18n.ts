import { translations } from './translations';

/**
 * Language support: French (default), Arabic (right to left) and English.
 *
 * The English sentence is the translation key (`'Sign in' | t`), so a missing
 * translation simply shows the English text. The choice is saved in the browser
 * and changing it reloads the page, which keeps every date, label and message
 * in the same language without extra plumbing.
 */
export type Lang = 'fr' | 'ar' | 'en';

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
];

const STORAGE_KEY = 'tp.lang';
export const DEFAULT_LANG: Lang = 'fr';

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'ar' || saved === 'en') return saved;
  } catch {
    /* storage blocked: use the default */
  }
  return DEFAULT_LANG;
}

/** The language chosen for this browser (read once; changing it reloads the page). */
export const currentLang: Lang = readLang();

export const isRtl = currentLang === 'ar';

/** Sets <html lang> and <html dir> so the browser lays the page out in the right direction. */
export function applyDocumentLanguage(): void {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
}

export function setLanguage(lang: Lang): void {
  if (lang === currentLang) return;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage blocked: nothing to save */
  }
  location.reload();
}

/** Translates an English sentence; `{name}` placeholders are filled from `params`. */
export function t(key: string, params?: Record<string, string | number | null | undefined>): string {
  let text = currentLang === 'en' ? key : translations[currentLang]?.[key] ?? key;
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (match, name) => (params[name] == null ? match : String(params[name])));
  }
  return text;
}

/** The locale code for dates and numbers. */
export const LOCALE = currentLang;
