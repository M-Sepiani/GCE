import { t } from './i18n';
﻿import {useMemo} from 'react';
import rawLessons from '../content/lessons.json';
import rawSources from '../data/source_registry.json';
import type {Item,Section} from './exam';
import {measureFocusTopics,measureRepeatedStems,measureTemplates,vocabularyExamples} from './tips';

type Vocabulary={surface_ka:string;romanization:string;english_gloss:string;bank_occurrences:number;question_ids:string[];source_registry_id:string};
const vocabulary=(rawLessons as {lessons:{vocabulary?:Vocabulary[]}[]}).lessons.flatMap(lesson=>lesson.vocabulary||[]);
const sources=(rawSources as {sources:{id:string;title:string;url:string|null}[]}).sources;
const sourceMap=new Map(sources.map(source=>[source.id,source]));
const names:Record<Section,string>={language:'Georgian language',history:'History of Georgia',law:'Fundamentals of law'};
const sections:Section[]=['language','history','law'];
type Template={id:string;pattern_ka:string;romanization:string;english_gloss:string;source_registry_id:string;total:number;bySection:{section:Section;count:number}[];exampleIds:string[]};
type FocusTopic={id:string;section:Section;label:string;count:number;exampleIds:string[]};
type RepeatedStem={section:Section;stem:string;count:number;distinctOptionSets:number;markedLetters:string[];ids:string[]};

export function TipsLearningPanel({bank,onOpenQuestion,language}:{bank:Item[];onOpenQuestion:(id:string)=>void;language:'en'|'fa'}){
 const templates=useMemo(()=>measureTemplates(bank),[bank]) as Template[];
 const wordExamples=vocabularyExamples(vocabulary);
 const topics=useMemo(()=>measureFocusTopics(bank),[bank]) as FocusTopic[];
 const repeatedStems=useMemo(()=>measureRepeatedStems(bank),[bank]) as RepeatedStem[];
 const taskCues=templates.filter(template=>template.id==='correct-statement'||template.id==='false-statement');
 const repeatedBySection=sections.map(section=>{
  const groups=repeatedStems.filter(group=>group.section===section);
  return{section,groups:groups.length,items:groups.reduce((sum,group)=>sum+group.count,0),example:groups[0]};
 });
 return <section className="content tips-learning">
  <div className="overline">{t("QUICK PATTERN GUIDE", language)}</div>
  <h2 className="tips-title">{t("Read the prompt before the choices.", language)}</h2>
  <p>{t("Inspired by the linked lesson's question-frame approach, this guide uses measured patterns from our own bank. Counts are literal searches in the question text; they can overlap and are not exam predictions.", language)}</p>
  <div className="tips-routine-grid">
   <article className="tips-routine-step"><span>01</span><strong>{t("Find the question word", language)}</strong><p>{t("Identify whether the prompt asks which, who, where, when, or how many. Use the linked examples to see each frame in its original context.", language)}</p></article>
   <article className="tips-routine-step"><span>02</span><strong>{t("Check the task direction", language)}</strong><p>{t("Before reading the choices, notice whether the prompt asks for a correct statement or a false one. These opposite cues both occur in the bank.", language)}</p></article>
   <article className="tips-routine-step"><span>03</span><strong>{t("Compare every choice", language)}</strong><p>{t("Match each option to the exact task. A repeated question stem does not guarantee the same choices or marked answer.", language)}</p></article>
  </div>
  <h2>{t("Question words and task cues", language)}</h2>
  <p>{t("Georgian wording and question counts come from the bank. Romanization and English glosses are learning aids. Example links open the exact bank question.", language)}</p>
  <div className="template-list">{templates.filter(template=>template.id!=='correct-statement'&&template.id!=='false-statement').map(template=>{
   const source=sourceMap.get(template.source_registry_id);
   return <article className="template-row" key={template.id}>
    <div className="template-heading"><strong lang="ka">{template.pattern_ka}</strong><code>{template.romanization}</code><span>{t(template.english_gloss, language)}</span><b>{template.total}  {t("prompts", language)}</b></div>
    <div className="template-counts">{template.bySection.map(item=><span key={item.section}>{t(names[item.section], language)}: {item.count}</span>)}</div>
    <div className="template-examples"><span>{t("Examples:", language)}</span>{template.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>
    {source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">{t("Gloss source:", language)} {t(source.title, language)}</a>}
   </article>
  })}</div>
  <section className="task-cue-panel">
   <div><h2>{t("Read ?correct? and ?false? twice", language)}</h2><p>{t("These are opposite tasks. Decide which one the question asks before selecting an option. Counts are exact spelling matches in question stems.", language)}</p></div>
   <div className="task-cue-grid">{taskCues.map(cue=>{const source=sourceMap.get(cue.source_registry_id);return <article className="task-cue-card" key={cue.id}><strong lang="ka">{cue.pattern_ka}</strong><code>{cue.romanization}</code><span>{t(cue.english_gloss, language)}</span><b>{cue.total}  {t("prompts", language)}</b><div className="template-examples"><span>{t("Examples:", language)}</span>{cue.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>{source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">{t("Dictionary:", language)} {t(source.title, language)}</a>}</article>})}</div>
  </section>
  <h2>{t("Repeated stems: check the choices again", language)}</h2>
  <p>{t("The bank reuses some exact question text with different option sets. The figures below group identical question wording within each section; they do not merge or alter the questions.", language)}</p>
  <div className="repeat-stem-grid">{repeatedBySection.map(summary=><article className="repeat-stem-card" key={summary.section}><span>{names[summary.section]}</span><strong>{summary.items}  {t("questions in", language)} {summary.groups}  {t("repeated", language)} {t(summary.groups===1?'stem group':'stem groups',language)}</strong>{summary.example&&<><p>{t("Largest group:", language)} {summary.example.count}  {t("matching stems and", language)} {summary.example.distinctOptionSets}  {t("distinct ordered option sets. Marked answer letters in this group:", language)} {summary.example.markedLetters.join(', ')}.</p><div className="template-examples"><span>{t("Examples:", language)}</span>{summary.example.ids.slice(0,5).map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div></>}</article>)}</div>
  <h2>{t("Bank hotspots to review first", language)}</h2>
  <p>{t("Each number is a literal substring search in question text, not a complete topic classification. Counts may overlap. They show where these exact terms recur, not how likely a topic is to appear on your exam.", language)}</p>
  <div className="focus-topic-grid">{topics.map(topic=><article className="focus-topic-card" key={topic.id}><span>{t(names[topic.section], language)}</span><strong>{topic.label}</strong><b>{topic.count}  {t("question stems", language)}</b><div className="template-examples"><span>{t("Examples:", language)}</span>{topic.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div></article>)}</div>
  <h2>{t("Frequent language words", language)}</h2>
  <p>{t("Surface-form counts from language question text and options. A word's English gloss is a short dictionary aid, not a full translation.", language)}</p>
  <div className="template-list">{vocabulary.map((word,index)=>{
   const source=sourceMap.get(word.source_registry_id);
   return <article className="template-row word-row" key={word.surface_ka}>
    <div className="template-heading"><strong lang="ka">{word.surface_ka}</strong><code>{word.romanization}</code><span>{t(word.english_gloss, language)} <small>{t("(gloss aid)", language)}</small></span><b>{word.bank_occurrences}  {t("occurrences", language)}</b></div>
    <div className="template-examples"><span>{t("Examples:", language)}</span>{wordExamples[index].map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>
    {source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">{t("Dictionary source:", language)} {t(source.title, language)}</a>}
   </article>
  })}</div>
 </section>
}
