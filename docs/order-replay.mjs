// Supply Table 1 as a local JSON array [ [line, quantity, lengthMm], ... ].
// This script checks the complete published order without embedding the table.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {solve} from '../src/reference/engine.mjs';

export function replay(rows, descending, kerfMm){
  assert.equal(rows.length,104);
  const parts=[];
  for(const [i,row] of rows.entries()){
    const [id,qty,length]=row;
    assert.equal(id,i+1);
    assert.ok(Number.isInteger(qty)&&qty>0&&qty<=323);
    assert.ok(Number.isInteger(length)&&length>0&&length<=6100);
    for(let n=0;n<qty;n++)parts.push({id,length});
  }
  assert.equal(parts.length,323);
  assert.equal(parts.reduce((a,p)=>a+p.length,0),1002904);
  if(descending)parts.reverse();
  let batches=0, baseline=0, opened=0, used=0, dropped=0, rack=[];
  const sku='DYNA-AL', stock={5100:0,6100:0},noReuse={5100:0,6100:0};
  for(let start=0;start<parts.length;){
    const lines=new Map();
    let biggest=0,qty=0;
    while(start<parts.length&&qty<12){
      const {id,length}=parts[start];
      if(!lines.has(id)&&lines.size===6)break;
      if(!lines.has(id))lines.set(id,{key:'DY-'+id,sku,mm:[]});
      lines.get(id).mm.push(length);
      biggest=Math.max(biggest,length+kerfMm);
      start++;qty++;
    }
    const stockMm=biggest>5100?6100:5100;
    const input={stockMm,kerfMm,jobs:[...lines.values()],offcut:null};
    const base=solve(input);
    const index=base.minOffcutMm==null?-1:rack.findIndex(mm=>mm>=base.minOffcutMm&&mm<stockMm);
    const plan=index<0?base:solve({...input,offcut:{sku,mm:rack.splice(index,1)[0]}});
    assert.equal(plan.newBars,base.newBars-(index<0?0:1));
    stock[stockMm]+=plan.newBars;
    noReuse[stockMm]+=base.newBars;
    batches++;baseline+=base.newBars;opened+=plan.newBars;used+=plan.requiredMm;
    for(const bar of plan.bars){
      if(bar.leftMm>500)rack.push(bar.leftMm);
      else dropped+=bar.leftMm;
    }
    rack.sort((a,b)=>a-b);
  }
  for(const mix of [stock,noReuse])assert.ok(mix[5100]<=190&&mix[6100]<=170);
  assert.equal(used,1002904+323*kerfMm);
  assert.equal(stock[5100]*5100+stock[6100]*6100,used+dropped+rack.reduce((a,n)=>a+n,0));
  return {order:descending?'reverse':'published',kerfMm,batches,baseline,opened,stock,noReuse};
}

if(import.meta.main){
  if(!process.argv[2])throw Error('Provide the local Table 1 JSON path. See FACTORY_CASE.md.');
  const rows=JSON.parse(readFileSync(process.argv[2],'utf8'));
  for(const k of [0,3])for(const reverse of [false,true])console.log(JSON.stringify(replay(rows,reverse,k)));
}
