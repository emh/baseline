import test from 'node:test';
import assert from 'node:assert/strict';
import {calendar,createSet,DAY,utc,signature,mirrored} from '../server/exercises.mjs';
import {words,accepts} from '../server/words.mjs';
import {duration,ids,library} from '../public/library.mjs';
import {profile,rotationTurn,trajectory,pictureTurn,pictureEnd} from '../public/model.mjs';
import {scene,pattern} from '../public/art.mjs';
import {score,BadAnswers,rank} from '../server/scoring.mjs';

test('16-day cycles cover all games and preserve the seven-day view',()=>{
  const first=Date.parse('2026-12-21');
  let last;
  for(let n=0;n<730;n++){
    const day=utc(first+n*DAY),{today,days}=calendar(day);
    assert.deepEqual(today,days[n%7]);
    assert.equal(today.number,n+1);
    assert.notEqual(today.exercise,last);
    assert.equal(today.day,day);
    assert.equal(days.length,7);
    if(n>=7&&(n-7)%ids.length===0)assert.deepEqual(new Set(ids.map((_,j)=>calendar(utc(first+(n+j)*DAY)).today.exercise)),new Set(ids));
    last=today.exercise;
  }
  for(const id of ids){
    assert.ok(duration(id)<=300000);
    assert.ok(library[id].sources.length>0);
    for(const [,url] of library[id].sources)assert.equal(new URL(url).protocol,'https:');
  }
});

test('legacy rotation figures are distinct, asymmetric and balanced across angles',()=>{
  for(let n=0;n<30;n++){
    const items=createSet('rotation',n,undefined,2);
    assert.equal(new Set(items.flatMap(({shape})=>[signature(shape),signature(mirrored(shape))])).size,48);
    for(const angle of [45,90,135,180])for(const flip of [0,1])
      assert.equal(items.filter(v=>v.angle===angle&&v.flip===flip).length,3);
  }
  assert.deepEqual(rotationTurn([],5000),{i:1,start:5000});
  assert.deepEqual(rotationTurn([{i:1,t:5500}],10700),{i:3,start:10700});
});

test('word packs balance solution counts without early repeats',()=>{
  const sort=s=>Array.from(s).sort().join('');
  assert.equal(new Set(words.map(sort)).size,words.length);
  const seen=new Set();
  for(let week=0;week<20;week++){
    const day=utc(Date.parse('2026-12-28')+week*ids.length*DAY);
    for(const {word,scramble} of createSet('words','a'+week,day)){
      assert.match(word,/^[a-z]{6}$/);
      assert.equal(sort(word),sort(scramble));
      assert.equal(accepts(word,scramble),false);
      assert.ok(!seen.has(word));
      seen.add(word);
    }
  }
});

