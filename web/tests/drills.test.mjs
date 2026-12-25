import test from 'node:test';
import assert from 'node:assert/strict';
import {random,range} from '../public/model.mjs';
import {ids} from '../public/library.mjs';
import {drills,puzzles,paths,move,cloud,comparisons,distance,errorDegrees,triples} from '../public/drills.mjs';

test('practice stays separate from the seven daily tasks',()=>{
  assert.equal(ids.length,7);
  assert.equal(Object.keys(drills).length,7);
  for(const [id,x] of Object.entries(drills)){
    assert(!ids.includes(id));
    assert.equal(x.levels.length,3);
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
    const set=puzzles(level,random(level));
    assert.equal(set.length,4);
    for(const {start,goal} of set){
      const matches=state=>state.join('/')===goal.join('/');
      for(const d of range(level+3))assert(!paths(start,d).some(matches));
      assert(paths(start,level+3).some(matches));
    }
  }
});
test('dot comparisons balance sides and area without overlapping',()=>{
  for(const level of range(3)){
    const rand=random('dots'+level),set=comparisons(level,rand);
    assert.equal(set.length,40);
    for(const side of [0,1])for(const equal of [false,true])
      assert.equal(set.filter(t=>t.answer===side&&t.equalTotal===equal).length,10);
    for(const {counts,answer,equalTotal} of set){
      assert.equal(counts[answer]/counts[1-answer],[2,1.5,1.2][level]);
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
