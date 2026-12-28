import {cubePair} from './cubes.mjs';
import {$,post,inputContext} from './api.mjs';
import {clock,duration,library} from './library.mjs';
import {stepMs,trajectory,rotationTurn,pictureTurn,pictureEnd,range} from './model.mjs';
import {shape,pattern,glyph,scene} from './art.mjs';

const kinds={memory:'Match',pictures:'Repeat'};
const choices=options=>`<div class="choices">${options.map((v,i)=>
  `<button data-v="${i}">${v} <kbd>${i?'→':'←'}</kbd></button>`).join('')}</div>`;
const caption={
  words:'Make a six-letter word.',rotation:'Same shape or mirror image?',math:'Choose the correct difference.',
  memory:'Tap Match if it matches two steps back.',pictures:'Tap Repeat if you’ve seen this picture.',
  symbols:'Choose the matching column.'
};

export function play({game,now},onComplete,onLeave){
  const {id,exercise:key,items,mode}=game;
  const task=library[key],limit=duration(key),daily=mode==='daily';
  const origin=performance.now()+game.start-now;
  const elapsed=()=>Math.floor(performance.now()-origin);
  const exposure=Array(20).fill(0);
  let wordShown=-1;
  function logExposure(){
    if(wordShown<0)return;
    exposure[wordShown]+=Math.max(0,Math.min(limit,elapsed())-onset);
    wordShown=-1;
  }
  let maxDelay=0,previousPattern=-1;
  const storage='baseline.draft.'+id;
  let answers=[],interrupted=elapsed()>0;
  if(daily)try{answers=JSON.parse(localStorage.getItem(storage))||[]}catch{}
  const save=()=>{if(daily)try{localStorage.setItem(storage,JSON.stringify(answers))}catch{}};
  const has=i=>answers.some(a=>a.i===i);
  let view='',index=-1,frame=0,frames,selected=[],typed=[],done=false,onset=0;
  const dictionary=new Set(game.vocabulary);
  const motion=range(6).map(()=>({frames:0,ms:0}));
  let lastFrame=null;
  let paintedPositions,paintedSelection;
  const pictures=key==='pictures'&&game.version>=4;
  const paced=stepMs[key]??(key==='pictures'&&!pictures?3000:0);
  let wordIndex=key==='words'?items.findIndex((_,i)=>!has(i)):0;
  const events=new AbortController();
  const context=inputContext(events.signal);
  const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
  const main=$('#main');
  main.innerHTML=`<section class="arena">
    <div class="gamehead"><button class="exit" aria-label="Leave round">×</button>
      <div><small>${daily?'Daily':'Practice'}</small><strong>${task.title}</strong></div><b id="clock">${clock(limit)}</b>
    </div>
    <div class="meter"><div></div></div>
    <div class="stage"><div id="step" class="mono"></div><h2 id="cue"></h2><div id="board"></div></div>
  </section>`;
  const board=$('#board'),cue=$('#cue'),label=$('#step'),meter=$('.meter div');
  const dialog=$('#dialog');
  function leave(){
    dialog.close();
    stop();
    onLeave();
  }
  function stop(){
    done=true;
    cancelAnimationFrame(frame);
    events.abort();
    if(dialog.open)dialog.close();
  }
  listen($('.exit'),'click',()=>{
    interrupted=true;
    dialog.innerHTML=`<h2 id="dialog-title">Leave this round?</h2><p>${daily?'The clock keeps running. Interrupted rounds are excluded from comparisons.':'This practice round will end.'}</p>
      <button class="primary" id="stay">Keep playing</button> <button class="plain" id="leave">Leave</button>`;
    dialog.showModal();
    $('#leave').onclick=leave;
    $('#stay').onclick=()=>dialog.close();
  });
  if(document.hidden)interrupted=true;
  listen(document,'visibilitychange',()=>{if(document.hidden)interrupted=true});
  async function submit(){
    main.innerHTML='<p class="waiting">Scoring your round…</p>';
    try{
      const frameMs=key==='tracking'?Math.max(...motion.map(r=>r.frames?r.ms/r.frames:5000)):undefined;
      logExposure();
      const data=await post('finish',{id,answers,interrupted,...context(),frameMs,
        exposure:key==='words'?exposure:undefined,maxDelay:key==='memory'?maxDelay:undefined});
      try{localStorage.removeItem(storage)}catch{}
      onComplete(data.game);
    }catch(e){
      main.innerHTML=`<section class="center"><h2>${e.status===410?'Submission window closed':'Couldn’t save your score'}</h2>
        <p id="problem"></p>${e.status===410?'':'<button class="primary" id="retry">Try again</button>'}
        <button class="plain" id="back">Go back</button></section>`;
      $('#problem').textContent=e.message;
      if($('#retry'))$('#retry').onclick=submit;
      $('#back').onclick=onLeave;
    }
  }
  async function finish(){
    if(done)return;
    stop();

    await submit();
  }
  function moveWord(delta){
    typed=[];
    for(let j=0;j<items.length;j++){
      wordIndex=(wordIndex+delta+items.length)%items.length;
      if(!has(wordIndex))break;
    }
    view='';
  }
  function drawWord(){
    const word=items[wordIndex];
    board.innerHTML=`<div class="letters output">${range(6).map(j=>typed[j]==null?'<span></span>':
      `<button data-remove="${j}">${word[typed[j]]}</button>`).join('')}</div>
      <div class="letters">${[...word].map((c,j)=>`<button data-letter="${j}" ${typed.includes(j)?'disabled':''}>${c}</button>`).join('')}</div>
      <div class="wordnav"><button data-move="-1">← Back</button><button data-clear>Clear</button><button data-move="1">Skip →</button></div>
      <p id="hint" role="status">Tap letters or use your keyboard</p>`;
  }
  function check(t){
    const i=wordIndex,v=typed.map(j=>items[i][j]).join('');
    if(dictionary.has(v)){
      answers.push({i,v,t,onset});
      save();
      moveWord(1);
      index=-1;
    }else{
      typed=[];
      drawWord();
      $('#hint').textContent='Try another order or skip.';
    }
  }
  function wordInput(data,t){

    if(data.move){moveWord(+data.move);index=-1;return}
    if(data.clear!==undefined)typed=[];
    else if(data.remove!==undefined)typed.splice(+data.remove,1);
    else if(data.letter!==undefined&&!typed.includes(+data.letter))typed.push(+data.letter);
    if(typed.length===6)check(t);
    else drawWord();
  }
  function respond(data){
    const t=elapsed();
    if(done||dialog.open||t<0||t>=limit||index<0)return;
    if(key==='words'){wordInput(data,t);return}
    const i=index;
    if(paced&&Math.floor(t/paced)!==i)return;
    if(pictures&&pictureTurn(answers,t).i!==i)return;
    if(key==='rotation'){
      const turn=rotationTurn(answers,t);
      if(i!==turn.i||t<turn.start)return;
    }
    if(data.v===undefined)return;
    const v=+data.v;
    if(key==='tracking'){
      if(t%16000<7000)return;
      if(selected.includes(v))selected=selected.filter(x=>x!==v);
      else if(selected.length<items[i].targets.length)selected=[...selected,v];
      if(has(i))answers.pop();
      if(selected.length)answers.push({i,v:selected,t});
    }else{
      if(has(i)||key==='memory'&&i<2)return;
      answers.push({i,v,t,...(['symbols','rotation','pictures','memory'].includes(key)?{onset}:{})});
      if(kinds[key]){
        $('#match').disabled=true;
        $('#match').textContent='Marked ✓';
      }
    }
    save();
  }
  listen(board,'click',e=>{
    const target=e.target.closest('button');
    if(target&&!target.disabled)respond(target.dataset);
  });
  listen(document,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||dialog.open||index<0)return;
    const k=e.key,direction=k==='ArrowRight'?1:k==='ArrowLeft'?-1:0;
    let data;
    if(key==='words'){
      if(direction)data={move:direction};
      else if(k==='Backspace')data={remove:-1};
      else if(/^[a-z]$/i.test(k)){
        const j=[...items[wordIndex]].findIndex((c,j)=>!typed.includes(j)&&c===k.toLowerCase());
        if(j!==-1)data={letter:j};
      }
    }else if((key==='rotation'||key==='math')&&direction)data={v:direction===1?1:0};
    else if(key==='symbols'&&/^[123]$/.test(k))data={v:+k-1};
    else if(kinds[key]&&k===' ')data={v:1};
    if(data){e.preventDefault();respond(data)}
  });

  function draw(i){
    index=i;
    const item=items[i];
    label.textContent=key==='words'?answers.length+' of 20 solved':key==='symbols'?i+' answered':(i+1)+' / '+task.count;
    cue.textContent=caption[key]||'';
    switch(key){
      case 'rotation':
        board.innerHTML=`<div class="pair">${item.axis?cubePair(item):shape(item,false)+shape(item,true)}</div><div class="pairTime"><div></div></div>${choices(['Same','Mirror'])}`;
        break;
      case 'math':
        board.innerHTML=`<div class="equation">${item.a} − ${item.b}</div>${choices(item.options)}`;
        break;
      case 'symbols':
        board.innerHTML=`<div class="sample">${glyph(items.items[i])}</div><div class="key"><b>1</b><b>2</b><b>3</b>${items.key.map(glyph).join('')}</div>

          <div class="choices">${range(3).map(j=>`<button data-v="${j}">${j+1}</button>`).join('')}</div>`;
        break;
      case 'words':drawWord();break;
      case 'memory':
      case 'pictures':{
        const watch=key==='memory'&&i<2;
        board.innerHTML=`<div class="stimulus ${key}">${key==='memory'?pattern(item):scene(item)}</div>
          <button id="match" class="primary" data-v="1" ${watch||has(i)?'disabled':''}>${watch?'Watch…':has(i)?'Marked ✓':kinds[key]+' <kbd>Space</kbd>'}</button>`;
        break;
      }
      case 'tracking':
        frames=trajectory(item.path,item.speed??i);
        selected=answers.find(a=>a.i===i)?.v??[];
        // Paint the whole moving field in SVG, independent of native button layout.
        board.innerHTML=`<div class="field">
          <svg viewBox="0 0 1000 1000" aria-hidden="true">${frames[0].map(()=>
            '<circle r="51.75"/>').join('')}</svg>
          ${frames[300].map(([x,y],j)=>`<button hidden style="left:${x*100}%;top:${y*100}%" data-v="${j}" aria-label="Dot ${j+1}"></button>`).join('')}
        </div>`;
        break;
    }
  }
  function track(ms,t){
    const from=index*16000+2000;
    const dt=Math.min(from+5000,t)-Math.max(from,lastFrame??t);
    if(dt>0){motion[index].ms+=dt;motion[index].frames++}
    lastFrame=t;
    const choose=ms>=7000,watch=ms<2000;
    const count=items[index].targets.length;
    const line=watch?`Remember ${count} orange dots`:choose?`Select dots · ${selected.length} / ${count} · ${Math.ceil((16000-ms)/1000)}s`:`Follow ${count} dots`;
    if(cue.textContent!==line)cue.textContent=line;
    const positions=frames[Math.min(300,Math.max(0,Math.floor((ms-2000)*.06)))];
    const marks=watch?items[index].targets:choose?selected:null;
    if(positions===paintedPositions&&marks===paintedSelection)return;
    paintedPositions=positions;
    paintedSelection=marks;
    for(const [j,dot] of board.querySelectorAll('circle').entries()){
      const [x,y]=positions[j];
      dot.setAttribute('transform',`translate(${x*1000} ${y*1000})`);
      dot.classList.toggle('marked',!!marks?.includes(j));
    }
    if(choose){
      for(const [j,button] of board.querySelectorAll('button').entries()){
        button.hidden=false;
        button.setAttribute('aria-pressed',String(selected.includes(j)));
      }
    }
  }
  function tick(){
    const t=elapsed();
    const end=pictures?pictureEnd(answers):limit;
    if(t>=end)return finish();
    if(t<0){
      const number=Math.ceil(-t/1000);
      if(view!==-number){
        view=-number;
        cue.textContent=caption[key]||'Remember the orange dots';
        board.innerHTML=`<div class="countdown">${number}</div>`;
      }
    }else{
      const turn=key==='rotation'?rotationTurn(answers,t):pictures?pictureTurn(answers,t):null;
      const i=turn?turn.i:paced?Math.floor(t/paced):key==='words'?wordIndex:answers.length;
      // A final early tap leaves the last scene visible for its minimum duration.
      if(pictures&&i===50){index=-1;frame=requestAnimationFrame(tick);return}
      if(i<0||i>=(key==='symbols'?items.items:items).length||key==='words'&&answers.length===20)return finish();
      const next=turn&&t<turn.start?'blank':key+i;
      if(view!==next){
        view=next;
        if(view==='blank'){index=-1;if(!pictures)board.innerHTML=''}
        else{
          if(key==='words'){logExposure();wordShown=i}
          draw(i);
          // Approximate onset in the animation frame that submits the new prompt.
          onset=elapsed();
          if(key==='memory'){
            maxDelay=Math.max(maxDelay,onset-(previousPattern+1)*1750);
            previousPattern=i;
          }
        }
      }
      if(key==='rotation'&&index>=0)$('.pairTime div').style.transform='scaleX('+(1-(t-turn.start)/5000)+')';
      if(key==='tracking')track(t%16000,t);

      meter.style.transform='scaleX('+Math.max(t/limit,task.count&&key!=='words'?i/task.count:0)+')';
      const remaining=key==='rotation'?turn.start+5000+(23-i)*5200-t:end-t;
      const time=clock(remaining);
      if($('#clock').textContent!==time)$('#clock').textContent=time;
    }
    frame=requestAnimationFrame(tick);
  }
  tick();
  return stop;
}

