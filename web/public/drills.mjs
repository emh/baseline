import {range,shuffle} from './model.mjs';

// Separate from library.mjs, whose keys also define the daily calendar and Worker allowlist.
export const drills={
  echo:{
    title:'Echo Path',domain:'Spatial sequence memory',count:16,time:'Up to 5 min',practiceVersion:2,
    format:'Adaptive',
    intro:'Watch the squares flash. When you see “Your turn”, tap them in the same order.',
    rules:'Start with two taps. You get two sequences at each length and ten seconds to replay each. Match at least one to advance. Two misses at the same length end the game.',
    score:'Your score is the longest sequence you replay exactly, up to nine taps.',
    method:'The eCorsi tablet study used 500 ms flashes one second apart. We use the forward progression with two trials per length. We use our own paths, layout, recall cue and deadline, and omit reverse recall and the extended trials.',
    sources:[['Brunetti et al. · 2014','https://doi.org/10.3389/fpsyg.2014.00939']]
  },
  link:{
    title:'Missing Link',domain:'Verbal association',count:5,time:'2½ min',
    format:'30 sec per triple',
    intro:'Find one word that pairs with all three clues. It can come before or after each clue. DOOR, COW and BLUE all go with BELL.',
    rules:'Type the missing word. You have 30 seconds per triple. Retry until time runs out or skip to reveal the answer.',
    score:'One point per solved triple. These original puzzles have a limited answer list.',
    method:'The study measured solve rates and solution times for 144 compound remote associate problems. We use the 30-second condition with retries and five of our own English puzzles. Published solve rates do not apply to these clues.',
    sources:[['Bowden & Jung-Beeman · 2003','https://pubmed.ncbi.nlm.nih.gov/14748508/']]
  },
  quantity:{
    title:'More or Less',domain:'Quantity estimation',count:40,time:'2 min',
    format:'Mixed ratios',practiceVersion:2,
    intro:'Two groups of dots flash for a fifth of a second. Tap the side with more dots or use the arrow keys.',
    rules:'Choose within two seconds after each flash. Closer ratios make the difference harder to see.',
    score:'One point per correct choice, up to 40. Missed choices earn zero.',
    method:'Zhou and colleagues used three sessions of 40 trials with children. We use one session with a shuffled mix of ratios in the published range and a two-second response limit. Half the trials match total area and half match average dot area.',
    sources:[['Zhou et al. · 2015','https://doi.org/10.3389/fpsyg.2015.01364']]
  },
  towers:{
    title:'Towers',domain:'Planning',count:4,time:'3 min',
    format:'2–5 moves',practiceVersion:2,
    intro:'Match the goal in as few moves as possible. Tap a tower to pick its top piece, then tap a tower with space to move it.',
    rules:'The towers hold three, two and one pieces. Tap your selection again to cancel. Solve four puzzles in order from two to five moves. You have 45 seconds per puzzle.',
    score:'One point for each puzzle solved in the minimum moves. You can still finish after an extra move.',
    method:'Our Tower of London adaptation uses distinct shapes, a shorter time limit and four generated puzzles in place of the original twelve. We verify shortest paths. Equal move counts can still differ in difficulty.',
    sources:[['Shallice · 1982','https://pubmed.ncbi.nlm.nih.gov/6125971/'],['Problem structure · 2007','https://pubmed.ncbi.nlm.nih.gov/17928014/']]
  },
  sides:{
    title:'Same / Opposite',domain:'Response inhibition',count:20,time:'30 sec',practiceVersion:2,
    format:'Mixed',
    intro:'Solid dot? Choose its side. Striped dot? Choose the opposite side. Tap left or right, or use the arrow keys.',
    rules:'Both patterns appear in random order. A dot flashes for 0.75 seconds. You can still answer in the half-second gap before the next dot.',
    score:'Only your first response counts. Earn one point per correct choice out of 20. Responses under 200 ms are too early and earn no points.',
    method:'Davidson and colleagues compared same-side, opposite-side and mixed blocks. We isolate the mixed block, fix the pattern rules and use the adult timing. We report total hits and median correct time. The study excluded early responses from its accuracy denominator.',
    sources:[['Davidson et al. · 2006','https://pubmed.ncbi.nlm.nih.gov/16580701/']]
  },
  grid:{
    title:'Dot Memory',domain:'Spatial working memory',count:2,time:'1 min',
    format:'3 dots',recordSlot:1,
    intro:'Remember three dots for three seconds. Then tap as many Fs as you can among the Es for eight seconds. Finally, put the dots back.',
    rules:'Tap a placed dot to remove it. Confirm within 15 seconds. Find at least one F and complete both grids for a score.',
    score:'Average distance from the original dots in grid cells. Lower is better. Exact recall scores zero.',
    method:'The ambulatory study used three dots, a letter distraction and two recall trials. We add a recall deadline and a participation check. We match positions one to one to minimize total distance.',
    sources:[['Sliwinski et al. · 2018','https://pmc.ncbi.nlm.nih.gov/articles/PMC5690878/']]
  },
  parallel:{
    title:'Parallel',domain:'Visual precision',count:12,time:'3 min',
    format:'Mixed lengths',practiceVersion:2,
    intro:'Rotate the right line until it is parallel to the left one. Tap or hold the arrows to turn by two degrees at a time.',
    rules:'Press Confirm or Enter within 15 seconds. Shorter lines give fewer visual clues.',
    score:'Mean angular error across all 12 pairs. Lower is better. Confirm every pair for a score.',
    method:'Beard and colleagues used 12 self-paced trials with 2° steps and varying line lengths. We mix the four lengths in the same proportions relative to the reference. We fix the centers, limit each trial to 15 seconds and score mean absolute angular error.',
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
export function puzzles(rand){
  const starts=[['ABC','',''],['AB','C',''],['AB','','C'],['A','BC',''],['A','B','C'],['','AB','C']];
  return [2,3,4,5].map(minimum=>{
    const bank=starts.flatMap(start=>paths(start,minimum).map(goal=>({start,goal})));
    const {start,goal}=bank[rand(bank.length)];
    const symbols=shuffle('ABC',rand);
    const rename=s=>s.replace(/[ABC]/g,c=>symbols['ABC'.indexOf(c)]);
    return {minimum,start:start.map(rename),goal:goal.map(rename)};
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
  return shuffle(range(20),rand).map(n=>({side:n%2,opposite:n%4>=2}));
}
export const dotVisibleMs=750,dotTrialMs=1250;
export function dotResponse({side,opposite},choice,ms){
  if(ms<200)return 'early';
  if(ms>=dotTrialMs)return 'missed';
  return choice===(opposite?1-side:side)?'correct':'wrong';
}

export function alignments(rand){
  const lengths=[1.73,3.46,5.19,6.06];
  return shuffle(range(12),rand).map(i=>{
    const angle=rand(90)*2;
    return {angle,start:(angle+20+rand(71)*2)%180,scale:lengths[i%4]/6.06};
  });
}
export function sequences(rand){
  return range(16).map(i=>shuffle(range(9),rand).slice(0,2+Math.floor(i/2)));
}
export function endOfSpan(completed,longest){
  return completed>0 && completed%2===0 && longest<1+completed/2;
}
