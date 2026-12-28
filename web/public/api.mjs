const origin=location.hostname==='emh.io'?'https://baseline-daily.emh.workers.dev':location.origin;
const key='baseline.player.v1';
let player;
try{player=localStorage.getItem(key)}catch{}
if(!player){
  player=crypto.randomUUID();
  try{localStorage.setItem(key,player)}catch{}
}
export async function post(path,data={}){
  const res=await fetch(origin+'/api/'+path,{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+player},
    body:JSON.stringify(data),signal:AbortSignal.timeout(15000)
  });
  const body=await res.json();
  if(!res.ok)throw Object.assign(new Error(body.error),{status:res.status});
  return body;
}
export function visit(page){
  let referrer;
  try{
    const from=new URL(document.referrer);
    if(from.origin!==location.origin || !from.pathname.startsWith(location.pathname))referrer=from.origin;
  }catch{}
  const tags=new URLSearchParams(location.search);
  return {visit:crypto.randomUUID(),page,referrer,source:tags.get('utm_source'),
    medium:tags.get('utm_medium'),campaign:tags.get('utm_campaign')};
}
export const $=selector=>document.querySelector(selector);
export const date=(day,options={month:'short',day:'numeric'})=>new Date(day).toLocaleDateString('en-US',{timeZone:'UTC',...options});
export const site=location.origin+location.pathname;
export function toast(message){
  $('#toast').textContent=message;
  clearTimeout(toast.delay);
  toast.delay=setTimeout(()=>$('#toast').textContent='',3500);
}
export async function share(text){
  try{
    if(navigator.share)await navigator.share({text});
    else{await navigator.clipboard.writeText(text);toast('Copied to clipboard')}
  }catch(e){
    if(e.name!=='AbortError')window.prompt('Copy and share',text);
  }
}

export function inputContext(signal){
  const modes=new Set();
  document.addEventListener('pointerdown',e=>modes.add(e.pointerType),{signal});
  document.addEventListener('keydown',()=>modes.add('keyboard'),{signal});
  const viewport=innerWidth<700?'small':'large';
  return ()=>({viewport,input:modes.size>1?'mixed':[...modes][0]});
}
