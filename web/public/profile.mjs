import {profile} from './model.mjs';
import {library,ids,resultText} from './library.mjs';
import {$,post,date,site,share,toast} from './api.mjs';
import {icon} from './art.mjs';

function point(i,value){
  const theta=i*2*Math.PI/ids.length;
  return [230+Math.sin(theta)*value*1.47,195-Math.cos(theta)*value*1.47];
}
const ring=value=>ids.map((_,i)=>point(i,value)).join(' ');
function chart(){
  const axes=ids.map((id,i)=>{
    const [x,y]=point(i,100),[tx,ty]=point(i,119);
    return `<path d="M230 195L${x} ${y}" stroke="#d5d3c8"/><text x="${tx}" y="${ty+5}" text-anchor="middle" fill="#292924" font-size="12" font-weight="500">${i+1}</text>`;
  });
  return `<svg viewBox="0 0 460 380" aria-label="Daily score percentiles, with values listed alongside" role="img">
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
    const paired=mine.filter(r=>shared.has(r.day)).map(r=>[r,other.find(o=>o.day===r.day)]);
    const days=Array.from(new Set([...mine,...other].map(r=>r.day))).sort();
    if(!days.length)days.push(state.today.day);
    main.innerHTML=`<section class="page profile">
      <h1>${key?'Compare':'My profile'}</h1>
      <p>${mine.length?'Daily scores appear below. Once ten players qualify for the same edition, the chart becomes available. Each numbered spoke shows your average percentile for up to four editions on the latest version you played. Blank spokes are waiting for enough players.':'Play a daily challenge to add your first score. Practice stays separate.'}</p>
      ${key?paired.length?`<h2>Same-day scores</h2><table><thead><tr><th>Game</th><th>You</th><th>Friend</th></tr></thead><tbody>${paired.map(([a,b])=>`<tr><td>${library[a.exercise].title} · ${date(a.day)}</td><td>${resultText({...a,valid:true})}</td><td>${resultText({...b,valid:true})}</td></tr>`).join('')}</tbody></table>`:'<p>No shared editions yet.</p>':''}
      ${key&&[...mine,...other].some(r=>r.rank!=null)?`<label><input type="checkbox" id="common" ${shared.size?'checked':'disabled'}> Compare only days you both played (${shared.size})</label>`:''}
      <div class="profilegrid" ${[...mine,...other].some(r=>r.rank!=null)?'':'hidden'}><div>${chart()}
        <div class="scrub"><button aria-label="Play history" id="replay" ${days.length<2?'disabled':''}>▶</button>
          <input type="range" min="0" max="${days.length-1}" value="${days.length-1}" id="timeline" aria-label="Profile date" ${days.length<2?'disabled':''}>
          <output id="when"></output>
        </div></div>
        <table><thead><tr><th>Exercise</th><th class="you">You</th>${key?'<th class="them">Friend</th>':'<th>Plays</th>'}</tr></thead><tbody></tbody></table>
      </div>
      <p class="muted" id="context"></p>
      ${key?'<a class="plain" href="#profile">Back to my profile</a>':mine.length?`<div id="sharing"></div>`:'<a class="primary" href="#today">Play today</a>'}
      ${mine.length?`<h2>Daily scores</h2><div class="history">${mine.map(r=>`<div>${icon(r.exercise)}<b>${library[r.exercise].title} <small>v${r.version}</small><small class="stats">${r.attempted!=null?r.attempted+' responses · ':''}${r.elapsed?Math.round(r.elapsed/1000)+' s':''}${r.rank!=null?' · Percentile '+r.rank+' · '+r.players+' players · '+r.tied+' at this score':''}</small></b><span>${date(r.day)}</span><strong>${resultText({...r,valid:true})}</strong></div>`).join('')}</div>`:''}
    </section>`;
    const slider=$('#timeline'),replay=$('#replay');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function update(animate=true){
      const metric='rank',day=days[slider.value];
      $('#when').textContent=date(day,{day:'numeric',month:'short',year:'numeric'});
      const common=$('#common')?.checked;
      const sets=[mine,other].map(rows=>profile(common?rows.filter(r=>shared.has(r.day)):rows,day,metric));
      if(key)for(const id of ids){
        const latest=rows=>rows.find(r=>r.exercise===id&&r.day<=day&&(!common||shared.has(r.day)))?.version;
        if(latest(mine)!=null&&latest(other)!=null&&latest(mine)!==latest(other)){
          delete sets[0][id];delete sets[1][id];
        }
      }
      const value=item=>item?item.value:'—';
      $('.profilegrid tbody').innerHTML=ids.map((id,i)=>`<tr><td>${i+1} · ${library[id].short}</td><td>${value(sets[0][id])}</td><td>${key?value(sets[1][id]):sets[0][id]?.n??'—'}</td></tr>`).join('');
      $('#context').textContent='Percentiles show where that game’s score falls among players of the same edition. Ties share a midpoint. Ranks appear ten minutes after midnight UTC with at least ten eligible players. Different versions are never compared.';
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

    if($('#common'))$('#common').onchange=()=>{pause();update()};
    update();
    if($('#sharing'))sharing();
  }
  function sharing(){
    const section=$('#sharing');
    section.innerHTML=`<h2>Compare with a friend</h2>
      <p class="muted">Anyone with the link can compare your last 365 daily scores, dates, attempt counts, elapsed times and available ranks with theirs. Answers stay private. This snapshot stays fixed until you replace or revoke it.</p>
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
