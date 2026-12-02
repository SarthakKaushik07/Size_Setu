import { en, type Dictionary } from './en';

export type SupportedLocale = 'en';

const dictionaries: Record<SupportedLocale, Dictionary> = {
  en,
};

export function getDictionary(locale: SupportedLocale = 'en'): Dictionary {
  return dictionaries[locale] ?? en;
}
