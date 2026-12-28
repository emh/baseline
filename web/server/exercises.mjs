import {redrawSet} from './redraw.mjs';
import {recognition,wordForm,problems} from './forms.mjs';
import {paths as trackBank} from './tracking-bank.mjs';
import {symbolKey} from '../public/model.mjs';
import {operators,triples,puzzles,comparisons,mixedDots,sequences,alignments} from '../public/drills.mjs';
import {angles,models} from './cube-bank.mjs';
import {orient} from '../public/cubes.mjs';
import {random,shuffle,range,trackingSet,versions} from '../public/model.mjs';
import {ids} from '../public/library.mjs';
import {words,accepts} from './words.mjs';

export const DAY=86400000;
export const utc=ms=>new Date(ms).toISOString().slice(0,10);
const launch=Date.parse('2026-12-21');
const original=['pictures','words','memory','rotation','tracking','math','symbols'];
const cycleStart=launch+7*DAY;
const cycleNumber=day=>Math.max(0,Math.floor((Date.parse(day)-cycleStart)/DAY/ids.length));
function cycle(n){
  const rand=random('baseline-cycle-'+n);
  const order=shuffle(ids.filter(id=>id!=='arithmetic'),rand);
  order.unshift('arithmetic');
  return order;
}
export function calendar(day){
  const offset=(Date.parse(day)-launch)/DAY;
  const monday=Math.floor(offset/7)*7;
  const days=range(7).map(i=>{
    const d=monday+i,day=utc(launch+d*DAY);
    const exercise=d<7?original[i]:cycle(cycleNumber(day))[(d-7)%ids.length];
    return {day,exercise,number:d+1};
  });
  return {today:days[offset-monday],days};
}

function normalize(cells) {
  const minX=Math.min(...cells.map(p=>p[0])),minY=Math.min(...cells.map(p=>p[1]));
  return cells.map(([x,y])=>[x-minX,y-minY]).sort(([x,y],[a,b])=>x-a||y-b);
}
function rotations(cells) {
  const signatures=[];
  for(let i=0;i<4;i++){
    signatures.push(JSON.stringify(normalize(cells)));
    cells=cells.map(([x,y])=>[-y,x]);
  }
  return signatures;
}
export const mirrored=cells=>cells.map(([x,y])=>[-x,y]);
export const signature=cells=>rotations(cells).sort()[0];
function makeShape(rand,used) {
  for(let attempt=0;attempt<1000;attempt++){
    const cells=[[0,0]];
    while(cells.length<7){
      const [x,y]=cells[rand(cells.length)], [dx,dy]=[[0,1],[1,0],[-1,0],[0,-1]][rand(4)];
      if(!cells.some(([a,b])=>a===x+dx&&b===y+dy))cells.push([x+dx,y+dy]);
    }
    const normalized=normalize(cells);
    if(normalized.some(([x,y])=>x>=5||y>=5))continue;
    const a=signature(cells),b=signature(mirrored(cells));
    if(a===b || used.has(a)||used.has(b)||new Set(rotations(cells)).size<4)continue;
    used.add(a);used.add(b);
    return normalized;
  }
  throw Error('No shape available');
}

function cubeTrials(rand){
  const pool=shuffle(models,rand),items=[];
  // Select the more constrained depth views first. Every shape is used once.
  for(const axis of ['depth','plane'])for(const [i,angle] of angles.entries()){
    for(const flip of [0,1]){
      const viewIndex=axis==='depth'?i:0;
      const index=pool.findIndex(m=>m.views[viewIndex].length);
      if(index<0)throw Error('No suitable cube view');
      const [model]=pool.splice(index,1);
      const options=model.views[viewIndex];
      const [up,yaw,pitch]=options[rand(options.length)];
      items.push({axis,angle,flip,shape:orient(model.shape,up),yaw,pitch,
        roll:axis==='plane'?rand(18)*20:0,itemSign:rand(2)?1:-1});
    }
  }
  return shuffle(items,rand);
}

const dictionary=shuffle(words,random('anagrams-v1'));
// Start with a valid order, then mix it using swaps that preserve the
// number of appearances, spacing, and maximum run of new or repeated scenes.
function pictureOrder(pool,rand){
  const order=pool.slice(0,3);
  for(let i=0;i<22;i++)order.push(pool[i%20],pool[i+3]);
  order.push(pool[2],pool[3],pool[4]);

  function valid(){
    const seen=new Set();
    let run=0,previous=false;
    for(let i=0;i<order.length;i++){
      const id=order[i];
      if(id===order[i-1]||id===order[i-2])return false;
      const repeat=seen.has(id);
      if(i<3&&repeat)return false;
      run=repeat===previous?run+1:1;
      if(run>4)return false;
      previous=repeat;
      seen.add(id);
    }
    return true;
  }
  for(let n=0;n<250;n++){
    const a=rand(order.length),b=rand(order.length);
    [order[a],order[b]]=[order[b],order[a]];
    if(!valid())[order[a],order[b]]=[order[b],order[a]];
  }
  return order;
}

export const exerciseVersion=id=>versions[id];