// Familiarization happens before the Worker allocates a timed attempt.
export function warmup(key,begin,cancel,mapping){
  const symbol=key==='symbols';
  const examples=[['73 − 28',[45,55],0],['56 − 13',[42,43],1],['82 − 47',[25,35],1],['61 − 25',[36,37],0]];
  const events=new AbortController();
  const main=$('#main');
  const count=symbol?3:examples.length;
  let i=0,answered=false;
  main.innerHTML=`<section class="arena"><div class="gamehead"><button class="exit" aria-label="Cancel warm-up">×</button>
    <div><small>Unscored warm-up</small><strong>${library[key].title}</strong></div></div>
    <div class="stage"><p class="mono" id="step"></p><h2 id="cue">${caption[key]}</h2>
    <div id="board"></div><p id="feedback" role="status"></p><button class="primary" id="continue" hidden></button></div></section>`;
  const board=$('#board'),next=$('#continue');
  const stop=()=>events.abort();
  $('.exit').onclick=()=>{stop();cancel()};
  function show(){
    answered=false;
    next.hidden=true;
    $('#step').textContent=(i+1)+' / '+count;
    $('#feedback').textContent='The timer starts after the warm-up.';
    board.innerHTML=symbol?
      `<div class="sample">${glyph(mapping[[4,0,2][i]])}</div>
       <div class="key"><b>1</b><b>2</b><b>3</b>${mapping.map(glyph).join('')}</div>
       <div class="choices">${range(3).map(j=>`<button data-v="${j}">${j+1}</button>`).join('')}</div>`:
      `<div class="equation">${examples[i][0]}</div>${choices(examples[i][1])}`;
  }
  function choose(v){
    if(answered)return;
    answered=true;
    const right=symbol?[1,0,2][i]:examples[i][2];
    for(const b of board.querySelectorAll('button')){
      b.disabled=true;
      if(+b.dataset.v===right)b.classList.add('right');
    }
    $('#feedback').textContent=v===right?'Correct!':'The answer is '+(symbol?right+1:examples[i][1][right])+'.';
    next.textContent=i===count-1?'Start timed round':'Next example';
    next.hidden=false;
    next.focus({preventScroll:true});
  }
  next.onclick=()=>{if(++i<count)show();else{stop();begin()}};
  board.onclick=e=>{
    const b=e.target.closest('[data-v]');
    if(b)choose(+b.dataset.v);
  };
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
    const v=(symbol?['1','2','3']:['ArrowLeft','ArrowRight']).indexOf(e.key);
    if(v>=0){e.preventDefault();choose(v)}
  },{signal:events.signal});
  show();
  return stop;
}
