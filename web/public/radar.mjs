import {versions} from './model.mjs';

// Product groupings. Split a family weight between variants of the same task.
export const groups={
  'Visual recall':[['pictures'],['redraw'],['grid']],
  'Spatial':[['rotation'],['parallel']],
  'Numbers':[['arithmetic'],['quantity']],
  'Control':[['sides'],['towers']],
  'Attention':[['tracking'],['symbols']],
  'Working memory':[['memory'],['echo','backwards']],
  'Language':[['words'],['link']]
};
export const axes=Object.keys(groups);

// Draft game goals, not norms. Values are in the game's original units.
// Some floors reflect random play, e.g. sum of k²/12 for each tracking trial.
export const levels=[0,50,75,100];
export const goals={
  rotation:[12,18,21,24],parallel:[12,5,2,0],
  pictures:[25,38,44,50],redraw:[13.5,24,30,36],grid:[2,1,.5,0],
  arithmetic:[0,16,28,48],quantity:[20,30,35,40],
  sides:[10,15,18,20],towers:[0,2,3,4],
  tracking:[25/3,16,20,24],symbols:[2000,1200,850,550],
  memory:[50,75,87.5,100],echo:[0,4,6,9],backwards:[0,3,5,9],
  words:[0,6,12,20],link:[0,2,4,5]
};
export function scale(id,score){
  const bounds=goals[id];
  for(let i=1;i<bounds.length;i++){
    const t=(score-bounds[i-1])/(bounds[i]-bounds[i-1]);
    if(t<=1)return levels[i-1]+Math.max(0,t)*(levels[i]-levels[i-1]);
  }
  return 100;
}
export const currentRound=r=>Object.hasOwn(goals,r.exercise)&&r.version===versions[r.exercise]&&
  r.eligible!==false&&Number.isFinite(r.score);
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
// Input is chronological, including multiple practice rounds on one day.
export function radar(rows){
  const scores={};
  for(const r of rows){
    if(!currentRound(r))continue;
    const list=scores[r.exercise]??=[];
    list.push(scale(r.exercise,r.score));
    if(list.length>4)list.shift();
  }
  const output={};
  for(const [axis,families] of Object.entries(groups)){
    const values=[];
    let n=0;
    for(const family of families){
      const played=family.filter(id=>scores[id]);
      if(played.length)values.push(mean(played.map(id=>mean(scores[id]))));
      n+=played.length;
    }
    if(n)output[axis]={value:Math.round(mean(values)),n};
  }
  return output;
}
