// Reproduce the web fidelity review. Synthetic sessions only. No network or player data.
import assert from 'node:assert/strict';
import {createSet} from '../web/server/exercises.mjs';
import {words,vocabulary} from '../web/server/words.mjs';
import {score} from '../web/server/scoring.mjs';
import {random,pictureEnd,trajectory} from '../web/public/model.mjs';
import {triples,comparisons,alignments,errorDegrees,mixedDots,sequences,paths} from '../web/public/drills.mjs';
import {models} from '../web/server/cube-bank.mjs';
import {library} from '../web/public/library.mjs';
import {drills} from '../web/public/drills.mjs';
const N=1000;
const links=Object.values({...library,...drills}).flatMap(t=>t.sources.map(s=>s[1]));
const distinct=a=>new Set(a).size;
const histogram=a=>Object.fromEntries([...new Set(a)].sort((a,b)=>a-b).map(k=>[k,a.filter(v=>v===k).length]));
const summary=a=>({min:Math.min(...a),mean:+(a.reduce((n,v)=>n+v,0)/a.length).toFixed(2),max:Math.max(...a)});
const correct=(id,items,n)=>Array.from({length:n},(_,i)=>id==='symbols'
  ?{i,t:(i+1)*400,onset:i*400,v:items.key.indexOf(items.items[i])%3}
  :{i,t:(i+1)*1500,v:items[i].options.indexOf(items[i].a-items[i].b)});
const signature=w=>[...w].sort().join('');
console.log({links:links.length,distinctURLs:distinct(links),cubeModels:models.length,
  targets:words.length,accepted:vocabulary.length,wordsBySolutions:histogram(words.map(w=>vocabulary.filter(v=>signature(v)===signature(w)).length)),
  linksBank:triples.length,linksWithAlternate:triples.filter(x=>x.answers.length>1).length});
const solutionWords=new Set(triples.flatMap(t=>t.answers));
const overlap=triples.filter(t=>t.clues.some(c=>solutionWords.has(c.toUpperCase())));
console.log({linksWithSolutionAsClue:overlap.length,distinctSolutionsUsedAsClues:distinct(overlap.flatMap(t=>t.clues).filter(c=>solutionWords.has(c.toUpperCase())))});
const swaps=[],lags=[],switches=[],close=[],early=[],last=[],symbolChanges=[],threeMarks=[],leak=[],correctByHalf=[];
let repeats=0;
function positionOnly(pictures){
  const taps=Array.from({length:25},(_,i)=>({i:i+25,t:75700+i*700,onset:75000+i*700,v:1}));
  return score('pictures',pictures,taps,pictureEnd(taps));
}
for(let seed=0;seed<N;seed++){
  const set=id=>createSet(id,seed),rand=random(seed);
  const rotation=set('rotation');
  assert.equal(rotation.filter(x=>x.angle===0&&!x.flip).length,2);
  assert.equal(distinct(rotation.map(x=>[x.flip,x.angle,x.axis].join())),24);
  const anagrams=set('words'); // No day supplied, uses the Practice sampler.
  swaps.push(anagrams.filter(({word,scramble})=>[...word].filter((c,i)=>c!==scramble[i]).length===2).length);
  const math=set('math');
  assert.equal(math.filter(m=>m.a%10<m.b%10).length,72);
  assert.equal(math.filter(m=>m.options[0]%10!==m.options[1]%10).length,48);
  const tracking=set('tracking');
  assert.deepEqual(tracking.map(x=>x.targets.length).sort(),[3,3,4,4,5,5]);
  const memory=set('memory');
  assert.equal(memory.filter((x,i)=>x===memory[i-2]).length,15);
  const few=score('memory',memory,[2,3,4].map(i=>({i,v:1,t:i*1750+500})),108500);
  assert(!few.eligible);
  threeMarks.push(few.accuracy);
  const pictures=set('pictures'),isRepeat=pictures.map((x,i)=>pictures.indexOf(x)<i);
  const gaps=pictures.flatMap((x,i)=>isRepeat[i]?[i-pictures.lastIndexOf(x,i-1)]:[]);
  lags.push(...gaps);
  assert.deepEqual(histogram([...new Set(pictures)].map(x=>pictures.filter(y=>x===y).length)),{1:5,2:15,3:5});
  early.push(isRepeat.slice(0,25).filter(Boolean).length);
  last.push(isRepeat.slice(25).filter(Boolean).length);
  const r=positionOnly(pictures);
  correctByHalf.push(r.accuracy);
  leak.push(+r.eligible);
  const key=set('symbols').key;
  symbolChanges.push([4,0,2].filter(v=>key.indexOf(key[v])%3!==v%3).length);
  const seq=sequences(rand);
  if(seq.some((s,i)=>i%2===1&&String(s)===String(seq[i-1])))repeats++;
  const arrays=comparisons(rand);
  assert.equal(arrays.filter(v=>v.equalTotal).length,20);
  assert.equal(distinct(arrays.map(v=>Math.max(...v.counts)/Math.min(...v.counts))),10);
  const sides=mixedDots(rand);
  switches.push(sides.filter((s,i)=>i&&s.opposite!==sides[i-1].opposite).length);
  close.push(...alignments(rand).map(a=>errorDegrees(a.start,a.angle)));
}
console.log({seeds:N,oneSwapPerPack:summary(swaps),threeBlindTwoBackMarks:summary(threeMarks),
  gapBetweenPictureOnsetsInSlots:summary(lags),repeatsInFirstHalf:summary(early),repeatsInSecondHalf:summary(last),
  markOnlyLastHalfPercent:summary(correctByHalf),markOnlyLastHalfEligible:leak.reduce((n,v)=>n+v,0),
  changedWarmupAnswers:summary(symbolChanges),sameEchoPathInBothAttempts:repeats,
  switchesPerMixedBlock:summary(switches),startingLineError:summary(close)});
for(const id of ['symbols','math']){
  const items=createSet(id,5);
  for(const n of [6,40]){
    const {score:points,accuracy,eligible}=score(id,items,correct(id,items,n),120000);
    console.log({id,n,points,accuracy,eligible});
  }
}
const starts=[['ABC','',''],['AB','C',''],['AB','','C'],['A','BC',''],['A','B','C'],['','AB','C']];
console.log('Tower problems by depth ignoring piece relabeling', [2,3,4,5].map(d=>starts.reduce((n,s)=>n+paths(s,d).length,0)));
const tracking=createSet('tracking',5);
console.log('Tracking, nominal initial speed in field widths/s',tracking.map(({path,targets},i)=>{
  const [a,b]=trajectory(path,tracking[i].speed??i);
  return [targets.length,+(Math.hypot(b[0][0]-a[0][0],b[0][1]-a[0][1])*60).toFixed(3)];
}));

const holdout=Array.from({length:N},(_,i)=>positionOnly(createSet('pictures','holdout-'+i)));
console.log('Independent seed set, same position-only rule',summary(holdout.map(r=>r.accuracy)),holdout.filter(r=>r.eligible).length);
