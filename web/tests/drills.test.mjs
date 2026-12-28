import test from 'node:test';
import assert from 'node:assert/strict';
import {random,range} from '../public/model.mjs';
import {ids} from '../public/library.mjs';
import {drills,operators,sequences,endOfSpan,alignments,puzzles,paths,move,cloud,comparisons,distance,errorDegrees,triples,mixedDots,dotResponse} from '../public/drills.mjs';

test('all games appear in daily and practice',()=>{
  assert.equal(ids.length,16);
  assert(ids.includes('arithmetic'));
  assert(!ids.includes('math'));
  for(const [id,x] of Object.entries(drills)){
    assert.equal(ids.includes(id),!Object.hasOwn(operators,id));
    assert(x.format);
    assert(x.sources[0][1].startsWith('https://'));
  }
  assert.equal(new Set(triples.map(t=>t.answers[0])).size,triples.length);
  for(const t of triples){
    assert.equal(t.clues.length,3);
    assert(t.clues.every(c=>/^[a-z]+$/.test(c)));
  }
});
test('each tower puzzle has the requested shortest path',()=>{
  assert.equal(move(['A','B','C'],0,2),null);
  assert.deepEqual(move(['AB','C',''],0,2),['A','C','B']);
  for(const level of range(3)){
    const set=puzzles(random(level));
    assert.deepEqual(set.map(p=>p.minimum),[2,3,4,5]);
    for(const {start,goal,minimum} of set){
      const matches=state=>state.join('/')===goal.join('/');
      for(const d of range(minimum))assert(!paths(start,d).some(matches));
      assert(paths(start,minimum).some(matches));
    }
  }
});
test('dot comparisons balance sides and area without overlapping',()=>{
  for(const level of range(3)){
    const rand=random('dots'+level),set=comparisons(rand);
    assert.equal(set.length,40);
    const ratios=set.map(t=>Math.max(...t.counts)/Math.min(...t.counts));
    assert.equal(new Set(ratios).size,10);
    assert.equal(Math.min(...ratios),1.12);
    assert.equal(Math.max(...ratios),2);
    for(const side of [0,1])for(const equal of [false,true])
      assert.equal(set.filter(t=>t.answer===side&&t.equalTotal===equal).length,10);
    for(const {counts,answer,equalTotal} of set){
      assert(counts[answer]>counts[1-answer]);
      for(const n of counts){
        assert(n>=5&&n<=32);
        const area=(equalTotal?Math.min(...counts):n)*11;
        const dots=cloud(n,area,rand);
        assert.equal(dots.length,n);
        assert(Math.abs(dots.reduce((a,b)=>a+b.r**2,0)-area)<1e-6);
        dots.forEach(({x,y,r},i)=>{
          assert(Math.hypot(x-50,y-50)+r<=50);
          for(const d of dots.slice(0,i))assert(Math.hypot(x-d.x,y-d.y)>=r+d.r);
        });
      }
    }
  }
});
test('orientation wraps at 180 and grid error pairs each position once',()=>{
  assert.equal(errorDegrees(178,2),4);
  assert.equal(errorDegrees(45,225),0);
  assert.equal(errorDegrees(-90,180),90);
  assert.equal(distance([0,15,24],[24,0,15]),0);
  assert.equal(distance([0,4],[1,2]),3);
});

test('Same / Opposite mixes both rules and excludes anticipations and late choices',()=>{
  const trials=mixedDots(random('mixed'));
  assert.equal(trials.length,20);
  for(const side of [0,1])for(const opposite of [false,true]){
    assert.equal(trials.filter(t=>t.side===side&&t.opposite===opposite).length,5);
    const trial={side,opposite},correct=opposite?1-side:side;
    assert.equal(dotResponse(trial,correct,199),'early');
    assert.equal(dotResponse(trial,correct,201),'correct');
    assert.equal(dotResponse(trial,1-correct,500),'wrong');
    assert.equal(dotResponse(trial,correct,1249),'correct');
    assert.equal(dotResponse(trial,correct,1250),'missed');
  }
});

test('Echo advances after one match and stops after two misses at the same length',()=>{
  const deck=sequences(random('echo'));
  assert.deepEqual(deck.map(s=>s.length),[2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9]);
  assert(deck.every(s=>new Set(s).size===s.length));
  assert.equal(endOfSpan(0,0),false);
  assert.equal(endOfSpan(1,0),false);
  assert.equal(endOfSpan(2,0),true);
  assert.equal(endOfSpan(2,2),false);
  assert.equal(endOfSpan(3,2),false);
  assert.equal(endOfSpan(4,2),true);
  assert.equal(endOfSpan(4,3),false);
});
test('Parallel presents three trials at each relative length',()=>{
  const trials=alignments(random('parallel'));
  assert.equal(trials.length,12);
  for(const length of [1.73,3.46,5.19,6.06])
    assert.equal(trials.filter(t=>t.scale===length/6.06).length,3);
});
