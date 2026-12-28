import {edges,redrawRules,matches} from '../public/redraw.mjs';
import {random,shuffle,range} from '../public/model.mjs';
import {typedMath,calculate,move,dotResponse,errorDegrees,distance,endOfSpan} from '../public/drills.mjs';

const mean=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length*100)/100:null;
const integer=(x,hi)=>Number.isInteger(x)&&x>=0&&x<hi;
const unique=(v,n,max)=>Array.isArray(v)&&v.length===n&&new Set(v).size===n&&v.every(x=>integer(x,max));
export function grade(id,deck,answers,elapsed,limit,quality,check){
  check(Array.isArray(answers)&&answers.length<=deck.length);
  const typed=typedMath(id),span=id==='echo'||id==='backwards';
  const times=[],errors=[],notes=[],review=[],flags=[],firstMoves=[];
  let lines=0,last=0,longest=0,complete=0,extra=0,early=0,attempted=0,ended=false;
  for(const [i,a] of answers.entries()){
    check(!ended&&a&&a.i===i&&integer(a.t,Math.min(limit+1,elapsed+751))&&integer(a.onset,a.t+1)&&a.onset>=last);
    const {v,t,onset}=a,x=deck[i],ms=t-onset;
    // Response onset follows the mandatory display or inter-trial interval.
    const gap=id==='redraw'?redrawRules.study+redrawRules.blank+(i?redrawRules.feedback:0):span?x.length*1000:id==='grid'?11000:id==='quantity'&&i?1000:0;
    check(onset>=last+gap-5);
    if(id==='sides'&&i)check(onset>=answers[i-1].onset+1245);
    last=t;
    let ok=false;
    if(v!==null)attempted++;
    if(id==='redraw'){
      check(Array.isArray(v)&&v.length<=redrawRules.lines&&unique(v,v.length,edges.length)&&ms<=redrawRules.draw);
      if(!v.length)attempted--;
      const hits=matches(x,v);
      lines+=hits;
      flags.push(hits);
      continue;
    }
    if(typed){
      check(integer(v,10000));
      ok=v===calculate(x.op??id,x);
    }else if(span){
      check(v===null||unique(v,x.length,9)&&ms<=10000);
      ok=v!==null&&v.every((n,j)=>n===x[id==='echo'?j:x.length-1-j]);
      if(ok)longest=x.length;
      ended=endOfSpan(i+1,longest);
    }else if(id==='link'){
      check(v===null||ms<=30000&&x.answers.includes(v));
      ok=v!==null;
      review.push(x.clues.join(' · ')+' — '+x.answers.join(' / '));
    }else if(id==='quantity'||id==='sides'){
      check(v===null||integer(v,2)&&ms<(id==='quantity'?2200:1250));
      if(id==='quantity')ok=v===x.answer;
      else if(v!==null){
        const response=dotResponse(x,v,ms);
        ok=response==='correct';
        if(response==='early')early++;
      }
    }else if(id==='towers'){
      check(Array.isArray(v)&&v.length<=500&&ms<=45000);
      let state=x.start,prev=0;
      for(const step of v){
        check(Array.isArray(step)&&step.length===3&&integer(step[0],3)&&integer(step[1],3)&&integer(step[2],ms+1)&&step[2]>=prev&&String(state)!==String(x.goal));
        state=move(state,step[0],step[1]);check(state);prev=step[2];
      }
      if(String(state)===String(x.goal)){
        complete++;extra+=v.length-x.minimum;ok=v.length===x.minimum;
      }
      if(v.length)firstMoves.push(v[0][2]);else attempted--;
    }else if(id==='grid'){
      check(v&&Array.isArray(v.taps)&&v.taps.length<=250&&(v.picks===null||unique(v.picks,3,25))&&ms<=15000);
      const rand=random(x.seed),layout=()=>shuffle(range(25),rand).slice(0,7);
      let fs=layout(),used=new Set(),prev=0;
      const hits=[0,0];
      for(const tap of v.taps){
        check(Array.isArray(tap)&&tap.length===2&&integer(tap[0],25)&&!used.has(tap[0])&&integer(tap[1],8000)&&tap[1]>=prev);
        const [cell,time]=tap;prev=time;used.add(cell);
        if(fs.includes(cell)){
          hits[+(time>=4000)]++;fs=fs.filter(z=>z!==cell);
          if(!fs.length){fs=layout();used.clear()}
        }
      }
      const total=hits[0]+hits[1],wrong=v.taps.length-total;
      notes.push('Grid '+(i+1)+' · '+total+' Fs · '+wrong+' mistakes');
      ok=v.picks&&hits.every(Boolean)&&total>=3&&total>wrong;
      if(ok)errors.push(distance(x.targets,v.picks)/3);
    }else if(id==='parallel'){
      check(typeof v==='string'&&/^[01]{0,5000}$/.test(v));
      let angle=x.start,overshoots=0;
      for(const dir of v){
        const before=errorDegrees(angle,x.angle);
        angle+=dir==='1'?2:-2;
        if(!before)overshoots++;
      }
      errors.push(errorDegrees(angle,x.angle));
      notes.push('#'+(i+1)+' · '+errors.at(-1)+'° error · '+ms+' ms · '+v.length+' turns · '+overshoots+' departures from alignment');
      ok=true;
    }else check(false);
    if(ok)times.push(ms);
    flags.push(ok?1:0);
  }
  const correct=id==='redraw'?lines:times.length,lower=id==='grid'||id==='parallel';
  const valid=attempted>0&&(typed||ended||answers.length===deck.length)&&(!lower||errors.length===deck.length);
  const points=span?longest:lower?mean(errors):correct;
  const coverage=typed&&answers.length<deck.length&&last<limit*.75;
  const reason=!valid?(id==='grid'?'Complete both grids and find three Fs with more hits than mistakes and a hit in each half.':'Round incomplete.'):
    quality.interrupted?'The round was interrupted.':coverage?'No answers in the last quarter.':null;
  if(id==='redraw')notes.push('Lines matched by round · '+flags.join(' / '));
  if(id==='towers')notes.push(complete+' solved · '+extra+' extra moves on solved puzzles');
  if(firstMoves.length)notes.push(Math.round(mean(firstMoves))+' ms mean time to first move');
  if(id==='sides')notes.push(early+' early · '+(deck.length-attempted)+' missed');
  if(typed)notes.push(attempted+' attempted · '+(attempted-correct)+' wrong');
  if(span)notes.push(answers.length+' sequences played');
  if(times.length&&!span&&!lower)notes.push(Math.round(mean(times))+' ms mean correct time');
  if(id==='parallel'&&times.length){
    const near=times.filter((_,i)=>errorDegrees(deck[i].start,deck[i].angle)<12);
    notes.unshift(Math.round(mean(times))+' ms mean time'+(near.length?' · '+Math.round(mean(near))+' ms for starts under 12°':''));
  }
  return {exercise:id,version:quality.version,valid,eligible:!reason,reason,score:valid?points:null,accuracy:null,
    correct,attempted,possible:id==='redraw'?deck.length*redrawRules.lines:deck.length,flags,notes,review};
}
