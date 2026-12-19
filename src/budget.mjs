import {planRequest} from './reference/planner.mjs';
import {scenario} from './scenarios.mjs';
import {solve,PlanError} from './reference/engine.mjs';
export async function bounded(args,get,ms=13000){
 if(['sample-pair','sample-frames','sample-factory'].includes(args?.mode)){
   // Rovo adds page context to the payload. Never pass it to the solver or
   // treat it as an order. Reject explicit Jira inputs, including zero kerf.
   const {issueKeys,stockMm,kerfMm,offcutSku}=args;
   if([issueKeys,stockMm,kerfMm,offcutSku].some(v=>v!=null&&v!==''))
     return {ok:false,code:'SAMPLE_ONLY'};
   try {
     const input=scenario(args.mode.slice(7),args.offcutMm??null);
     return {ok:true,source:'SAMPLE',plan:solve(input)};
   }catch(e){return {ok:false,code:e instanceof PlanError?e.code:'REQUEST'}}
 }
 let expired=false,timer;
 const deny={ok:false,code:'UNAVAILABLE'};
 const end=Date.now()+ms;
 try{
  return await Promise.race([
   planRequest(args,async key=>{
    if(expired||Date.now()>=end)throw Error('TIMEOUT');
    try{return await get(key)}catch{expired=true;throw Error('UNAVAILABLE')}
   }),
   new Promise(resolve=>{timer=setTimeout(()=>{expired=true;resolve(deny)},ms)})
  ]);
 }finally{expired=true;clearTimeout(timer)}
}
