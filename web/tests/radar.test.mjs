import test from 'node:test';
import assert from 'node:assert/strict';
import {axes,groups,goals,levels,scale,radar} from '../public/radar.mjs';
import {versions} from '../public/model.mjs';
import {ids} from '../public/library.mjs';

const round=(exercise,score,mode='practice')=>({day:'2026-12-31',exercise,mode,version:versions[exercise],score});
test('all active games have a single area, and a strong target is always 75',()=>{
  const games=Object.values(groups).flat(2);
  assert.deepEqual(games.sort(),ids.slice().sort());
  assert.equal(axes.length,7);
  for(const id of ids)assert.deepEqual(goals[id].map(raw=>scale(id,raw)),levels);
  const all=radar(ids.map(id=>round(id,goals[id][2])));
  assert(axes.every(axis=>all[axis].value===75));
  assert.equal(scale('symbols',200),100);
  assert.equal(scale('parallel',85),0);
  assert.equal(scale('towers',1),25);
});
test('same-day rounds count separately, latest four per game, missing games have no weight',()=>{
  const first=round('rotation',12,'daily'),next=round('rotation',24);
  assert.deepEqual(radar([first]),{Spatial:{value:0,n:1}});
  assert.deepEqual(radar([first,next]),{Spatial:{value:50,n:1}});
  assert.deepEqual(radar([first,next,next,next,next,round('parallel',12)]),{Spatial:{value:50,n:2}});
  assert.deepEqual(radar([{...first,version:0},{...next,eligible:false},round('math',96)]),{});
  assert.deepEqual(radar([round('echo',9),round('backwards',9),round('memory',50)]),{'Working memory':{value:50,n:3}});
});
