import {PlanError,readBatch,solve,sample} from './engine.mjs';
function demand(ok,code){if(!ok)throw new PlanError(code)}
const unavailable={ok:false,code:'UNAVAILABLE'};
async function fetchRound(keys,get){
  const out=[];
  let cursor=0;
  async function lane(){
    while(cursor<keys.length){
      const i=cursor++;
      const issue=await get(keys[i]);
      demand(issue?.key===keys[i] && typeof issue?.fields?.updated==='string' &&
        Number.isFinite(Date.parse(issue.fields.updated)),'UNAVAILABLE');
      out[i]=issue;
    }
  }
  await Promise.all(Array.from({length:Math.min(3,keys.length)},lane));
  return out;
}
export async function planRequest(args,getIssue){
  try{
    demand(args&&typeof args==='object'&&!Array.isArray(args),'REQUEST');
    const {mode,issueKeys,stockMm,kerfMm,offcutMm,offcutSku}=args;
    if(mode==='sample'||mode==='sample-plus-one'){
      demand(!issueKeys&&stockMm==null&&kerfMm==null&&!offcutSku,'SAMPLE_ONLY');
      return {ok:true,source:'SAMPLE',plan:solve(sample(mode==='sample'?0:1,offcutMm??null))};
    }
    demand(mode==='jira'&&typeof issueKeys==='string'&&issueKeys.length<=160,'REQUEST');
    const keys=issueKeys.split(',').map(k=>k.trim().toUpperCase());
    demand(keys.length<=6&&new Set(keys).size===keys.length&&
      keys.every(k=>/^[A-Z][A-Z0-9_]{1,19}-[1-9][0-9]{0,9}$/.test(k)),'KEY');
    demand((offcutMm==null&&offcutSku==null)||(offcutMm!=null&&typeof offcutSku==='string'),'OFFCUT');
    const config={stockMm,kerfMm,offcut:offcutMm==null?null:{sku:offcutSku,mm:offcutMm}};
    const before=await fetchRound(keys,getIssue);
    const plan=readBatch(keys,before,config);
    const after=await fetchRound(keys,getIssue);
    const again=readBatch(keys,after,config);
    demand(before.every((v,i)=>v.id===after[i].id&&v.fields.updated===after[i].fields.updated&&
      v.fields.project.id===after[i].fields.project.id)&&JSON.stringify(plan)===JSON.stringify(again),'CHANGED');
    return {ok:true,source:'JIRA',plan:again};
  }catch(e){
    return e instanceof PlanError?{ok:false,code:e.code}:{...unavailable};
  }
}
