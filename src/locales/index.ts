import ro from './ro';
import en from './en';

export type TranslationKey = keyof typeof ro;

export const translations = {
  ro,
  en,
} as const;

export type Language = keyof typeof translations;
export const defaultLanguage: Language = 'ro';
