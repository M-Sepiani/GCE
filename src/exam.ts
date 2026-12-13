export type Section = 'language' | 'history' | 'law';
export type Question = {id:string;section:Section;number_in_source:string|number;question_ka:string;header_question_ka?:string;header_question_en?:string;header_question_fa?:string;options_ka:Record<string,string>;source_pdf:string;source_markdown:string;source_page:number|null;extraction_status:string};
export type Answer = {id:string;correct:string|null;answer_origin:'official_key';status:'official_baseline'};
export type Item = Question & {answer:Answer};
export function seededRandom(seed:number){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296}}
export function seededSample<T>(items:T[],n:number,seed:number):T[]{if(n>items.length)throw new Error('Sample exceeds bank size');const a=[...items],r=seededRandom(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)}
export function pageSlice<T>(items:T[],page:number,pageSize=10):T[]{if(!Number.isInteger(page)||page<1||!Number.isInteger(pageSize)||pageSize<1)throw new Error('Invalid pagination values');return items.slice((page-1)*pageSize,page*pageSize)}
export type Grade={correct:number;wrong:number;ungraded:number;min:number;max:number;result:'pass'|'fail'|'pending'};
export function grade(items:Item[],responses:Record<string,string>,passMark=7):Grade{let correct=0,wrong=0,ungraded=0;for(const q of items){if(q.answer.correct===null){ungraded++;continue}if(responses[q.id]===q.answer.correct)correct++;else wrong++}const min=correct,max=correct+ungraded;return{correct,wrong,ungraded,min,max,result:min>=passMark?'pass':max<passMark?'fail':'pending'}}
export type ExamResult='pass'|'fail'|'pending';
export function aggregateResult(results:ExamResult[]):ExamResult{if(results.length===0)return'pending';if(results.every(result=>result==='pass'))return'pass';if(results.some(result=>result==='fail'))return'fail';return'pending'}
export function composeExam(bank:Item[],order:readonly Section[],count:number,seed:number):Item[]{if(!Number.isInteger(count)||count<1||new Set(order).size!==order.length)throw new Error('Invalid exam configuration');return order.flatMap((section,index)=>seededSample(bank.filter(q=>q.section===section),count,seed+index*97))}
