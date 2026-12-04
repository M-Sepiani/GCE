import type {Section} from './exam';

export type TipQuestion={id:string;section:Section;question_ka:string};
export type TemplateDefinition={id:string;pattern_ka:string;romanization:string;english_gloss:string;needle:string;source_registry_id:string};
export const TEMPLATE_DEFINITIONS:TemplateDefinition[]=[
 {id:'which',pattern_ka:'რომელი …?',romanization:'romeli …?',english_gloss:'Which …? (gloss aid)',needle:'რომელი',source_registry_id:'dictionary-which'},
 {id:'who',pattern_ka:'ვინ …?',romanization:'vin …?',english_gloss:'Who …? (gloss aid)',needle:'ვინ',source_registry_id:'dictionary-who'},
 {id:'where',pattern_ka:'სად …?',romanization:'sad …?',english_gloss:'Where …? (gloss aid)',needle:'სად',source_registry_id:'dictionary-where'},
 {id:'when',pattern_ka:'როდის …?',romanization:'rodis …?',english_gloss:'When …? (gloss aid)',needle:'როდის',source_registry_id:'dictionary-when'},
 {id:'how-many',pattern_ka:'რამდენი …?',romanization:'ramdeni …?',english_gloss:'How many / how much? (gloss aid)',needle:'რამდენი',source_registry_id:'dictionary-many'},
 {id:'fill-blank',pattern_ka:'----------',romanization:'blank marker',english_gloss:'Complete the sentence',needle:'----------',source_registry_id:'exam-language-pdf'},
];

export function measureTemplates(bank:TipQuestion[]){
 return TEMPLATE_DEFINITIONS.map(template=>{
  const hits=bank.filter(question=>question.question_ka.includes(template.needle));
  return {...template,total:hits.length,bySection:(['language','history','law'] as Section[]).map(section=>({section,count:hits.filter(question=>question.section===section).length})),exampleIds:hits.slice(0,5).map(question=>question.id)};
 });
}

export function vocabularyExamples(entries:{question_ids:string[]}[]){
 return entries.map(entry=>entry.question_ids.slice(0,5));
}
