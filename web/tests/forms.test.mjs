import test from 'node:test';
import assert from 'node:assert/strict';
import {createSet} from '../server/exercises.mjs';
import {score,BadAnswers} from '../server/scoring.mjs';
import {random,shuffle,range,symbolKey} from '../public/model.mjs';
import {drills,operators,calculate,move,paths,triples} from '../public/drills.mjs';
import {duration} from '../public/library.mjs';

function solution(id,x){
  if(x.op||operators[id])return calculate(x.op??id,x);
  if(id==='echo'||id==='redraw')return x;
  if(id==='backwards')return x.slice().reverse();
  if(id==='link')return x.answers[0];
  if(id==='quantity')return x.answer;
  if(id==='sides')return x.side^x.opposite;
  if(id==='grid')return {picks:x.targets,taps:shuffle(range(25),random(x.seed)).slice(0,3).map((n,i)=>[n,2500*i])};
  if(id==='parallel')return '1'.repeat(((x.angle-x.start+180)%180)/2);
  const trace=[];
  let state=x.start;
  for(let d=x.minimum;d>0;d--){
    search:for(let a=0;a<3;a++)for(let b=0;b<3;b++){
      const next=move(state,a,b);
      if(next&&paths(next,d-1).some(p=>String(p)===String(x.goal))){
        trace.push([a,b,10]);state=next;break search;
      }
    }
  }
  return trace;
}
for(const id of Object.keys(drills))test(id+' scores from raw inputs and rejects malformed responses',()=>{
  const deck=createSet(id,7);
  assert.deepEqual(createSet(id,7),deck);
  let t=0;
  const answers=deck.map((x,i)=>{
    const onset=t+((id==='echo'||id==='backwards')?1000*x.length:id==='redraw'?9000:id==='grid'?11000:id==='sides'?930:1000);
    t=onset+320;
    return {i,onset,t,v:solution(id,x)};
  });
  const grade=a=>score(id,deck,a,duration(id));
  const r=grade(answers);
  assert.equal(r.score,({redraw:36,parallel:0,grid:0,echo:9,backwards:9})[id]??deck.length);
  assert(r.eligible);
  assert(!grade([]).eligible);
  assert.throws(()=>grade([{...answers[0],v:{}}]),BadAnswers);
  assert.throws(()=>grade([answers[0],answers[0]]),BadAnswers);
  if(id==='grid'){
    answers[0].v.taps.length=1;
    assert(!grade(answers).eligible);
  }
});
test('arithmetic specifications, fixed switches, structure and sustained participation',()=>{
  for(let seed=0;seed<100;seed++){
    for(const id of Object.keys(operators)){
      const deck=createSet(id,seed);
      assert.equal(new Set(deck.map(x=>[x.a,x.b].join())).size,50);
      assert.equal(deck.filter(x=>x.complex).length,25);
      for(const x of deck){
        assert.equal(x.complex,({add:x.a%10+x.b%10>=10,subtract:x.a%10<x.b%10,multiply:x.a>=12,divide:x.a/x.b>=12})[id]);
        assert(Number.isInteger(calculate(id,x)));
      }
    }
    const sides=createSet('sides',seed);
    for(const f of [t=>t.opposite,t=>t.side^t.opposite])assert.equal(sides.filter((x,i)=>i&&f(x)!==f(sides[i-1])).length,10);
    assert.deepEqual(createSet('towers',seed).map(x=>x.structure),['0','0','1','2']);
    const memory=createSet('memory',seed);
    assert(!score('memory',memory,[2,3,4].map(i=>({i,v:1,t:i*1750+250})),108500).eligible);
    assert.deepEqual(createSet('symbols',seed).key,symbolKey(seed));
  }
});
test('sixteen consecutive Missing Link forms exhaust the bank',()=>{
  const used=new Set();
  for(let i=0;i<16;i++){
    const deck=createSet('link','pack-'+i+'-test');
    assert.deepEqual(deck.map(t=>t.kind).sort(),['after','after','before','before','mixed']);
    for(const t of deck)used.add(t.answers[0]);
  }
  assert.equal(used.size,triples.length);
  assert(!triples.some(t=>t.clues.some(c=>used.has(c.toUpperCase()))));
});

test('counterbalanced forms and word calibration separate first play, repeat and version',async()=>{
  const {analyze}=await import('../scripts/beta.mjs');
  const rows=['A','B','A'].map((f,i)=>{
    const seed='pilot-'+f,deck=createSet('link',seed);
    const responses=deck.map((x,j)=>({i:j,onset:j*2000,t:j*2000+600,v:j<i?null:x.answers[0]}));
    return {visitor_id:'private',exercise:'link',version:2,mode:'practice',start_ms:i*86400000,practice_seed:seed,
      elapsed_ms:10000,result:score('link',deck,responses,10000),responses};
  });
  const report=analyze([...rows,{...rows[0],version:1}]);
  assert.equal(report.pairs[0].change.mean,-1);
  assert.equal(report.items.filter(x=>x.group.endsWith('repeat')).length,5);
  assert.equal(report.items.filter(x=>x.group.endsWith('first')).length,10);
  assert(!JSON.stringify(report).includes('private'));
});

test('responding only to the last 25 pictures cannot qualify in the simulation',()=>{
  for(let seed=0;seed<1000;seed++){
    const deck=createSet('pictures',seed);
    const answers=range(25).map(j=>({i:25+j,t:75600+j*600,v:1}));
    assert.equal(score('pictures',deck,answers,150000).eligible,false);
  }
});

test('mixed arithmetic balances operation and complexity even for short attempts',()=>{
  for(let seed=0;seed<100;seed++){
    const deck=createSet('arithmetic',seed);
    assert.equal(deck.length,48);
    assert(deck.every(({op},i)=>op!==deck[i-1]?.op));
    for(let i=0;i<48;i+=4)
      assert.deepEqual(new Set(deck.slice(i,i+4).map(x=>x.op)),new Set(Object.keys(operators)));
    for(const op of Object.keys(operators)){
      const items=deck.filter(x=>x.op===op);
      assert.equal(items.filter(x=>x.complex).length,6);
      assert.equal(new Set(items.map(x=>[x.a,x.b].join())).size,12);
    }
    const partial=deck.slice(0,8).map((x,i)=>({i,onset:i*14000,t:i*14000+500,v:calculate(x.op,x)+(i%2)}));
    const result=score('arithmetic',deck,partial,120000);
    assert.equal(result.score,4);
    assert(result.eligible);
  }
});
