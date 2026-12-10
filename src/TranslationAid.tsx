import { useState } from 'react';
import english from '../data/translations/en.json';
import persian from '../data/translations/fa.json';
import persianExplanations from '../data/translations/fa.explanations.json';
import { t } from './i18n';

type Locale = 'en' | 'fa';
type Props = {
  questionId: string;
  questionKa: string;
  optionsKa: Record<string, string>;
  language: Locale;
  examActive?: boolean;
  allowExamTranslation?: boolean;
  visibleExplanationOption?: string;
};

const enData = english as { translations: Record<string, { question: string; options: Record<string, string> }> };
const faData = persian as { translations: Record<string, { question: string; options: Record<string, string> }> };
const faExplanationData = persianExplanations as { items: Record<string, Record<string, { translation: string }>> };

export function TranslationAid({ questionId, questionKa, optionsKa, language, examActive = false, allowExamTranslation = false, visibleExplanationOption }: Props) {
  const [open, setOpen] = useState(false);
  const record = (language === 'fa' ? faData : enData).translations[questionId];
  const disabledForExam = examActive && !allowExamTranslation;
  const hasGloss = Boolean(record?.question && Object.keys(optionsKa).every(key => record.options?.[key]));

  return <div className="translation-aid">
    <button type="button" className="translation-toggle" aria-expanded={open} aria-controls={`translation-${questionId}`} disabled={disabledForExam || !hasGloss} onClick={() => setOpen(value => !value)}>
      {open ? (language === 'fa' ? 'پنهان‌کردن ترجمه' : t('Hide translation', language)) : (language === 'fa' ? 'ترجمه' : t('Translate', language))}
    </button>
    {disabledForExam && <span className="translation-note">{language === 'fa' ? 'ترجمه در آزمون زمان‌دار غیرفعال است.' : 'Translation is disabled during the timed exam.'}</span>}
    {!hasGloss && <span className="translation-note">{language === 'fa' ? 'ترجمه‌ای موجود نیست.' : 'Translation unavailable.'}</span>}
    {open && record && <div id={`translation-${questionId}`} className="translation-interlinear" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <div className="translation-aid-label">{language === 'fa' ? 'راهنمای ترجمه' : 'Translation aid'}</div>
      <div className="gloss-line"><span lang="ka" dir="ltr">{questionKa}</span><span>{record.question}</span></div>
      {Object.entries(optionsKa).map(([letter, text]) => <div className="gloss-line gloss-option" key={letter}><b lang="ka" dir="ltr">{letter}</b><span lang="ka" dir="ltr">{text}</span><span>{record.options[letter]}</span></div>)}
      {language === 'fa' && visibleExplanationOption && faExplanationData.items[questionId]?.[visibleExplanationOption]?.translation && <div className="gloss-explanation"><strong>ترجمهٔ توضیح</strong><p>{faExplanationData.items[questionId][visibleExplanationOption].translation}</p></div>}
    </div>}
  </div>;
}
