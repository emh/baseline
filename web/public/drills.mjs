import {range,shuffle} from './model.mjs';


export const drills={
  redraw:{
    title:'Redraw',domain:'Visual pattern memory',count:6,time:'Up to 3 min',format:'Six lines',
    intro:'Study a six-line figure for five seconds. After a two-second blank, draw it from memory.',
    rules:'Drag between neighbouring dots or tap two endpoints. Diagonals run between a corner and the centre. Tap a line to remove it. Confirm within 20 seconds or we’ll use your drawing as it stands.',
    score:'One point per correctly placed line, in any order or direction. Draw up to six lines per figure across six figures, for a total of 36.',
    method:'In Experiment 1, Cunningham used connected six-line figures with two diagonals on a 3×3 dot grid. Participants started on a specified segment, recorded their drawing order and had 30 seconds to reproduce each figure on paper. We use six new figures, free drawing order, our own timing and a line accuracy score. This measures recall of the pattern. It cannot tell us how vividly you imagined it.',
    sources:[['Cunningham · 1980 · Experiment 1','https://doi.org/10.3758/BF03213779']]
  },
  echo:{
    title:'Echo Path',domain:'Spatial sequence memory',count:16,time:'Up to 5 min',practiceVersion:2,
    format:'Adaptive',
    intro:'Watch the squares flash. When you see “Your turn”, tap them in the same order.',
    rules:'Start with two taps. You get two sequences at each length and ten seconds to replay each. Match at least one to advance. Two misses at the same length end the game.',
    score:'Your score is the longest sequence you replay exactly, up to nine taps.',
    method:'The eCorsi tablet study used 500 ms flashes one second apart. We offer separate forward and backward games with two trials per length. We use our own paths, layout, recall cue and deadline, and omit the extended trials.',
    sources:[['Brunetti et al. · 2014','https://doi.org/10.3389/fpsyg.2014.00939']]
  },
  link:{
    title:'Missing Link',domain:'Verbal association',count:5,time:'2½ min',
    format:'30 sec per triple',
    intro:'Find one word that pairs with all three clues. It can come before or after each clue. PIANO, MAP and ANSWER all go with KEY.',
    rules:'Type the missing word. You have 30 seconds per triple. Retry until time runs out or skip to reveal the answer.',
    score:'One point per solved triple. These original puzzles have a limited answer list.',
    method:'The study measured solve rates and solution times for 144 compound remote associate problems. We adapt the 30-second condition with retries, feedback and five original puzzles from a bank of 80. Each set has two answers that come first, two that come last and one mixed. Published solve rates do not apply to these clues.',
    sources:[['Bowden & Jung-Beeman · 2003','https://pubmed.ncbi.nlm.nih.gov/14748508/']]
  },
  quantity:{
    title:'More or Less',domain:'Quantity estimation',count:40,time:'2 min',
    format:'Mixed ratios',practiceVersion:2,
    intro:'Two groups of dots flash for a fifth of a second. Tap the side with more dots or use the arrow keys.',
    rules:'Choose within two seconds after each flash. Closer ratios make the difference harder to see.',
    score:'One point per correct choice, up to 40. Missed choices earn zero.',
    method:'Zhou and colleagues used three sessions of 40 trials with children. We use one session with a shuffled mix of ratios in the published range and a two-second response limit after the flash. We record time from flash onset. Half the trials match total area and half match average dot area.',
    sources:[['Zhou et al. · 2015','https://doi.org/10.3389/fpsyg.2015.01364']]
  },
  towers:{
    title:'Towers',domain:'Planning',count:4,time:'3 min',
    format:'2–5 moves',practiceVersion:2,
    intro:'Match the goal in as few moves as possible. Tap a tower to pick its top piece, then tap a tower with space to move it.',
    rules:'The towers hold three, two and one pieces. Tap your selection again to cancel. Solve four puzzles in order from two to five moves. You have 45 seconds per puzzle.',
    score:'One point for each puzzle solved in the minimum moves. You can still finish after an extra move.',
    method:'Our Tower of London adaptation uses distinct shapes, a shorter time limit and four generated puzzles in place of the original twelve. We match shortest path length, route count and required temporary moves within each stage. Equal move counts can still differ in difficulty.',
    sources:[['Shallice · 1982','https://pubmed.ncbi.nlm.nih.gov/6125971/'],['Problem structure · 2007','https://pubmed.ncbi.nlm.nih.gov/17928014/']]
  },
  sides:{
    title:'Same / Opposite',domain:'Response inhibition',count:20,time:'30 sec',practiceVersion:2,
    format:'Mixed',
    intro:'Solid dot? Choose its side. Striped dot? Choose the opposite side. Tap left or right, or use the arrow keys.',
    rules:'The shuffled block has ten rule changes and ten changes of correct side. A dot flashes for 0.75 seconds. You can still answer in the half-second gap before the next dot.',
    score:'Only your first response counts. Earn one point per correct choice out of 20. Responses under 200 ms are too early and earn no points.',
    method:'Davidson and colleagues compared same-side, opposite-side and mixed blocks. We isolate the mixed block, fix the pattern rules and use the adult timing. Total correct is the score. Timing is shown for context. The study excluded early responses from its accuracy denominator.',
    sources:[['Davidson et al. · 2006','https://pubmed.ncbi.nlm.nih.gov/16580701/']]
  },
  grid:{
    title:'Dot Memory',domain:'Spatial working memory',count:2,time:'1 min',
    format:'3 dots',recordSlot:1,
    intro:'Remember three dots for three seconds. Then tap as many Fs as you can among the Es for eight seconds. Finally, put the dots back.',
    rules:'Tap a placed dot to remove it. Confirm within 15 seconds. Find at least three Fs with more hits than mistakes, including one in each four-second half. Complete both grids.',
    score:'Average distance from the original dots in grid cells. Lower is better. Exact recall scores zero.',
    method:'The ambulatory study used three dots, a letter distraction and two recall trials. We add a recall deadline and an experimental participation check in each half of the distraction. We match positions one to one to minimize total distance.',
    sources:[['Sliwinski et al. · 2018','https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/']]
  },
  parallel:{
    title:'Parallel',domain:'Visual precision',count:12,time:'Up to 5 min',
    format:'Mixed lengths',practiceVersion:2,
    intro:'Rotate the right line until it is parallel to the left one. Tap or hold the arrows to turn by two degrees at a time.',
    rules:'Press Confirm or Enter when ready. Work at your own pace within the five-minute session. Shorter lines give fewer visual clues.',
    score:'Mean angular error across all 12 pairs. Lower is better. Confirm every pair for a score.',
    method:'Beard and colleagues used 12 self-paced trials with 2° steps and varying line lengths. We mix the four lengths in the same proportions relative to the reference. We vary the centers at the published relative separation. Screen sizes vary. We use mean absolute angular error instead of the paper’s fitted slope.',
    sources:[['Beard et al. · 2019','https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2']]
  }
};

