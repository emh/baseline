import {range,shuffle} from './model.mjs';

// Separate from library.mjs, whose keys also define the daily calendar and Worker allowlist.
export const drills={
  echo:{
    title:'Echo Path',domain:'Spatial sequence memory',count:8,time:'2 min',
    levels:['3–4 taps','5–6 taps','7–8 taps'],
    intro:'Watch the squares flash. When you see “Your turn”, tap them in the same order.',
    rules:'You have ten seconds to replay each sequence. Each length appears four times.',
    score:'One point per exact sequence, up to eight.',
    method:'The eCorsi tablet study used 500 ms flashes one second apart. We keep that rhythm and use eight fixed forward sequences instead of a span stopping rule.',
    sources:[['Brunetti et al. · 2014','https://doi.org/10.3389/fpsyg.2014.00939']]
  },
  link:{
    title:'Missing Link',domain:'Verbal association',count:5,time:'2½ min',
    levels:['30 sec','20 sec','10 sec'],
    intro:'Find one word that pairs with all three clues. It can come before or after each clue. DOOR, COW and BLUE all go with BELL.',
    rules:'Type the missing word. Retry until time runs out or skip to reveal the answer.',
    score:'One point per solved triple. These original puzzles have a limited answer list.',
    method:'The study measured solve rates and solution times for 144 compound remote associate problems. We use our own English clues, five puzzles and adjustable deadlines. The levels have not been calibrated.',
    sources:[['Bowden & Jung-Beeman · 2003','https://pubmed.ncbi.nlm.nih.gov/14748508/']]
  },
  quantity:{
    title:'More or Less',domain:'Quantity estimation',count:40,time:'2 min',
    levels:['2 to 1','3 to 2','6 to 5'],
    intro:'Two groups of dots flash for a fifth of a second. Tap the side with more dots or use the arrow keys.',
    rules:'Choose within two seconds after each flash. Closer ratios make the difference harder to see.',
    score:'One point per correct choice, up to 40. Missed choices earn zero.',
    method:'Zhou and colleagues used three sessions of 40 trials with children. We use one session and one ratio per level. Half the trials match total area and half match average dot area.',
    sources:[['Zhou et al. · 2015','https://doi.org/10.3389/fpsyg.2015.01364']]
  },
  towers:{
    title:'Towers',domain:'Planning',count:4,time:'3 min',
    levels:['3 moves','4 moves','5 moves'],
    intro:'Match the goal in as few moves as possible. Tap a tower to pick its top piece, then tap a tower with space to move it.',
    rules:'The towers hold three, two and one pieces. Tap your selection again to cancel. You have 45 seconds per puzzle.',
    score:'One point for each puzzle solved in the minimum moves. You can still finish after an extra move.',
    method:'Our Tower of London adaptation uses distinct shapes, a time limit and four computer-generated puzzles. We verify shortest paths. Equal move counts can still differ in difficulty.',
    sources:[['Shallice · 1982','https://pubmed.ncbi.nlm.nih.gov/6125971/'],['Problem structure · 2007','https://pubmed.ncbi.nlm.nih.gov/17928014/']]
  },
  sides:{
    title:'Same / Opposite',domain:'Response inhibition',count:20,time:'1 min',
    levels:['Same','Opposite','Mixed'],
    intro:'Solid dot? Choose its side. Striped dot? Choose the opposite side. Tap left or right, or use the arrow keys.',
    rules:'Start with one rule or mix both. Each dot gives you two seconds to choose.',
    score:'Correct choices out of 20, plus median response time for correct answers.',
    method:'Davidson and colleagues used three consecutive 20-trial blocks. Practice lets you choose one block at a time and fixes the rule for each pattern.',
    sources:[['Davidson et al. · 2006','https://pubmed.ncbi.nlm.nih.gov/16580701/']]
  },
  grid:{
    title:'Dot Memory',domain:'Spatial working memory',count:2,time:'1 min',
    levels:['2 dots','3 dots','4 dots'],initial:1,
    intro:'Remember the dots for three seconds. Then tap as many Fs as you can among the Es for eight seconds. Finally, put the dots back.',
    rules:'Tap a placed dot to remove it. Confirm within 15 seconds. Find at least one F and complete both grids for a score.',
    score:'Average distance from the original dots in grid cells. Lower is better. Exact recall scores zero.',
    method:'The ambulatory study used three dots, a letter distraction and two recall trials. We add a recall deadline, a participation check and optional two- and four-dot variants. We match positions one to one to minimize total distance.',
    sources:[['Sliwinski et al. · 2018','https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/']]
  },
  parallel:{
    title:'Parallel',domain:'Visual precision',count:12,time:'3 min',
    levels:['Long','Medium','Short'],
    intro:'Rotate the right line until it is parallel to the left one. Tap or hold the arrows to turn by two degrees at a time.',
    rules:'Press Confirm or Enter within 15 seconds. Shorter lines give fewer visual clues.',
    score:'Mean angular error across all 12 pairs. Lower is better. Confirm every pair for a score.',
    method:'Beard and colleagues used 12 self-paced trials with 2° steps and varying line lengths. We use three relative lengths, timed trials and mean absolute angular error.',
    sources:[['Beard et al. · 2019','https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2']]
  }
};
export const trackingLevels=['3 dots','4 dots','5 dots'];

