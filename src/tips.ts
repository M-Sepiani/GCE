import type {Item,Section} from './exam';

export type TipQuestion={id:string;section:Section;question_ka:string};
export type TemplateDefinition={id:string;pattern_ka:string;romanization:string;english_gloss:string;needle:string;source_registry_id:string};
export const TEMPLATE_DEFINITIONS:TemplateDefinition[]=[
 {id:'which',pattern_ka:'რომელი …?',romanization:'romeli …?',english_gloss:'Which …? (gloss aid)',needle:'რომელი',source_registry_id:'dictionary-which'},
 {id:'who',pattern_ka:'ვინ …?',romanization:'vin …?',english_gloss:'Who …? (gloss aid)',needle:'ვინ',source_registry_id:'dictionary-who'},
 {id:'where',pattern_ka:'სად …?',romanization:'sad …?',english_gloss:'Where …? (gloss aid)',needle:'სად',source_registry_id:'dictionary-where'},
 {id:'when',pattern_ka:'როდის …?',romanization:'rodis …?',english_gloss:'When …? (gloss aid)',needle:'როდის',source_registry_id:'dictionary-when'},
 {id:'how-many',pattern_ka:'რამდენი …?',romanization:'ramdeni …?',english_gloss:'How many / how much? (gloss aid)',needle:'რამდენი',source_registry_id:'dictionary-many'},
 {id:'correct-statement',pattern_ka:'\u10db\u10d0\u10e0\u10d7\u10d4\u10d1\u10e3\u10da\u10d8',romanization:'martebuli',english_gloss:'Correct / valid (gloss aid)',needle:'\u10db\u10d0\u10e0\u10d7\u10d4\u10d1\u10e3\u10da\u10d8',source_registry_id:'dictionary-right'},
 {id:'false-statement',pattern_ka:'\u10db\u10ea\u10d3\u10d0\u10e0\u10d8',romanization:'mtsdari',english_gloss:'False / wrong (gloss aid)',needle:'\u10db\u10ea\u10d3\u10d0\u10e0\u10d8',source_registry_id:'dictionary-bad'},
 {id:'fill-blank',pattern_ka:'----------',romanization:'blank marker',english_gloss:'Complete the sentence',needle:'----------',source_registry_id:'exam-language-pdf'},
];

export type FocusTopic={id:string;section:Section;label:string;needles:string[]};
const FOCUS_TOPICS:FocusTopic[]=[
 {id:'history-century',section:'history',label:'Century wording',needles:['\u10e1\u10d0\u10e3\u10d9\u10e3\u10dc']},
 {id:'history-rulers',section:'history',label:'Named ruler forms',needles:['\u10d3\u10d0\u10d5\u10d8\u10d7','\u10d7\u10d0\u10db\u10d0\u10e0','\u10d5\u10d0\u10ee\u10e2\u10d0\u10dc\u10d2','\u10d2\u10d8\u10dd\u10e0\u10d2']},
 {id:'history-royalty',section:'history',label:'King / royal rule wording',needles:['\u10db\u10d4\u10e4\u10d4','\u10e1\u10d0\u10db\u10d4\u10e4\u10dd']},
 {id:'law-constitution',section:'law',label:'Constitution wording',needles:['\u10d9\u10dd\u10dc\u10e1\u10e2\u10d8\u10e2\u10e3\u10ea']},
 {id:'law-rights',section:'law',label:'Rights wording',needles:['\u10e3\u10e4\u10da\u10d4\u10d1']},
 {id:'law-parliament',section:'law',label:'Parliament wording',needles:['\u10de\u10d0\u10e0\u10da\u10d0\u10db\u10d4\u10dc\u10e2']},
];
export function measureFocusTopics(bank:TipQuestion[]){return FOCUS_TOPICS.map(topic=>{const hits=bank.filter(q=>q.section===topic.section&&topic.needles.some(needle=>q.question_ka.includes(needle)));return{...topic,count:hits.length,exampleIds:hits.slice(0,3).map(q=>q.id)}})}
export function measureRepeatedStems(bank:Item[]){
 const groups=new Map<string,Item[]>();
 for(const question of bank){const key=`${question.section}\u0000${question.question_ka}`;groups.set(key,[...(groups.get(key)||[]),question])}
 return [...groups.values()].filter(items=>items.length>1).map(items=>({section:items[0].section,stem:items[0].question_ka,count:items.length,distinctOptionSets:new Set(items.map(item=>JSON.stringify(Object.entries(item.options_ka)))).size,markedLetters:[...new Set(items.map(item=>item.answer.correct).filter((value):value is string=>value!==null))].sort(),ids:items.map(item=>item.id)})).sort((a,b)=>b.count-a.count)
}

export function measureTemplates(bank:TipQuestion[]){
 return TEMPLATE_DEFINITIONS.map(template=>{
  const hits=bank.filter(question=>question.question_ka.includes(template.needle));
  return {...template,total:hits.length,bySection:(['language','history','law'] as Section[]).map(section=>({section,count:hits.filter(question=>question.section===section).length})),exampleIds:hits.slice(0,5).map(question=>question.id)};
 });
}

export function vocabularyExamples(entries:{question_ids:string[]}[]){
 return entries.map(entry=>entry.question_ids.slice(0,5));
}
