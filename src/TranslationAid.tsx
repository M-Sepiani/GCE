import { useState } from 'react';
import english from '../data/translations/en.json';
import persian from '../data/translations/fa.json';
import persianExplanations from '../data/translations/fa.explanations.json';
import englishOverrides from '../data/translations/manual-overrides.en.json';
import persianOverrides from '../data/translations/manual-overrides.fa.json';
import persianExplanationOverrides from '../data/translations/manual-overrides.fa.explanations.json';
import { type AppLanguage, t } from './i18n';

type Locale = AppLanguage;
type Props = {
  questionId: string;
  questionKa: string;
  optionsKa: Record<string, string>;
  language: Locale;
  examActive?: boolean;
  allowExamTranslation?: boolean;
  visibleExplanationOption?: string;
};

type QuestionTranslation = { question: string; options: Record<string, string> };
type TranslationResource = { translations: Record<string, QuestionTranslation> };
type TranslationOverrides = { translations: Record<string, Partial<QuestionTranslation> & { options?: Record<string, string> }> };
export function applyTranslationOverrides(base: TranslationResource, overrides: TranslationOverrides): TranslationResource {
  const translations = { ...base.translations };
  for (const [id, override] of Object.entries(overrides.translations)) {
    const current = translations[id] || { question: '', options: {} };
    translations[id] = { question: override.question || current.question, options: { ...current.options, ...override.options } };
  }
  return { translations };
}
const enData = applyTranslationOverrides(english as TranslationResource, englishOverrides as TranslationOverrides);
const faData = applyTranslationOverrides(persian as TranslationResource, persianOverrides as TranslationOverrides);
export function applyExplanationOverrides(
  base: { items: Record<string, Record<string, { translation: string }>> },
  overrides: { items: Record<string, Record<string, { translation: string }>> },
) {
  const items = { ...base.items };
  for (const [id, options] of Object.entries(overrides.items)) {
    items[id] = { ...items[id] };
    for (const [letter, entry] of Object.entries(options)) {
      items[id][letter] = { ...items[id][letter], ...entry };
    }
  }
  return { items };
}
const faExplanationData = applyExplanationOverrides(
  persianExplanations as { items: Record<string, Record<string, { translation: string }>> },
  persianExplanationOverrides as { items: Record<string, Record<string, { translation: string }>> },
);

export function TranslationAid({ questionId, questionKa, optionsKa, language, examActive = false, allowExamTranslation = false, visibleExplanationOption }: Props) {
  const [open, setOpen] = useState(false);
  const record = (language === 'fa' ? faData : enData).translations[questionId];
  const disabledForExam = examActive && !allowExamTranslation;
  const hasGloss = Boolean(record?.question && Object.keys(optionsKa).every(key => record.options?.[key]));

  return <div className="translation-aid">
    <button type="button" className="translation-toggle" aria-expanded={open} aria-controls={`translation-${questionId}`} disabled={disabledForExam || !hasGloss} onClick={() => setOpen(value => !value)}>
      {t(open ? 'Hide translation' : 'Translate', language)}
    </button>
    {disabledForExam && <span className="translation-note">{t('Translation is disabled during the timed exam.', language)}</span>}
    {!hasGloss && <span className="translation-note">{t('Translation unavailable.', language)}</span>}
    {open && record && <div id={`translation-${questionId}`} className="translation-interlinear" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <div className="translation-aid-label">{t('Translation aid', language)}</div>
      <div className="gloss-line"><span lang="ka" dir="ltr">{questionKa}</span><span>{record.question}</span></div>
      {Object.entries(optionsKa).map(([letter, text]) => <div className="gloss-line gloss-option" key={letter}><b lang="ka" dir="ltr">{letter}</b><span lang="ka" dir="ltr">{text}</span><span>{record.options[letter]}</span></div>)}
      {language === 'fa' && visibleExplanationOption && faExplanationData.items[questionId]?.[visibleExplanationOption]?.translation && <div className="gloss-explanation"><strong>{t('Explanation translation', language)}</strong><p>{faExplanationData.items[questionId][visibleExplanationOption].translation}</p></div>}
    </div>}
  </div>;
}
