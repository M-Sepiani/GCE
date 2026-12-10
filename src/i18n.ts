import english from '../data/i18n/messages.en.json';
import persian from '../data/i18n/messages.fa.json';

export const LANGUAGES = {
  en: { name: 'English', nativeName: 'English', direction: 'ltr' },
  fa: { name: 'Persian', nativeName: 'فارسی', direction: 'rtl' },
} as const;
export type AppLanguage = keyof typeof LANGUAGES;
type EnglishResource = { metadata: { language: string; direction: 'ltr' | 'rtl' }; messages: Record<string, string> };
type PersianResource = { metadata: { language: string; direction: 'ltr' | 'rtl' }; messages: Record<string, { translation: string }> };
const en = english as EnglishResource;
const fa = persian as PersianResource;
const keyByEnglish = new Map(Object.entries(en.messages).map(([key, value]) => [value, key]));

export function t(source: string, language: AppLanguage = 'en', params: Record<string, string | number> = {}): string {
  const key = keyByEnglish.get(source);
  const message = language === 'fa' && key ? fa.messages[key]?.translation || source : source;
  return Object.entries(params).reduce((result, [name, value]) => result.replaceAll('{' + name + '}', String(value)), message);
}
