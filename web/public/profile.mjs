import {radar,axes,groups,goals,levels,currentRound} from './radar.mjs';
import {library,resultText} from './library.mjs';
import {$,post,date,site,share,toast} from './api.mjs';
import {icon} from './art.mjs';

function point(i,value){
  const theta=i*2*Math.PI/axes.length;
  return [230+Math.sin(theta)*value*1.47,195-Math.cos(theta)*value*1.47];
}
const ring=value=>axes.map((_,i)=>point(i,value)).join(' ');
export function chart(){
  const spokes=axes.map((id,i)=>{
    const [x,y]=point(i,100),[tx,ty]=point(i,120);
    const label=id==='Working memory'?`<tspan x="${tx}" dy="-8">Working</tspan><tspan x="${tx}" dy="16">memory</tspan>`:id;
    return `<path d="M230 195L${x} ${y}" stroke="#d5d3c8"/><text x="${tx}" y="${ty+5}" text-anchor="middle" fill="#292924" font-size="15" font-weight="550">${label}</text>`;
  });
  return `<svg viewBox="-5 -6 470 392" aria-label="Seven game areas on a scale of 0 to 100" role="img">
    ${[100,75,50,25].map(v=>`<polygon points="${ring(v)}" stroke="${v===75?'#928f84':'#d5d3c8'}" stroke-dasharray="${v===75?'4 4':'none'}" fill="${v%50?'#faf9f5':'#fffefb'}"/>`).join('')}
    ${spokes.join('')}<g id="friend"></g><g id="self"></g></svg>`;
}
export function drawSeries(el,values,color){
  const coords=axes.map((id,i)=>values[id]?point(i,values[id].value):null);
  // Missing axes stay blank. A partial profile never implies a zero score.
  let body=coords.every(Boolean)?`<polygon points="${coords.join(' ')}" fill="${color}" opacity=".15"/>`:'';
  coords.forEach((p,i)=>{
    if(!p)return;
    const next=coords[(i+1)%coords.length]??[230,195];
    body+=`<path d="M${p}L${next}" stroke="${color}" stroke-width="2.7" stroke-dasharray="${el.id==='friend'?'6 4':'none'}"/>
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
    const paired=mine.flatMap(r=>{
      const match=other.find(o=>o.day===r.day&&o.exercise===r.exercise&&o.version===r.version);
      return match?[[r,match]]:[];
    });
    const common=paired.filter(([r])=>currentRound(r)).reverse();
    const rounds=key?common.map(pair=>pair[0]):(state.rounds??mine.slice().reverse()).filter(currentRound);
    const steps=Math.max(1,rounds.length);
    main.innerHTML=`<section class="page profile">
      <h1>${key?'Compare':'My profile'}</h1>
      <p>${key?'Only daily challenges you both played on the same version appear here. Practice stays private.':
        'During beta, Daily and Practice both count. Each spoke tracks your progress toward fixed game targets. Unplayed areas stay blank. The dashed ring marks 75.'}</p>
      ${key?paired.length?`<h2>Same-day scores</h2><table><thead><tr><th>Game</th><th>You</th><th>Friend</th></tr></thead><tbody>${paired.map(([a,b])=>`<tr><td>${library[a.exercise].title} · ${date(a.day)}</td><td>${resultText({...a,valid:true})}</td><td>${resultText({...b,valid:true})}</td></tr>`).join('')}</tbody></table>`:'<p>No shared editions yet.</p>':''}
      <div class="profilegrid" ${rounds.length?'':'hidden'}><div>${chart()}
        <div class="scrub"><button aria-label="Play history" id="replay" ${steps<2?'disabled':''}>▶</button>
          <input type="range" min="0" max="${steps-1}" value="${steps-1}" id="timeline" aria-label="Profile round" ${steps<2?'disabled':''}>
          <output id="when"></output>
        </div><div class="roundLabel" id="roundLabel"></div></div>
        <table><thead><tr><th>Area</th><th class="you">You</th>${key?'<th class="them">Friend</th>':'<th>Games</th>'}</tr></thead><tbody></tbody></table>
      </div>
      ${!key&&!rounds.length?'<p>Finish an eligible round to start your chart. <a href="#practice">Try a game →</a></p>':''}
      <details class="goalTable"><summary>How the seven spokes work</summary>
        <p>Targets are provisional game goals. A 50 marks the middle target and 75 marks a strong result. These values don’t describe the average player or measure cognitive ability.</p>
        <p>Each game’s raw score maps to the scale below, with a straight line between targets. Values stop at 0 and 100. Lower times and smaller errors are better.</p>
        <p>We average up to four recent eligible rounds per game on the current version, then average games within an area. Echo Path and Reverse Path share one vote. Unplayed games have no weight.</p>
        <table><thead><tr><th>Game</th>${levels.map(l=>`<th>${l}</th>`).join('')}</tr></thead>
        <tbody>${axes.map(axis=>`<tr><th colspan="5">${axis}</th></tr>${groups[axis].flat().map(id=>`<tr><td>${library[id].title}${({memory:' (%)',symbols:' (ms)',parallel:' (°)',grid:' (cells)'})[id]??''}</td>${goals[id].map(x=>`<td>${+x.toFixed(2)}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table>
      </details>
      ${key?'<a class="plain" href="#profile">Back to my profile</a>':mine.length?`<div id="sharing"></div>`:'<a class="primary" href="#today">Play today</a>'}
      ${mine.length?`<h2>Daily scores</h2><div class="history">${mine.map(r=>`<div>${icon(r.exercise)}<b>${library[r.exercise].title} <small>v${r.version}</small><small class="stats">${r.attempted!=null?r.attempted+' responses · ':''}${r.elapsed?Math.round(r.elapsed/1000)+' s':''}</small></b><span>${date(r.day)}</span><strong>${resultText({...r,valid:true})}</strong></div>`).join('')}</div>`:''}
    </section>`;
    const slider=$('#timeline'),replay=$('#replay');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function update(animate=true){
      const end=+slider.value+1,row=rounds[end-1];
      if(!row)return;
      $('#when').textContent=end+' / '+rounds.length;
      $('#roundLabel').textContent=[date(row.day),row.mode==='practice'?'Practice':'Daily',library[row.exercise].title,resultText({...row,valid:true})].join(' · ');
      const sets=[radar(rounds.slice(0,end)),radar(common.slice(0,end).map(pair=>pair[1]))];
      $('.profilegrid tbody').innerHTML=axes.map(axis=>{
        const a=sets[0][axis],b=sets[1][axis];
        return `<tr><td>${axis}</td><td>${a?.value??'—'}</td><td>${key?b?.value??'—':(a?.n??0)+' / '+groups[axis].flat().length}</td></tr>`;
      }).join('');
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
      if(+slider.value===steps-1)slider.value=0;
      update();
      replay.textContent='Ⅱ';
      replay.setAttribute('aria-label','Pause history');
      interval=setInterval(()=>{
        slider.value=+slider.value+1;
        update();
        if(+slider.value===steps-1)pause();
      },Math.max(450,Math.min(1100,24000/steps)));
    };
    slider.oninput=()=>{pause();update(false)};


    update();
    if($('#sharing'))sharing();
  }
  function sharing(){
    const section=$('#sharing');
    section.innerHTML=`<h2>Compare with a friend</h2>
      <p class="muted">Anyone with the link can compare your last 365 daily scores, dates, attempt counts and elapsed times with theirs. Answers and practice rounds stay private. This snapshot stays fixed until you replace or revoke it.</p>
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
