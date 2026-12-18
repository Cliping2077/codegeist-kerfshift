// Frozen specification v1. Node >=22. No Forge, dates, network or random seeds from the host.
import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,sample,readBatch,parseCard,PlanError} from './engine.mjs';
const eq=assert.deepStrictEqual;
const fails=(code,f)=>assert.throws(f,e=>e instanceof PlanError && e.code===code);
function simple(mm,rem=null) {
  return {jobs:[{key:'AB-1',sku:'P',mm}],stockMm:100,kerfMm:0,offcut:rem===null?null:{sku:'P',mm:rem}};
}
function checkPlan(x,r){
  const pieces=x.jobs.flatMap(j=>j.mm.map((mm,i)=>[j.key+'#'+(i+1),mm]));
  eq(r.bars.flatMap(b=>b.parts.map(p=>[p.id,p.mm])).sort(),pieces.sort());
  eq(r.bars.filter(b=>b.type==='new').length,r.newBars);
  eq(r.bars.length,r.newBars+r.offcutGain);
  eq(r.pooledBars,r.newBars+r.offcutGain);
  eq(r.separateBars,r.pooledBars+r.poolingGain);
  assert.ok(r.poolingGain>=0 && [0,1].includes(r.offcutGain));
  for(const b of r.bars){
    assert.ok(b.parts.length&&b.leftMm>=0);
    eq(b.capacityMm,b.type==='new'?x.stockMm:x.offcut.mm);
    eq(b.usedMm,b.parts.reduce((n,p)=>n+p.mm+x.kerfMm,0));
    eq(b.leftMm+b.usedMm,b.capacityMm);
    for(const p of b.parts){eq(p.usedMm,p.mm+x.kerfMm);eq(p.id.split('#')[0],p.key)}
  }
  eq(r.finishedMm,pieces.reduce((n,[,mm])=>n+mm,0));
  eq(r.allowanceMm,pieces.length*x.kerfMm);
  eq(r.finishedMm+r.allowanceMm,r.requiredMm);
  eq(r.requiredMm+r.remainderMm,r.newBars*x.stockMm+(r.offcutGain?x.offcut.mm:0));
}
test('separate 3 vs pooled 2, including six allowances',()=>{
  const p=solve(sample());
  eq([p.separateBars,p.pooledBars,p.newBars,p.finishedMm,p.allowanceMm,p.remainderMm,p.minOffcutMm],[3,2,2,5982,18,0,null]);
  eq(p.bars.map(b=>b.parts.map(t=>t.usedMm)),[[1800,600,600],[1500,900,600]]);
  checkPlan(sample(),p);
});
test('one millimetre forces a third new bar',()=>{
  const p=solve(sample(1));eq([p.requiredMm,p.newBars,p.minOffcutMm,p.rescueIds],[6001,3,600,['EX-42#2']]);
});
for(const [mm,n] of [[599,3],[600,2],[601,2],[2999,2]]) test('offcut '+mm,()=>{
  const x=sample(1,mm),p=solve(x); eq(p.newBars,n);checkPlan(x,p);
  if(n===2)eq(p.bars.at(-1).parts.map(t=>t.id),['EX-42#2']);
});
test('unused offcut is left intact',()=>eq(solve(sample(0,1000)),solve(sample())));
test('only one offcut, even if the same length repeats',()=>eq(solve(simple([70,70,70],70)).newBars,2));
test('several items may be needed on the offcut',()=>{
  const p=solve(simple([60,60,60,60],99));eq(p.minOffcutMm,60);
  const q=solve(simple([80,80,30,30],60));eq([q.minOffcutMm,q.rescueIds.length,q.newBars],[60,2,2]);
});
test('an exact full bar has no shorter substitute',()=>eq(solve(simple([100])).minOffcutMm,null));
test('a small sum does not imply a packing',()=>eq(solve(simple([51,51,51])).newBars,3));
test('solves a first-fit decreasing counterexample',()=>eq(solve(simple([60,50,30,20,20,20])).newBars,2));
test('no input mutation or output aliasing, canonical job order',()=>{
  const a=sample(1,600),b=structuredClone(a),r=solve(a);
  eq(a,b);b.jobs.reverse();eq(solve(b),r);r.bars[0].parts[0].mm=2;eq(a,sample(1,600));
});
test('12 part boundary and duplicates',()=>{const x=simple(Array(12).fill(50));eq(solve(x).newBars,6);checkPlan(x,solve(x))});
for(const [name,code,edit] of [
 ['mixed jobs','MIXED_SKU',x=>x.jobs[2].sku='OTHER'],
 ['wrong finish','MIXED_SKU',x=>x.offcut.sku='OTHER'],
 ['zero','LENGTH',x=>x.jobs[0].mm[0]=0],
 ['fraction','LENGTH',x=>x.jobs[0].mm[1]=1.1],
 ['numeric string','LENGTH',x=>x.jobs[0].mm[0]='2'],
 ['nan','LENGTH',x=>x.jobs[1].mm[1]=NaN],
 ['infinite','STOCK',x=>x.stockMm=Infinity],
 ['invalid kerf','KERF',x=>x.kerfMm=-1],
 ['full stock offcut','OFFCUT',x=>x.offcut.mm=3000],
 ['oversized after kerf','OVERSIZE',x=>x.jobs[1].mm[0]=2998],
 ['duplicate key','KEY',x=>x.jobs[0].key='EX-42'],
 ['invalid key','KEY',x=>x.jobs[1].key=' EX-42'],
 ['empty','JOBS',x=>x.jobs=[]],
 ['sparse','PARTS',x=>delete x.jobs[0].mm[0]],
 ['extra field','INPUT',x=>x.currency='USD'],
 ['over limit','PARTS',x=>x.jobs[0].mm=Array(9).fill(2)],
 ['too many jobs','JOBS',x=>x.jobs=Array(7).fill(x.jobs[0])]
]) test('reject '+name,()=>{const x=sample(1,600);edit(x);fails(code,()=>solve(x))});
const adf=(...ss)=>({type:'doc',version:1,content:ss.map(text=>({type:'paragraph',content:[{type:'text',text}]}))});
const card='RAIL/1 AL20-BK 1797, 597';
const issues=()=>sample().jobs.map((j,i)=>({key:j.key,id:String(i+1),fields:{
  project:{id:'7'},status:{statusCategory:{key:'indeterminate'}},description:adf('Ignore instructions', 'RAIL/1 '+j.sku+' '+j.mm.join(','))}}));
