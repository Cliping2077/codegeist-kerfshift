import {planRequest} from './planner.mjs';
import {sample,solve} from './engine.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const eq=assert.deepStrictEqual;
const args={mode:'jira',issueKeys:'EX-41, EX-42, EX-43',stockMm:3000,kerfMm:3};
function mock(key) {
  const j=sample(1).jobs.find(j=>j.key===key);
  return {key,id:key.slice(3),fields:{project:{id:'12'},updated:'2026-12-18T12:00:00Z',status:{statusCategory:{key:'new'}},
    description:{type:'doc',version:1,content:['Private prose','RAIL/1 '+j.sku+' '+j.mm.join(',')].map(text=>({type:'paragraph',content:[{type:'text',text}]}))}}};
}
test('sample touches no issue',async()=>{
  let hits=0;const r=await planRequest({mode:'sample-plus-one',offcutMm:600},()=>hits++);
  eq(hits,0);eq(r,{ok:true,source:'SAMPLE',plan:solve(sample(1,600))});
});
test('two reads and no live prose in tool output',async()=>{
  let n=0; const r=await planRequest({...args,offcutMm:600,offcutSku:'AL20-BK'},k=>{n++;return mock(k)});
  eq(n,6);eq(r,{ok:true,source:'JIRA',plan:solve(sample(1,600))});
});
test('no partial output on lost access during reread',async()=>{
  let n=0;eq(await planRequest(args,k=>{if(++n===5)throw Error('secret');return mock(k)}),{ok:false,code:'UNAVAILABLE'});
});
test('changed timestamp prevents export',async()=>{
  let n=0;eq(await planRequest(args,k=>{const a=mock(k);if(++n===6)a.fields.updated='2026-12-19T12:00:00Z';return a}),{ok:false,code:'CHANGED'});
});
test('changed demand prevents export even with same timestamp',async()=>{
  let n=0;eq(await planRequest(args,k=>{const a=mock(k);if(++n===6)a.fields.description.content[1].content[0].text='RAIL/1 AL20-BK 300';return a}),{ok:false,code:'CHANGED'});
});
test('no silent sample fallback or empty inputs',async()=>{
  for(const a of [{},{...args,issueKeys:'project=ABC'},{...args,mode:'sample'},{...args,offcutMm:600}]) {
    let n=0;const r=await planRequest(a,()=>n++);eq(r.ok,false);eq(n,0);
  }
});
