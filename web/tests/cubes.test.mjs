import test from 'node:test';
import assert from 'node:assert/strict';
import {models,angles} from '../server/cube-bank.mjs';
import {createSet} from '../server/exercises.mjs';
import {score} from '../server/scoring.mjs';
import {project,orient,cubePair} from '../public/cubes.mjs';

// Check unordered cube centers, independently of how the generator walks the path.
function rotations(shape){
  const signatures=[];
  for(const x of [0,1,2])for(const y of [0,1,2]){
    if(x===y)continue;
    const z=3-x-y,sign=(x+1)%3===y?1:-1;
    for(const a of [-1,1])for(const b of [-1,1]){
      const cells=shape.map(p=>[p[x]*a,p[y]*b,p[z]*a*b*sign]);
      const min=[0,1,2].map(k=>Math.min(...cells.map(p=>p[k])));
      signatures.push(cells.map(p=>p.map((v,k)=>v-min[k]).join(',')).sort().join(';'));
    }
  }
  return signatures;
}

test('ten cubes, three elbows, no rotational symmetries or mirror-equivalent objects',()=>{
  const bank=new Set();
  for(const {shape} of models){
    assert.equal(shape.length,10);
    const steps=shape.slice(1).map((p,i)=>p.map((n,k)=>n-shape[i][k]));
    assert(steps.every(d=>Math.hypot(...d)===1));
    assert.equal(steps.slice(1).filter((d,i)=>d.every((v,k)=>v*steps[i][k]===0)).length,3);
    const reflected=shape.map(([x,y,z])=>[-x,y,z]);
    for(const key of [...rotations(shape),...rotations(reflected)]){
      assert(!bank.has(key));
      bank.add(key);
    }
  }
});

// A visible face must have at least one interior sample outside all nearer polygons.
function covers(poly,[x,y]){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}
function visible({points},nearer){
  for(const u of [.5,.25,.75])for(const v of [.5,.25,.75]){
    const sample=[0,1].map(k=>(1-u)*((1-v)*points[0][k]+v*points[1][k])+u*((1-v)*points[3][k]+v*points[2][k]));
    if(!nearer.some(poly=>covers(poly,sample)))return true;
  }
  return false;
}

test('no cube is completely hidden in any stored view',()=>{
  for(const {shape,views} of models)for(const [i,options] of views.entries()){
    for(const [up,yaw,pitch] of options){
      const item={shape:orient(shape,up),yaw,pitch,axis:'depth',angle:angles[i]};
      for(const right of [false,true]){
        const nearer=[];
        for(const cube of project(item,right).reverse()){
          assert(cube.faces.some(face=>visible(face,nearer)));
          nearer.push(...cube.faces.map(f=>f.points));
        }
      }
    }
  }
});

test('each axis and angle has both answers, with only correct Same trials timed by angle',()=>{
  for(let seed=0;seed<40;seed++){
    const items=createSet('rotation',seed);
    assert.equal(new Set(items.map(i=>JSON.stringify(i.shape))).size,24);
    for(const angle of angles)for(const axis of ['plane','depth'])for(const flip of [0,1]){
      const pairs=items.filter(p=>p.angle===angle&&p.axis===axis&&p.flip===flip);
      assert.equal(pairs.length,1);
      const pair=pairs[0];
      if(angle===0&&!flip)assert.deepEqual(project(pair,false),project(pair,true));
      assert(!/NaN|Infinity/.test(cubePair(pair)));
    }
    const answers=items.map(({flip},i)=>({i,t:i*1000+800,onset:i*1000,v:flip}));
    const r=score('rotation',items,answers,124600);
    assert.equal(r.score,24);
    assert.equal(r.rotationTimes.length,12);
    assert(r.rotationTimes.every(t=>t.ms===800));
    const miss=answers.find(a=>a.v===0);
    miss.v=1;
    assert.equal(score('rotation',items,answers,124600).rotationTimes.length,11);
  }
});
