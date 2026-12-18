// Kerfshift v1. All dimensions are net integer millimetres. Pure JS for Forge and browsers.
export class PlanError extends Error {
  constructor(code) { super(code); this.name='PlanError'; this.code=code; }
}
function requireThat(ok,code) { if (!ok) throw new PlanError(code); }
function number(n,min,max,code) { requireThat(Number.isSafeInteger(n)&&n>=min&&n<=max,code); }
function shape(x,props,code) {
  requireThat(x && Object.getPrototypeOf(x)===Object.prototype &&
    Object.keys(x).sort().join('|')===props.split(' ').sort().join('|') &&
    props.split(' ').every(k=>Object.hasOwn(x,k)),code);
}
function array(a,max,code) {
  requireThat(Array.isArray(a)&&a.length>0&&a.length<=max,code);
  for(let i=0;i<a.length;i++) requireThat(Object.hasOwn(a,i),code);
}
const validKey=k=>typeof k==='string'&&/^[A-Z][A-Z0-9_]{1,19}-[1-9][0-9]{0,9}$/.test(k);
const validSku=k=>typeof k==='string'&&/^[A-Z0-9][A-Z0-9_-]{0,23}$/.test(k);
const compare=(a,b)=>a<b?-1:a>b?1:0;

export function solve(input) {
  shape(input,'stockMm kerfMm jobs offcut','INPUT');
  const {stockMm:L,kerfMm:k,jobs,offcut}=input;
  number(L,100,20000,'STOCK'); number(k,0,20,'KERF'); array(jobs,6,'JOBS');
  const keys=new Set(), parts=[];
  let sku;
  for(const job of jobs){
    shape(job,'key sku mm','JOB');
    requireThat(validKey(job.key)&&!keys.has(job.key),'KEY');
    keys.add(job.key);
    requireThat(validSku(job.sku),'SKU');
    sku??=job.sku; requireThat(job.sku===sku,'MIXED_SKU');
    array(job.mm,12,'PARTS');
    job.mm.forEach((mm,i)=>{
      number(mm,1,20000,'LENGTH'); requireThat(mm+k<=L,'OVERSIZE');
      parts.push({id:job.key+'#'+(i+1),key:job.key,mm,usedMm:mm+k});
    });
  }
  requireThat(parts.length<=12,'PARTS');
  if(offcut!==null) {
    shape(offcut,'sku mm','OFFCUT');
    requireThat(offcut.sku===sku,'MIXED_SKU'); number(offcut.mm,1,L-1,'OFFCUT');
  }
  parts.sort((a,b)=>b.usedMm-a.usedMm||compare(a.id,b.id));
  const end=1<<parts.length, all=end-1;
  const weight=new Int32Array(end), dp=new Uint8Array(end), first=new Uint16Array(end);
  // dp[M] is the minimum number of new bars covering M. Only consider first
  // bins containing the lowest set bit. Every partition has exactly one such bin.
  for(let m=1;m<end;m++){
    const bit=m&-m;
    weight[m]=weight[m^bit]+parts[31-Math.clz32(bit)].usedMm;
    if(weight[m]<=L){dp[m]=1;first[m]=m;continue;}
    dp[m]=255;
    for(let s=m;s;s=(s-1)&m){
      if(!(s&bit)||weight[s]>L) continue;
      const count=1+dp[m^s], prev=first[m];
      if(count<dp[m] || (count===dp[m] &&
          (weight[s]>weight[prev] || (weight[s]===weight[prev] && s<prev)))){
        dp[m]=count;first[m]=s;
      }
    }
  }
  // One offcut shorter than L can replace at most one bar. Find the shortest
  // usable offcut that does so, including cases where several parts must move.
  let rescue=0;
  for(let s=1;s<end;s++) if(weight[s]<L && dp[all^s]<dp[all] &&
     (!rescue || weight[s]<weight[rescue])) rescue=s;
  const take=rescue && offcut && offcut.mm>=weight[rescue] ? rescue : 0;
  const subset=m=>parts.filter((_,i)=>m&(1<<i)).map(p=>({...p}));
  function rail(type,capacityMm,m) {
    return {type,capacityMm,parts:subset(m),usedMm:weight[m],leftMm:capacityMm-weight[m]};
  }
  const bars=[];
  for(let m=all^take;m;m^=first[m]) bars.push(rail('new',L,first[m]));
  const newBars=bars.length;
  if(take) bars.push(rail('offcut',offcut.mm,take));
  const byJob=[...keys].sort().map(key=>{
    const mask=parts.reduce((m,p,i)=>p.key===key?m|(1<<i):m,0);
    return {key,bars:dp[mask]};
  });
  const separateBars=byJob.reduce((a,b)=>a+b.bars,0);
  return {sku,stockMm:L,kerfMm:k,byJob,separateBars,pooledBars:dp[all],newBars,
    poolingGain:separateBars-dp[all],offcutGain:dp[all]-newBars,
    minOffcutMm:rescue?weight[rescue]:null,rescueIds:subset(rescue).map(p=>p.id),
    requiredMm:weight[all],allowanceMm:k*parts.length,finishedMm:weight[all]-k*parts.length,
    remainderMm:bars.reduce((n,b)=>n+b.leftMm,0),bars};
}

