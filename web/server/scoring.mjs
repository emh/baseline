import {rotationTurn,stepMs} from '../public/model.mjs';
import {accepts} from './words.mjs';
import {duration} from '../public/library.mjs';

export class BadAnswers extends Error {}
const requireAnswer=value=>{if(!value)throw new BadAnswers('Invalid response sequence.')};
const percent=n=>Math.round(n*1000)/10;
function median(values) {
  if(!values.length)return null;
  values.sort((a,b)=>a-b);
  return Math.round((values[(values.length-1)>>1]+values[values.length>>1])/2);
}

export function score(id,items,answers,elapsed){
  const limit=duration(id);
  const n=id==='symbols'?items.items.length:items.length;
  requireAnswer(Array.isArray(answers)&&answers.length<=n);
  const responses=new Map(), times=[], flags=[];
  let previous=-1;
  for(const [index,a] of answers.entries()){
    requireAnswer(a&&Number.isInteger(a.i)&&a.i>=0&&a.i<n&&!responses.has(a.i));
    const {i,t,v}=a;
    requireAnswer(Number.isInteger(t)&&t>=0&&t>=previous&&t<limit&&t<=elapsed+750);
    if(stepMs[id]) requireAnswer(Math.floor(t/stepMs[id])===i);
    if(id==='rotation'){
      const turn=rotationTurn(answers.slice(0,index),t);
      requireAnswer(i===turn.i&&t>=turn.start);
      if(items[i].flip===v)times.push(t-turn.start);
    }
    if(id==='tracking'){
      requireAnswer(t%16000>=7000&&Array.isArray(v)&&v.length>0&&v.length<=items[i].targets.length&&new Set(v).size===v.length
        &&v.every(x=>Number.isInteger(x)&&x>=0&&x<12));
    }else if(id==='words'){
      requireAnswer(accepts(items[i].word,v));
    }else if(id==='math'||id==='symbols'){
      requireAnswer(i===index&&Number.isInteger(v)&&v>=0&&v<(id==='math'?2:3));
      if(id==='symbols'&&items.key.indexOf(items.items[i])%3===v)times.push(t-Math.max(0,previous));
    }else if(id==='rotation')requireAnswer(v===1||v===0);
    else requireAnswer(v===1 && (id!=='memory'||i>=2));
    previous=t;
    responses.set(i,v);
  }
  let correct=0, wrong=0, hits=0, falseAlarms=0;
  const paced=id==='memory'||id==='pictures';
  for(let i=0;i<n;i++){
    const v=responses.get(i),item=items[i];
    if(id==='memory'&&i<2)continue;
    if(id==='tracking'){
      const count=(v??[]).filter(x=>item.targets.includes(x)).length;
      correct+=count;
      flags.push(count);
      continue;
    }
    if(!paced && v===undefined){
      if(id==='rotation'||id==='words')flags.push(0);
      continue;
    }
    let ok;
    if(paced){
      const target=id==='memory'?item===items[i-2]:items.indexOf(item)<i;
      ok=target===(v===1);
      if(v===1)target?hits++:falseAlarms++;
    }else if(id==='symbols')ok=items.key.indexOf(items.items[i])%3===v;
    else if(id==='math')ok=item.options[v]===item.a-item.b;
    else if(id==='words')ok=true;
    else ok=item.flip===v;
    if(ok)correct++;else wrong++;
    flags.push(+ok);
  }
  const possible=id==='tracking'
    ? items.reduce((n,item)=>n+item.targets.length,0)
    : {rotation:24,memory:60,pictures:50,words:20}[id]??answers.length;
  const accuracy=id==='memory'?percent((hits/15+1-falseAlarms/45)/2):percent(correct/Math.max(1,possible));
  const points={math:correct-wrong,symbols:correct-wrong*.5,memory:accuracy}[id]??correct;
  const valid=answers.length>0;
  return {exercise:id,valid,score:valid?points:null,accuracy:valid?accuracy:null,correct:valid?correct:0,
    possible,wrong,hits,falseAlarms,median:median(times),attempted:answers.length,flags:valid?flags:[]};
}

// Midpoint of ties, withheld in small cohorts.
export const rank=(lower,tied,total)=>total>=10?Math.round(100*(lower+tied/2)/total):null;
