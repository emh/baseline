import {edges,redrawRules,matches} from './redraw.mjs';
import {range} from './model.mjs';

const point=i=>[50+100*(i%3),50+100*Math.floor(i/3)];
const edgeOf=(a,b)=>edges.findIndex(([x,y])=>x===Math.min(a,b)&&y===Math.max(a,b));
const surface=()=>`<div class="sketch"><svg viewBox="0 0 300 300" aria-hidden="true">
  <g class="ink"></g><path class="pencil"/>
  ${range(9).map(i=>`<circle cx="${point(i)[0]}" cy="${point(i)[1]}" r="8"/>`).join('')}
</svg></div>`;
function line(i,kind=''){
  const [a,b]=edges[i].map(point);
  return `<path class="${kind}" data-edge="${i}" d="M${a}L${b}"/>`;
}
export function showFigure(board,target){
  board.innerHTML=surface();
  board.querySelector('.ink').innerHTML=target.map(i=>line(i)).join('');
}
export function showComparison(board,target,drawn){
  board.innerHTML=surface()+`<div class="lineKey"><span>Match</span><span>Missed</span><span>Extra</span></div>`;
  board.querySelector('.ink').innerHTML=target.map(i=>line(i,drawn.includes(i)?'match':'missed')).join('')+
    drawn.filter(i=>!target.includes(i)).map(i=>line(i,'extra')).join('');
  return matches(target,drawn);
}

export function drawingPad(board,note,input){
  board.innerHTML=surface()+`<div class="sketchTools">
    <button data-pick="undo" disabled>↶ Undo</button><span class="mono"></span>
    <button data-pick="ok" class="primary" disabled>Confirm</button></div>`;
  const pad=board.querySelector('.sketch'),ink=pad.querySelector('.ink'),preview=pad.querySelector('.pencil');
  const count=board.querySelector('.mono'),undo=board.querySelector('[data-pick="undo"]'),confirm=board.querySelector('[data-pick="ok"]');
  const buttons=range(9).map(i=>{
    const b=document.createElement('button'),[x,y]=point(i);
    b.style.left=x/3+'%';b.style.top=y/3+'%';
    b.setAttribute('aria-label',`Row ${Math.floor(i/3)+1}, column ${i%3+1}`);
    b.onclick=e=>{if(e.detail===0)input({dot:i})};
    pad.append(b);return b;
  });
  const drawn=[],history=[];
  let selected=null,drag=null;
  function paint(message){
    ink.innerHTML=drawn.map(i=>line(i)).join('');
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    count.textContent=drawn.length+' / '+redrawRules.lines;
    undo.disabled=!history.length;
    confirm.disabled=!drawn.length;
    note.textContent=message||(drawn.length===redrawRules.lines?'Confirm or tap a line to remove it.':
      selected===null?'Drag or tap two neighbouring dots.':'Choose a neighbour. Diagonals go through the centre.');
  }
  function change(edge){
    selected=null;
    if(edge<0)return paint('Connect neighbouring dots. Diagonals meet at the centre.');
    const index=drawn.indexOf(edge);
    if(index<0&&drawn.length===redrawRules.lines)return paint('Six lines already drawn. Remove one first.');
    history.push(drawn.slice());
    if(index<0)drawn.push(edge);
    else drawn.splice(index,1);
    paint();
  }
  function act(action){
    if(action==='undo'){
      if(history.length)drawn.splice(0,drawn.length,...history.pop());
      selected=null;paint();
    }else if(action.edge!=null)change(action.edge);
    else if(action.dot!=null){
      if(selected!==null&&selected!==action.dot)return change(edgeOf(selected,action.dot));
      selected=selected===null?action.dot:null;
      paint();
    }
  }
  function coords(e){
    const r=pad.querySelector('svg').getBoundingClientRect();
    return [(e.clientX-r.left)*300/r.width,(e.clientY-r.top)*300/r.height];
  }
  function nearest([x,y]){
    return buttons.findIndex((_,i)=>Math.hypot(point(i)[0]-x,point(i)[1]-y)<=30);
  }
  function edgeAt([x,y]){
    return drawn.find(i=>{
      const [[ax,ay],[bx,by]]=edges[i].map(point);
      const dx=bx-ax,dy=by-ay;
      const t=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy);
      return t>0&&t<1&&Math.hypot(x-ax-t*dx,y-ay-t*dy)<16;
    });
  }
  pad.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    e.preventDefault();
    const pos=coords(e);
    drag={id:e.pointerId,start:nearest(pos),edge:edgeAt(pos)};
    pad.setPointerCapture(e.pointerId);
  };
  pad.onpointermove=e=>{
    if(drag?.id!==e.pointerId||drag.start<0)return;
    const pos=coords(e),end=nearest(pos);
    preview.setAttribute('d',`M${point(drag.start)}L${end<0?pos:point(end)}`);
  };
  function cancel(){drag=null;preview.removeAttribute('d')}
  pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===drag?.id)cancel()};
  pad.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const {start,edge}=drag,pos=coords(e),end=nearest(pos);
    cancel();
    if(start>=0&&end>=0)input(start===end?{dot:start}:{edge:edgeOf(start,end)});
    else if(start<0&&edge!=null&&edge===edgeAt(pos))input({edge});
  };
  paint();
  return {drawn,act};
}
