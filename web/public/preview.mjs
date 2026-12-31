import {library,resultText} from './library.mjs';
import {versions} from './model.mjs';
import {groups,axes,scale,goals,radar} from './radar.mjs';
import {chart,drawSeries} from './profile.mjs';
import {icon} from './art.mjs';

const samples=[
  ['arithmetic',31,'11111111 11110111 11111111 11111111','One tile per attempt. 31 correct out of 32 attempted. The clock stopped before the remaining 16.'],
  ['memory',86.7,'11110 11111 11010','One row per third. Orange marks hits out of five targets. Three false alarms also affected the score.','12 hits · 3 false alarms'],
  ['symbols',845,'011110','One tile per 15 seconds. Orange means the median correct response met the 850 ms target.','≤850 ms by interval'],
  ['towers',3,'1101','One tile per puzzle, from two moves to five. Orange means solved optimally.'],
  ['echo',6,'111110 111000','Two tries per length, starting at two taps. Both attempts at seven missed.'],
  ['grid',.33,'110 101','Two grids, three dots each. Four exact matches and two off by one cell.','Exact placements'],
  ['redraw',30,'111111 111110 111100 111111 111000 111111','One row per figure. Each orange tile is one correctly placed line.'],
  ['quantity',34,'11110111 11101111 10111110 11111101 11101111','One tile per comparison, in order. No indication of which side was correct.'],
  ['sides',17,'11111 11011 10110 11111','Each choice gets a tile. White includes early, missed and incorrect responses.'],
  ['rotation',21,'111111 111101 110111 111110','One tile per pair. Correct matches and correct mirrors both count.'],
  ['words',12,'11101 10101 01011 10010','One tile per word in original puzzle order, regardless of skips or revisits.'],
  ['tracking',19,'111 11100 1111 1110 110 11110','One row per round, as wide as the number of targets. Orange counts recovered targets.'],
  ['link',4,'11011','One tile per clue set. No answers or clue words.'],
  ['parallel',2,'1101 1011 0111','Each tile shows whether final error was within 2°. The headline is mean error across all 12 pairs.','Within 2°'],
  ['backwards',5,'111011 1000','Two tries per length. One successful reverse sequence of five, then two misses at six.'],
  ['pictures',43,'1111111111 1111111111 11000 1111111111 1111111111 10000','Top three lines count 22 repeats caught. Bottom three count 21 new scenes correctly ignored.','22 repeats · 21 new']
];
const tiles=pattern=>Array.from(pattern,c=>({'1':'🟧','0':'⬜',' ':'\n'})[c]).join('');
const fmt=(exercise,score)=>resultText({exercise,score,version:versions[exercise],valid:true}).replace(' / ','/');
function render(strip){
  document.querySelector('#events').setAttribute('aria-pressed',String(!strip));
  document.querySelector('#strip').setAttribute('aria-pressed',String(strip));
  const cards=document.querySelector('#cards');
  cards.replaceChildren();
  for(const [i,[id,score,pattern,caption,hint]] of samples.entries()){
    const filled=Math.round(scale(id,score)/10);
    const bar='1'.repeat(filled)+'0'.repeat(10-filled);
    const grid=strip?tiles(bar):tiles(pattern);
    const text=['Baseline #'+String(i+8).padStart(3,'0'),library[id].title+' · '+fmt(id,score)+(goals[id][0]>goals[id][3]?' ↓':''),
      strip?'Game target':hint,grid,'https://emh.io/baseline/'].filter(Boolean).join('\n');
    const card=document.createElement('article');
    card.innerHTML=`<div class="cardtop">${icon(id)}<button>Copy</button></div><div class="message"></div><p>${strip?'Orange shows progress on the proposed scale, rounded to the nearest tenth.':caption}</p>`;
    card.querySelector('.message').textContent=text;
    const button=card.querySelector('button');
    button.onclick=async()=>{
      try{await navigator.clipboard.writeText(text);button.textContent='Copied';setTimeout(()=>button.textContent='Copy',1500)}
      catch{window.prompt('Copy this example',text)}
    };
    cards.append(card);
  }
}
document.querySelector('#events').onclick=()=>render(false);
document.querySelector('#strip').onclick=()=>render(true);
render(false);
document.querySelector('#plot').innerHTML=chart();
const controls=document.querySelector('#controls');
for(const axis of axes){
  controls.insertAdjacentHTML('beforeend',`<h3>${axis} · <span></span></h3>`);
  for(const id of groups[axis].flat()){
    const unit=({grid:' (cells)',parallel:' (°)',memory:' (%)',symbols:' (ms)'})[id]??'';
    controls.insertAdjacentHTML('beforeend',`<label>${library[id].title}${unit}<input type="number" min="0" step="any" id="${id}"><output></output></label>`);
  }
}
function update(){
  const rows=samples.map(([exercise])=>{
    const el=document.getElementById(exercise),score=el.valueAsNumber;
    el.nextElementSibling.textContent=Number.isFinite(score)?Math.round(scale(exercise,score)):'—';
    return {exercise,score,version:versions[exercise]};
  });
  const values=radar(rows);
  drawSeries(document.querySelector('#self'),values,'#ed5128');
  controls.querySelectorAll('h3 span').forEach((s,i)=>s.textContent=values[axes[i]]?.value??'—');
}
function preset(level){
  for(const [id,sample] of samples)document.getElementById(id).value=level<0?sample:goals[id][level];
  update();
}
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>preset(+b.dataset.level));
controls.oninput=update;
preset(-1);
