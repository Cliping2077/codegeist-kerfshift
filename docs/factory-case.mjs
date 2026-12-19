import assert from 'node:assert/strict';
import {solve,parseCard} from '../src/reference/engine.mjs';
import {scenario} from '../src/scenarios.mjs';
import {bounded} from '../src/budget.mjs';
const s=scenario('factory');
for(const [i,list] of ['1022,1022','1030,1030,1030,1030','1262,1262,1262,1262'].entries()){
  const card='RAIL/1 DYNA-AL '+list;
  const parsed=parseCard('DY-'+(i+11),{type:'doc',version:1,content:[{type:'paragraph',content:[{type:'text',text:card}]}]});
  assert.deepEqual(parsed,s.jobs[i]);
}
for(const [stockMm,kerfMm,threshold,bars] of [[5100,3,2050,3],[5100,0,2044,3],[6100,3,5149,2]]){
  const simulate=mm=>solve({...scenario('factory',mm),stockMm,kerfMm});
  const base=simulate(null);
  assert.equal(base.requiredMm,11212+10*kerfMm);
  assert.equal(base.minOffcutMm,threshold);
  assert.equal(simulate(threshold-1).newBars,bars);
  assert.equal(simulate(threshold).newBars,bars-1);
  console.log({stockMm,kerfMm,threshold,bars,with2050:simulate(2050).newBars});
}
let reads=0;
const reply=await bounded({mode:'sample-factory',offcutMm:2050,context:{jira:{issueKey:'DEMO-1'}}},async()=>{reads++});
assert.equal(reads,0);
assert.deepEqual(reply.plan,solve(scenario('factory',2050)));
assert.deepEqual(reply.plan.rescueIds,['DY-11#1','DY-11#2']);
assert.deepEqual(reply.plan.bars.map(b=>b.leftMm).sort((a,b)=>a-b),[0,40,968]);
