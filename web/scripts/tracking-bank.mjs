import {random,range,trajectory,shuffle} from '../public/model.mjs';
const r=random('encounters');
const bank=[];
for(const round of [1,4]){
 const list=[];
 for(let n=0;n<220;n++){
  const path=r(2**31),frames=trajectory(path,round),enc=[];
  for(let a=0;a<12;a++)for(let b=0;b<a;b++){
   let close=false;
   for(const f of frames){
    const d=(f[a][0]-f[b][0])**2+(f[a][1]-f[b][1])**2;
    if(!close&&d<.18**2){enc.push([a,b]);close=true}
    if(d>.22**2)close=false;
   }
  }
  for(const k of [3,4,5]){
   const targets=shuffle(range(12),r).slice(0,k);
   const count=enc.filter(([a,b])=>targets.includes(a)!==targets.includes(b)).length;
   list.push({path,targets,count});
  }
 }
 bank.push([3,4,5].map(k=>{
   const rows=list.filter(x=>x.targets.length===k).sort((a,b)=>a.count-b.count);
   return rows.slice(78,142);
 }));
}
console.log('export const paths='+JSON.stringify(bank)+';')
