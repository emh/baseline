// Fictional results only. Four rounds per game each month, January–March 2027.
import {random,range,shuffle,versions} from './model.mjs';
import {axes,goals,radar,scale} from './radar.mjs';
import {library,resultText} from './library.mjs';

const scores={
  pictures:[40,38,42,39, 41,44,39,40, 40,45,46,44],
  redraw:[22,19,23,27, 28,33,29,25, 27,30,34,35],
  grid:[1.17,1,.83,1.17, .67,.5,.83,1, .83,.67,.33,.5],
  rotation:[16,15,19,17, 18,19,17,16, 19,20,22,23],
  parallel:[6,7,4,5, 4,3,4,5, 3,2,2,1],
  arithmetic:[18,20,22,21, 26,23,28,32, 30,37,34,41],
  quantity:[33,32,35,36, 35,34,38,34, 36,38,35,37],
  sides:[18,17,16,16, 18,16,19,18, 16,18,15,17],
  towers:[2,3,2,4, 3,2,3,4, 3,2,3,2],
  tracking:[20,19,17,20, 18,22,21,19, 17,14,19,17],
  symbols:[890,950,1050,960, 890,820,760,800, 870,960,930,850],
  memory:[63.3,66.7,72.2,68.9, 74.4,75.6,70,76.7, 78.9,85.6,88.9,92.2],
  echo:[3,4,4,5, 5,4,6,4, 6,7,5,7],
  backwards:[2,3,4,3, 3,3,4,4, 4,5,5,6],
  words:[9,12,8,11, 12,11,10,14, 13,10,14,13],
  link:[3,4,2,4, 5,3,5,4, 4,5,4,5]
};
export const dateAt=i=>new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
export const dayLabel=i=>new Date(dateAt(i)).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const rand=random('three months');
const rest=[17,24,29,37,53,64,76,84];
export const rows=[];
for(const [month,first] of [0,31,59].entries()){
  const days=range([31,28,31][month]).map(n=>n+first).filter(d=>!rest.includes(d));
  for(let i=0;i<4;i++){
    shuffle(Object.keys(scores),rand).forEach((exercise,j)=>{
      const round=4*month+i;
      rows.push({exercise,version:versions[exercise],score:scores[exercise][round],
        day:days[Math.floor((16*i+j)*days.length/64)]});
    });
  }
}
// Start after two observations for every game. All calendar snapshots use the
// same rolling four-result calculation as the private beta profile.
export const start=rows[31].day,end=89;
export const snapshots=range(end+1).map(day=>radar(rows.filter(r=>r.day<=day)));
export function changes(from,to){
  return axes.map(axis=>{
    const a=snapshots[from][axis].value,b=snapshots[to][axis].value;
    return {axis,a,b,delta:b-a};
  });
}
export const raw=r=>resultText({...r,valid:true}).replace(' / ','/');
export function personalBest(list){
  const target=goals[list[0].exercise];
  const direction=Math.sign(target[3]-target[0]);
  return list.reduce((best,row)=>direction*(row.score-best.score)>0?row:best);
}
export function monthReport(){
  const monthly=rows.filter(r=>r.day>=59);
  const rising=changes(58,end).filter(r=>r.delta>0).sort((a,b)=>b.delta-a.delta);
  const gains=Object.keys(scores).map(id=>{
    const series=rows.filter(r=>r.exercise===id);
    const before=series.filter(r=>r.day<59).slice(-4),after=series.slice(-4);
    const average=list=>list.reduce((sum,r)=>sum+scale(id,r.score),0)/list.length;
    return {id,record:personalBest(series).day>=59,before:before.at(-1),after:after.at(-1),gain:average(after)-average(before)};
  }).sort((a,b)=>b.gain-a.gain);
  const top=gains[0],records=gains.filter(g=>g.record).map(g=>g.id);
  const days=new Set(monthly.map(r=>r.day)).size;
  const games=new Set(monthly.map(r=>r.exercise)).size;
  const text=['Baseline · March 2027','Sample report · '+days+' days · '+games+' games','',
    ...rising.slice(0,3).map(({axis,delta},i)=>['🥇','🥈','🥉'][i]+' '+axis+' ↑ '+delta),
    '', 'Most improved · '+library[top.id].title,
    'Last scores · '+raw(top.before)+' → '+raw(top.after),
    '🏆 Personal bests in '+records.length+' games','','https://emh.io/baseline/'].join('\n');
  return {rising,days,games,records,text,top};
}