test('every generated task is reproducible and has a perfect response sequence',()=>{
  for(const id of ['rotation','words','math','symbols','tracking','memory','pictures']){
    const set=createSet(id,'sample');
    assert.deepEqual(set,createSet(id,'sample'));
    const inputs=id==='symbols'?set.items:set;
    const answers=[];
    for(const [i,item] of inputs.entries()){
      let t=200+i*500,v;
      switch(id){
        case 'rotation':v=item.flip;break;
        case 'words':v=item.word;break;
        case 'math':v=item.options.indexOf(item.a-item.b);break;
        case 'symbols':v=set.key.indexOf(item)%3;t=50*i;break;
        case 'tracking':v=item.targets;t=16000*i+8000;break;
        case 'memory':if(i<2||item!==set[i-2])continue;v=1;t=1750*i+200;break;
        case 'pictures':if(set.indexOf(item)===i)continue;v=1;t=pictureTurn(answers,0).start+(i-pictureTurn(answers,0).i)*3000+600;break;
      }
      answers.push({i,t,v});
    }
    const result=score(id,set,answers,duration(id));
    assert.equal(result.accuracy,100,id);
    assert.equal(result.score,{rotation:24,words:20,math:96,tracking:24,memory:100,pictures:50,symbols:50}[id]);
    assert.equal(score(id,set,[],duration(id)).score,null);
    assert.throws(()=>score(id,set,[answers[0],answers[0]],duration(id)),BadAnswers);
  }
});
test('math answer positions, distractors and borrowing are independently balanced',()=>{
  const problems=createSet('math','math');
  for(const position of [0,1])for(const delta of [-10,-1,1,10]){
    const subset=problems.filter(({a,b,options})=>options[position]===a-b&&options[1-position]===a-b+delta);
    assert.equal(subset.length,12);
    assert.equal(subset.filter(({a,b})=>a%10<b%10).length,9);
  }
});
test('Picture Recall is playable without colour in every round',()=>{
  const geometry=id=>scene(id).replace(/#[0-9a-f]{6}/gi,'#000000');
  for(let seed=0;seed<500;seed++){
    const items=createSet('pictures',seed);
    const shapes=items.map(geometry);
    assert.equal(new Set(shapes).size,25);
    const taps=[];
    let time=0;
    for(const [i,shape] of shapes.entries()){
      if(shapes.indexOf(shape)===i)time+=3000;
      else{time+=500;taps.push({i,t:time,v:1})}
    }
    assert.equal(score('pictures',items,taps,duration('pictures')).score,50);
  }
});
test('recognition tasks use distinct stimuli and tested repeat counts',()=>{
  assert.equal(new Set(Array.from({length:225},(_,i)=>scene(i))).size,225);
  assert.equal(new Set(Array.from({length:14},(_,i)=>pattern(i))).size,14);
  for(let seed=0;seed<200;seed++){
    const items=createSet('pictures',seed),memory=createSet('memory',seed);
    assert.equal(memory.filter((v,i)=>v===memory[i-2]).length,15);
    const appearances=new Map(),last=new Map();
    let sequence='';
    for(const [i,id] of items.entries()){
      sequence+=last.has(id)?'R':'N';
      if(last.has(id))assert.ok(i-last.get(id)>=3);
      last.set(id,i);
      appearances.set(id,(appearances.get(id)??0)+1);
    }
    assert.equal(sequence.length,50);
    assert.match(sequence,/^NNN/);
    assert.doesNotMatch(sequence,/NNNNN|RRRRR/);
    assert.deepEqual([...appearances.values()].sort(),[
      ...Array(5).fill(1),...Array(15).fill(2),...Array(5).fill(3)
    ]);
  }
});
test('motion is deterministic, remains inside the field, and lasts five seconds',()=>{
  const frames=trajectory(532,5);
  assert.deepEqual(frames,trajectory(532,5));
  assert.equal(frames.length,301);
  assert.ok(frames.flat(2).every(n=>n>=.07&&n<=.93));
  assert.notDeepEqual(frames[0],frames.at(-1));
});
test('invalid timing, malformed and duplicate selections fail closed',()=>{
  for(const [id,i,t,v] of [
    ['memory',0,250,1],['tracking',0,8500,[0,0]],['tracking',0,1500,[1]],['rotation',0,5001,1],
    ['math',0,-1,1],['symbols',0,90000,2],['words',0,500,'not-a-word'],['pictures',0,3010,1]
  ])assert.throws(()=>score(id,createSet(id,5),[{i,t,v}],duration(id)),BadAnswers);
});
test('profile includes only past scores, rolling four sessions and eligible ranks',()=>{
  const entries=[15,25,45,65,85,100].map((accuracy,i)=>({exercise:'math',day:'2026-12-2'+i,accuracy,rank:i===1?46:null}));
  assert.deepEqual(profile(entries,'2026-12-24','accuracy'),{math:{n:4,value:55}});
  assert.deepEqual(profile(entries,'2026-12-24','rank'),{math:{n:1,value:46}});
  assert.equal(rank(6,2,10),70);
  assert.equal(rank(6,2,9),null);
});

test('alternate anagrams receive credit and only matching letter sets count',()=>{
  const items=[{word:'signal'}];
  for(const v of ['signal','ALIGNS','lasing']){
    assert.ok(accepts('signal',v));
    assert.equal(score('words',items,[{v,i:0,t:700}],900).score,1);
  }
  for(const v of ['signla','align','signs','denied','signals']){
    assert.equal(accepts('signal',v),false);
    assert.throws(()=>score('words',items,[{v,i:0,t:700}],900),BadAnswers);
  }
  assert.ok(accepts('indeed','denied'));
  assert.ok(accepts('nights','things'));
});

test('older tracking protocols keep their original targets and scores',()=>{
  for(const [version,count] of [[1,5],[2,3],[3,3]]){
    const items=createSet('tracking',10,undefined,version);
    assert.ok(items.every(item=>item.targets.length===count));
    const result=score('tracking',items,[{i:0,v:items[0].targets,t:8000}],96000);
    assert.equal(result.possible,6*count);
    assert.equal(result.correct,count);
    assert.throws(()=>score('tracking',items,[{i:0,v:[0,1,2,3,4,5].slice(0,count+1),t:8000}],96000),BadAnswers);
  }
});

test('full rotation windows include 23 transitions',()=>{
  const answers=Array.from({length:23},(_,i)=>({i,t:4999+i*5199}));
  assert.ok(duration('rotation')-rotationTurn(answers,119999).start>=5000);
});

test('picture pacing enforces minimum display and valid response windows',()=>{
  const items=createSet('pictures',12);
  assert.deepEqual(pictureTurn([{i:0,t:120}],450),{i:1,start:500});
  assert.equal(pictureEnd([{i:0,t:120}]),147500);
  const taps=[{i:0,t:250,v:1},{i:1,t:3401,v:1},{i:2,t:3701,v:1}];
  const result=score('pictures',items,taps,150000);
  assert.equal(result.ignored,2);
  assert.equal(result.falseAlarms,1);
  assert.equal(result.eligible,false);
  assert.throws(()=>score('pictures',items,[taps[0],{i:1,t:400,v:1}],150000),BadAnswers);
  for(let seed=0;seed<200;seed++){
    const pictures=[...new Set(createSet('pictures',seed))];
    for(let j=0;j<5;j++)assert.equal(pictures.filter(i=>Math.floor(i/5)%5===j).length,5);
    const memory=createSet('memory',seed);
    assert.ok(memory.every((v,i)=>v!==memory[i-1]));
  }
});

test('comparison eligibility and measured correct latency',()=>{
  const symbols=createSet('symbols',1);
  const answers=symbols.items.slice(0,7).map((v,i)=>({i,t:600+i*750,onset:100+i*750,v:symbols.key.indexOf(v)%3}));
  answers[0].v=(answers[0].v+1)%3;
  answers[0].onset=10;
  const run=(a,q)=>score('symbols',symbols,a,90000,q);
  assert.equal(run(answers).score,500);
  assert.ok(!run(answers).eligible);
  answers[6].onset+=70000;answers[6].t+=70000;
  assert.ok(run(answers).eligible);
  assert.ok(!run(answers.slice(0,6)).eligible);
  assert.ok(!run(answers,{interrupted:true}).eligible);
  const math=createSet('math',1);
  assert.ok(!score('math',math,[{i:0,t:400,v:0}],120000).eligible);
  const dots=createSet('tracking',1);
  const taps=dots.map((d,i)=>({i,t:7500+i*16000,v:d.targets}));
  assert.equal(score('tracking',dots,taps,96000,{frameMs:31}).eligible,false);
  assert.equal(score('tracking',dots,taps,96000,{frameMs:17}).eligible,true);
  const history=[1,2].map(version=>({day:'2026-12-0'+version,version,exercise:'math',accuracy:version*40}));
  assert.equal(profile(history,'2026-12-02','accuracy').math.value,80);
});

test('tracking opens with three and mixes every load once per half',()=>{
  const orders=new Set();
  for(let seed=0;seed<100;seed++){
    const items=createSet('tracking',seed);
    const counts=items.map(item=>item.targets.length);
    orders.add(counts.join());
    assert.equal(counts[0],3);
    assert.deepEqual(counts.slice(0,3).sort(),[3,4,5]);
    assert.deepEqual(counts.slice(3).sort(),[3,4,5]);
    assert.notEqual(counts[2],counts[3]);
    const answers=items.map(({targets},i)=>({i,t:i*16000+7500,v:targets}));
    const result=score('tracking',items,answers,96000,{frameMs:17});
    assert.equal(result.possible,24);
    assert.equal(result.score,24);
    assert.equal(result.eligible,true);
    for(const {i,t,v} of answers){
      const extra=Array.from({length:12},(_,n)=>n).find(n=>!v.includes(n));
      assert.throws(()=>score('tracking',items,[{i,t,v:[...v,extra]}],96000),BadAnswers);
    }
  }
  assert(orders.size>1);
});
