import {useMemo} from 'react';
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

export function TipsLearningPanel({bank,onOpenQuestion}:{bank:Item[];onOpenQuestion:(id:string)=>void}){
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
  <div className="overline">QUICK PATTERN GUIDE</div>
  <h2 className="tips-title">Read the prompt before the choices.</h2>
  <p>Inspired by the linked lesson's question-frame approach, this guide uses measured patterns from our own bank. Counts are literal searches in the question text; they can overlap and are not exam predictions.</p>
  <div className="tips-routine-grid">
   <article className="tips-routine-step"><span>01</span><strong>Find the question word</strong><p>Identify whether the prompt asks which, who, where, when, or how many. Use the linked examples to see each frame in its original context.</p></article>
   <article className="tips-routine-step"><span>02</span><strong>Check the task direction</strong><p>Before reading the choices, notice whether the prompt asks for a correct statement or a false one. These opposite cues both occur in the bank.</p></article>
   <article className="tips-routine-step"><span>03</span><strong>Compare every choice</strong><p>Match each option to the exact task. A repeated question stem does not guarantee the same choices or marked answer.</p></article>
  </div>
  <h2>Question words and task cues</h2>
  <p>Georgian wording and question counts come from the bank. Romanization and English glosses are learning aids. Example links open the exact bank question.</p>
  <div className="template-list">{templates.filter(template=>template.id!=='correct-statement'&&template.id!=='false-statement').map(template=>{
   const source=sourceMap.get(template.source_registry_id);
   return <article className="template-row" key={template.id}>
    <div className="template-heading"><strong lang="ka">{template.pattern_ka}</strong><code>{template.romanization}</code><span>{template.english_gloss}</span><b>{template.total} prompts</b></div>
    <div className="template-counts">{template.bySection.map(item=><span key={item.section}>{names[item.section]}: {item.count}</span>)}</div>
    <div className="template-examples"><span>Examples:</span>{template.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>
    {source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">Gloss source: {source.title}</a>}
   </article>
  })}</div>
  <section className="task-cue-panel">
   <div><h2>Read ?correct? and ?false? twice</h2><p>These are opposite tasks. Decide which one the question asks before selecting an option. Counts are exact spelling matches in question stems.</p></div>
   <div className="task-cue-grid">{taskCues.map(cue=>{const source=sourceMap.get(cue.source_registry_id);return <article className="task-cue-card" key={cue.id}><strong lang="ka">{cue.pattern_ka}</strong><code>{cue.romanization}</code><span>{cue.english_gloss}</span><b>{cue.total} prompts</b><div className="template-examples"><span>Examples:</span>{cue.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>{source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">Dictionary: {source.title}</a>}</article>})}</div>
  </section>
  <h2>Repeated stems: check the choices again</h2>
  <p>The bank reuses some exact question text with different option sets. The figures below group identical question wording within each section; they do not merge or alter the questions.</p>
  <div className="repeat-stem-grid">{repeatedBySection.map(summary=><article className="repeat-stem-card" key={summary.section}><span>{names[summary.section]}</span><strong>{summary.items} questions in {summary.groups} repeated {summary.groups===1?'stem group':'stem groups'}</strong>{summary.example&&<><p>Largest group: {summary.example.count} matching stems and {summary.example.distinctOptionSets} distinct ordered option sets. Marked answer letters in this group: {summary.example.markedLetters.join(', ')}.</p><div className="template-examples"><span>Examples:</span>{summary.example.ids.slice(0,5).map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div></>}</article>)}</div>
  <h2>Bank hotspots to review first</h2>
  <p>Each number is a literal substring search in question text, not a complete topic classification. Counts may overlap. They show where these exact terms recur, not how likely a topic is to appear on your exam.</p>
  <div className="focus-topic-grid">{topics.map(topic=><article className="focus-topic-card" key={topic.id}><span>{names[topic.section]}</span><strong>{topic.label}</strong><b>{topic.count} question stems</b><div className="template-examples"><span>Examples:</span>{topic.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div></article>)}</div>
  <h2>Frequent language words</h2>
  <p>Surface-form counts from language question text and options. A word's English gloss is a short dictionary aid, not a full translation.</p>
  <div className="template-list">{vocabulary.map((word,index)=>{
   const source=sourceMap.get(word.source_registry_id);
   return <article className="template-row word-row" key={word.surface_ka}>
    <div className="template-heading"><strong lang="ka">{word.surface_ka}</strong><code>{word.romanization}</code><span>{word.english_gloss} <small>(gloss aid)</small></span><b>{word.bank_occurrences} occurrences</b></div>
    <div className="template-examples"><span>Examples:</span>{wordExamples[index].map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>
    {source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">Dictionary source: {source.title}</a>}
   </article>
  })}</div>
 </section>
}
