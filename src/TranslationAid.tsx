import { useState } from 'react';
import english from '../data/translations/en.json';
import persian from '../data/translations/fa.json';
import englishOverrides from '../data/translations/manual-overrides.en.json';
import persianOverrides from '../data/translations/manual-overrides.fa.json';
import georgianGlossary from '../data/translations/glossary.ka.json';
import { type AppLanguage, t } from './i18n';

type Locale = AppLanguage;
import type { ReactNode } from 'react';
type Props = {
  questionId: string;
  questionKa: string;
  optionsKa: Record<string, string>;
  language: Locale;
  examActive?: boolean;
  allowExamTranslation?: boolean;
  headerQuestionKa?: string;
  headerQuestionEn?: string;
  headerQuestionFa?: string;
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
const wordGlossary = georgianGlossary.entries as Record<string, { en: string; fa: string; sourceUrl: string }>;

function renderUnderlinedTranslation(text: string): ReactNode {
  const pattern = /<u>([\s\S]*?)<\/u>/gi;
  const parts: ReactNode[] = [];
  let offset = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    parts.push(text.slice(offset, match.index));
    parts.push(<u key={`${match.index}-${match[1]}`}>{match[1]}</u>);
    offset = match.index + match[0].length;
  }
  parts.push(text.slice(offset));
  return parts;
}

function GlossaryText({ text, language, activeWord, onToggle, idPrefix }: {
  text: string;
  language: Locale;
  activeWord: string | null;
  onToggle: (word: string | null) => void;
  idPrefix: string;
}) {
  const parts = text.split(/([\u10A0-\u10FF\u1C90-\u1CBF]+)/u);
  return <>
    {parts.map((part, index) => {
      const entry = wordGlossary[part];
      if (!entry) return <span key={index}>{part}</span>;
      const wordId = `${idPrefix}:${part}`;
      const expanded = activeWord === wordId;
      const popupId = `${idPrefix}-word-${index}`;
      return <button
        key={index}
        type="button"
        className="glossary-word"
        lang="ka"
        dir="ltr"
        aria-label={`${part}: ${entry[language]}`}
        aria-expanded={expanded}
        aria-describedby={expanded ? popupId : undefined}
        title={entry[language]}
        onClick={() => onToggle(expanded ? null : wordId)}
        onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onToggle(null); } }}
      >
        {part}{expanded && <span className="glossary-word-popup" id={popupId} role="tooltip" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>{entry[language]}</span>}
      </button>;
    })}
  </>;
}

export function TranslationAid({ questionId, questionKa, optionsKa, language, examActive = false, allowExamTranslation = false, headerQuestionKa, headerQuestionEn, headerQuestionFa }: Props) {
  const [open, setOpen] = useState(false);
  const [activeWord, setActiveWord] = useState<string | null>(null);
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
      {headerQuestionKa && <div className="gloss-line header-gloss-line"><span lang="ka" dir="ltr">{headerQuestionKa}</span><span>{language === 'fa' ? headerQuestionFa : headerQuestionEn}</span></div>}
      <div className="gloss-line"><span lang="ka" dir="ltr"><GlossaryText text={questionKa} language={language} activeWord={activeWord} onToggle={setActiveWord} idPrefix={`${questionId}-question`} /></span><span>{renderUnderlinedTranslation(record.question)}</span></div>
      {Object.entries(optionsKa).map(([letter, text]) => <div className="gloss-line gloss-option" key={letter}><b lang="ka" dir="ltr">{letter}</b><span lang="ka" dir="ltr"><GlossaryText text={text} language={language} activeWord={activeWord} onToggle={setActiveWord} idPrefix={`${questionId}-${letter}`} /></span><span>{record.options[letter]}</span></div>)}
    </div>}
  </div>;
}
