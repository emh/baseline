// Run with node docs/protocol-checks.mjs. No network or production data.
import assert from 'node:assert/strict';
import {createSet} from '../web/server/exercises.mjs';
import {score} from '../web/server/scoring.mjs';
import {duration} from '../web/public/library.mjs';
import {rotationTurn,profile} from '../web/public/model.mjs';
import {scene} from '../web/public/art.mjs';

const frequencies=list=>[...new Set(list)].map(x=>list.filter(v=>v===x).length);
let balanced=0, triples=0, pictureCounts=0, colourFree=0;
for(let seed=0;seed<1000;seed++){
  const pics=createSet('pictures',seed),unique=[...new Set(pics)];
  const groups=frequencies(unique.map(x=>Math.floor(x/5)%5));
  if(groups.length===5&&groups.every(n=>n===5))balanced++;
  if(frequencies(pics).sort().join('')==='1'.repeat(5)+'2'.repeat(15)+'3'.repeat(5))pictureCounts++;
  if(new Set(unique.map(id=>scene(id).replace(/#[0-9a-f]{6}/gi,'#000000'))).size===25)colourFree++;
  const memory=createSet('memory',seed);
  if(memory.some((x,i)=>i>=2&&x===memory[i-1]&&x===memory[i-2]))triples++;
}
console.log({balanced,pictureCounts,colourFree,triples});
for(const id of ['math','symbols','memory','pictures']){
  const set=createSet(id,123);
  const v=id==='math'?set[0].options.indexOf(set[0].a-set[0].b):
    id==='symbols'?set.key.indexOf(set.items[0])%3:1;
  const i=id==='memory'?set.findIndex((x,i)=>i>=2&&x===set[i-2]):
    id==='pictures'?set.findIndex((x,i)=>i>set.indexOf(x)):0;
  const result=score(id,set,[{i,v,t:500+i*(id==='memory'?1750:3000)}],duration(id));
  console.log('One correct response',id,result.score,result.accuracy,{eligible:result.eligible});
}
const answers=Array.from({length:23},(_,i)=>({i,t:4999+5199*i}));
const turn=rotationTurn(answers,answers.at(-1).t+200);
console.log('Remaining rotation budget in ms (window capped at 5000)',duration('rotation')-turn.start);
const history=[{exercise:'tracking',day:'2026-12-25',version:2,accuracy:100},
  {exercise:'tracking',day:'2026-12-18',version:1,accuracy:50}];
console.log('Version mixing example',profile(history,'2026-12-25','accuracy'));
assert.equal(score('rotation',createSet('rotation',123),answers.map(a=>({...a,v:0})),120000).attempted,23);
