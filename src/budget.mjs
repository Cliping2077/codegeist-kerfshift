import {planRequest} from './reference/planner.mjs';
export async function bounded(args,get,ms=13000){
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
