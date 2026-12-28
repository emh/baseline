import {drills} from '../public/drills.mjs';
import {grade} from './trials.mjs';
import {rotationTurn,stepMs,pictureTurn,versions} from '../public/model.mjs';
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

export function score(id,items,answers,elapsed,quality={}){
  const version=quality.version??versions[id];
  if(Object.hasOwn(drills,id))return grade(id,items,answers,elapsed,duration(id),{...quality,version},requireAnswer);
  const angleTimes={},rotationTimes=[],recognitionTimes=[];
  let ignored=0;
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
    if(id==='memory'&&a.onset!=null){
      requireAnswer(Number.isInteger(a.onset)&&a.onset>=i*1750&&a.onset<=t);
      if(items[i]===items[i-2])recognitionTimes.push(t-a.onset);
    }
    if(id==='pictures'){
      if(version<4)requireAnswer(Math.floor(t/3000)===i);
      else{
        const turn=pictureTurn(answers.slice(0,index),t);
        const onset=a.onset??turn.start;
        requireAnswer(Number.isInteger(onset)&&onset>=turn.start);
        const rt=t-onset;
        requireAnswer(turn.i===i&&rt>=0&&v===1);
        if(rt<300||rt>2900){
          ignored++;
          previous=t;
          continue;
        }
        if(items.indexOf(items[i])<i)recognitionTimes.push(rt);
      }
    }
    if(id==='rotation'){
      const turn=rotationTurn(answers.slice(0,index),t);
      requireAnswer(i===turn.i&&t>=turn.start);
      const onset=a.onset??turn.start;
      requireAnswer(Number.isInteger(onset)&&onset>=turn.start&&onset<=t);
      if(items[i].flip===v){
        times.push(t-onset);
        if(!v){
          const {axis,angle}=items[i];
          (angleTimes[angle]??=[]).push(t-onset);
          if(axis)rotationTimes.push({axis,angle,ms:t-onset});
        }
      }
    }
    if(id==='tracking'){
      requireAnswer(t%16000>=7000&&Array.isArray(v)&&v.length>0&&v.length<=items[i].targets.length&&new Set(v).size===v.length
        &&v.every(x=>Number.isInteger(x)&&x>=0&&x<12));
    }else if(id==='words'){
      requireAnswer(accepts(items[i].word,v));
    }else if(id==='math'||id==='symbols'){
      requireAnswer(i===index&&Number.isInteger(v)&&v>=0&&v<(id==='math'?2:3));
      if(id==='symbols'){
        const onset=a.onset??Math.max(0,previous);
        requireAnswer(Number.isInteger(onset)&&onset>=Math.max(0,previous)&&onset<=t);
        if(items.key.indexOf(items.items[i])%3===v)times.push(t-onset);
      }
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
  const points=id==='symbols'&&version>=2?median(times):
    ({math:correct-wrong,symbols:correct-wrong*.5,memory:accuracy}[id]??correct);
  const valid=answers.length>0;
  // Eligibility affects comparisons only. Always return the actual outcome.
  let reason=null;
  if(!valid)reason='No responses recorded.';
  else if(quality.interrupted)reason='The round was interrupted.';
  else if(id==='symbols'&&(correct<6||accuracy<50||answers.some(a=>a.onset==null)))
    reason='Timing requires six correct matches, at least 50% accuracy and complete timing data.';
  else if(['math','symbols'].includes(id)&&version>=3&&answers.length<n&&answers.at(-1).t<limit*.75)
    reason='No responses in the last quarter.';
  else if(id==='math'&&answers.length<6)reason='Fewer than six problems attempted.';
  else if(id==='rotation'&&answers.length<6)reason='Fewer than six pairs answered.';
  else if(id==='memory'&&answers.length<3)reason='Fewer than three responses recorded.';
  else if(id==='memory'&&version>=3&&new Set(answers.map(a=>Math.floor((a.i-2)/20))).size<3)
    reason='Mark at least one response in each third.';
  else if(id==='tracking'&&answers.length<6)reason='One or more tracking rounds had no selections.';
  else if(id==='tracking'&&(!Number.isFinite(quality.frameMs)||quality.frameMs>30))
    reason='Motion was not smooth enough for a fair comparison.';
  else if(id==='pictures'&&(hits<15||falseAlarms>=10||accuracy<60))
    reason='Comparisons require 15 hits, fewer than 10 false alarms and at least 60% accuracy.';
  if(rotationTimes.length)for(const {angle} of items)angleTimes[angle]??=[];
  const byAngle=Object.entries(angleTimes).map(([angle,values])=>({angle,ms:median(values),n:values.length}));
  const meanHitMs=recognitionTimes.length?Math.round(recognitionTimes.reduce((a,b)=>a+b,0)/recognitionTimes.length):null;
  const notes=[];
  if(id==='tracking')for(const k of new Set(items.map(x=>x.targets.length))){
    const found=flags.filter((_,i)=>items[i].targets.length===k);
    notes.push(k+' targets · '+found.reduce((s,x)=>s+x,0)+' of '+found.length*k+' found');
  }
  if(id==='memory'&&version>=3)for(const part of [0,1,2]){
    const marks=answers.filter(a=>Math.floor((a.i-2)/20)===part);
    const caught=marks.filter(({i})=>items[i]===items[i-2]).length;
    notes.push('Third '+(part+1)+' · '+caught+' hits · '+(marks.length-caught)+' false alarms');
  }
  return {exercise:id,version,valid,notes,eligible:!reason,reason,byAngle,meanHitMs,ignored,
    rotationTimes:rotationTimes.length?rotationTimes:undefined,
    frameMs:quality.frameMs??null,score:valid?points:null,accuracy:valid?accuracy:null,correct:valid?correct:0,
    possible,wrong,hits,falseAlarms,median:median(times),attempted:answers.length,flags:valid?flags:[]};
}

// Midpoint of ties, withheld in small cohorts.
export const rank=(lower,tied,total)=>total>=10?Math.round(100*(lower+tied/2)/total):null;