export function createSet(id,seed,day,version=exerciseVersion(id)){
  const rand=random(seed), pick=a=>a[rand(a.length)];
  const form=day?cycleNumber(day):seed==='pilot-A'?0:seed==='pilot-B'?1:null;
  if(Object.hasOwn(operators,id))return problems(id,rand);
  switch(id){
    case 'redraw':return redrawSet(rand);
    case 'arithmetic': {
      const ops=Object.keys(operators);
      const byOp=Object.fromEntries(ops.map(op=>[op,problems(op,rand,6)]));
      const deck=[];
      for(let i=0;i<12;i++){
        const block=shuffle(ops,rand);
        if(block[0]===deck.at(-1)?.op)[block[0],block[1]]=[block[1],block[0]];
        for(const op of block)deck.push({op,...byOp[op][i]});
      }
      return deck;
    }
    case 'link': {
      const pack=form??(String(seed).startsWith('pack-')?Number(seed.split('-')[1]):rand(16));
      const rows=['before','after','mixed'].flatMap(kind=>{
        const bank=shuffle(triples.filter(t=>t.kind===kind),random('links-'+kind));
        const count=bank.length/16;
        return range(count).map(i=>bank[(pack%16)*count+i]);
      });
      return shuffle(rows,rand).map(t=>({...t,clues:shuffle(t.clues,rand)}));
    }
    case 'towers':return puzzles(rand);
    case 'quantity':return comparisons(rand).map(t=>({...t,seed:rand(2**31)}));
    case 'sides':return mixedDots(rand);
    case 'echo':case 'backwards':return sequences(rand);
    case 'parallel':return alignments(rand);
    case 'grid':return range(2).map(()=>({targets:shuffle(range(25),rand).slice(0,3),seed:rand(2**31)}));
    case 'rotation': {
      if(version>=3)return cubeTrials(rand);
      const used=new Set();
      return shuffle(range(24),rand).map(i=>({
        shape:makeShape(rand,used),base:rand(8)*45,angle:(1+Math.floor(i/6))*45,flip:i%2
      }));
    }
    case 'words': {
      if(version>=4)return wordForm(rand,form);
      const week=Math.floor((Date.parse(day)-launch)/(DAY*7));
      const offset=day ? ((week*20)%dictionary.length+dictionary.length)%dictionary.length : rand(dictionary.length);
      return shuffle(range(20),rand).map(i=>{
        const word=dictionary[(offset+i)%dictionary.length];
        let scramble;
        do scramble=shuffle(word,rand).join('');while(version===1?scramble===word:accepts(word,scramble));
        return {scramble,word};
      });
    }
    case 'math': {
      const seen=new Set();
      return shuffle(range(96),rand).map(i=>{
        const distance=[1,-1,10,-10][Math.floor(i/2)%4];
        let a,b;
        do{
          a=32+rand(68); b=10+rand(a-21);
        }while((a%10<b%10)!==(i>=24) || seen.has(a+'-'+b));
        seen.add(a+'-'+b);
        const options=[a-b,a-b+distance];
        return {a,b,options:i%2?options.reverse():options};
      });
    }
    case 'tracking':
      if(version>=5)return trackingSet(rand).map(({targets},i)=>{
        const half=+(i>=3);
        return {...pick(trackBank[half][targets.length-3]),speed:half?4:1};
      });
      if(version>=4)return trackingSet(rand);
      return range(6).map(()=>({path:rand(2**31),targets:shuffle(range(12),rand).slice(0,version===1?5:3)}));
    case 'memory': {
      const targets=version>=3?new Set(range(3).flatMap(j=>shuffle(range(20),rand).slice(0,5).map(i=>i+2+20*j))):new Set(shuffle(range(60),rand).slice(0,15).map(i=>i+2));
      const shapes=shuffle(range(14),rand).slice(0,8);
      const items=[];
      for(let i=0;i<62;i++){
        items.push(targets.has(i)?items[i-2]:pick(shapes.filter(p=>p!==items[i-2]&&(version<2||p!==items[i-1]))));
      }
      return items;
    }
    case 'symbols': {
      const key=version>=3?symbolKey(day??seed):shuffle(range(6),rand),items=[];
      for(let i=0;i<200;i++){
        let block;
        do block=shuffle(key,rand);while(block[0]===items.at(-1));
        items.push(...block);
      }
      return {key,items};
    }
    case 'pictures': {
      // Repeat gaps vary. Keep the same number of first sightings in every edition.
      // Each group of five IDs shares its geometry. Pick layouts without
      // replacement before adding a decorative sky colour to each one.
      if(version>=4){
        // Five different layouts per foreground category. No colour-only pairs.
        const scenes=range(5).flatMap(motif=>shuffle(range(9),rand).slice(0,5)
          .map(layout=>layout*25+motif*5+rand(5)));
        return (version>=5?recognition:pictureOrder)(shuffle(scenes,rand),rand);
      }
      const pool=version===1?shuffle(range(225),rand).slice(0,25)
        :shuffle(range(45),rand).slice(0,25).map(layout=>layout*5+rand(5));
      if(version>=3)return pictureOrder(pool,rand);
      // Reproduce the original order for practice rounds already in progress.
      const items=[],pending=[];
      while(items.length<50){
        const eligible=pending.filter(v=>items.length-items.indexOf(v)>=3);
        if(!pool.length||eligible.length&&(pending.length>=9||(pending.length>=4&&rand(2)))){
          const v=pick(eligible);
          pending.splice(pending.indexOf(v),1);
          items.push(v);
        }else{
          const v=pool.pop();pending.push(v);items.push(v);
        }
      }
      return items;
    }
  }
  throw Error('Unknown exercise');
}
