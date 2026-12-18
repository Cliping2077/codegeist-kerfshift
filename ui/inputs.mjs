import {solve,parseCard,PlanError} from '../src/reference/engine.mjs';
import {scenario} from '../src/scenarios.mjs';
export function initial(live=false,kind='exhibit'){
 const input=scenario(kind);
 return {kind,stock:live?'':String(input.stockMm),fee:live?'':String(input.kerfMm),rem:'',sku:live?'':input.jobs[0].sku,keys:'',confirmed:false,parts:live?[]:input.jobs.map(j=>j.mm.map(String))};
}
export function editedField(f,key,value){
 return {...f,[key]:key==='sku'?value.toUpperCase():value,confirmed:false};
}
export function offcutOptions(f,p){
 if(!p)return [''];
 const n=p.minOffcutMm;
 if(n)return n===1?['','1']:['',String(n-1),String(n)];
 return f.kind==='exhibit'&&f.stock==='3000'&&f.fee==='3'?['','599','600']:[''];
}
function mm(s,code){
 if(!/^(0|[1-9][0-9]{0,4})$/.test(s))throw new PlanError(code);
 return Number(s);
}
export function settings(f){
 const stockMm=mm(f.stock,'STOCK'), kerfMm=mm(f.fee,'KERF');
 if(stockMm<100||stockMm>20000)throw new PlanError('STOCK');
 if(kerfMm>20)throw new PlanError('KERF');
 const out={stockMm,kerfMm};
 if(f.rem||(!f.parts.length&&f.sku)){
  const n=mm(f.rem,'OFFCUT');
  if(!n||n>=stockMm||!/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(f.sku))throw new PlanError('OFFCUT');
  Object.assign(out,{offcutMm:n,offcutSku:f.sku});
 }
 return out;
}
export function preview(f){
 try{
  const {stockMm,kerfMm,offcutMm}=settings(f);
  const {jobs,offcut}=scenario(f.kind,offcutMm??null);
  return {ok:true,source:'SAMPLE',plan:solve({stockMm,kerfMm,offcut,jobs:jobs.map((j,i)=>({...j,mm:f.parts[i].map(s=>mm(s,'LENGTH'))}))})};
 }catch(e){return {ok:false,code:e.code}}
}
export function liveArgs(f){
 if(!f.confirmed)throw new PlanError('CONFIRM');
 if(!f.keys.trim())throw new PlanError('KEY');
 return {mode:'jira',issueKeys:f.keys,...settings(f)};
}
export function card(sku,parts){
 const line='RAIL/1 '+sku.toUpperCase().trim()+' '+parts.trim();
 try{parseCard('AA-1',{type:'doc',version:1,content:[{type:'paragraph',content:[{type:'text',text:line}]}]});return line}
 catch{return ''}
}
export function samePlan(a,b){
 return !!a?.ok && !!b?.ok && a.source==='JIRA'&&b.source==='JIRA'&&JSON.stringify(a.plan)===JSON.stringify(b.plan);
}
export function requests(){
 let seq=0;
 return {cancel:()=>{seq++},async run(call,ms=18000){
  const id=++seq;let timer;
  try{
   const reply=await Promise.race([call(),new Promise(resolve=>{timer=setTimeout(()=>resolve({ok:false,code:'TIMEOUT'}),ms)})]);
   return id!==seq?null:reply?.ok&&reply.source==='JIRA'&&reply.plan?reply:{ok:false,code:reply?.code||'UNAVAILABLE'};
  }catch{return id===seq?{ok:false,code:'UNAVAILABLE'}:null}
  finally{clearTimeout(timer)}
 }};
}
