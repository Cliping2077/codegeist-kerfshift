import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initial,liveArgs,preview,requests,card,samePlan} from '../ui/inputs.mjs';
import {sheet,describe} from '../ui/plan.mjs';
import {bounded} from '../src/budget.mjs';
const f=initial(),p=preview(f).plan;
const revised=initial();revised.parts[0][1]='598';
const rescue=preview({...revised,rem:'600'}).plan;
const live={...initial(true),confirmed:true,keys:'AA-1',fee:'3',stock:'3000'};
const ok={ok:true,source:'JIRA',plan:p};
test('first paint has exact two-bar solution',()=>{
 assert.deepEqual([p.separateBars,p.newBars,p.remainderMm],[3,2,0]);
 assert.deepEqual(initial(true).parts,[]);
});
test('the shortfall is visible',()=>{
 const short=preview({...revised,rem:'599'}).plan;
 assert.equal(short.newBars,3);assert.match(describe(short,599)[1],/1 mm short/);
 assert.equal(rescue.newBars,2);assert.deepEqual(rescue.rescueIds,['EX-42#2']);
});
test('sample plan cannot look like a live sheet',()=>{
 const s=sheet(rescue,'SAMPLE','time');
 for(const v of ['SAMPLE','EX-42#2 -> offcut','597 + 3 = 600','No stock reserved'])assert.ok(s.includes(v));
});
test('builder rejects prose, overflows and embedded control lines',()=>{
 assert.equal(card('al20-bk','1797,597'),'RAIL/1 AL20-BK 1797,597');
 for(const s of ['1797mm','1\n2','21000','0','-1','1.2'])assert.equal(card('A',s),'');
});
test('explicit compatibility and dimensions required',()=>{
 assert.throws(()=>liveArgs(initial(true)),/CONFIRM/);
 for(const bad of [{stock:''},{stock:'2e3'},{fee:' '},{rem:'99'},{rem:'30',sku:'A B'},{sku:'AL'}])assert.throws(()=>liveArgs({...live,...bad}));
 assert.deepEqual(liveArgs(live),{mode:'jira',issueKeys:'AA-1',stockMm:3000,kerfMm:3});
});
test('new request wins and invalidation discards old response',async()=>{
 const r=requests();let done;
 const a=r.run(()=>new Promise(resolve=>done=resolve));const b=r.run(()=>ok);
 done(ok);assert.deepEqual(await b,ok);assert.equal(await a,null);
 const c=r.run(()=>ok);r.cancel();assert.equal(await c,null);
});
test('failure, timeout and source confusion return no plan',async()=>{
 const r=requests();
 assert.equal((await r.run(()=>new Promise(()=>{}),4)).code,'TIMEOUT');
 assert.equal((await r.run(()=>{throw Error('private')})).code,'UNAVAILABLE');
 assert.equal((await r.run(()=>preview(f))).ok,false);
});
test('export compares the fresh plan and source',()=>{
 assert.ok(samePlan(ok,structuredClone(ok)));assert.ok(!samePlan(ok,{...ok,plan:rescue}));assert.ok(!samePlan(ok,preview(f)));
});
test('backend budget prevents further dispatch after expiry',async()=>{
 let calls=0,release;
 const pause=new Promise(resolve=>release=resolve);
 const r=await bounded({...liveArgs(live),issueKeys:'AA-1,AA-2,AA-3,AA-4'},async key=>{calls++;await pause;return {key,fields:{updated:'2026-12-01'}}},8);
 release();await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(r,{ok:false,code:'UNAVAILABLE'});assert.equal(calls,3);
});
test('sample action needs no Jira and matches the board',async()=>{
 assert.deepEqual((await bounded({mode:'sample-plus-one',offcutMm:600},()=>assert.fail())).plan,rescue);
});
test('no app storage, writes or external resources in manifest',()=>{
 const y=readFileSync('manifest.yml','utf8');
 assert.doesNotMatch(y,/write:|storage:|external:|unsafe-inline|remote:/);
 assert.match(y,/read:jira-work/);assert.match(y,/actionVerb: GET/);
})
