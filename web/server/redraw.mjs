import {range,shuffle} from '../public/model.mjs';
import {edges,redrawRules} from '../public/redraw.mjs';

// Grow a connected figure from two corner-to-centre diagonals. Require it
// to span the board. Half the figures have a straight diagonal, half a bend.
export function redrawSet(rand){
  const used=new Set(),deck=[];
  for(const straight of shuffle([true,false,true,false,true,false],rand)){
    for(let attempt=0;attempt<100;attempt++){
      const a=rand(4),b=straight?3-a:a^(1+rand(2));
      const shape=[12+a,12+b],dots=new Set(shape.flatMap(i=>edges[i]));
      while(shape.length<redrawRules.lines){
        const options=range(12).filter(i=>!shape.includes(i)&&edges[i].some(p=>dots.has(p)));
        const edge=options[rand(options.length)];
        shape.push(edge);
        for(const p of edges[edge])dots.add(p);
      }
      if(dots.size<6||new Set([...dots].map(i=>i%3)).size<3||
        new Set([...dots].map(i=>Math.floor(i/3))).size<3)continue;
      const key=signature(shape);
      if(used.has(key))continue;
      used.add(key);deck.push(shape.sort((a,b)=>a-b));break;
    }
  }
  if(deck.length!==redrawRules.rounds)throw Error('Could not generate distinct figures');
  return deck;
}

// Reject rotations and reflections of earlier figures in this round.
export function signature(shape){
  return range(8).map(transform=>{
    function mapDot(i){
      let x=i%3,y=Math.floor(i/3);
      if(transform&1)x=2-x;
      if(transform&2)y=2-y;
      return transform&4?3*x+y:3*y+x;
    }
    return shape.map(i=>edges[i].map(mapDot).sort().join('')).sort().join('-');
  }).sort()[0];
}
