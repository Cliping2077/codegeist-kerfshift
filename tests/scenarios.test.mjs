import test from 'node:test';
import assert from 'node:assert/strict';
import * as inputs from '../ui/inputs.mjs';
import {describe,sheet} from '../ui/plan.mjs';
import {bounded} from '../src/budget.mjs';

for(const [kind,total,threshold,ids] of [
 ['pair',6020,220,['EX-41#2','EX-42#2']],
 ['frames',4446,453,['FR-350#1']],
 ['factory',11242,2050,['DY-11#1','DY-11#2']]
]){
 test(kind+' has a sharp threshold and traceable pieces',async()=>{
  const f=inputs.initial(false,kind);
  const before=inputs.preview({...f,rem:String(threshold-1)}).plan;
  const after=inputs.preview({...f,rem:String(threshold)}).plan;
  assert.equal(before.requiredMm,total);
  assert.deepEqual([before.newBars,after.newBars,after.minOffcutMm],[3,2,threshold]);
  assert.deepEqual(after.rescueIds,ids);
  assert.equal(after.bars.at(-1).leftMm,0);
  assert.deepEqual(inputs.offcutOptions(f,before),['',String(threshold-1),String(threshold)]);
  for(const id of ids)assert.ok(sheet(after,'SAMPLE','now').includes(id+' -> offcut'));
  if(kind==='pair')assert.match(describe(after,threshold)[1],/ move to /);
  const edit=structuredClone(f);edit.parts[0][1]='101';
  assert.notEqual(inputs.preview(edit).plan.requiredMm,total);
  assert.equal(inputs.preview(f).plan.requiredMm,total);
 });
 test(kind+' agent ignores Rovo page context and rejects live Jira inputs in samples',async()=>{
  let count=0;
  const run=args=>bounded({mode:'sample-'+kind,offcutMm:threshold,...args},async()=>{count++;throw Error('No sample read')});
  const response=await run({});
  assert.equal(response.source,'SAMPLE');
  assert.deepEqual(response.plan,inputs.preview({...inputs.initial(false,kind),rem:String(threshold)}).plan);
  const context={cloudId:'synthetic-site',moduleKey:'plan-rails',jira:{issueKey:'AA-99',issueId:99}};
  for(const payload of [{context},{context,issueKeys:'',offcutSku:''},{context:{confluence:{contentId:'7'}}},{context:{issueKeys:'AA-1',stockMm:4000},invocationId:'ignored'}]){
   assert.deepEqual(await run(payload),response);
  }
  for(const args of [{issueKeys:'AA-1'},{stockMm:2000},{kerfMm:3},{kerfMm:0},{offcutSku:'AL20-BK'}]){
   assert.deepEqual(await run({context,...args}),{ok:false,code:'SAMPLE_ONLY'});
  }
  assert.equal((await run({context,offcutMm:0})).ok,false);
  assert.equal(count,0);
 });
}
test('Threshold shortcuts recalculate for edits without invalid zero or bogus sizes',()=>{
 const f=inputs.initial(false,'pair');
 f.parts[0][1]='108';
 const p=inputs.preview(f).plan;
 assert.deepEqual(inputs.offcutOptions(f,p),['','220','221']);
 assert.deepEqual(inputs.offcutOptions(f,{minOffcutMm:1}),['','1']);
 assert.deepEqual(inputs.offcutOptions(f,undefined),['']);
});
test('Editing the job or stock clears the previous compatibility confirmation',()=>{
 const f={...inputs.initial(true),keys:'CH-2',confirmed:true};
 assert.equal(inputs.editedField(f,'keys','CH-3').confirmed,false);
 assert.equal(inputs.editedField(f,'sku','a').confirmed,false);
 assert.equal(inputs.editedField(f,'sku','a').sku,'A');
});
