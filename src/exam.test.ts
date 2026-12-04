import {describe,expect,it} from 'vitest';
import {grade,seededSample,type Item} from './exam';
const item=(id:string,correct:string|null):Item=>({id,section:'law',number_in_source:1,question_ka:'q',options_ka:{'ა':'1','ბ':'2','გ':'3','დ':'4'},source_pdf:'bank.pdf',source_markdown:'bank.md',source_page:1,extraction_status:'clean',answer:{id,correct,answer_origin:'official_key',status:'verified',confidence:'high'}});
describe('exam core',()=>{
 it('samples exactly n distinct records reproducibly',()=>{const bank=Array.from({length:50},(_,i)=>item(String(i),'ა'));expect(seededSample(bank,10,42)).toEqual(seededSample(bank,10,42));expect(new Set(seededSample(bank,10,42).map(x=>x.id)).size).toBe(10)});
 it('passes at 7 correct in a section',()=>{const xs=[...Array.from({length:7},(_,i)=>item(String(i),'ა')),...Array.from({length:3},(_,i)=>item('w'+i,'ბ'))];const r=grade(xs,Object.fromEntries(xs.slice(0,7).map(x=>[x.id,'ა'])));expect(r.result).toBe('pass')});
 it('keeps outcome pending when undetermined items could change pass status',()=>{const xs=[...Array.from({length:6},(_,i)=>item(String(i),'ა')),...Array.from({length:4},(_,i)=>item('u'+i,null))];expect(grade(xs,Object.fromEntries(xs.slice(0,6).map(x=>[x.id,'ა']))).result).toBe('pending')});
 it('fails when even all undetermined answers cannot reach the pass mark',()=>{const xs=[...Array.from({length:5},(_,i)=>item(String(i),'ა')),...Array.from({length:5},(_,i)=>item('u'+i,null))];expect(grade(xs,{}).result).toBe('fail')});
});
