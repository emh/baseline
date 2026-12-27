import {$} from './api.mjs';
import {random,range,shuffle} from './model.mjs';
import {clock} from './library.mjs';
import {play} from './game.mjs';
import {drills,alignments,sequences,endOfSpan,triples,comparisons,cloud,puzzles,move,capacity,distance,errorDegrees,mixedDots,dotVisibleMs,dotTrialMs,dotResponse} from './drills.mjs';

const sum=a=>a.reduce((s,v)=>s+v,0);
const choice=(value,label,extra='')=>`<button data-pick="${value}" ${extra}>${label}</button>`;
const confirm=()=>choice('ok','Confirm','class="primary"');
const directions='<div class="choices">'+choice(0,'← Left')+choice(1,'Right →')+'</div>';
const cells=(n,content)=>range(n).map(i=>choice(i,content(i),`aria-label="Position ${i+1}"`)).join('');
const stack=(state,i)=>`<span class="peg">${range(capacity[i]).map(j=>
  `<i class="piece ${state[i][j]||''}">${({A:'●',B:'▲',C:'■'})[state[i][j]]||''}</i>`).join('')}</span>`;
const field=values=>`<svg viewBox="0 0 100 100" aria-hidden="true">${values.map(({x,y,r})=>
  `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;

function linkSet(rand){
  const key='baseline.links.v1';
  let remaining=[];
  try{remaining=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
  if(!Array.isArray(remaining)||remaining.length<5||!remaining.every(i=>Number.isInteger(i)&&triples[i]))
    remaining=shuffle(range(triples.length),rand);
  const items=remaining.splice(0,5).map(i=>triples[i]);
  try{localStorage.setItem(key,JSON.stringify(remaining))}catch{}
  return items;
}

// Extra tracking loads use the same animation, timing and selection code as the daily.
export function trackPractice(level,finish,leave){
  const rand=random(crypto.randomUUID()),n=3+level;
  const items=range(6).map(()=>({path:rand(2**31),targets:shuffle(range(12),rand).slice(0,n)}));
  const game={id:crypto.randomUUID(),mode:'practice',exercise:'tracking',items,start:3000};
  return play({game,now:0,localFinish:answers=>{
    const hits=sum(answers.map(({i,v})=>v.filter(j=>items[i].targets.includes(j)).length));
    finish({value:hits,unit:' / '+6*n,detail:'Targets found in six rounds'});
  }},null,leave);
}

export function practice(id,finish,leave){
  const task=drills[id],rand=random(crypto.randomUUID());
  const main=$('#main'),dialog=$('#dialog'),events=new AbortController();
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal});
  const mix=list=>shuffle(list,rand);
  const deck=({
    link:()=>linkSet(rand),
    towers:()=>puzzles(rand),
    quantity:()=>comparisons(rand),
    sides:()=>mixedDots(rand),
    echo:()=>sequences(rand),
    grid:()=>range(2).map(()=>mix(range(25)).slice(0,3)),
    parallel:()=>alignments(rand)
  })[id]();
  main.innerHTML=`<section class="arena drill ${id}">
    <div class="gamehead"><button class="exit" aria-label="Leave practice">×</button>
      <div><small>Practice · ${task.format}</small><strong>${task.title}</strong></div><b id="clock"></b></div>
    <div class="meter"><div></div></div><div id="step" class="mono"></div>
    <h2 id="cue"></h2><div id="board"></div><p class="muted" id="note" aria-live="polite"></p>
  </section>`;
  const board=$('#board'),cue=$('#cue'),meter=$('.meter div'),note=$('#note');
  let index=-1,frame,deadline,timeout,onPick,hold,repeat,stopped=false;
  let signal,early=0,wrong=0;
  let points=0,completed=0,extra=0,letters=0;
  const measures=[],review=[];
  function release(){clearTimeout(hold);clearInterval(repeat)}
  function stop(){
    stopped=true;release();cancelAnimationFrame(frame);events.abort();
    if(dialog.open)dialog.close();
  }
  function wait(ms,next,pick){
    release();
    deadline=performance.now()+ms;timeout=next;onPick=pick;
    $('#clock').textContent=ms<1000?'':clock(ms);
  }
  function tick(){
    const ms=deadline-performance.now();
    if(signal&&ms<=dotTrialMs-dotVisibleMs){
      signal.remove();
      signal=null;
    }
    if(ms<=0)timeout();
    else if($('#clock').textContent&&$('#clock').textContent!==clock(ms))$('#clock').textContent=clock(ms);
    if(!stopped)frame=requestAnimationFrame(tick);
  }
  function input(value){
    if(!dialog.open&&performance.now()<deadline)onPick?.(value);
  }
  listen($('.exit'),'click',()=>{
    dialog.innerHTML='<h2 id="dialog-title">Leave practice?</h2><p>The timer keeps running.</p><button class="primary" id="stay">Keep playing</button> <button class="plain" id="leave">Leave</button>';
    dialog.showModal();
    $('#stay').onclick=()=>dialog.close();
    $('#leave').onclick=()=>{stop();leave()};
  });
  listen(board,'click',e=>{
    const b=e.target.closest('[data-pick]');
    if(b&&!b.disabled&&!(b.hasAttribute('data-hold')&&e.detail))input(b.dataset.pick);
  });
  listen(board,'pointerdown',e=>{
    const b=e.target.closest('[data-hold]');
    if(!b||e.button!==0||!onPick)return;
    b.setPointerCapture(e.pointerId);
    release();input(b.dataset.pick);
    hold=setTimeout(()=>{repeat=setInterval(()=>input(b.dataset.pick),65)},300);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(board,event,release);
  listen(window,'blur',release);
  listen(board,'submit',e=>{e.preventDefault();input('check')});
  listen(document,'keydown',e=>{
    if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||!onPick)return;
    if(['parallel','quantity','sides'].includes(id)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      if(!e.repeat||id==='parallel')input(e.key==='ArrowLeft'?'0':'1');
    }else if(id==='parallel'&&e.key==='Enter'&&!e.repeat&&e.target!==$('.exit')){
      e.preventDefault();input('ok');
    }
  });
  function end(){
    stop();
    const result={value:points,unit:' / '+task.count,detail:'Correct',review};
    if(id==='echo'){
      result.unit=' taps';
      result.detail='Longest exact sequence · '+index+' sequences played';
    }
    if(id==='link')result.detail='Triples solved';
    if(id==='towers')result.detail=`Optimal solutions · ${completed} completed · ${extra} extra moves on completed puzzles`;
    if(id==='sides'&&measures.length){
      const sorted=measures.sort((a,b)=>a-b),m=sorted.length/2;
      result.detail=Math.round((sorted[Math.floor(m)]+sorted[Math.ceil(m)-1])/2)+' ms median correct time';
    }
    if(id==='sides'){
      const missed=task.count-points-wrong-early;
      result.detail=[points?result.detail:'No correct choices',wrong+' wrong',early+' early',missed+' missed'].join(' · ');
    }
    if(id==='grid'||id==='parallel'){
      result.lower=true;
      result.value=measures.length===task.count?Number((sum(measures)/task.count).toFixed(2)):null;
      result.unit=id==='grid'?' cells':'°';
      result.detail=(id==='grid'?letters+' Fs found · ':'')+(result.value==null?
        `${measures.length} of ${task.count} rounds completed. ${id==='grid'?'Find an F and confirm all dots on both grids.':'Confirm all 12 pairs.'}`:'Mean error · lower is better');
    }
    finish(result);
  }
  function feedback(text,delay=800){
    cue.textContent=text;
    note.textContent='';
    board.querySelectorAll('button,input').forEach(b=>b.disabled=true);
    wait(delay,next);
  }
  function next(){
    index++;
    if(index===task.count||id==='echo'&&endOfSpan(index,points))return end();
    $('#step').textContent=(index+1)+' / '+task.count;
    meter.style.transform='scaleX('+(index+1)/task.count+')';
    board.innerHTML='';note.textContent='';
    ({echo,link,quantity,towers,sides,grid,parallel})[id](deck[index]);
  }
  function echo(path){
    $('#step').textContent=path.length+' taps · Attempt '+(index%2+1)+' of 2';
    cue.textContent='Watch the sequence';
    board.innerHTML='<div class="echoes">'+cells(9,()=> '')+'</div>';
    const buttons=board.querySelectorAll('button');
    let pos=0;
    function flash(){
      const b=buttons[path[pos++]];
      b.classList.add('lit');
      wait(500,()=>{b.classList.remove('lit');wait(500,pos===path.length?recall:flash)});
    }
    function recall(){
      cue.textContent='Your turn';
      const taps=[];
      wait(10000,()=>feedback('Time’s up'),v=>{
        if(taps.includes(+v))return;
        taps.push(+v);buttons[v].textContent=taps.length;
        if(taps.length===path.length){
          const correct=taps.every((n,i)=>path[i]===n);
          if(correct)points=path.length;
          feedback(correct?'Exact match':'Different order');
        }
      });
    }
    flash();
  }
  function link({clues,answers}){
    cue.textContent='What word connects all three?';
    board.innerHTML=`<div class="clues">${mix(clues).map(c=>`<strong>${c}</strong>`).join('')}</div>
      <form><input aria-label="Answer" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="Your word" required><button class="primary">Check</button></form>
      ${choice('skip','Skip','class="plain"')}`;
    const box=board.querySelector('input');
    box.focus({preventScroll:true});
    function reveal(ok){
      if(ok)points++;
      const answer=answers.join(' / ');
      review.push(clues.join(' · ')+' — '+answer);
      feedback((ok?'Correct · ':'Answer · ')+answer,1350);
    }
    wait(30000,()=>reveal(false),v=>{
      if(v==='skip')return reveal(false);
      if(answers.includes(box.value.trim().toUpperCase()))return reveal(true);
      note.textContent='Try another word';box.select();
    });
  }
  function quantity({counts,answer,equalTotal}){
    cue.textContent='Which side had more dots?';
    const groups=counts.map(n=>field(cloud(n,equalTotal?Math.min(...counts)*11:n*11,rand)));
    board.innerHTML='<div class="clouds">'+groups.join('')+'</div>'+directions;
    const clouds=board.firstElementChild;
    function choose(v){
      if(+v===answer)points++;
      clouds.style.visibility='hidden';
      board.querySelectorAll('button').forEach(b=>b.disabled=true);
      wait(1000,next);
      $('#clock').textContent='';
    }
    wait(200,()=>{
      clouds.style.visibility='hidden';
      wait(2000,()=>choose(-1),choose);
    },choose);
  }
  function sides(trial){
    cue.textContent='Solid same · Striped opposite';
    board.innerHTML=`<div class="clouds"><div></div><div></div></div>${directions}`;
    board.firstElementChild.children[trial.side].innerHTML=`<i class="signal ${trial.opposite?'striped':''}"></i>`;
    signal=board.querySelector('.signal');
    wait(dotTrialMs,next,v=>{
      onPick=null;
      const ms=performance.now()-start;
      const response=dotResponse(trial,+v,ms);
      if(response==='early')early++;
      if(response==='wrong')wrong++;
      if(response==='correct'){points++;measures.push(ms)}
    });
    const start=deadline-dotTrialMs;
    $('#clock').textContent='';
  }
  function towers({start,goal,minimum}){
    let current=start,from=null,moves=0;
    cue.textContent='Match in '+minimum+' moves';
    board.innerHTML=`<div class="mono">Goal</div><div class="towerset goal">${capacity.map((_,i)=>stack(goal,i)).join('')}</div>
      <div class="mono" id="moves"></div><div class="towerset playset"></div>`;
    function paint(){
      $('#moves').textContent='Your towers · '+moves+' moves';
      $('.playset').innerHTML=current.map((s,i)=>choice(i,stack(current,i),`aria-pressed="${from===i}" aria-label="Tower ${i+1}, ${s||'empty'}"`)).join('');
    }
    paint();
    wait(45000,()=>feedback('Time’s up'),v=>{
      const to=+v;
      note.textContent='';
      if(from===null){if(current[to])from=to}
      else if(from===to)from=null;
      else{
        const changed=move(current,from,to);
        if(!changed){note.textContent='Choose a tower with space';return}
        current=changed;from=null;moves++;
      }
      paint();
      if(current.join('/')===goal.join('/')){
        completed++;extra+=moves-minimum;
        if(moves===minimum)points++;
        feedback(moves===minimum?'Optimal solution':'Solved in '+moves+' moves',1100);
      }
    });
  }
  function grid(targets){
    const n=targets.length;
    cue.textContent='Remember the '+n+' dots';
    board.innerHTML='<div class="squares">'+cells(25,i=>targets.includes(i)?'●':'')+'</div>';
    let found=0;
    function distract(){
      const fs=mix(range(25)).slice(0,7);
      board.innerHTML='<div class="squares lettersGrid">'+cells(25,i=>fs.includes(i)?'F':'E')+'</div>';
      return fs;
    }
    wait(3000,()=>{
      cue.textContent='Tap every F';
      let fs=distract();
      wait(8000,recall,v=>{
        const b=board.querySelectorAll('button')[v];
        if(b.disabled)return;
        b.disabled=true;
        if(fs.includes(+v)){
          found++;letters++;b.textContent='✓';
          fs=fs.filter(x=>x!==+v);
          if(!fs.length)fs=distract();
        }else b.textContent='×';
      });
    });
    function recall(){
      cue.textContent='Put the '+n+' dots back';
      board.innerHTML='<div class="squares">'+cells(25,()=> '')+'</div>'+confirm();
      const done=board.lastElementChild;
      done.disabled=true;
      let picks=[];
      wait(15000,()=>feedback('Time’s up'),v=>{
        if(v==='ok'){
          if(!found)return feedback('Find an F to score',1400);
          const error=distance(targets,picks)/n;
          measures.push(error);feedback(error?error.toFixed(2)+' cells away':'Exact match',1200);
          return;
        }
        if(picks.includes(+v))picks=picks.filter(x=>x!==+v);
        else if(picks.length<n)picks.push(+v);
        board.querySelectorAll('button')[v].textContent=picks.includes(+v)?'●':'';
        done.disabled=picks.length!==n;
      });
    }
  }
  function parallel({angle,start,scale}){
    let turn=start;
    cue.textContent='Make the lines parallel';
    const line=(x,length,a)=>`<line x1="${x-length}" x2="${x+length}" y1="80" y2="80" transform="rotate(${a} ${x} 80)"/>`;
    board.innerHTML=`<svg class="angles" viewBox="0 0 320 160">${line(80,66,angle)+line(240,66*scale,turn)}</svg>
      <div class="choices">${choice(0,'↶','data-hold aria-label="Counterclockwise"')}${choice(1,'↷','data-hold aria-label="Clockwise"')}</div>${confirm()}`;
    wait(15000,()=>feedback('Time’s up'),v=>{
      if(v==='ok'){
        const error=errorDegrees(turn,angle);
        measures.push(error);feedback(error+'° off');
      }else{
        turn+=+v?2:-2;
        $('.angles line:last-child').setAttribute('transform',`rotate(${turn} 240 80)`);
      }
    });
  }
  cue.textContent='Get ready';
  board.innerHTML='<div class="countdown">3</div>';
  function countdown(n){
    $('.countdown').textContent=n;
    wait(1000,n===1?next:()=>countdown(n-1));
  }
  countdown(3);tick();
  return stop;
}
