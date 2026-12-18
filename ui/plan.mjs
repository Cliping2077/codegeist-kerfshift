export function describe(plan,rem){
  const {minOffcutMm:min,rescueIds:ids,offcutGain:done}=plan;
  const items=ids.join(' + ');
  if(done)return ['Keep one new bar on the rack',items+(ids.length===1?' moves':' move')+' to the '+rem+' mm offcut. The shortest match is '+min+' mm.'];
  if(min)return ['Find '+min+' mm of '+plan.sku,(rem?'The selected offcut is '+(min-rem)+' mm short. ':'')+'Move '+items+' to a matching offcut to use one fewer new bar.'];
  return [plan.remainderMm?'The best count for this batch':'Every millimetre is allocated','No single offcut shorter than a new bar can reduce this count.'];
}
export function sheet(p,source,utc){
  return ['Kerfshift   /   '+source+'   /   '+utc,p.sku+'   |   usable stock '+p.stockMm+' mm   |   allowance '+p.kerfMm+' mm per part',
    p.newBars+' new bars, '+p.offcutGain+' offcut(s)','',
    ...p.bars.flatMap((b,i)=>[(b.type==='new'?'Bar '+(i+1):'Offcut')+'   '+b.capacityMm+' mm   /   remaining '+b.leftMm+' mm',
    ...b.parts.map(t=>'  '+t.id+'   '+t.mm+' + '+p.kerfMm+' = '+t.usedMm+' mm'),'']),
    'Job index',...p.byJob.map(j=>j.key+'   '+p.bars.flatMap((b,i)=>b.parts.filter(t=>t.key===j.key).map(t=>t.id+' -> '+(b.type==='new'?'bar '+(i+1):'offcut'))).join(', ')),
    '', 'Estimate only. Verify usable stock, compatibility and shop constraints. No stock reserved.'].join('\n')
}
export const errors={
  CHANGED:'A job changed. Review the saved jobs and check again.',NOT_OPEN:'Select only To Do or In Progress jobs.',PROJECT:'Select jobs in a single project.',
  KEY:'Enter distinct Jira work item keys separated by commas.',OFFCUT:'Use an offcut shorter than your stock and specify its profile.',MIXED_SKU:'Separate profiles and finishes into different batches.',
  CARD_COUNT:'Each job needs one RAIL/1 paragraph. Use the job card builder.', CARD_FORMAT:'Check the RAIL/1 line and use whole millimetres.',
  STOCK:'Usable stock must be 100 to 20,000 mm.',KERF:'Use an allowance of 0 to 20 whole mm.',OVERSIZE:'A part plus allowance exceeds the usable stock.',PARTS:'Choose between 1 and 12 parts in total.',
  UNAVAILABLE:'Could not verify all jobs. Check the keys and your access, then try again.',
  LENGTH:'Enter a positive whole length in mm.',TIMEOUT:'Jira took too long. Try again with fewer jobs.'
};
