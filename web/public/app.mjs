import {library,ids,timeLabel,parts,duration,resultText} from './library.mjs';
import {icon,illustration,arrow,timer,stack} from './art.mjs';
import {$,post,date,visit,share,site,toast} from './api.mjs';
import {versions} from './model.mjs';
import {play,warmup} from './game.mjs';
import {drills,trackingLevels} from './drills.mjs';
import {practice,trackPractice} from './practice.mjs';
import {drawProfile} from './profile.mjs';

const main=$('#main'),dialog=$('#dialog');
const route=()=>location.hash.slice(1).split('/');
const edition=n=>'Daily № '+String(n).padStart(3,'0');
const detail=id=>`<div class="meta"><span>${timer}${timeLabel(id)}</span><span>${stack}${parts(id)}</span></div>`;
const button=(id,action,label)=>`<button class="primary" data-action="${action}" data-id="${id}">${label} ${arrow}</button>`;
const message=e=>toast(e.status?e.message:'Check your connection and try again.');
let state,delta=0,active,starting=false,screen=0,resetting=false;

function openDialog(title,html){
  dialog.innerHTML=`<button class="close" aria-label="Close" data-action="close">×</button><h2 id="dialog-title">${title}</h2>${html}`;
  dialog.showModal();
}
const levels={};
const all={...library,...drills};
const options=id=>id==='tracking'?trackingLevels:drills[id]?.levels;
const levelOf=id=>levels[id]??drills[id]?.initial??0;
function practiceInfo(id){
  const x=all[id],choices=options(id);
  const level=levelOf(id),tracking=id==='tracking',n=level+3;
  const intro=count=>tracking?`Remember the ${count} orange dots. They turn black and move for five seconds. When they stop, select the ${count} you followed.`:x.intro;
  const score=count=>tracking?`One point per target found, up to ${6*count}. The daily always uses three dots.`:x.score;
  const difficulty=tracking?'Targets':({echo:'Sequence length',link:'Time per triple',quantity:'Number ratio',sides:'Response rule',grid:'Dots to remember',parallel:'Line length',towers:'Shortest solution'})[id];
  openDialog(x.title,`<div class="meta"><span>${stack}${x.count} rounds</span></div>
    <p>${intro(n)}</p><fieldset class="levels"><legend>Difficulty · ${difficulty}</legend>
    ${choices.map((label,i)=>`<button aria-pressed="${i===level}" data-level="${i}">${label}</button>`).join('')}</fieldset>
    <p>${x.rules}</p><p class="muted">${score(n)}</p>
    <div class="actions">${button(id,'practice','Start practice')}<a class="plain" href="#science/${id}">Research ↗</a></div>`);
  for(const b of dialog.querySelectorAll('[data-level]'))b.onclick=()=>{
    levels[id]=+b.dataset.level;
    for(const item of dialog.querySelectorAll('[data-level]'))item.setAttribute('aria-pressed',String(b===item));
    if(tracking){
      const count=levelOf(id)+3;
      dialog.querySelector('p').textContent=intro(count);
      dialog.querySelector('.muted').textContent=score(count);
    }
  };
}
function startDrill(id){
  clear();
  document.body.classList.add('playing');
  main.focus();
  const level=levelOf(id),x=all[id],label=options(id)[level];
  const done=({value,unit,detail,review=[],lower=false})=>{
    clear();
    let record='';
    if(value!==null)try{
      const key='baseline.practice.v1.'+id+'.'+level;
      const old=localStorage.getItem(key);
      const best=old===null?value:(lower?Math.min:Math.max)(value,+old);
      localStorage.setItem(key,String(best));
      record=`<p class="muted">Best on this device · ${best}${unit}</p>`;
    }catch{}
    main.innerHTML=`<section class="center results"><div class="eyebrow">Practice · ${label}</div>${icon(id)}
      <h2>${x.title}</h2><h1>${value===null?'Incomplete':value+unit}</h1><p>${detail}</p>${record}
      ${review.map(text=>`<p class="muted">${text}</p>`).join('')}
      <div class="actions">${button(id,'practice','Practice again')}<button class="plain" data-action="info" data-id="${id}">Change difficulty</button></div>
      <a class="plain" href="#practice">All exercises</a></section>`;
  };
  active=id==='tracking'?trackPractice(level,done,render):practice(id,level,done,render);
}
function explain(id,daily){
  if(!daily&&options(id))return practiceInfo(id);
  const x=library[id];
  openDialog(x.title,`${detail(id)}<p>${x.intro}</p><p>${x.rules}</p><p class="muted">${x.score}</p>
    <div class="actions">${daily?dailyButton():button(id,'practice','Start practice')}
      <a class="plain" href="#science/${id}">Research ↗</a></div>`);
}
function help(){
  openDialog('About Baseline',`<p>One mental challenge a day, shared by everyone. Seven different exercises appear in a shuffled order each week. You get one scored attempt per day. A new challenge arrives at midnight UTC.</p>
    <p>Try any exercise in <a href="#practice">Practice</a> without changing your scores. See your daily results in <a href="#profile">Profile</a>, or read about the original experiments in <a href="#science">Science</a>.</p>
    <p class="muted">A random key in this browser connects you to your scores. Clearing site data loses access. We store responses, timings, visits, referral source and approximate region. Profile sharing is optional.</p>`);
}
const expired=()=>state.game&&!state.game.result&&Date.now()+delta-state.game.start>duration(state.game.exercise)+600000;
function dailyButton(){
  const id=state.today.exercise;
  if(expired())return button(id,'practice','Try in practice');
  if(state.game?.result)return button(id,'result','See result');
  return button(id,'daily',state.game?'Resume challenge':'Start challenge');
}
function home(){
  const {today,days,game}=state;
  const id=today.exercise,x=library[id];
  const heading=x.title.replace(' ',' <br>');
  const played=game?.result?.valid;
  const range=date(days[0].day)+' – '+date(days[6].day);
  main.innerHTML=`<section class="hero">
    <div class="lead">
      <div class="eyebrow"><span class="live"></span> ${edition(today.number)} <i></i> ${date(today.day,{weekday:'short',month:'short',day:'numeric'})}</div>
      <h1 class="${id}">${heading}</h1>
      <p>${expired()?'Today’s attempt has expired. Practice anytime.':played?'You scored '+resultText(game.result)+' today.':x.goal}</p>
      ${detail(id)}
      <div class="actions">${dailyButton()}<button class="plain" data-action="how" data-id="${id}">How to play</button></div>
    </div>
    <div class="art">${illustration(id)}</div>
  </section>
  <section class="week">
    <div class="row"><h2>This week</h2><span class="mono">${range}</span></div>
    <div class="days">${days.map(d=>{
      const current=d.day===today.day,scored=state.records.some(r=>r.day===d.day);
      return `<button class="day ${current?'current':''}" data-action="${current?'how':'info'}" data-id="${d.exercise}">
        <span class="mono">${current?'Today':date(d.day,{weekday:'short'})}${scored?' ✓':''}</span>${icon(d.exercise)}
        <strong>${library[d.exercise].short}</strong></button>`;
    }).join('')}</div>
  </section>`;
}
function catalog(){
  const group=(heading,keys)=>`<h2 class="groupTitle">${heading}</h2><div class="list">${keys.map(id=>`<button class="entry" data-id="${id}" data-action="info">
      ${icon(id)}<div><h3>${all[id].title}</h3><span>${all[id].domain}</span></div>
      <small>${drills[id]?.time??timeLabel(id)}</small>${arrow}</button>`).join('')}</div>`;
  main.innerHTML=`<section class="page"><h1>Practice</h1><p>Play as often as you like. Practice rounds stay out of your daily profile.</p>
    ${group('New in practice',Object.keys(drills))}${group('Daily exercises',ids)}</section>`;
}
const comparisonRules={
  rotation:'Answer at least six pairs. This is a beta threshold.',
  words:'Solve at least one word.',
  math:'Attempt at least six problems. This is a beta threshold.',
  tracking:'Make a selection in each round. We exclude a round if its average frame interval during motion exceeds 30 ms. This adapts the device check from Singh and colleagues.',
  memory:'Mark at least three responses. This is a beta threshold.',
  symbols:'Record at least six correct matches and 50% accuracy with complete timing data. We borrowed these limits from the short version in Singh and colleagues, supplement S2.',
  pictures:'Following the study, comparisons require at least 15 hits, fewer than ten false alarms and at least 60% correct.'
};
function science(selected){
  const keys=Object.keys(all);
  const list=keys.includes(selected)?[selected,...keys.filter(id=>id!==selected)]:keys;
  main.innerHTML=`<section class="page"><h1>The science</h1>
    <p>These games adapt tasks used in cognitive research. The papers describe the original experiments and related studies. These short web versions haven’t been clinically validated.</p>
    <p>Beta rules exclude interrupted rounds from profiles. The app also checks response counts, timing and motion quality. You can still see your result. Practice never affects comparisons.</p>
    <p>Repeated play, language, screen size and distractions can change your score. Compare the same exercise over time on the same device.</p>
    <div class="list">${list.map(id=>{
      const x=all[id];
      return `<details ${id===selected?'open':''}><summary class="entry">${icon(id)}<div><h3>${x.title}</h3><span>${x.domain}</span></div><b>+</b></summary>
        <div class="research"><small>${drills[id]?'Practice only':'Baseline · Version '+versions[id]}</small><p>${x.method}</p><h4>How it works · ${drills[id]?.time??timeLabel(id)}</h4><p>${x.intro} ${x.rules}</p>
          <h4>Scoring</h4><p>${x.score}</p><h4>Comparison rules</h4><p>${comparisonRules[id]??'Practice only. Each difficulty has a separate best on this device.'}</p><h4>Research papers</h4>
          ${x.sources.map(([title,url])=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${title} ↗</a>`).join('')}
          <button class="plain" data-action="info" data-id="${id}">Try in practice →</button>
        </div></details>`;
    }).join('')}</div></section>`;
}
function result(game){
  const {exercise:id,mode,result:r}=game;
  const daily=mode==='daily',x=library[id];
  const summary=!r.valid?'This attempt won’t count toward your profile.':
    id==='rotation'?`${r.attempted} answered${r.median!=null?' · '+r.median+' ms median correct time':''}`:
    id==='words'?`${r.correct} solved · ${20-r.correct} remaining`:
    id==='tracking'?`${r.correct} targets found in 6 rounds`:
    ['memory','pictures'].includes(id)?`${r.hits} matches caught · ${r.falseAlarms} false alarms`:
    `${r.correct} correct · ${r.wrong} wrong · ${r.accuracy}% accuracy`;
  main.innerHTML=`<section class="center results">
    <div class="eyebrow">${daily?date(game.day)+' · Daily challenge':'Practice round'}</div>${icon(id)}
    <h2>${x.title}</h2><h1>${resultText(r)}</h1>
    <p>${summary}${id==='pictures'&&r.meanHitMs?' · '+r.meanHitMs+' ms mean hit time':''}</p>
    ${r.reason&&r.valid? `<p class="muted">Excluded from comparisons. ${r.reason}</p>`:''}
    ${id==='pictures'&&r.ignored?`<p class="muted">${r.ignored} taps outside the scoring window</p>`:''}
    ${id==='rotation'&&r.byAngle?.length?`<details><summary>Correct same-shape times by angle</summary>${r.byAngle.map(row=>`<p>${row.angle}° · ${row.ms} ms median · ${row.n} correct</p>`).join('')}</details>`:''}
    ${r.valid&&['words','rotation'].includes(id)?`<div class="flags">${r.flags.map(f=>`<i class="${f?'hit':''}"></i>`).join('')}</div>`:''}
    <p class="muted">${x.score}</p>
    <div class="actions">${daily&&r.eligible?button(id,'share','Share result'):button(id,'practice','Practice again')}
      <button class="plain" data-action="back">${daily?'My profile':'All exercises'}</button></div>
    </section>`;
  $('#main [data-action="back"]').onclick=()=>navigate(daily?'profile':'practice');
  const shareButton=$('#main [data-action="share"]');
  if(shareButton)shareButton.onclick=()=>{
    const grid=['rotation','words'].includes(id)?'\n'+r.flags.map((f,i)=>(i&&i%(r.flags.length/4)===0?'\n':'')+(f?'🟧':'⬜')).join(''):'';
    const number=state.days.find(d=>d.day===game.day)?.number;
    share(`Baseline · ${number?edition(number):date(game.day)}\n${x.title} · ${resultText(r)}${grid}\n${site}`);
  };
}
function navigate(page){
  if(location.hash==='#'+page)render();
  else location.hash=page;
}
function clear(){
  screen++;
  active?.();
  active=null;
  document.body.classList.remove('playing');
  if(dialog.open)dialog.close();
  window.scrollTo(0,0);
}
function render(){
  clear();
  const [name,key]=route();
  const page=['practice','profile','science','compare'].includes(name)?name:'today';
  for(const a of document.querySelectorAll('nav a')){
    if(a.hash==='#'+(page==='compare'?'profile':page))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  if(page==='science')return science(key);
  if(page==='practice')return catalog();
  if(!state)return;
  if(page==='profile'||page==='compare'){
    active=drawProfile(state,page==='compare'?key:null);
  }else home();
}
async function reload(first=false){
  const data=await post('home',first?visit(route()[0]||'today'):{});
  state=data;
  delta=data.now-Date.now();
  updateClock();
}
function updateClock(){
  if(!state)return;
  const left=Date.parse(state.today.day)+86400000-Date.now()-delta;
  $('#reset').textContent=new Date(Math.max(0,left)).toISOString().slice(11,19);
  if(left<=0&&!resetting&&!document.body.classList.contains('playing')){
    resetting=true;
    reload().then(render).catch(message).finally(()=>setTimeout(()=>resetting=false,30000));
  }
}
async function start(mode,exercise,ready=false){
  if(starting)return;
  if(mode==='practice'&&options(exercise))return startDrill(exercise);
  if(!ready&&['symbols','math'].includes(exercise)&&!(mode==='daily'&&state?.game)){
    clear();
    document.body.classList.add('playing');
    active=warmup(exercise,()=>{render();start(mode,exercise,true)},render);
    return;
  }
  starting=true;
  const version=screen;
  if(dialog.open)dialog.close();
  try{
    if(!state)await reload();
    const data=await post('start',{mode,exercise,day:state.today.day});
    if(mode==='daily')state.game=data.game;
    if(screen!==version)return;
    clear();
    const current=screen;
    if(data.game.result)return result(data.game);
    document.body.classList.add('playing');
    main.focus();
    active=play(data,game=>{
      if(screen!==current)return;
      clear();
      if(mode==='daily'){
        state.game=game;
        if(game.result.eligible&&!state.records.some(r=>r.day===game.day))
          state.records.unshift({exercise:game.exercise,day:game.day,version:game.version,score:game.result.score,accuracy:game.result.accuracy,rank:null});
      }
      result(game);
    },render);
  }catch(e){message(e)}
  finally{starting=false}
}

document.addEventListener('click',e=>{
  const target=e.target.closest('[data-action],a');
  if(!target)return;
  if(target.hash&&target.hash===location.hash&&target.getAttribute('href').startsWith('#'))render();
  const {action,id}=target.dataset;
  if(action==='how'||action==='info')explain(id,action==='how');
  if(action==='daily'||action==='practice')start(action,id);
  if(action==='help')help();
  if(action==='close')dialog.close();
  if(action==='result'){clear();result(state.game)}
});
window.addEventListener('hashchange',render);
setInterval(updateClock,1000);
async function init(){
  try{
    await reload(true);
    render();
    if((!location.hash||location.hash==='#today')&&state.game&&!state.game.result&&!expired())start('daily',state.today.exercise);
  }catch(e){
    main.innerHTML='<section class="center"><h2>Couldn’t load today’s challenge</h2><button class="primary">Try again</button></section>';
    $('main button').onclick=init;
    message(e);
  }
}
init();
