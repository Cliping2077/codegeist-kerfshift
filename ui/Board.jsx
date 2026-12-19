import React,{useState,useEffect,useRef} from 'react';
import {sheet,describe,errors} from './plan.mjs';
import {initial,preview,liveArgs,requests,samePlan,card,offcutOptions,editedField} from './inputs.mjs';
import {cases,scenario} from '../src/scenarios.mjs';
const fmt=n=>n.toLocaleString('en-US');
function Field({label,value,on,max=5,hint='',numeric=true}){
 return <label>{label}<input type="text" inputMode={numeric?'numeric':'text'} value={value} maxLength={max} onChange={e=>on(e.target.value)} placeholder={hint} autoComplete="off" spellCheck="false"/></label>
}
function Copy({value,title}){
 const [note,set]=useState('');
 useEffect(()=>set(''),[value]);
 return <div className="copy"><button className="primary" disabled={!value} onClick={async()=>{
  try{await navigator.clipboard.writeText(value);set('Copied')}
  catch{set('Select the text and copy manually.')}
 }}>{title}</button><small role="status">{note}</small></div>
}
function Builder(){
 const [sku,S]=useState('AL20-BK'),[parts,P]=useState('1797,597');
 const line=card(sku,parts);
 return <details><summary>Build a job card</summary>
 <p>Paste this line as its own paragraph in the Jira description. Use one profile and finish code. Repeat a length for each piece.</p>
 <Field label="Profile code" value={sku} on={S} numeric={false} max={24}/>
 <Field label="Finished lengths (mm)" value={parts} on={P} numeric={false} max={90}/>
 <code>{line||'Check the profile and comma-separated whole lengths.'}</code><Copy value={line} title="Copy job card"/></details>
}
const tone=(p,key)=>'c'+p.byJob.findIndex(j=>j.key===key);
function Rail({p,b,i,mark,pick}){
 let x=0;
 const id='tail'+i,lab=b.type==='new'?'Bar '+String(i+1).padStart(2,'0'):'Offcut';
 return <article className={'rail '+b.type}>
 <div className="row"><strong>{lab}</strong><span>{fmt(b.usedMm)} / {fmt(b.capacityMm)} mm <b>·</b> {b.leftMm?fmt(b.leftMm)+' left':'Exact fit'}</span></div>
 <svg role="img" aria-label={lab+' with '+b.leftMm+' mm left'} viewBox={'0 0 '+p.stockMm+' 40'} preserveAspectRatio="none">
 <defs><pattern id={id} width={p.stockMm/66} height="10" patternUnits="userSpaceOnUse"><rect width="100%" height="40" fill="#eef2f5"/><path d={'M0 10L'+p.stockMm/66+' 0'} stroke="#c0ced8" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/></pattern></defs>
 <rect width={b.capacityMm} height="40" fill={'url(#'+id+')'}/>
 {b.parts.map(t=>{let start=x;x+=t.usedMm;
 return <g key={t.id} className={tone(p,t.key)+(mark&&mark!==t.key?' muted':'')} onClick={()=>pick(t.key)}>
 <title>{t.id+' · '+t.mm+' + '+p.kerfMm+' mm'}</title>
 <rect x={start} width={t.mm} height="40"/><rect fill="#fff" x={start+t.mm} width={p.kerfMm} height="40"/>
 <path d={'M'+start+' 0v40'} stroke="white" strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>
 </g>})}</svg>
 <div className="parts">{b.parts.map(t=><button key={t.id} aria-pressed={mark===t.key} onClick={()=>pick(t.key)}><i className={tone(p,t.key)}/>{t.id} <strong>{t.mm}</strong> + {p.kerfMm}</button>)}</div>
 </article>
}
function MapView({p,rem,mark,pick,live,openJob,exportPlan}){
 const [headline,why]=describe(p,rem);
 const saved=p.separateBars-p.newBars;
 const count=p.bars.reduce((n,b)=>n+b.parts.length,0);
 return <>
 <section className="metrics" aria-live="polite">
 {['Separate jobs','Pooled jobs','New bars needed'].map((s,i)=><div key={s}><span>{s}</span><div className="num">{[p.separateBars,p.pooledBars,p.newBars][i]} <small>{i===2&&p.offcutGain?' + 1 offcut':'bars'}</small></div></div>)}
 <div className="gain"><span>vs. separate</span><div className="num">{saved?'−'+saved:'0'} <small>{saved===1?'bar':'bars'}</small></div></div>
 </section>
 <section className={'insight '+(p.offcutGain||!p.minOffcutMm?'good':'')} aria-live="polite">
 <div className="symbol">{p.offcutGain||!p.minOffcutMm?'✓':'↗'}</div><div><h3>{headline}</h3><div>{why}</div></div>
 </section>
 <section className="drawing">
 <div className="row head"><h2>Stock layout</h2><span>{p.sku}　/　{count} pieces　/　mm</span></div>
 <div className="jobs">{p.byJob.map((j,i)=><button key={j.key} aria-pressed={mark===j.key} onClick={()=>pick(j.key)}><i className={'c'+i}/>{j.key}</button>)}{mark&&<button onClick={()=>pick(mark)}>Clear ×</button>}</div>
 {mark&&<p className="trace">{mark} → {p.bars.flatMap((b,i)=>b.parts.filter(t=>t.key===mark).map(t=>t.id.split('#')[1]+' on '+(b.type==='new'?'bar '+(i+1):'offcut'))).join(' · ')} {live&&<button onClick={()=>openJob(mark)}>Open job ↗</button>}</p>}
 <div className="ruler"><span>0</span><span>{fmt(p.stockMm/2)}</span><span>{fmt(p.stockMm)}</span></div>
 {p.bars.map((b,i)=><Rail {...{p,b,i,mark,pick}} key={i}/>)}
 <div className="total"><strong>{fmt(p.requiredMm)} mm required</strong>　{fmt(p.finishedMm)} finished + {p.allowanceMm} allowance　/　{fmt(p.remainderMm)} mm left</div>
 <footer className="row"><details><summary>Why this many bars?</summary>
 <p>{fmt(p.requiredMm)} mm needs at least {Math.ceil(p.requiredMm/p.stockMm)} full-length bars without an offcut. Checking all feasible groupings gives a minimum of {p.pooledBars}. Separate jobs need {p.byJob.map(j=>j.bars).join(' + ')} bars.</p>
 <p>{p.minOffcutMm?'The shortest group that frees a bar occupies '+p.minOffcutMm+' mm. The group can include pieces from other jobs.':'No shorter piece of stock can replace a full bar.'} Stripes show remaining material. Each part includes a fixed allowance.</p></details>
 <button className="primary" onClick={exportPlan}>{live?'Recheck & export':'Export plan'} ↗</button></footer>
 </section></>
}
function Export({value,close}){
 const dialog=useRef(null);
 useEffect(()=>{dialog.current.showModal()},[]);
 return <dialog ref={dialog} onClose={close} aria-label="Picking sheet"><div className="row"><h2>Picking sheet</h2><button onClick={close}>Close ×</button></div>
 <textarea readOnly aria-label="Plan text" onFocus={e=>e.target.select()} value={value}/><Copy value={value} title="Copy plan"/></dialog>
}
export default function Board({fetchPlan,openJob,standalone=false,start='exhibit'}){
 const [live,L]=useState(false),[f,F]=useState(()=>initial(false,start)),[mark,M]=useState(''),[saved,S]=useState(null),[waiting,W]=useState(false),[note,N]=useState(''),[out,O]=useState('');
 const req=useRef(requests());
 const result=live?saved:preview(f),p=result?.plan;
 const pick=k=>M(k===mark?'':k);
 function reset(data={},msg=''){
  req.current.cancel();S(null);W(false);M('');N(msg);O('');F(cur=>({...cur,...data}));
 }
 function mode(v){reset(initial(v));L(v)}
 useEffect(()=>{
  const invalidate=()=>{if(live&&document.hidden)reset({confirmed:false},'Plan cleared while you were away. Reconfirm compatibility and select Check Jira jobs.')};
  document.addEventListener('visibilitychange',invalidate);
  return ()=>{document.removeEventListener('visibilitychange',invalidate);req.current.cancel()};
 },[live]);
 async function check(exporting=false){
  if(!live){O(sheet(p,'SAMPLE',new Date().toISOString()));return}
  let args;
  try{args=liveArgs(f)}catch(e){reset();S({ok:false,code:e.code});return}
  reset();W(true);
  const reply=await req.current.run(()=>fetchPlan(args));
  if(!reply)return;
  W(false);S(reply);
  if(exporting&&reply.ok){
   if(samePlan(result,reply))O(sheet(reply.plan,'JIRA',new Date().toISOString()));
   else N('The plan changed. Review the new layout before exporting again.');
  }
 }
 const field=(label,k,hint='',numeric=true,max=5)=><Field {...{label,hint,numeric,max}} value={f[k]} on={v=>reset(editedField(f,k,v))}/>;
 const extra=f.parts[0]?.[1]==='598';
 const fixture=scenario(f.kind),names=cases[f.kind].labels;
 const original=!live && String(fixture.stockMm)===f.stock && f.fee==='3' && fixture.jobs.every((j,i)=>j.mm.every((n,k)=>String(n)===f.parts[i][k]));
 const factory=f.kind==='factory';
 const defaults=original && f.kind!=='exhibit';
 const options=offcutOptions(f,p);
 const adjust=(i,j,v)=>reset({parts:f.parts.map((a,r)=>a.map((s,c)=>i===r&&j===c?v:s))});
 return <main>
 <header><div className="brand"><img alt="" src="icon.svg" width="36" height="36"/>Kerfshift</div>
 {standalone?<nav className="demo"><span>Sample only · No Jira access</span><a href="https://youtu.be/wMq9a8RhbAY">Cloud demo</a><a href="https://github.com/Cliping2077/codegeist-kerfshift">Source</a></nav>:<nav><button aria-pressed={!live} onClick={()=>!live||mode(false)}>Sample workshop</button><button aria-pressed={live} onClick={()=>live||mode(true)}>Use Jira jobs</button></nav>}</header>
 <div className="title row"><div><small>{live?'JIRA  /  READ ONLY':factory?'FACTORY ORDER  /  MODELED STOCK':f.kind==='frames'?'SAMPLE  /  MODELED STOCK':'SAMPLE  /  EXHIBIT FABRICATION'}</small><h1>{live?'Plan a production batch':factory?'Aluminium order planner':f.kind==='frames'?'Frame extrusion planner':'Exhibit rail planner'}</h1></div><button onClick={()=>reset(initial(live,f.kind))}>↺ Reset</button></div>
 <div className="grid"><aside>
 <section><h2>{live?'Jira jobs':'Job queue'}</h2>
 {live?<>{field('Open work item keys','keys','JOB-1, JOB-2',false,160)}<p>Up to six jobs from one project. Each needs a RAIL/1 paragraph. Use up to twelve parts total.</p><Builder/></>:<>
 <select className="scenario" aria-label="Sample scenario" value={f.kind} onChange={e=>reset(initial(false,e.target.value))}>
 {Object.entries(cases).map(([value,c])=><option key={value} value={value}>{c.name}</option>)}</select>
 <p>{factory?'Ten pieces from one published factory order. Change a length or compare two offcuts.':f.kind==='frames'?'12 lengths from three published frame kits. Stock and allowances are illustrative.':f.kind==='pair'?'Three jobs. Can two of them share one offcut? Edit a length to test another fit.':'Edit finished lengths in mm. Select a job to follow its pieces across bars.'}</p>
 {f.parts.map((a,i)=><div key={i} className={'job'+(a.length===4?' four':'')}><button aria-pressed={mark===fixture.jobs[i].key} onClick={()=>pick(fixture.jobs[i].key)}><i className={'c'+i}/>{names[i]}<small>{fixture.jobs[i].key}</small></button>
 {a.map((s,j)=><input key={j} aria-label={names[i]+' part '+(j+1)} inputMode="numeric" maxLength={5} value={s} onChange={e=>adjust(i,j,e.target.value)}/>)}</div>)}
 {f.kind==='exhibit'&&<button className="try" onClick={()=>adjust(0,1,extra?'597':'598')}>{extra?'Undo revision · 598 → 597':f.parts[0][1]==='597'?'Try a +1 mm revision · 597 → 598':'Set entry arch part 2 to 598 mm'}</button>}
 {factory&&<details><summary>Published data and assumptions</summary><p>DYNA, 2020, p. 158, Table 1, lines 11–13. Only sizes and counts come from this order. We assume compatible stock, 5,100 mm usable length and 3 mm per cut. No measured savings.</p>{standalone&&<a href="https://github.com/Cliping2077/codegeist-kerfshift/blob/main/docs/FACTORY_CASE.md">Check the source and calculation</a>}</details>}
 {f.kind==='frames'&&<details><summary>Where did these sizes come from?</summary><p>We used four pieces per size listed without drilling or tapping labels in the Jelineq and SPOOL3D Voron 2.4 kits. This model assumes compatible raw stock from one shop. The suppliers’ finishes differ.</p>{standalone&&<a href="https://github.com/Cliping2077/codegeist-kerfshift/blob/main/docs/FRAME_CASE.md">Sources and calculations</a>}</details>}</>}
 </section>
 <section><h2>Stock settings <small>mm</small></h2>
 <div className="pair">{field('Usable bar','stock','3000')}{field('Per part','fee','3')}</div>
 <p>Use the net length after trimming. Include the cut allowance for every part.</p>
 {live?<div className="pair">{field('Offcut (optional)','rem')}{field('Offcut profile','sku','',false,24)}</div>:<>
 {field('Matching offcut · '+f.sku,'rem','None')}
 <div className="chips">{options.map(s=><button key={s} aria-pressed={s===f.rem} onClick={()=>reset({rem:s})}>{s?s+' mm':'None'}</button>)}</div>
 {defaults&&<p className="explain">{factory?'Five of the shortest pieces would need 5,125 mm. Each bar fits at most four. The offcut must take two, at least 2 × 1,025 mm.':f.kind==='pair'?'Just 20 mm over. Four 1,450 mm pieces leave two 100 mm gaps. Neither fits a 110 mm piece. Both short pieces must move.':'The batch exceeds two bars by 446 mm. A 452 mm offcut fits at most 433 mm of pieces. The next size is 450 + 3 mm.'}</p>}</>}
 {live&&<><label className="check"><input type="checkbox" checked={f.confirmed} onChange={e=>reset({confirmed:e.target.checked})}/>I verified compatible material, profile, finish and production window.</label><button className="primary wide" disabled={waiting} onClick={()=>check()}>Check Jira jobs</button></>}
 </section></aside>
 <div className="workspace">{note&&<p className="warn" role="status">{note}</p>}
 {result&&!result.ok&&<div role="alert" className="warn">{errors[result.code]||({CONFIRM:'Confirm compatibility before checking.',ADF:'A job needs a description with a RAIL/1 paragraph.'})[result.code]||'Check all inputs and try again.'}</div>}
 {p?<MapView {...{p,rem:f.rem,live,mark,pick,openJob}} exportPlan={()=>check(true)}/>:<section className="empty" role="status"><img width="50" height="50" src="icon.svg" alt=""/><h2>{waiting?'Checking the jobs twice…':live?'Start with open work items':'Check the dimensions'}</h2><p>{live?'Only the selected jobs are read, using your Jira permissions. Verify the physical stock before use.':'Valid dimensions will restore the stock layout.'}</p>{live&&!waiting&&<><h3>One line per job</h3><code>RAIL/1 AL20-BK 1797,597</code><p>Two finished lengths, one profile. Use the builder to create your own line.</p></>}</section>}
 <p className="fine">{live?'Jira · Sequential checks':'Sample · No Jira data'}　/　Planning estimate only. Check physical stock and shop constraints. No inventory reserved.</p></div>
 </div>{out&&<Export value={out} close={()=>O('')}/>}
 </main>
}