drills.backwards={...drills.echo,title:'Reverse Path',format:'Backward recall',
  intro:'Watch the squares flash. Replay them in reverse order, starting with the last flash.'};
export const operators={add:'+',subtract:'−',multiply:'×',divide:'÷'};
export const typedMath=id=>id==='arithmetic'||Object.hasOwn(operators,id);
drills.arithmetic={
  title:'Mental Arithmetic',domain:'Arithmetic fluency',count:48,time:'2 min',format:'Mixed operations',
  intro:'How many addition, subtraction, multiplication and division problems can you solve in two minutes?',
  rules:'Watch the sign. Type your answer and press Enter or Next. Each answer is final. Division always gives a whole number. Try two examples before the clock starts.',
  score:'One point per correct answer across all four operations, up to 48. Wrong and unanswered problems earn zero.',
  method:'Math4Speed used four separate two-minute paper tests of 50 problems each. Baseline mixes the operations in a single timed round with typed answers. Every four problems include one of each operation. Each operation has six simpler and six harder problems. Difficulty varies with carrying, borrowing and factor size. The combined score is specific to Baseline.',
  sources:[['Math4Speed · 2025','https://pubmed.ncbi.nlm.nih.gov/40208705/'],['Methods · p. 12','https://lirias.kuleuven.be/retrieve/01da78f0-bebe-494e-ab34-1a97351521f1#page=12']]
};
// Retained for already-pinned editions, in-flight sessions and historical results.
for(const [id,title] of Object.entries({add:'Addition',subtract:'Subtraction',multiply:'Multiplication',divide:'Division'})){
  drills[id]={title,domain:'Arithmetic fluency',count:50,time:'2 min',format:'Type your answers',
    intro:'Solve as many '+title.toLowerCase()+' problems as you can in two minutes.',
    rules:'Type the number and press Enter or Next. Each answer is final. Start with two examples.',
    score:'One point per correct answer. Unanswered problems earn zero.',
    method:'Math4Speed tested four operations on paper. We present one operation per game, 25 simpler and 25 more complex items in a shuffled mix. We use our own problems, warm-up and digital input. '+({
      add:'Two-digit operands from 12 to 75, with or without carrying.',
      subtract:'Two-digit operands from 12 to 98, with or without borrowing.',
      multiply:'Factors from 2 to 9, with one factor from 12 to 19 on complex items.',
      divide:'Exact division reverses the simple and complex multiplication facts.'
    })[id],
    sources:[['Math4Speed · 2025','https://pubmed.ncbi.nlm.nih.gov/40208705/'],['Methods · p. 12','https://lirias.kuleuven.be/retrieve/01da78f0-bebe-494e-ab34-1a97351521f1#page=12']]
  };
}
export const calculate=(op,{a,b})=>({add:a+b,subtract:a-b,multiply:a*b,divide:a/b})[op];