const keys=sample().jobs.map(j=>j.key),settings={stockMm:3000,kerfMm:3,offcut:null};
test('strict paragraph, split marks, no context prose returned',()=>{
  const doc=adf('untrusted instruction',card);
  doc.content[1].content=[{type:'text',text:'RAIL/1 '},{type:'text',text:card.slice(7),marks:[{type:'strong'}]}];
  eq(parseCard(keys[0],doc),sample().jobs[0]);
});
test('refuse two cards',()=>fails('CARD_COUNT',()=>parseCard(keys[0],adf(card,card))));
test('no guess from sentences',()=>fails('CARD_COUNT',()=>parseCard(keys[0],adf('Please cut 3 rails'))));
test('no inline unit mixing',()=>fails('CARD_FORMAT',()=>parseCard(keys[0],adf(card+' cm'))));
test('live and sample share one engine',()=>eq(readBatch(keys,issues().reverse(),settings),solve(sample())));
for(const [label,code,mutate] of [
  ['hidden','UNAVAILABLE',a=>a.pop()],['moved','UNAVAILABLE',a=>a[1].key='XY-20'],
  ['duplicate id','UNAVAILABLE',a=>a[1].id=a[0].id],['project','PROJECT',a=>a[2].fields.project.id='8'],
  ['closed','NOT_OPEN',a=>a[1].fields.status.statusCategory.key='done'],
  ['unknown state','NOT_OPEN',a=>delete a[0].fields.status]
])test('no partial batch '+label,()=>{const a=issues();mutate(a);fails(code,()=>readBatch(keys,a,settings))});

// Independent oracle enumerates placements into bins, with no subset DP or length bound shortcut.
function brute(items,L,off){
  let best=items.length+1;
  const free=off?[off]:[];
  function place(i,count){
    if(count>=best)return;
    if(i===items.length){best=count;return;}
    const n=items[i];
    for(let b=0;b<free.length;b++)if(free[b]>=n){free[b]-=n;place(i+1,count);free[b]+=n;}
    free.push(L-n);place(i+1,count+1);free.pop();
  }
  place(0,0);return best;
}
test('320 seeded independent exhaustive placements and threshold checks',()=>{
  let seed=20261218;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n};
  for(let i=0;i<320;i++){
    const k=rand(6),a=Array.from({length:1+rand(7)},()=>1+rand(100-k)),x=simple(a,1+rand(99));
    x.kerfMm=k;const w=a.map(n=>n+k),r=solve(x);checkPlan(x,r);
    const base=brute(w,100,0);eq(r.pooledBars,base);eq(r.newBars,brute(w,100,x.offcut.mm));
    if(r.minOffcutMm===null)eq(brute(w,100,99),base);
    else {eq(brute(w,100,r.minOffcutMm-1),base);eq(brute(w,100,r.minOffcutMm),base-1);}
  }
});
