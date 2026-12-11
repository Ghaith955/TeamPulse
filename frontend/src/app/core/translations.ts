import { ar } from './translations.ar';
import { fr } from './translations.fr';

/**
 * All translations, by language. English needs none: the English sentence is the key
 * (see i18n.ts). Add a language here and in LANGUAGES (i18n.ts).
 */
export const translations: Record<string, Record<string, string>> = { fr, ar };