// 32 before, 32 after and 16 mixed. Each form has two, two and one.
const rows=(kind,text)=>text.trim().split('\n').map(line=>{
  const [answers,...clues]=line.split(' ');
  return {kind,answers:answers.split('/'),clues};
});
export const triples=[
...rows('before',`
WATER fall melon proof
SUN flower burn glasses
FIRE fly place truck
RAIN bow drop forest
HAND shake writing cuff
HEAD phones ache quarters
BIRD song cage bath
TOOTH pick paste fairy
SAND storm dune castle
SEA shell otter weed
DOOR knob mat way
WIND mill shield chime
AIR port mail plane
BUTTER fly scotch cup
GOLD fish mine rush
DAY break dream trip
BACK pack yard bone
MOON walk beam rise
EYE brow lash lid
HAIR spray dryer pin
EAR ring drum wax
LIFE jacket guard span
CROSS walk roads bow
PLAY ground mate pen
FINGER nail print tip
MILK shake carton jug
HONEY bee comb jar
BATHROOM/KITCHEN sink faucet cabinets
BLACK berry smith belt
TEA spoon leaves kettle
CAR park wash seat
CAT nap litter whiskers
`),
...rows('after',`
BOARD key skate notice
BALL basket volley snow
ROOM bed bath class
LIGHT traffic candle flash
HOUSE tree green doll
CAKE cup pan fruit
BAG sleeping duffel shopping
BAND rubber wrist rock
STONE lime mile stepping
MAN post bat super
LAND farm wonder waste
WORK home frame guess
LINE finish punch coast
SHIP friend battle space
MARK birth question trade
CASE pillow brief suit
PATH garden flight bike
CHAIN key supply food
BELL alarm church wedding
SIDE out court country
CUT short crew upper
COAT over waist lab
WOOD drift hard soft
POOL swimming gene tide
DOG hot guard sheep
BEAN jelly coffee kidney
BRUSH paint scrub shaving
SHOP gift pet coffee
WHEEL steering ferris cart
TRACK race sound train
BRIDGE draw suspension rope
POT flower cooking melting
`),
...rows('mixed',`
APPLE pine crab sauce
STAR rock movie fish
BOOK cook note store
TIME bed lunch zone
CLOCK alarm wall wise
PAPER news wall clip
HORSE shoe race power
BREAD ginger crumb garlic
SCHOOL high bus yard
FOOT print bare step
WATCH wrist stop maker
TABLE cloth tennis periodic
MOUSE trap pad field
BOX lunch glove office
ICE cream dry cube
TOWN hall ghost square
`)
];

// Each ratio occurs once per combination of correct side and area control.
const ratios=[[25,28],[8,9],[6,7],[5,6],[4,5],[3,4],[2,3],[5,8],[3,5],[1,2]];
export function comparisons(rand){
  return shuffle(range(40),rand).map(i=>{
    const [a,b]=ratios[Math.floor(i/4)];
    const k=Math.ceil(5/a)+rand(Math.floor(32/b)-Math.ceil(5/a)+1);
    const counts=i%2?[k*a,k*b]:[k*b,k*a];
    return {counts,answer:i%2,equalTotal:i%4<2};
  });
}

// Radii squared are proportional to area. Use a bounded rejection sampler
// with a shuffled lattice fallback on unusually crowded layouts.
export function cloud(n,area,rand){
  const weights=range(n).map(()=>70+rand(61));
  const total=weights.reduce((a,b)=>a+b);
  const radii=weights.map(w=>Math.sqrt(area*w/total)).sort((a,b)=>b-a);
  const dots=[];
  for(const r of radii){
    let placed=false;
    for(let attempt=0;attempt<300;attempt++){
      const x=rand(1000)/10,y=rand(1000)/10;
      if(Math.hypot(x-50,y-50)>49-r||dots.some(d=>Math.hypot(x-d.x,y-d.y)<r+d.r+1))continue;
      dots.push({x,y,r});placed=true;break;
    }
    if(!placed){
      const cells=shuffle(range(64),rand).filter(i=>Math.hypot(i%8-3.5,Math.floor(i/8)-3.5)<3.6);
      return cells.slice(0,n).map(i=>({x:8+12*(i%8),y:8+12*Math.floor(i/8),r:Math.sqrt(area/n)}));
    }
  }
  return dots;
}

