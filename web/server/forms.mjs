import {random,shuffle,range} from '../public/model.mjs';
import {words,vocabulary} from './words.mjs';

// Draw the recognition schedule first. Randomizing a bag of pictures directly
// pushes repeats toward the end. Bound the cumulative lead of new scenes.
export function recognition(pool,rand){
  for(let attempt=0;attempt<150;attempt++){
    const order=[],pending=[],last=new Map();
    let fresh=0,run=0;
    for(let i=0;i<50;i++){
      const options=pending.filter(x=>i-last.get(x)>=3);
      const lead=2*fresh-i;
      const canNew=fresh<25&&run<4&&lead<6;
      const canRepeat=options.length&&run>-4&&lead>-3;
      if(!canNew&&!canRepeat)break;
      if(canNew&&(!canRepeat||rand(100)<50-(lead-1)*4)){
        const x=pool[fresh++];
        order.push(x);last.set(x,i);
        // The last five identities can debut even on the final trial.
        if(fresh<=20)pending.push(x);
        if(fresh<=5)pending.push(x);
        run=Math.max(run,0)+1;
      }else{
        const x=options[rand(options.length)];
        order.push(x);last.set(x,i);pending.splice(pending.indexOf(x),1);
        run=Math.min(run,0)-1;
      }
    }
    if(order.length===50)return order;
  }
  // Known legal schedule for a degenerate random stream.
  return [0,1,2,0,3,1,4,2,5,3,6,4,7,0,8,1,9,2,10,3,11,4,12,5,13,6,14,7,15,8,16,9,17,10,18,11,19,12,20,13,21,14,22,15,23,16,24,17,18,19].map(i=>pool[i]);
}

const signature=w=>[...w].sort().join('');
const solutions=new Map();
for(const w of vocabulary){
  const k=signature(w);
  if(!solutions.has(k))solutions.set(k,[]);
  solutions.get(k).push(w);
}
const banks=[false,true].map(multi=>shuffle(words.filter(w=>(solutions.get(signature(w)).length>1)===multi),random('word-bank-'+multi)));
export function wordForm(rand,edition){
  const targets=banks.flatMap((bank,j)=>{
    const count=j?3:17,offset=edition==null?rand(bank.length):edition*count;
    return range(count).map(i=>bank[(i+offset)%bank.length]);
  });
  return shuffle(targets,rand).map((word,i)=>{
    const valid=solutions.get(signature(word));
    const goal=4+i%3;
    let scramble,best=99;
    for(let n=0;n<100&&best;n++){
      const s=shuffle(word,rand).join('');
      const distance=Math.min(...valid.map(v=>[...s].filter((c,j)=>c!==v[j]).length));
      if(distance>=3&&Math.abs(distance-goal)<best){scramble=s;best=Math.abs(distance-goal)}
    }
    if(!scramble)throw Error('No scrambled form');
    return {word,scramble};
  });
}

export function problems(op,rand,pairs=25){
  const seen=new Set();
  return range(pairs).flatMap(()=>shuffle([false,true],rand).map(complex=>{
    for(;;){
      let a,b;
      if(op==='add'||op==='subtract'){
        const size=op==='add'?64:87;
        a=12+rand(size);b=12+rand(size);
        if(op==='subtract'&&a<=b)continue;
        if((op==='add'?a%10+b%10>=10:a%10<b%10)!==complex)continue;
      }else{
        a=(complex?12:2)+rand(8);b=2+rand(8);
        if(op==='divide')a*=b;
      }
      const key=a+'/'+b;
      if(seen.has(key))continue;
      seen.add(key);
      return {a,b,complex};
    }
  }));
}
