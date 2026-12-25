import {profile} from './model.mjs';
import {library,ids,resultText} from './library.mjs';
import {$,post,date,site,share,toast} from './api.mjs';
import {icon} from './art.mjs';

function point(i,value){
  const theta=i*2*Math.PI/7;
  return [230+Math.sin(theta)*value*1.47,195-Math.cos(theta)*value*1.47];
}
const ring=value=>ids.map((_,i)=>point(i,value)).join(' ');
function chart(){
  const axes=ids.map((id,i)=>{
    const [x,y]=point(i,100),[tx,ty]=point(i,119);
    return `<path d="M230 195L${x} ${y}" stroke="#d5d3c8"/><text x="${tx}" y="${ty+5}" text-anchor="middle" fill="#292924" font-size="16" font-weight="500">${library[id].short}</text>`;
  });
  return `<svg viewBox="0 0 460 380" aria-label="Seven exercise averages, with values listed alongside" role="img">
    ${[100,75,50,25].map(v=>`<polygon points="${ring(v)}" stroke="#d5d3c8" fill="${v%50?'#faf9f5':'#fffefb'}"/>`).join('')}
    ${axes.join('')}<g id="friend"></g><g id="self"></g></svg>`;
}
function drawSeries(el,values,color){
  const coords=ids.map((id,i)=>values[id]?point(i,values[id].value):null);
  // Missing axes stay blank. A partial profile never implies a zero score.
  let body=coords.every(Boolean)?`<polygon points="${coords.join(' ')}" fill="${color}" opacity=".15"/>`:'';
  coords.forEach((p,i)=>{
    if(!p)return;
    const next=coords[(i+1)%coords.length]??[230,195];
    body+=`<path d="M${p}L${next}" stroke="${color}" stroke-width="2.7"/>
      <circle cx="${p[0]}" cy="${p[1]}" r="5" stroke="white" stroke-width="1.5" fill="${color}"/>`;
  });
  el.innerHTML=body;
}