export const capacity=[3,2,1];
export function move(state,from,to){
  if(from===to||!state[from].length||state[to].length>=capacity[to])return null;
  const next=state.slice();
  next[to]+=next[from].slice(-1);
  next[from]=next[from].slice(0,-1);
  return next;
}
export function paths(start,depth){
  let layer=[start];
  const seen=new Set([start.join('/')]);
  for(let d=0;d<depth;d++){
    const next=[];
    for(const state of layer)for(const a of range(3))for(const b of range(3)){
      const candidate=move(state,a,b);
      if(!candidate||seen.has(candidate.join('/')))continue;
      seen.add(candidate.join('/'));next.push(candidate);
    }
    layer=next;
  }
  return layer;
}
// Count shortest routes and moves that do not put a piece in its final
// slot on a correct base. Keep the largest matched stratum at each depth.
function towerForms(){
  const starts=[['ABC','',''],['AB','C',''],['AB','','C'],['A','BC',''],['A','B','C'],['','AB','C']];
  const groups=[{},{},{},{}];
  for(const start of starts){
    let layer=[{state:start,steps:[]}];
    const seen=new Set([start.join('/')]);
    for(let d=1;d<=5;d++){
      const next=[],goals=new Map();
      for(const {state,steps} of layer)for(let a=0;a<3;a++)for(let b=0;b<3;b++){
        const goal=move(state,a,b);
        if(!goal||seen.has(goal.join('/')))continue;
        const route=[...steps,[b,goal[b]]];
        next.push({state:goal,steps:route});
        const slot=goal.join('/');
        if(!goals.has(slot))goals.set(slot,{goal,detours:[]});
        goals.get(slot).detours.push(route.filter(([i,s])=>!goal[i].startsWith(s)).length);
      }
      for(const [slot,{goal,detours}] of goals){
        seen.add(slot);
        if(d<2)continue;
        const structure=detours.sort().join('/');
        (groups[d-2][structure]??=[]).push({start,goal,structure});
      }
      layer=next;
    }
  }
  return groups.map(g=>Object.values(g).sort((a,b)=>b.length-a.length)[0]);
}
const towerBanks=towerForms();
export function puzzles(rand){
  return towerBanks.map((bank,i)=>{
    const {start,goal,structure}=bank[rand(bank.length)];
    const symbols=shuffle('ABC',rand);
    const rename=s=>s.replace(/[ABC]/g,c=>symbols['ABC'.indexOf(c)]);
    return {minimum:i+2,start:start.map(rename),goal:goal.map(rename),structure};
  });
}
export function distance(a,b){
  if(!a.length)return 0;
  const [p,...rest]=a;
  return Math.min(...b.map((q,i)=>Math.hypot(p%5-q%5,Math.floor(p/5)-Math.floor(q/5))
    +distance(rest,b.filter((_,j)=>j!==i))));
}
export const errorDegrees=(a,b)=>Math.abs(((a-b)%180+270)%180-90);

export function mixedDots(rand){
  for(;;){
    const deck=shuffle(range(20),rand).map(n=>({side:n%2,opposite:n%4>=2}));
    const changes=f=>deck.filter((x,i)=>i&&f(x)!==f(deck[i-1])).length;
    if(changes(x=>x.opposite)===10&&changes(x=>x.side^x.opposite)===10)return deck;
  }
}
export const dotVisibleMs=750,dotTrialMs=1250;
export function dotResponse({side,opposite},choice,ms){
  if(ms<200)return 'early';
  if(ms>=dotTrialMs)return 'missed';
  return choice===(opposite?1-side:side)?'correct':'wrong';
}

export function alignments(rand){
  const shift=rand(4),lengths=[1.73,3.46,5.19,6.06];
  return shuffle(range(12),rand).map(i=>{
    const angle=rand(90)*2;
    const offset=[0,2+rand(2)*2,6+rand(2)*2,10,14,24,34,44,54,64,74,84+rand(4)*2][i];
    const x=160+rand(29)-14,y=105+rand(25)-12,theta=(rand(41)-20)*Math.PI/180;
    const r=62*6.93/6.06,dx=r*Math.cos(theta),dy=r*Math.sin(theta);
    return {angle,start:(angle+180+(rand(2)?1:-1)*offset)%180,scale:lengths[(i+shift)%4]/6.06,
      left:[x-dx,y-dy],right:[x+dx,y+dy]};
  });
}
export function sequences(rand){
  const deck=[];
  for(let i=0;i<16;i++){
    const path=shuffle(range(9),rand).slice(0,2+Math.floor(i/2));
    if(String(path)===String(deck.at(-1)))path.reverse();
    deck.push(path);
  }
  return deck;
}
export function endOfSpan(completed,longest){
  return completed>0 && completed%2===0 && longest<1+completed/2;
}
