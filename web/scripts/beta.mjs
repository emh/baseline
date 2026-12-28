// Read an authorized private JSON export on stdin. Emit summaries only.
import {createSet} from '../server/exercises.mjs';
import {versions} from '../public/model.mjs';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';

const parse=x=>typeof x==='string'?JSON.parse(x):x;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function summary(values){
  const n=values.length,avg=mean(values);
  const sd=n>1?Math.sqrt(values.reduce((s,x)=>s+(x-avg)**2,0)/(n-1)):null;
  return {n,mean:avg,sd,se:sd===null?null:sd/Math.sqrt(n)};
}
function group(map,k,make){
  if(!map.has(k))map.set(k,make());
  return map.get(k);
}
export function analyze(rows){
  const sessions=new Map(),items=new Map(),pairs=new Map(),seen=new Set(),previous=new Map(),starts=new Map();
  for(const row of [...rows].sort((a,b)=>a.start_ms-b.start_ms)){
    const {visitor_id:user,exercise:id,version,mode,practice_seed:seed,start_ms:time}=row;
    if(version!==versions[id])continue;
    const result=parse(row.result),player=[user,id,version].join('|');
    const exposure=(starts.get(player)??0)+1;
    starts.set(player,exposure);
    const form=['pilot-A','pilot-B'].includes(seed)?seed:'routine';
    const label=[id,version,mode,form,exposure===1?'first':'returning'].join(' ');
    const stats=group(sessions,label,()=>({starts:0,completed:0,eligible:0,values:[],elapsed:[],delays:[]}));
    stats.starts++;
    if(!result?.valid||row.interrupted)continue;
    stats.completed++;stats.values.push(result.score);stats.elapsed.push(row.elapsed_ms);
    if(result.maxDelay!=null)stats.delays.push(result.maxDelay);
    if(result.eligible)stats.eligible++;
    if(form!=='routine'&&result.eligible){
      const last=previous.get(player);
      if(last&&last.form!==form&&last.exposure+1===exposure&&last.input===result.input&&last.viewport===result.viewport){
        const key=[id,version,last.form,form,last.exposure===1?'naive':'experienced',result.input,result.viewport].join(' ');
        const pair=group(pairs,key,()=>({changes:[],hours:[]}));
        pair.changes.push(result.score-last.score);pair.hours.push((time-last.time)/3600000);
        previous.delete(player);
      }else previous.set(player,{form,exposure,time,score:result.score,input:result.input,viewport:result.viewport});
    }
    if(!['words','link'].includes(id))continue;
    const deck=mode==='daily'?parse(row.items):createSet(id,seed,undefined,version);
    const responses=parse(row.responses);
    for(const [i,x] of deck.entries()){
      const a=responses.find(v=>v.i===i);
      const ms=id==='words'?result.exposure?.[i]:a&&a.t-a.onset;
      if(!ms)continue;
      const item=x.word??x.answers[0],token=player+'|'+item;
      const itemKey=[id,mode,item,seen.has(token)?'repeat':'first'].join(' ');
      seen.add(token);
      const itemStats=group(items,itemKey,()=>({shown:0,solved:0,ms:[]}));
      itemStats.shown++;
      if(a?.v){itemStats.solved++;itemStats.ms.push(ms)}
    }
  }
  return {
    sessions:Array.from(sessions,([group,{starts,completed,eligible,values,elapsed,delays}])=>({
      group,starts,completed,eligible,score:summary(values),elapsedMs:summary(elapsed),lateByMs:summary(delays)
    })),
    items:Array.from(items,([group,{shown,solved,ms}])=>({group,shown,solved,solveRate:solved/shown,solveMs:summary(ms)})),
    pairs:Array.from(pairs,([group,{changes,hours}])=>({group,change:summary(changes),intervalHours:summary(hours)}))
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=JSON.parse(readFileSync(0,'utf8'));
  console.log(JSON.stringify(analyze(data[0]?.results??data),null,2));
}
