import {sample} from './reference/engine.mjs';

// Samples are separate from the frozen solver and the Jira parser.
export const cases = {
  exhibit: {name:'Exhibit · One more millimetre', labels:['Entry arch','Display plinth','Light box']},
  pair: {name:'Two jobs · One offcut', labels:['Stage left','Stage right','Backdrop']},
  frames: {name:'Frame kits · Published sizes',labels:['250 frame','300 frame','350 frame']},
  factory: {name:'Factory order · 10 pieces',labels:['Line 11','Line 12','Line 13']}
};

export function scenario(kind='exhibit',offcutMm=null){
  const input=sample(0,offcutMm);
  if(kind==='pair'){
    input.jobs[0].mm=[1447,107];
    input.jobs[1].mm=[1447,107];
    input.jobs[2].mm=[1447,1447];
  }else if(kind==='factory'){
    // One published order. Lengths and quantities from Table 1, lines 11–13.
    const sku='DYNA-AL';
    input.stockMm=5100;
    if(input.offcut)input.offcut.sku=sku;
    input.jobs=[{key:'DY-11',sku,mm:[1022,1022]},
      {key:'DY-12',sku,mm:Array(4).fill(1030)},
      {key:'DY-13',sku,mm:Array(4).fill(1262)}];
  }else if(kind==='frames'){
    const sku='FRAME-2020';
    input.stockMm=2000;
    if(input.offcut)input.offcut.sku=sku;
    input.jobs=[
      {key:'FR-250',sku,mm:[350,350,330,240]},
      {key:'FR-300',sku,mm:[400,400,380,290]},
      {key:'FR-350',sku,mm:[450,450,430,340]}
    ];
  }else if(kind!=='exhibit')throw new Error('Unknown sample');
  return input;
}
