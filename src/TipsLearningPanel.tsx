import {useMemo} from 'react';
import rawLessons from '../content/lessons.json';
import rawSources from '../data/source_registry.json';
import type {Item,Section} from './exam';
import {measureTemplates,vocabularyExamples} from './tips';

type Vocabulary={surface_ka:string;romanization:string;english_gloss:string;bank_occurrences:number;question_ids:string[];source_registry_id:string};
const vocabulary=(rawLessons as {lessons:{vocabulary?:Vocabulary[]}[]}).lessons.flatMap(lesson=>lesson.vocabulary||[]);
const sources=(rawSources as {sources:{id:string;title:string;url:string|null}[]}).sources;
const sourceMap=new Map(sources.map(source=>[source.id,source]));
const names:Record<Section,string>={language:'Language',history:'History',law:'Law'};

export function TipsLearningPanel({bank,onOpenQuestion}:{bank:Item[];onOpenQuestion:(id:string)=>void}){
 const templates=useMemo(()=>measureTemplates(bank),[bank]);
 const wordExamples=vocabularyExamples(vocabulary);
 return <section className="content tips-learning">
  <div className="overline">QUICK PATTERN GUIDE</div>
  <h2>Question templates</h2>
  <p>Counts are exact word matches in question text and can overlap. Georgian forms are from the bank; romanization and English glosses are learning aids.</p>
  <div className="template-list">{templates.map(template=>{
   const source=sourceMap.get(template.source_registry_id);
   return <article className="template-row" key={template.id}>
    <div className="template-heading"><strong lang="ka">{template.pattern_ka}</strong><code>{template.romanization}</code><span>{template.english_gloss}</span><b>{template.total} prompts</b></div>
    <div className="template-counts">{template.bySection.map(item=><span key={item.section}>{names[item.section]}: {item.count}</span>)}</div>
    <div className="template-examples"><span>Examples:</span>{template.exampleIds.map(id=><button className="text-button" key={id} onClick={()=>onOpenQuestion(id)}>{id}</button>)}</div>
    {source?.url&&<a className="template-source" href={source.url} target="_blank" rel="noreferrer">Gloss source: {source.title}</a>}
   </article>
  })}</div>
  <h2>Frequent language words</h2>
  <p>Surface-form counts from language question text and options. A word’s English gloss is a short dictionary aid, not a full translation.</p>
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
