import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import english from '../data/translations/en.json';
import persian from '../data/translations/fa.json';
import persianExplanations from '../data/translations/fa.explanations.json';
import englishOverrides from '../data/translations/manual-overrides.en.json';
import persianOverrides from '../data/translations/manual-overrides.fa.json';
import persianExplanationOverrides from '../data/translations/manual-overrides.fa.explanations.json';
import georgianGlossary from '../data/translations/glossary.ka.json';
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
const wordGlossary = georgianGlossary.entries as Record<string, { en: string; fa: string; sourceUrl: string }>;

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
  const [activeWord, setActiveWord] = useState<string | null>(null);
  const [localGeorgianVoice, setLocalGeorgianVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const updateVoice = () => setLocalGeorgianVoice(
      window.speechSynthesis.getVoices().find(voice => voice.localService && /^ka(?:-|$)/i.test(voice.lang)) || null,
    );
    updateVoice();
    window.speechSynthesis.addEventListener('voiceschanged', updateVoice);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', updateVoice);
  }, []);
  const record = (language === 'fa' ? faData : enData).translations[questionId];
  const disabledForExam = examActive && !allowExamTranslation;
  const hasGloss = Boolean(record?.question && Object.keys(optionsKa).every(key => record.options?.[key]));
  const playPronunciation = (text: string) => {
    if (!localGeorgianVoice || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = localGeorgianVoice;
    utterance.lang = localGeorgianVoice.lang;
    utterance.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  return <div className="translation-aid">
    <button type="button" className="translation-toggle" aria-expanded={open} aria-controls={`translation-${questionId}`} disabled={disabledForExam || !hasGloss} onClick={() => setOpen(value => !value)}>
      {t(open ? 'Hide translation' : 'Translate', language)}
    </button>
    {disabledForExam && <span className="translation-note">{t('Translation is disabled during the timed exam.', language)}</span>}
    {!hasGloss && <span className="translation-note">{t('Translation unavailable.', language)}</span>}
    {open && record && <div id={`translation-${questionId}`} className="translation-interlinear" lang={language} dir={language === 'fa' ? 'rtl' : 'ltr'}>
      <div className="translation-aid-label">{t('Translation aid', language)}</div>
      <div className="gloss-line"><div className="georgian-with-audio"><span lang="ka" dir="ltr"><GlossaryText text={questionKa} language={language} activeWord={activeWord} onToggle={setActiveWord} idPrefix={`${questionId}-question`} /></span><button type="button" className="pronounce-button" aria-label={t('Play Georgian pronunciation', language)} title={t('Play Georgian pronunciation', language)} disabled={!localGeorgianVoice} onClick={() => playPronunciation(questionKa)}><Volume2 size={15} aria-hidden="true"/></button></div><span>{record.question}</span></div>
      {Object.entries(optionsKa).map(([letter, text]) => <div className="gloss-line gloss-option" key={letter}><b lang="ka" dir="ltr">{letter}</b><div className="georgian-with-audio"><span lang="ka" dir="ltr"><GlossaryText text={text} language={language} activeWord={activeWord} onToggle={setActiveWord} idPrefix={`${questionId}-${letter}`} /></span><button type="button" className="pronounce-button" aria-label={t('Play Georgian pronunciation', language)} title={t('Play Georgian pronunciation', language)} disabled={!localGeorgianVoice} onClick={() => playPronunciation(text)}><Volume2 size={15} aria-hidden="true"/></button></div><span>{record.options[letter]}</span></div>)}
      {!localGeorgianVoice && <p className="translation-note" role="status">{t('No local Georgian voice is available.', language)}</p>}
      {language === 'fa' && visibleExplanationOption && faExplanationData.items[questionId]?.[visibleExplanationOption]?.translation && <div className="gloss-explanation"><strong>{t('Explanation translation', language)}</strong><p>{faExplanationData.items[questionId][visibleExplanationOption].translation}</p></div>}
    </div>}
  </div>;
}
