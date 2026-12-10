import english from '../data/i18n/messages.en.json';
import persian from '../data/i18n/messages.fa.json';

export type AppLanguage = 'en' | 'fa';
type EnglishResource = { metadata: { language: string; direction: 'ltr' | 'rtl' }; messages: Record<string, string> };
type PersianResource = { metadata: { language: string; direction: 'ltr' | 'rtl' }; messages: Record<string, { translation: string }> };
const en = english as EnglishResource;
const fa = persian as PersianResource;
const keyByEnglish = new Map(Object.entries(en.messages).map(([key, value]) => [value, key]));

export function t(source: string, language: AppLanguage = 'en'): string {
  if (language === 'en') return source;
  const key = keyByEnglish.get(source);
  return key ? fa.messages[key]?.translation || source : source;
}
