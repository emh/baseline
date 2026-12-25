import {$,post,toast} from './api.mjs';
import {clock,duration,library} from './library.mjs';
import {stepMs,trajectory,rotationTurn,range} from './model.mjs';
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
  const storage='baseline.draft.'+id;
  let answers=[],interrupted=elapsed()>0;
  if(daily)try{answers=JSON.parse(localStorage.getItem(storage))||[]}catch{}
  const save=()=>{if(daily)try{localStorage.setItem(storage,JSON.stringify(answers))}catch{}};
  const has=i=>answers.some(a=>a.i===i);
  let view='',index=-1,frame=0,frames,selected=[],waiting=false,typed=[],pending,done=false;
  let wordIndex=key==='words'?items.findIndex((_,i)=>!has(i)):0;
  const events=new AbortController();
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
    dialog.innerHTML=`<h2 id="dialog-title">Leave this round?</h2><p>${daily?'The clock will keep running. Come back before time runs out to continue.':'This practice round will end.'}</p>
      <button class="primary" id="stay">Keep playing</button> <button class="plain" id="leave">Leave</button>`;
    dialog.showModal();
    $('#leave').onclick=leave;
    $('#stay').onclick=()=>dialog.close();
  });
  listen(document,'visibilitychange',()=>{if(document.hidden)interrupted=true});
  async function submit(){
    main.innerHTML='<p class="waiting">Scoring your round…</p>';
    try{
      const data=await post('finish',{id,answers,interrupted});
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
    if(pending)await pending;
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
      <p id="hint" role="status">${waiting?'Checking…':'Tap letters or use your keyboard'}</p>`;
  }
  async function check(t){
    const i=wordIndex,v=typed.map(j=>items[i][j]).join('');
    waiting=true;
    drawWord();
    try{
      const {correct}=await post('check',{id,i,word:v});
      if(correct){
        answers.push({i,v,t});
        save();
        moveWord(1);
      }else{
        typed=[];
        if(!done){drawWord();$('#hint').textContent='Try another order or skip.'}
      }
    }catch{
      typed=[];
      if(!done){drawWord();$('#hint').textContent='Check your connection and try again.'}
    }finally{waiting=false}
  }
  function wordInput(data,t){
    if(waiting)return;
    if(data.move){moveWord(+data.move);return}
    if(data.clear!==undefined)typed=[];
    else if(data.remove!==undefined)typed.splice(+data.remove,1);
    else if(data.letter!==undefined&&!typed.includes(+data.letter))typed.push(+data.letter);
    if(typed.length===6)pending=check(t);
    else drawWord();
  }
  function respond(data){
    const t=elapsed();
    if(done||dialog.open||t<0||t>=limit||index<0)return;
    if(key==='words'){wordInput(data,t);return}
    const i=index;
    if(stepMs[key]&&Math.floor(t/stepMs[key])!==i)return;
    if(key==='rotation'){
      const turn=rotationTurn(answers,t);
      if(i!==turn.i||t<turn.start)return;
    }
    if(data.v===undefined)return;
    const v=+data.v;
    if(key==='tracking'){
      if(t%16000<7000)return;
      if(selected.includes(v))selected=selected.filter(x=>x!==v);
      else if(selected.length<items[i].targets.length)selected.push(v);
      if(has(i))answers.pop();
      if(selected.length)answers.push({i,v:selected,t});
    }else{
      if(has(i)||key==='memory'&&i<2)return;
      answers.push({i,v,t});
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
        board.innerHTML=`<div class="pair">${shape(item,false)}${shape(item,true)}</div><div class="pairTime"><div></div></div>${choices(['Same','Mirror'])}`;
        break;
      case 'math':
        board.innerHTML=`<div class="equation">${item.a} − ${item.b}</div>${choices(item.options)}`;
        break;
      case 'symbols':
        board.innerHTML=`<div class="key"><b>1</b><b>2</b><b>3</b>${items.key.map(glyph).join('')}</div>
          <div class="sample">${glyph(items.items[i])}</div>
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
        frames=trajectory(item.path,i);
        selected=answers.find(a=>a.i===i)?.v??[];
        board.innerHTML=`<div class="field">${range(12).map(j=>`<button data-v="${j}" aria-label="Dot ${j+1}"></button>`).join('')}</div>`;
        break;
    }
  }
  function track(ms){
    const choose=ms>=7000,watch=ms<2000;
    const count=items[index].targets.length;
    const line=watch?'Remember the orange dots':choose?`Select dots · ${selected.length} / ${count} · ${Math.ceil((16000-ms)/1000)}s`:'Follow the dots you memorized';
    if(cue.textContent!==line)cue.textContent=line;
    const positions=frames[Math.min(300,Math.max(0,Math.floor((ms-2000)*.06)))];
    for(const [j,dot] of board.querySelectorAll('button').entries()){
      const [x,y]=positions[j];
      dot.style.transform='translate(-50%,-50%)';
      dot.style.left=x*100+'%';dot.style.top=y*100+'%';
      dot.disabled=!choose;
      dot.classList.toggle('marked',watch&&items[index].targets.includes(j)||choose&&selected.includes(j));
    }
  }
  function tick(){
    const t=elapsed();
    if(t>=limit)return finish();
    if(t<0){
      const number=Math.ceil(-t/1000);
      if(view!==-number){
        view=-number;
        cue.textContent=caption[key]||'Remember the orange dots';
        board.innerHTML=`<div class="countdown">${number}</div>`;
      }
    }else{
      const turn=key==='rotation'?rotationTurn(answers,t):null;
      const i=turn?turn.i:stepMs[key]?Math.floor(t/stepMs[key]):key==='words'?wordIndex:answers.length;
      if(i<0||i>=(key==='symbols'?items.items:items).length||key==='words'&&answers.length===20)return finish();
      const next=turn&&t<turn.start?'blank':key+i;
      if(view!==next){
        view=next;
        if(view==='blank'){index=-1;board.innerHTML=''}
        else draw(i);
      }
      if(turn&&index>=0)$('.pairTime div').style.transform='scaleX('+(1-(t-turn.start)/5000)+')';
      if(key==='tracking')track(t%16000);
      if(kinds[key])$('.stimulus').style.visibility=t%stepMs[key]<stepMs[key]-100?'visible':'hidden';
      meter.style.transform='scaleX('+Math.max(t/limit,task.count&&key!=='words'?i/task.count:0)+')';
      const time=clock(limit-t);
      if($('#clock').textContent!==time)$('#clock').textContent=time;
    }
    frame=requestAnimationFrame(tick);
  }
  tick();
  return stop;
}
