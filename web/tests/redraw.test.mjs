import test from 'node:test';
import assert from 'node:assert/strict';
import {edges} from '../public/redraw.mjs';
import {duration,resultText} from '../public/library.mjs';
import {createSet} from '../server/exercises.mjs';
import {signature} from '../server/redraw.mjs';
import {score,BadAnswers} from '../server/scoring.mjs';

test('Redraw figures span the grid and stay connected with two diagonals',()=>{
  assert.equal(edges.length,16);
  assert.equal(new Set(edges.map(String)).size,16);
  for(let seed=0;seed<1000;seed++){
    const deck=createSet('redraw',seed);
    assert.equal(deck.length,6);
    assert.equal(new Set(deck.map(signature)).size,6);
    let straight=0;
    for(const figure of deck){
      assert.equal(figure.length,6);
      assert.equal(new Set(figure).size,6);
      const lines=figure.map(i=>edges[i]);
      const diagonals=lines.filter(([a,b])=>a%3!==b%3&&Math.floor(a/3)!==Math.floor(b/3));
      assert.equal(diagonals.length,2);
      assert(diagonals.every(e=>e.includes(4)));
      if(diagonals.flat().reduce((s,n)=>s+n,0)===16)straight++;
      const reached=new Set([4]);
      for(let i=0;i<6;i++)for(const [a,b] of lines){
        if(reached.has(a)||reached.has(b))reached.add(a).add(b);
      }
      assert.deepEqual(reached,new Set(lines.flat()));
      assert.equal(new Set([...reached].map(i=>i%3)).size,3);
      assert.equal(new Set([...reached].map(i=>Math.floor(i/3))).size,3);
    }
    assert.equal(straight,3);
  }
});

test('Redraw scores the final set including partial timeouts, with no credit for extras',()=>{
  const deck=createSet('redraw','test');
  const answers=deck.map((x,i)=>({i,onset:7000+29000*i,t:27000+29000*i,v:x.slice().reverse()}));
  const grade=a=>score('redraw',deck,a,duration('redraw'));
  assert.equal(resultText(grade(answers)),'36 / 36');
  answers[0].v.pop();
  answers[1].v[0]=edges.findIndex((_,i)=>!deck[1].includes(i));
  answers[2].v=[];
  const r=grade(answers);
  assert.equal(r.score,28);
  assert.equal(r.possible,36);
  assert.deepEqual(r.flags,[5,5,0,6,6,6]);
  assert.equal(r.eligible,true);
  assert.equal(grade(answers.map(a=>({...a,v:[]}))).eligible,false);
  assert.equal(grade(answers.slice(0,5)).eligible,false);
  for(const invalid of [{onset:6500,t:7000},{t:27001},{v:[0,1,2,3,4,5,6]},{v:[1,1]},{v:[16]},{v:[-1]},{v:[1.5]}])
    assert.throws(()=>grade([{...answers[0],...invalid}]),BadAnswers);
});