// One answer (or slash-separated alternatives) followed by three clues.
export const triples=`
BOARD key skate notice
APPLE pine crab sauce
BALL basket foot snow
ROOM bed bath class
LIGHT moon traffic candle
HOUSE tree green boat
STAR rock movie fish
CAKE cup cheese pan
BOOK cook note store
TIME bed lunch zone
WATER fall melon proof
SUN flower burn glasses
FIRE fly place truck
RAIN coat drop forest
SNOW man flake storm
HAND shake bag writing
HEAD phones light ache
BIRD song cage bath
TOOTH brush paste fairy
SAND box paper castle
SEA shell horse weed
DOOR knob mat way
WIND mill shield chime
AIR port mail plane
BUTTER fly milk cup
GOLD fish mine rush
DAY break dream light
BACK pack yard bone
CLOCK alarm wall wise
PAPER news wall clip
HORSE shoe race power
BREAD ginger crumb garlic
SCHOOL high bus yard
FOOT print bare step
WATCH wrist stop pocket
TABLE cloth tennis pool
MOUSE trap pad field
BAG tea sleeping bean
BAND rubber wrist rock
STONE lime mile stepping
`.trim().split('\n').map(line=>{
  const [answers,...clues]=line.split(' ');
  return {answers:answers.split('/'),clues};
});

export function comparisons(level,rand){
  const [a,b]=[[1,2],[2,3],[5,6]][level];
  return shuffle(range(40),rand).map(i=>{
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
export function puzzles(level,rand){
  const starts=[['ABC','',''],['AB','C',''],['AB','','C'],['A','BC',''],['A','B','C'],['','AB','C']];
  const bank=starts.flatMap(start=>paths(start,level+3).map(goal=>({start,goal})));
  return shuffle(bank,rand).slice(0,4).map(({start,goal})=>{
    const symbols=shuffle('ABC',rand);
    const rename=s=>s.replace(/[ABC]/g,c=>symbols['ABC'.indexOf(c)]);
    return {start:start.map(rename),goal:goal.map(rename)};
  });
}
export function distance(a,b){
  if(!a.length)return 0;
  const [p,...rest]=a;
  return Math.min(...b.map((q,i)=>Math.hypot(p%5-q%5,Math.floor(p/5)-Math.floor(q/5))
    +distance(rest,b.filter((_,j)=>j!==i))));
}
export const errorDegrees=(a,b)=>Math.abs(((a-b)%180+270)%180-90);