export function drawProfile(state,key){
  const mine=state.records;
  let disposed=false,animation,interval,prev=[{},{}],other=[];
  const main=$('#main');
  const release=()=>{clearInterval(interval);cancelAnimationFrame(animation)};
  function show(){
    const shared=new Set(mine.filter(r=>other.some(f=>f.day===r.day&&f.exercise===r.exercise&&f.version===r.version)).map(r=>r.day));
    const days=Array.from(new Set([...mine,...other].map(r=>r.day))).sort();
    if(!days.length)days.push(state.today.day);
    main.innerHTML=`<section class="page profile">
      <div class="row"><h1>${key?'Compare':'My profile'}</h1>
      <select aria-label="Measure" id="metric"><option value="accuracy">Accuracy</option><option value="rank">Percentile</option></select></div>
      <p>${mine.length?'Each spoke averages up to four eligible days on the latest version you played by that date.':'Play a daily challenge to add your first score. Practice stays separate.'}</p>
      ${key?`<label><input type="checkbox" id="common" ${shared.size?'checked':'disabled'}> Compare only days you both played (${shared.size})</label>`:''}
      <div class="profilegrid"><div>${chart()}
        <div class="scrub"><button aria-label="Play history" id="replay" ${days.length<2?'disabled':''}>▶</button>
          <input type="range" min="0" max="${days.length-1}" value="${days.length-1}" id="timeline" aria-label="Profile date" ${days.length<2?'disabled':''}>
          <output id="when"></output>
        </div></div>
        <table><thead><tr><th>Exercise</th><th class="you">You</th>${key?'<th class="them">Friend</th>':'<th>Plays</th>'}</tr></thead><tbody></tbody></table>
      </div>
      <p class="muted" id="context"></p>
      ${key?'<a class="plain" href="#profile">Back to my profile</a>':mine.length?`<div id="sharing"></div>`:'<a class="primary" href="#today">Play today</a>'}
      ${mine.length?`<h2>Daily scores</h2><div class="history">${mine.map(r=>`<div>${icon(r.exercise)}<b>${library[r.exercise].title} <small>v${r.version}</small></b><span>${date(r.day)}</span><strong>${resultText({...r,valid:true})}</strong></div>`).join('')}</div>`:''}
    </section>`;
    const slider=$('#timeline'),replay=$('#replay');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function update(animate=true){
      const metric=$('#metric').value,day=days[slider.value];
      $('#when').textContent=date(day,{day:'numeric',month:'short',year:'numeric'});
      const common=$('#common')?.checked;
      const sets=[mine,other].map(rows=>profile(common?rows.filter(r=>shared.has(r.day)):rows,day,metric));
      const value=item=>item?item.value+(metric==='accuracy'?'%':''):'—';
      $('tbody').innerHTML=ids.map(id=>`<tr><td>${library[id].short}</td><td>${value(sets[0][id])}</td><td>${key?value(sets[1][id]):sets[0][id]?.n??'—'}</td></tr>`).join('');
      $('#context').textContent=metric==='rank'?
        'Percentiles compare a score with players on that same challenge. Ties share a midpoint. Ranks appear ten minutes after the UTC day ends if ten or more players qualified. Faster times rank higher in Symbol Match.':
        'Accuracy depends on the task. Two-Back uses balanced accuracy. Timed arithmetic and symbols count attempts. Symbol Match ranks faster correct response times higher. A higher percentage on one exercise doesn’t imply a stronger ability.';
      const start=performance.now(),from=prev;
      cancelAnimationFrame(animation);
      function paint(now){
        const fraction=!animate||reduced?1:Math.min(1,(now-start)/330);
        prev=sets.map((set,i)=>Object.fromEntries(Object.entries(set).map(([id,item])=>{
          const last=from[i][id]?.value??0;
          return [id,{value:last+(item.value-last)*fraction}];
        })));
        drawSeries($('#self'),prev[0],'#ed5128');
        if(key)drawSeries($('#friend'),prev[1],'#3569d1');
        if(fraction<1)animation=requestAnimationFrame(paint);
      }
      paint(start);
    }
    function pause(){
      clearInterval(interval);
      interval=null;
      replay.textContent='▶';
      replay.setAttribute('aria-label','Play history');
    }
    replay.onclick=()=>{
      if(interval)return pause();
      if(+slider.value===days.length-1)slider.value=0;
      update();
      replay.textContent='Ⅱ';
      replay.setAttribute('aria-label','Pause history');
      interval=setInterval(()=>{
        slider.value=+slider.value+1;
        update();
        if(+slider.value===days.length-1)pause();
      },Math.max(450,Math.min(1100,24000/days.length)));
    };
    slider.oninput=()=>{pause();update(false)};
    $('#metric').onchange=()=>{pause();update()};
    if(key)$('#common').onchange=()=>{pause();update()};
    update();
    if($('#sharing'))sharing();
  }
  function sharing(){
    const section=$('#sharing');
    section.innerHTML=`<h2>Compare with a friend</h2>
      <p class="muted">Anyone with the link can compare your last 365 daily scores, dates, accuracy and available ranks with theirs. Answers stay private. This snapshot stays fixed until you replace or revoke it.</p>
      ${state.shareId?'<input readonly id="shareUrl" aria-label="Comparison link">':''}
      <div class="actions"><button class="primary" id="send">${state.shareId?'Share link':'Create link'}</button>
      ${state.shareId?'<button class="plain" id="renew">Replace link</button><button class="plain" id="revoke">Revoke</button>':''}</div>`;
    async function change(action){
      for(const b of section.querySelectorAll('button'))b.disabled=true;
      try{
        const {key}=await post(action);
        state.shareId=key??null;
        if(!disposed){
          sharing();
          if(!key)toast('Link revoked');
          else $('#shareUrl').select();
        }
      }catch{
        if(!disposed){sharing();toast('Couldn’t change sharing. Please retry.')}
      }
    }
    $('#send').onclick=()=>state.shareId?share(site+'#compare/'+state.shareId):change('share');
    if(state.shareId){
      $('#shareUrl').value=site+'#compare/'+state.shareId;
      $('#shareUrl').onclick=e=>e.target.select();
      $('#renew').onclick=()=>change('share');
      $('#revoke').onclick=()=>change('revoke');
    }
  }
  if(key){
    main.innerHTML='<p class="waiting">Loading comparison…</p>';
    post('compare',{key}).then(data=>{
      if(!disposed){other=data.records;show()}
    }).catch(()=>{
      if(!disposed)main.innerHTML='<section class="center"><h2>This link is unavailable</h2><p>It may have been replaced or revoked.</p><a href="#profile">My profile</a></section>';
    });
  }else show();
  return ()=>{disposed=true;release()};
}
