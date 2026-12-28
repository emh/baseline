import {drills,operators,typedMath} from './drills.mjs';
// Public instructions, scoring rules and sources live alongside the task metadata.
export const library = {
  rotation: {
    title:'Mental Rotation', short:'Rotation', domain:'Spatial reasoning', seconds:125, count:24, unit:'pairs',
    goal:'Can you tell a rotated 3D shape from its mirror image?',
    intro:'Imagine holding the left object. You can spin it like a clock hand or turn it in depth like a revolving door. Choose Same if it can match the right object. Choose Mirror if it takes a reflection.',
    rules:'Some pairs have no turn. You get five seconds per pair. Choose once to move on. Use the left and right arrow keys or tap the buttons.',
    score:'One point per correct pair. Unanswered pairs count as misses. The overall median uses correct answers. The angle breakdown uses correct Same pairs only.',
    method:'We follow Shepard and Metzler’s ten-cube objects with three right-angle bends and both kinds of rotation. Our 24 pairs use original structures and six angles from 0° to 180°. The study used 1,600 pairs and examined response time by angle. We add a five-second deadline and score accuracy.',
    sources:[['Shepard & Metzler · 1971','https://pubmed.ncbi.nlm.nih.gov/5540314/'],['Full paper · 1971','https://facultypsy.hope.edu/psychlabs/exp/rotate/readings/ShepardMetzler_1971.pdf']]
  },
  words: {
    title:'Anagrams', short:'Anagrams', domain:'Verbal problem solving', seconds:120, count:20, unit:'words',
    goal:'How many six-letter words can you unscramble in two minutes?',
    intro:'Tap the letters in order or type the word. A correct word advances automatically. Tap a chosen letter to put it back.',
    rules:'Skip a word and come back to it using the arrows. Any rearrangement in our English word list counts, including plurals and verb forms. We accept the ENABLE alternatives for our targets. Answers are checked on your device and verified at the end.',
    score:'One point per word solved. Words you skip or leave unfinished earn zero.',
    method:'Hunter studied how people solve anagrams. Critcher and Rosenzweig used 20 six-letter anagrams in two minutes. We use one round of their two-round experiment. Our own words appear one at a time. Each pack has three letter sets with multiple accepted answers. We balance letter displacement, but difficulty can vary across days.',
    sources:[['Background · Hunter · 1959','https://doi.org/10.1111/j.2044-8295.1959.tb00697.x'],['Task · Critcher & Rosenzweig · 2014','https://doi.org/10.1037/a0034129']]
  },
  math: {
    title:'Two-digit Subtraction', short:'Choice −', domain:'Numerical fluency', seconds:120, count:96, unit:'problems',
    goal:'How quickly can you subtract two numbers without a calculator?',
    intro:'Choose the correct answer to each subtraction. Work through as many problems as you can in two minutes.',
    rules:'Tap the answer or use the left and right arrow keys. Each choice is final. Start with four unscored examples.',
    score:'Correct answers minus wrong answers. Guessing at random averages zero points.',
    method:'Zhou and colleagues used a timed two-choice subtraction test in children. We use 96 new two-digit problems, 72 with borrowing. Wrong choices differ by 1 or 10. This is the complex subtraction condition only. We omit simple subtraction and multiplication from that battery. Mental Arithmetic combines all four operations in a separate typed game.',
    sources:[['Zhou et al. · 2015','https://doi.org/10.3389/fpsyg.2015.01364'],['Related arithmetic research · 2025','https://pubmed.ncbi.nlm.nih.gov/40208705/']]
  },
  tracking: {
    title:'Object Tracking', short:'Tracking', domain:'Visual attention', seconds:96, count:6, unit:'rounds',
    goal:'Can you keep track of up to five dots as they move through a crowd?',
    intro:'Remember the orange dots. You start with three targets. Each round has three, four or five targets, with each count appearing twice.',
    rules:'The dots turn black and move for five seconds. When they stop, you have nine seconds to select the ones you followed. Tap a dot again to change your selection. The second half moves faster.',
    score:'One point for each target found, up to 24. Partial selections count. Unselected targets earn zero.',
    method:'Pylyshyn and Storm introduced multiple object tracking. Singh and colleagues used separate blocks of three, four and five targets in the full test and five targets in the short test. We intermix the three counts in six rounds with our own paths and selection time. Each load has one slower and one faster trial. We select paths with similar target and distractor encounters at each speed and load. Each round starts with a two-second cue among 12 dots. Screen size can affect performance.',
    sources:[['Background · Pylyshyn & Storm · 1988','https://pubmed.ncbi.nlm.nih.gov/3153671/'],['Singh et al. · 2023','https://www.jmir.org/2023/1/e45028/']]
  },
  memory: {
    title:'Two-Back', short:'Two-back', domain:'Working memory', seconds:109, count:62, unit:'patterns',
    goal:'Can you spot each pattern that matches the one two steps back?',
    intro:'Watch the patterns. Tap Match only if the current pattern is the same as the one two places earlier. For A, B, A, tap on the second A.',
    rules:'Watch the first two without tapping. Then use the button or space bar for matches and do nothing for other patterns.',
    score:'Your score averages the percentage of matches caught and the percentage of nonmatches correctly ignored. The first two patterns are unscored.',
    method:'Kirchner studied memory for changing information. The Cognition battery used fractals. We follow Beard and colleagues on timing and scoring. There are 62 presentations lasting 1.75 seconds each and 15 matches. Our branching designs never repeat on adjacent trials. We distribute five matches per third and report mean hit time for context.',
    sources:[['Background · Kirchner · 1958','https://pubmed.ncbi.nlm.nih.gov/13539317/'],['Basner et al. · 2015','https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/'],['Beard et al. · 2019 · pp. 2, 4','https://ntrs.nasa.gov/api/citations/20190025239/downloads/20190025239.pdf#page=2']]
  },
  symbols: {
    title:'Symbol Match', short:'Symbols', domain:'Processing speed', seconds:90, count:0, unit:'matches',
    goal:'How quickly can you match symbols to numbers while staying accurate?',
    intro:'Find the large symbol in the key below it. Select the number over its column. Two different symbols share each number.',
    rules:'Tap 1, 2 or 3 or use the number keys. Three unscored examples come first. The warm-up key stays the same during play.',
    score:'Your score is the median time for correct matches in milliseconds. Lower is faster.',
    method:'We use the 90-second format and scoring from Singh and colleagues, with original symbols. Timing starts in the browser frame that draws each symbol. Perzl and colleagues studied a related smartphone task.',
    sources:[['Singh et al. · 2023','https://www.jmir.org/2023/1/e45028/'],['Related · Perzl et al. · 2024','https://journals.sagepub.com/doi/10.1177/10731911231213845']]
  },
  pictures: {
    title:'Picture Recall', short:'Pictures', domain:'Recognition memory', seconds:150, count:50, unit:'pictures',
    goal:'Which scenes have you already seen in this round?',
    intro:'Tap Repeat every time a scene returns, even on its third appearance. Look at the object, the landscape and where the sun is. You can ignore colour.',
    rules:'Use the button or space bar to mark repeats. A tap advances the picture after at least half a second. Otherwise it stays for three seconds. Taps before 300 ms or after 2,900 ms count as no response.',
    score:'One point per repeat caught and per new picture correctly ignored. We also report the mean time for correctly identified repeats.',
    method:'Continuous recognition research asks whether an item has appeared before. We use five original illustrations per category across five categories. Ashford and colleagues used photographs. Five appear once, 15 appear twice and five appear three times. The first three are new. We limit the imbalance between new and returning scenes throughout play. At most four new scenes or four repeats appear in a row. We leave at least two other scenes between appearances. Colour never determines a match.',
    sources:[['Background · Shepard & Teghtsoonian · 1961','https://pubmed.ncbi.nlm.nih.gov/13911664/'],['Ashford et al. · 2019','https://doi.org/10.3233/JAD-190167']]
  }
};

