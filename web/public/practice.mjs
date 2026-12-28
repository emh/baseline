import {showFigure,showComparison,drawingPad} from './drawing.mjs';
import {redrawRules} from './redraw.mjs';
import {$,post,inputContext} from './api.mjs';
import {random,range,shuffle} from './model.mjs';
import {clock,duration} from './library.mjs';
import {drills,operators,typedMath,endOfSpan,cloud,move,capacity,distance,errorDegrees,dotVisibleMs,dotTrialMs} from './drills.mjs';

const choice=(value,label,extra='')=>`<button data-pick="${value}" ${extra}>${label}</button>`;
const confirm=()=>choice('ok','Confirm','class="primary"');
const directions='<div class="choices">'+choice(0,'← Left')+choice(1,'Right →')+'</div>';
const cells=(n,content)=>range(n).map(i=>choice(i,content(i),`aria-label="Position ${i+1}"`)).join('');
const stack=(state,i)=>`<span class="peg">${range(capacity[i]).map(j=>
  `<i class="piece ${state[i][j]||''}">${({A:'●',B:'▲',C:'■'})[state[i][j]]||''}</i>`).join('')}</span>`;
const field=values=>`<svg viewBox="0 0 100 100" aria-hidden="true">${values.map(({x,y,r})=>
  `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</svg>`;

export function runTrials({game,now},finish,leave){
  const {exercise:id,items:deck,mode}=game,task=drills[id];
  const span=id==='echo'||id==='backwards',typed=typedMath(id);
  const daily=mode==='daily',storage='baseline.draft.'+game.id;
  const origin=performance.now()+game.start-now,limit=duration(id);
  const elapsed=()=>Math.max(0,Math.floor(performance.now()-origin));
  let answers=[],interrupted=document.hidden||elapsed()>0;
  if(daily)try{answers=JSON.parse(localStorage.getItem(storage))||[]}catch{}
  const record=(v,max=limit)=>{
    if(answers.length!==index)return;
    answers.push({i:index,t:Math.min(limit,elapsed(),onset+max),v,onset});
    if(daily)try{localStorage.setItem(storage,JSON.stringify(answers))}catch{}
  };
  const main=$('#main'),dialog=$('#dialog'),events=new AbortController();
  const context=inputContext(events.signal);
  const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal});
  main.innerHTML=`<section class="arena drill ${typed?'link':id}">
    <div class="gamehead"><button class="exit" aria-label="Leave round">×</button>
      <div><small>${daily?'Daily':'Practice'} · ${task.format}</small><strong>${task.title}</strong></div><b id="clock"></b></div>
    <div class="meter"><div></div></div><div id="step" class="mono"></div>
    <h2 id="cue"></h2><div id="board"></div><p class="muted" id="note" aria-live="polite"></p>
  </section>`;
  const board=$('#board'),cue=$('#cue'),meter=$('.meter div'),note=$('#note');
  let index=-1,frame,deadline,timeout,onPick,hold,repeat,stopped=false;
  let signal,onset,points=0;
  index=answers.length-1;
  if(span)for(const {i,v} of answers){
    if(v&&String(v)===String(id==='echo'?deck[i]:deck[i].slice().reverse()))points=v.length;
  }
  listen(document,'visibilitychange',()=>{if(document.hidden)interrupted=true});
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
    if(elapsed()>=limit)return end();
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
    if(!dialog.open&&elapsed()<limit&&performance.now()<deadline)onPick?.(value);
  }
  listen($('.exit'),'click',()=>{
    dialog.innerHTML='<h2 id="dialog-title">Leave round?</h2><p>The timer keeps running.</p><button class="primary" id="stay">Keep playing</button> <button class="plain" id="leave">Leave</button>';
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
  async function end(){
    stop();
    main.innerHTML='<p class="waiting">Scoring your round…</p>';
    try{
      const data=await post('finish',{id:game.id,answers,interrupted,...context()});
      try{localStorage.removeItem(storage)}catch{}
      finish(data.game);
    }catch(e){
      if(!main.querySelector('.waiting'))return;
      main.innerHTML='<section class="center"><h2>Couldn’t save your score</h2><p></p><button class="primary" id="retry">Try again</button><button class="plain" id="back">Go back</button></section>';
      main.querySelector('p').textContent=e.message;
      $('#retry').onclick=end;$('#back').onclick=leave;
    }
  }
  function feedback(text,delay=800){
    cue.textContent=text;
    note.textContent='';
    board.querySelectorAll('button,input').forEach(b=>b.disabled=true);
    wait(delay,next);
  }
  function next(){
    index++;
    if(index===task.count||span&&endOfSpan(index,points))return end();
    $('#step').textContent=(index+1)+' / '+task.count;
    meter.style.transform='scaleX('+(index+1)/task.count+')';
    board.innerHTML='';note.textContent='';
    onset=elapsed();
    if(typed)return arithmetic(deck[index]);
    ({redraw,echo,backwards:echo,link,quantity,towers,sides,grid,parallel})[id](deck[index]);
  }
  function redraw(target){
    cue.textContent='Remember the figure';
    showFigure(board,target);
    wait(redrawRules.study,()=>{
      cue.textContent='';
      board.replaceChildren();
      wait(redrawRules.blank,()=>{
        cue.textContent='Draw from memory';
        const pad=drawingPad(board,note,input);
        onset=elapsed();
        function reveal(){
          record(pad.drawn,redrawRules.draw);
          const hits=showComparison(board,target,pad.drawn);
          cue.textContent=hits===redrawRules.lines?'Exact match':hits+' of '+redrawRules.lines+' lines matched';
          note.textContent='';
          wait(redrawRules.feedback,next);
        }
        wait(redrawRules.draw,reveal,action=>{
          if(action==='ok')reveal();
          else pad.act(action);
        });
      });
    });
  }
  function arithmetic({a,b,op=id}){
    cue.textContent=a+' '+operators[op]+' '+b+' = ?';
    board.innerHTML='<form><input type="text" aria-label="Answer" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" autocomplete="off" required><button class="primary">Next</button></form>';
    const box=board.querySelector('input');
    box.focus({preventScroll:true});
    wait(limit-elapsed(),end,()=>{
      if(!/^[0-9]{1,4}$/.test(box.value))return;
      record(Number(box.value));next();
    });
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
      onset=elapsed();cue.textContent=id==='echo'?'Your turn':'Your turn · Reverse order';
      const taps=[];
      wait(10000,()=>{record(null,10000);feedback('Time’s up')},v=>{
        if(taps.includes(+v))return;
        taps.push(+v);buttons[v].classList.add('lit');setTimeout(()=>buttons[v].classList.remove('lit'),180);
        if(taps.length===path.length){
          record(taps,10000);const correct=taps.every((n,i)=>path[id==='echo'?i:path.length-1-i]===n);
          if(correct)points=path.length;
          feedback(correct?'Exact match':'Different order');
        }
      });
    }
    flash();
  }
  function link({clues,answers:valid}){
    cue.textContent='What word connects all three?';
    board.innerHTML=`<div class="clues">${clues.map(c=>`<strong>${c}</strong>`).join('')}</div>
      <form><input aria-label="Answer" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="Your word" required><button class="primary">Check</button></form>
      ${choice('skip','Skip','class="plain"')}`;
    const box=board.querySelector('input');
    box.focus({preventScroll:true});
    function reveal(ok){
      record(ok?box.value.trim().toUpperCase():null,30000);
      const answer=valid.join(' / ');

      feedback((ok?'Correct · ':'Answer · ')+answer,1350);
    }
    wait(30000,()=>reveal(false),v=>{
      if(v==='skip')return reveal(false);
      if(valid.includes(box.value.trim().toUpperCase()))return reveal(true);
      note.textContent='Try another word';box.select();
    });
  }
  function quantity({counts,seed,equalTotal}){
    const rand=random(seed);
    cue.textContent='Which side had more dots?';
    const groups=counts.map(n=>field(cloud(n,equalTotal?Math.min(...counts)*11:n*11,rand)));
    board.innerHTML='<div class="clouds">'+groups.join('')+'</div>'+directions;
    const clouds=board.firstElementChild;
    function choose(v){
      record(v<0||elapsed()-onset>=2200?null:+v,2200);
      clouds.style.visibility='hidden';
      board.querySelectorAll('button').forEach(b=>b.disabled=true);
      wait(1000,next);
      $('#clock').textContent='';
    }
    wait(200,()=>{
      clouds.style.visibility='hidden';
      wait(Math.max(0,2200-elapsed()+onset),()=>choose(-1),choose);
    },choose);
  }
  function sides(trial){
    cue.textContent='Solid same · Striped opposite';
    board.innerHTML=`<div class="clouds"><div></div><div></div></div>${directions}`;
    board.firstElementChild.children[trial.side].innerHTML=`<i class="signal ${trial.opposite?'striped':''}"></i>`;
    signal=board.querySelector('.signal');
    wait(dotTrialMs,()=>{record(null,dotTrialMs);next()},v=>{
      onPick=null;
      record(elapsed()-onset>=dotTrialMs?null:+v,dotTrialMs);
    });
    $('#clock').textContent='';
  }
  function towers({start,goal,minimum}){
    const trace=[];
    let current=start,from=null,moves=0;
    cue.textContent='Match in '+minimum+' moves';
    board.innerHTML=`<div class="mono">Goal</div><div class="towerset goal">${capacity.map((_,i)=>stack(goal,i)).join('')}</div>
      <div class="mono" id="moves"></div><div class="towerset playset"></div>`;
    function paint(){
      $('#moves').textContent='Your towers · '+moves+' moves';
      $('.playset').innerHTML=current.map((s,i)=>choice(i,stack(current,i),`aria-pressed="${from===i}" aria-label="Tower ${i+1}, ${s||'empty'}"`)).join('');
    }
    paint();
    wait(45000,()=>{record(trace,45000);feedback('Time’s up')},v=>{
      const to=+v;
      note.textContent='';
      if(from===null){if(current[to])from=to}
      else if(from===to)from=null;
      else{
        const changed=move(current,from,to);
        if(!changed){note.textContent='Choose a tower with space';return}
        if(trace.length>=500)return;
        trace.push([from,to,Math.min(45000,elapsed()-onset)]);
        current=changed;from=null;moves++;
      }
      paint();
      if(current.join('/')===goal.join('/')){
        record(trace,45000);
        if(moves===minimum)points++;
        feedback(moves===minimum?'Optimal solution':'Solved in '+moves+' moves',1100);
      }
    });
  }
  function grid({targets,seed}){
    const rand=random(seed),taps=[];let start;
    const n=targets.length;
    cue.textContent='Remember the '+n+' dots';
    board.innerHTML='<div class="squares">'+cells(25,i=>targets.includes(i)?'●':'')+'</div>';
    const hits=[0,0];
    function distract(){
      const fs=shuffle(range(25),rand).slice(0,7);
      board.innerHTML='<div class="squares lettersGrid">'+cells(25,i=>fs.includes(i)?'F':'E')+'</div>';
      return fs;
    }
    wait(3000,()=>{
      cue.textContent='Tap every F';
      start=elapsed();let fs=distract();
      wait(8000,recall,v=>{
        const b=board.querySelectorAll('button')[v];
        if(b.disabled)return;
        const ms=elapsed()-start;
        if(ms>=8000||taps.length>=250)return;
        taps.push([+v,ms]);b.disabled=true;
        if(fs.includes(+v)){
          hits[+(ms>=4000)]++;b.textContent='✓';
          fs=fs.filter(x=>x!==+v);
          if(!fs.length)fs=distract();
        }else b.textContent='×';
      });
    });
    function recall(){
      onset=elapsed();cue.textContent='Put the '+n+' dots back';
      board.innerHTML='<div class="squares">'+cells(25,()=> '')+'</div>'+confirm();
      const done=board.lastElementChild;
      done.disabled=true;
      let picks=[];
      wait(15000,()=>{record({taps,picks:null},15000);feedback('Time’s up')},v=>{
        if(v==='ok'){
          record({taps,picks},15000);
          const found=hits[0]+hits[1];
          if(found<3||!hits.every(Boolean)||found*2<=taps.length)return feedback('Keep finding Fs in both halves',1400);
          const error=distance(targets,picks)/n;
          feedback(error?error.toFixed(2)+' cells away':'Exact match',1200);
          return;
        }
        if(picks.includes(+v))picks=picks.filter(x=>x!==+v);
        else if(picks.length<n)picks.push(+v);
        board.querySelectorAll('button')[v].textContent=picks.includes(+v)?'●':'';
        done.disabled=picks.length!==n;
      });
    }
  }
  function parallel({angle,start,scale,left,right}){
    let turns='';
    let turn=start;
    cue.textContent='Make the lines parallel';
    const line=([x,y],length,a)=>`<line x1="${x-length}" x2="${x+length}" y1="${y}" y2="${y}" transform="rotate(${a} ${x} ${y})"/>`;
    board.innerHTML=`<svg class="angles" viewBox="0 0 320 210">${line(left,62,angle)+line(right,62*scale,turn)}</svg>
      <div class="choices">${choice(0,'↶','data-hold aria-label="Counterclockwise"')}${choice(1,'↷','data-hold aria-label="Clockwise"')}</div>${confirm()}`;
    wait(limit-elapsed(),end,v=>{
      if(v==='ok'){
        const error=errorDegrees(turn,angle);
        record(turns);feedback(error+'° off');
      }else{
        if(turns.length>=5000)return;turns+=v;
        turn+=+v?2:-2;
        $('.angles line:last-child').setAttribute('transform',`rotate(${turn} ${right.join(' ')})`);
      }
    });
  }
  cue.textContent='Get ready';
  board.innerHTML='<div class="countdown">3</div>';
  function countdown(){
    const ms=origin-performance.now();
    if(ms<=0)return next();
    $('.countdown').textContent=Math.ceil(ms/1000);
    wait(Math.min(ms,1000),countdown);
    $('#clock').textContent='';
  }
  countdown();tick();
  return stop;
}

export function numberWarmup(id,begin,leave){
  const main=$('#main');
  const examples={arithmetic:[[46,25,71,'add'],[52,4,13,'divide']],add:[[24,13,37],[46,25,71]],subtract:[[67,15,52],[54,16,38]],multiply:[[6,7,42],[13,4,52]],divide:[[42,7,6],[52,4,13]]};
  let i=0;
  main.innerHTML=`<section class="arena drill link"><div class="gamehead"><button class="exit" aria-label="Cancel warm-up">×</button><strong>Unscored warm-up</strong></div>
    <h2 id="cue"></h2><div id="board"><form><input inputmode="numeric" aria-label="Answer" pattern="[0-9]{1,4}" required maxlength="4" autocomplete="off"><button class="primary">Check</button></form></div>
    <p id="feedback" role="status"></p><button id="continue" class="primary" hidden></button></section>`;
  const box=$('#board input'),button=$('#continue');
  function show(){
    const [a,b,,op=id]=examples[id][i];
    $('#cue').textContent=a+' '+operators[op]+' '+b+' = ?';
    button.hidden=true;$('#feedback').textContent='Example '+(i+1)+' of 2';
    $('#board form').reset();$('#board form').hidden=false;box.focus();
  }
  $('.exit').onclick=leave;
  $('#board form').onsubmit=e=>{
    e.preventDefault();
    const answer=examples[id][i][2];
    $('#feedback').textContent=+box.value===answer?'Correct!':'The answer is '+answer+'.';
    $('#board form').hidden=true;
    button.textContent=i?'Start timed round':'Next example';button.hidden=false;button.focus();
  };
  button.onclick=()=>++i===2?begin():show();
  show();
  return ()=>{};
}
