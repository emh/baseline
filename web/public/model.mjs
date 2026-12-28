// All presentation paths use the same stable pseudo-random stream.
export function random(seed) {
  let n=2166136261;
  for(const c of String(seed)) n=Math.imul(n^c.charCodeAt(0),16777619);
  return max=>{
    n=(n+0x6d2b79f5)|0;
    let x=Math.imul(n^(n>>>15),1|n);
    x^=x+Math.imul(x^(x>>>7),61|x);
    return Math.floor(((x^(x>>>14))>>>0)/4294967296*max);
  };
}
export function shuffle(list,rand) {
  const a=Array.from(list);
  for(let i=a.length-1;i>0;i--){
    const j=rand(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export const range=n=>Array.from({length:n},(_,i)=>i);

// Each load appears once at the slower speeds and once at the faster speeds.
export function trackingSet(rand){
  const first=[3,...shuffle([4,5],rand)],second=shuffle([3,4,5],rand);
  if(second[0]===first[2])[second[0],second[1]]=[second[1],second[0]];
  return [...first,...second].map(count=>({
    path:rand(2**31),targets:shuffle(range(12),rand).slice(0,count)
  }));
}

// Keep all items for each edition in the same normalized square across screen sizes.
export function trajectory(seed,round) {
  const rand=random(seed);
  const dots=shuffle(range(12),rand).map(i=>{
    const angle=rand(360)*Math.PI/180, speed=(.22+.035*round)/60;
    return {x:.14+.24*(i%4), y:.2+.3*Math.floor(i/4), vx:speed*Math.cos(angle), vy:speed*Math.sin(angle)};
  });
  const frames=[];
  for(let frame=0;frame<=300;frame++){
    frames.push(dots.map(p=>[p.x,p.y]));
    for(let i=0;i<dots.length;i++){
      const p=dots[i];
      for(let j=0;j<i;j++){
        const q=dots[j], x=p.x-q.x,y=p.y-q.y,d=x*x+y*y;
        const approach=x*(p.vx-q.vx)+y*(p.vy-q.vy);
        if(d<.0196 && approach<0) {
          p.vx-=x*approach/d; p.vy-=y*approach/d;
          q.vx+=x*approach/d; q.vy+=y*approach/d;
        }
      }
      for(const k of ['x','y']){
        const v='v'+k,next=p[k]+p[v];
        if(next<.07 || next>.93) p[v]*=-1;
        p[k]=Math.min(.93,Math.max(.07,p[k]+p[v]));
      }
    }
  }
  return frames;
}

export const stepMs={tracking:16000,memory:1750};

// A response advances a picture after at least 500 ms. Misses use all 3 s.
// Derive the same clock on replay, on refresh, and when scoring on the Worker.
export function pictureTurn(answers,elapsed){
  let start=0,i=0;
  for(const a of answers){
    start+=(a.i-i)*3000;
    start=Math.max(start+500,a.t);
    i=a.i+1;
  }
  const skipped=Math.max(0,Math.min(50-i,Math.floor((elapsed-start)/3000)));
  return {i:i+skipped,start:start+skipped*3000};
}
export function pictureEnd(answers){
  return pictureTurn(answers,150000).start;
}
export const versions={redraw:1,rotation:3,words:4,math:3,tracking:5,memory:3,symbols:3,pictures:5,
  arithmetic:1,add:1,subtract:1,multiply:1,divide:1,echo:3,backwards:1,link:2,towers:3,parallel:3,quantity:3,sides:3,grid:2};

// An early answer advances a rotation pair. A late response can never revive a missed pair.
export function rotationTurn(answers,elapsed) {
  let i=0,start=0;
  for(const a of answers){
    start=a.t+200;
    i=a.i+1;
  }
  const skipped=Math.max(0,Math.floor((elapsed-start)/5000));
  return {i:i+skipped,start:start+skipped*5000};
}

export function profile(history,through,metric) {
  const byTask={};
  for(const r of history){
    if(r.day>through||r.eligible===false)continue;
    (byTask[r.exercise]??=[]).push(r);
  }
  return Object.fromEntries(Object.entries(byTask).map(([k,rows])=>{
    rows.sort((a,b)=>b.day.localeCompare(a.day));
    const last=rows.filter(r=>r.version===rows[0].version&&r[metric]!=null).slice(0,4);
    if(!last.length)return [k,null];
    return [k,{n:last.length,value:Math.round(last.reduce((sum,r)=>sum+r[metric],0)/last.length)}];
  }).filter(([,item])=>item));
}

export function symbolKey(seed){
  return shuffle(range(6),random('symbol-key-'+seed));
}