const labels={redraw:'Redraw',echo:'Echo',backwards:'Reverse',quantity:'Quantity',grid:'Dots',sides:'Rules',parallel:'Lines',link:'Link',towers:'Towers',arithmetic:'Math',add:'Add',subtract:'Subtract',multiply:'Multiply',divide:'Divide'};
for(const [id,x] of Object.entries(drills)){
  const seconds=({redraw:180,echo:270,backwards:270,quantity:132,towers:185,grid:56,sides:25,parallel:300,link:158})[id]??120;
  library[id]={...x,short:labels[id],goal:x.intro,seconds,unit:typedMath(id)?'problems':id==='echo'||id==='backwards'?'sequences max':'rounds'};
}
// Preserve retired titles for past scores and already-started editions only.
export const retired=id=>id==='math'||Object.hasOwn(operators,id);
export const ids=Object.keys(library).filter(id=>!retired(id));
export const duration = id => ({rotation:124600,tracking:96000, memory:108500}[id] ?? library[id].seconds*1000);
export const timeLabel = id => {
  if(drills[id])return id==='parallel'?'Up to 5 min':drills[id].time;
  const s=library[id].seconds;
  return Math.floor(s/60)+' min'+(s%60 ? ' '+s%60+' sec' : '');
};
export const parts = id => library[id].count ? library[id].count+' '+library[id].unit : 'Speed round';
export const clock = ms => {
  const s=Math.ceil(Math.max(0,ms)/1000);
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
export function resultText(r) {
  if(!r.valid)return 'Incomplete';
  if(drills[r.exercise]){
    if(['echo','backwards'].includes(r.exercise))return r.score+' taps';
    if(r.exercise==='redraw')return r.score+' / 36';
    if(r.exercise==='grid')return r.score+' cells';
    if(r.exercise==='parallel')return r.score+'°';
    return r.score+' / '+drills[r.exercise].count;
  }
  if(r.exercise==='symbols'&&r.version>=2)return r.score==null?'No correct matches':r.score+' ms';
  const max={rotation:24,words:20,tracking:r.possible??(r.version===1?30:r.version>=4?24:18),pictures:50}[r.exercise];
  return max ? r.score+' / '+max : r.exercise==='memory' ? r.score+'%' : r.score+' pts';
}
