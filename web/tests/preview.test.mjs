import test from 'node:test';
import assert from 'node:assert/strict';
import {rows,start,end,dateAt,snapshots,changes,monthReport,personalBest} from '../public/sample-history.mjs';
import {axes,radar} from '../public/radar.mjs';

test('preview starts with two rounds per game and uses only results available on each date',()=>{
  const games=new Set(rows.map(r=>r.exercise));
  assert.equal(games.size,16);
  for(const id of games){
    const rounds=rows.filter(r=>r.exercise===id);
    assert.equal(rounds.filter(r=>r.day<=start).length,2);
    assert.equal(rounds.length,12);
  }
  for(const day of [start,58,end-7,end]){
    const snapshot=radar(rows.filter(r=>r.day<=day));
    assert.deepEqual(snapshots[day],snapshot);
    for(const axis of axes)assert.ok(Number.isFinite(snapshot[axis].value));
  }
});

test('March share matches the month-end chart, activity and strict personal bests',()=>{
  const {days,games,records,rising,top,text}=monthReport();
  assert.equal(dateAt(58),'2027-02-28');
  assert.equal(dateAt(end),'2027-03-31');
  assert.deepEqual([days,games,records.length],[28,16,9]);
  assert.deepEqual(rising,changes(58,end).filter(r=>r.delta>0).sort((a,b)=>b.delta-a.delta));
  for(const {axis,delta} of rising.slice(0,3))assert.ok(text.includes(axis+' ↑ '+delta));
  assert.equal(top.id,'rotation');
  assert.ok(text.includes('16/24 → 23/24'));
  assert.ok(records.includes('grid'));
  assert.equal(personalBest(rows.filter(r=>r.exercise==='grid')).score,.33);
  assert.ok(!records.includes('words')); // March ties February's best.
});
