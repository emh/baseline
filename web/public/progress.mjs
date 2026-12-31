import {chart,drawSeries} from './profile.mjs';
import {axes,groups} from './radar.mjs';
import {library} from './library.mjs';
import {range} from './model.mjs';
import {rows,start,end,changes,snapshots,raw,dateAt,dayLabel,personalBest,monthReport} from './sample-history.mjs';

const $=s=>document.querySelector(s);
const tones=['#af337b','#c7410b','#12649f','#6043a9','#167767','#242421','#976600'];
const dashes=['5 4','','9 4','2 3','11 3 2 3','','6 3 1 3'];
const change=d=>d===0?'—':(d>0?'↑ ':'↓ ')+Math.abs(d);
const ids=axis=>groups[axis].flat();
const plays=Object.fromEntries(axes.map(axis=>[axis,new Set(rows.filter(r=>ids(axis).includes(r.exercise)).map(r=>r.day))]));
const slider=$('#progressDay'),since=$('#since'),inspect=$('#inspect');
let from=58,to=end,selected=end,interval;
const active=new Set(['Working memory','Spatial','Attention']);
const open=new Set();
const x=(day,width)=>width*(day-from)/(to-from);
const y=(value,height)=>height*(1-value/100);
const val=(axis,day)=>snapshots[day][axis].value;
function trace(axis,width,height,dots){
  const point=(d,v)=>[x(d,width),y(v,height)];
  let path='M'+point(from,val(axis,from)),marks='';
  for(let day=from;day<=to;day++){
    const [cx,cy]=point(day,val(axis,day));
    path+='H'+cx+'V'+cy;
    if(dots&&plays[axis].has(day))marks+=`<circle cx="${cx}" cy="${cy}" r="3.2" fill="white" stroke="currentColor" stroke-width="1.8"/>`;
  }
  const dash=dots?dashes[axes.indexOf(axis)]:'';
  return `<path d="${path}" stroke="currentColor" fill="none" stroke-width="${dots?2.5:2}" stroke-linejoin="round" stroke-dasharray="${dash||'none'}"/>${marks}<circle cx="${width}" cy="${y(val(axis,to),height)}" r="3" fill="currentColor"/>`;
}
function breakdown(axis){
  return ids(axis).map(id=>{
    const list=rows.filter(r=>r.exercise===id&&r.day<=to);
    const first=list.filter(r=>r.day<=from).at(-1),last=list.at(-1);
    const n=list.filter(r=>r.day>from).length;
    return `<div><span>${library[id].title}</span><b>${raw(first)} → ${raw(last)}</b><small>${n} new round${n===1?'':'s'} · Last played ${dayLabel(last.day)}</small><small>Personal best · ${raw(personalBest(list))}</small></div>`;
  }).join('');
}
$('#overlay').innerHTML=chart().replace('id="friend"','id="previous"').replace('id="self"','id="latest"');
function comparison(){
  drawSeries($('#previous'),snapshots[from],'#656561');
  drawSeries($('#latest'),snapshots[to],'#ed5128');
  $('#then').textContent=dayLabel(from);
  $('#now').textContent=dayLabel(to);
  $('#dayValue').textContent=dayLabel(to);
  slider.value=to;
  slider.setAttribute('aria-valuetext',dayLabel(to));
  $('#minis').innerHTML=changes(from,to).map(({axis,a,b,delta},i)=>`
    <details data-axis="${axis}" ${open.has(axis)?'open':''}>
      <summary class="measure"><span>${axis}</span>
      <svg viewBox="-4 -4 124 58" role="img" aria-label="${a} to ${b}" style="color:${tones[i]}">
      <path d="M0 25H116" stroke="#dad8d0" stroke-dasharray="3 4"/>${trace(axis,116,50,false)}</svg>
      <b>${b}</b><strong>${change(delta)}</strong></summary>
      <div class="drilldown"><small>Last raw score at each date</small>${breakdown(axis)}</div>
    </details>`).join('');
  for(const item of document.querySelectorAll('#minis details')){
    item.ontoggle=()=>{if(item.isConnected)(item.open?open.add(item.dataset.axis):open.delete(item.dataset.axis))};
  }
}
const series=$('#series');
series.innerHTML=axes.map((axis,i)=>`<button data-name="${axis}" style="--tone:${tones[i]}">${axis}</button>`).join('')+'<button id="allLines">Show all</button>';
series.onclick=e=>{
  const name=e.target.dataset.name;
  if(e.target.id==='allLines'){
    active.clear();axes.forEach(a=>active.add(a));
  }else if(name){
    if(active.has(name)){
      if(active.size===1)return;
      active.delete(name);
    }else active.add(name);
  }else return;
  trends();
};
function readings(){
  inspect.value=selected;
  inspect.setAttribute('aria-valuetext',dayLabel(selected));
  $('#inspectDate').textContent=dayLabel(selected);
  $('#readings').innerHTML=axes.map((a,i)=>active.has(a)?`<span style="--tone:${tones[i]}">${a} <b>${val(a,selected)}</b></span>`:'').join('');
  $('#cursor').setAttribute('transform',`translate(${x(selected,plotWidth)} 0)`);
}
let plotWidth;
function trends(){
  for(const b of series.querySelectorAll('[data-name]'))b.setAttribute('aria-pressed',active.has(b.dataset.name));
  const narrow=$('#lineChart').clientWidth<600;
  const w=plotWidth=narrow?235:690,h=narrow?270:310;
  const shown=axes.filter(a=>active.has(a)).sort((a,b)=>val(b,to)-val(a,to));
  const labels=shown.map(a=>y(val(a,to),h));
  for(let i=1;i<labels.length;i++)labels[i]=Math.max(labels[i],labels[i-1]+22);
  labels[labels.length-1]=Math.min(h,labels.at(-1));
  for(let i=labels.length-2;i>=0;i--)labels[i]=Math.min(labels[i],labels[i+1]-22);
  const ticks=range(Math.min(to-from+1,narrow?3:6)).map((_,i,arr)=>from+Math.round((to-from)*i/(arr.length-1)));
  $('#lineChart').innerHTML=`<svg viewBox="-38 -13 ${w+201} ${h+55}" role="img" aria-label="Area scores from ${dayLabel(from)} to ${dayLabel(to)}">
    ${[0,25,50,75,100].map(v=>`<path d="M0 ${y(v,h)}h${w}" stroke="#dedbd3"/><text x="-8" y="${y(v,h)+5}" text-anchor="end">${v}</text>`).join('')}
    ${ticks.map(d=>`<text text-anchor="middle" x="${x(d,w)}" y="${h+27}">${dayLabel(d)}</text>`).join('')}
    <path id="cursor" d="M0 0V${h}" stroke="#888" stroke-dasharray="3 3"/>
    ${shown.map((a,i)=>{
      const labelY=labels[i],last=y(val(a,to),h);
      return `<g style="color:${tones[axes.indexOf(a)]}">${trace(a,w,h,true)}
        <path d="M${w} ${last}L${w+17} ${labelY}h6" fill="none" stroke="currentColor"/>
        <text x="${w+27}" y="${labelY+5}" fill="currentColor" font-weight="600">${a}</text></g>`;
    }).join('')}</svg>`;
  inspect.min=from;inspect.max=to;
  readings();
}
inspect.oninput=()=>{selected=+inspect.value;readings()};
$('#lineChart').onclick=e=>{
  const svg=$('#lineChart svg');
  const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  selected=Math.round(from+(to-from)*Math.min(1,Math.max(0,pos.x/plotWidth)));readings();
};
function refresh(){
  selected=to;
  comparison();trends();
}
const play=$('#playback');
function pause(){
  clearInterval(interval);interval=null;
  play.textContent='▶';play.setAttribute('aria-label','Play progress');
}
function choose(day){
  pause();from=day;to=end;since.value=dateAt(day);
  slider.min=day+1;slider.max=end;
  for(const b of document.querySelectorAll('[data-since]'))b.setAttribute('aria-pressed',+b.value===day);
  refresh();
}
for(const b of document.querySelectorAll('[data-since]')){
  b.value=({start,week:end-7,month:58})[b.dataset.since];
  b.onclick=()=>choose(+b.value);
}
since.min=dateAt(start);since.max=dateAt(end-1);
since.onchange=()=>{
  if(since.value&&since.validity.valid)choose((since.valueAsNumber-Date.UTC(2027,0,1))/86400000);
  else since.value=dateAt(from);
};
slider.oninput=()=>{pause();to=+slider.value;refresh()};
play.onclick=()=>{
  if(interval)return pause();
  if(to===end)to=from+1;
  refresh();play.textContent='Ⅱ';play.setAttribute('aria-label','Pause progress');
  interval=setInterval(()=>{
    to=Math.min(end,to+1);refresh();
    if(to===end)pause();
  },Math.min(750,Math.max(200,11500/(end-from))));
};
choose(from);
window.addEventListener('resize',trends);

const report=monthReport();
$('#reportBody').innerHTML=`<div class="bigStat"><b>${report.days}</b> days played</div>
<p>${report.games} games · Personal bests in ${report.records.length}</p>
<div class="monthDots" aria-label="Practice and daily activity in March">${range(31).map(i=>`<i class="${rows.some(r=>r.day===59+i)?'played':''}" title="March ${i+1}"></i>`).join('')}</div>
<div class="mono">Largest gains · points</div>
${report.rising.slice(0,3).map(({axis,a,b,delta})=>`<div class="rise"><b>${axis}</b><span>${a} → ${b}</span><strong>+${delta}</strong></div>`).join('')}
<div class="mono">Most improved game</div>
<h2>${library[report.top.id].title}</h2>
<p>Last scores · ${raw(report.top.before)} → ${raw(report.top.after)}</p>`;
$('#reportText').textContent=report.text;
$('#copyReport').onclick=async e=>{
  const b=e.currentTarget;
  try{
    await navigator.clipboard.writeText(report.text);
    b.textContent='Copied ✓';setTimeout(()=>b.textContent='Copy text',1600);
  }catch{window.prompt('Copy this sample report',report.text)}
};