export function sample(extra=0,offcutMm=null) {
  number(extra,0,1,'EXTRA');
  const sku='AL20-BK';
  return {stockMm:3000,kerfMm:3,offcut:offcutMm===null?null:{sku,mm:offcutMm},jobs:[
    {key:'EX-41',sku,mm:[1797,597+extra]},
    {key:'EX-42',sku,mm:[1497,597]},
    {key:'EX-43',sku,mm:[897,597]}
  ]};
}

// One standalone top-level Jira ADF paragraph. Repeated numbers represent separate pieces.
export function parseCard(key,doc) {
  requireThat(validKey(key),'KEY');
  requireThat(doc?.type==='doc' && doc.version===1 && Array.isArray(doc.content),'ADF');
  const lines=[];
  for(const node of doc.content){
    if(node?.type!=='paragraph'||!Array.isArray(node.content)) continue;
    const line=node.content.map(c=>c?.type==='text'&&typeof c.text==='string'?c.text:'\u0000').join('').trim();
    if(/^RAIL\b/i.test(line)) lines.push(line);
  }
  requireThat(lines.length===1 && lines[0].length<=160,'CARD_COUNT');
  const m=/^RAIL\/1 +([A-Z0-9][A-Z0-9_-]{0,23}) +([1-9][0-9]{0,4}(?: *, *[1-9][0-9]{0,4}){0,11})$/.exec(lines[0]);
  requireThat(m,'CARD_FORMAT');
  const mm=m[2].split(',').map(Number);
  for(const n of mm) number(n,1,20000,'LENGTH');
  return {key,sku:m[1],mm};
}

export function readBatch(keys,issues,settings) {
  array(keys,6,'KEYS');
  requireThat(keys.every(validKey)&&new Set(keys).size===keys.length,'KEY');
  shape(settings,'stockMm kerfMm offcut','SETTINGS');
  requireThat(Array.isArray(issues)&&issues.length===keys.length,'UNAVAILABLE');
  const ids=new Set();
  let project;
  const jobs=keys.map(key=>{
    const issue=issues.find(x=>x?.key===key);
    requireThat(typeof issue?.id==='string' && /^[1-9]\d*$/.test(issue.id)&&!ids.has(issue.id),'UNAVAILABLE');
    ids.add(issue.id);
    const f=issue.fields, pid=f?.project?.id;
    requireThat(typeof pid==='string'&&/^[1-9]\d*$/.test(pid),'UNAVAILABLE');
    project??=pid; requireThat(project===pid,'PROJECT');
    requireThat(['new','indeterminate'].includes(f.status?.statusCategory?.key),'NOT_OPEN');
    return parseCard(key,f.description);
  });
  return solve({...settings,jobs});
}
