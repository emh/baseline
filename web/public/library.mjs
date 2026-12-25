// Public instructions, scoring rules and sources live alongside the task metadata.
export const library = {
  rotation: {
    title:'Mental Rotation', short:'Rotation', domain:'Spatial reasoning', seconds:120, count:24, unit:'pairs',
    goal:'Can you tell a rotated shape from its mirror image?',
    intro:'Imagine turning the shape on the left to match the one on the right. If it fits, choose Same. If you also need to flip it, choose Mirror.',
    rules:'You get five seconds per pair. Choose once to move on. Use the left and right arrow keys or tap the buttons.',
    score:'One point per correct pair. Unanswered pairs count as misses. Median time uses correct answers only.',
    method:'Shepard and Metzler studied 3D objects. Cooper studied flat shapes and their reflections. Here, 24 original flat pairs balance four angles and two possible answers.',
    sources:[['Shepard & Metzler · 1971','https://pubmed.ncbi.nlm.nih.gov/5540314/'],['Cooper · 1975','https://www.sciencedirect.com/science/article/pii/0010028575900031']]
  },
  words: {
    title:'Anagrams', short:'Anagrams', domain:'Verbal problem solving', seconds:120, count:20, unit:'words',
    goal:'How many six-letter words can you unscramble in two minutes?',
    intro:'Tap the letters in order or type the word. A correct word advances automatically. Tap a chosen letter to put it back.',
    rules:'Skip a word and come back to it using the arrows. Any rearrangement in our English word list counts, including plurals and verb forms. We check the full ENABLE dictionary plus our original targets.',
    score:'One point per word solved. Words you skip or leave unfinished earn zero.',
    method:'Hunter studied how people solve anagrams. Critcher and Rosenzweig used 20 six-letter anagrams in two minutes. We use our own word bank and letter layouts. Vocabulary and spelling matter.',
    sources:[['Hunter · 1959','https://doi.org/10.1111/j.2044-8295.1959.tb00697.x'],['Critcher & Rosenzweig · 2014','https://doi.org/10.1037/a0034129']]
  },
  math: {
    title:'Mental Arithmetic', short:'Arithmetic', domain:'Numerical fluency', seconds:120, count:96, unit:'problems',
    goal:'How quickly can you subtract two numbers without a calculator?',
    intro:'Choose the correct answer to each subtraction. Work through as many problems as you can in two minutes.',
    rules:'Tap the answer or use the left and right arrow keys. Each choice is final.',
    score:'Correct answers minus wrong answers. Guessing at random averages zero points. Accuracy uses attempted problems.',
    method:'Zhou and colleagues used a timed two-choice subtraction test in children. This adaptation regenerates the problems with a fixed balance of borrowing, distractor distances and answer positions.',
    sources:[['Zhou et al. · 2015','https://doi.org/10.3389/fpsyg.2015.01364'],['Related arithmetic research · 2025','https://pubmed.ncbi.nlm.nih.gov/40208705/']]
  },
  tracking: {
    title:'Object Tracking', short:'Tracking', domain:'Visual attention', seconds:96, count:6, unit:'rounds',
    goal:'Can you keep track of three dots as they move through a crowd?',
    intro:'Remember the three orange dots. They turn black and move for five seconds. When they stop, select the three you followed.',
    rules:'You have nine seconds to choose. Tap a dot again to change your selection. Each round moves faster.',
    score:'One point for each target found, up to 18. Partial selections count. Unselected targets earn zero.',
    method:'Pylyshyn and Storm introduced multiple object tracking. Singh and colleagues used five targets in the short test. We adapted the six three-target rounds from their longer test, with our own motion paths and selection time. Screen size can affect performance.',
    sources:[['Pylyshyn & Storm · 1988','https://pubmed.ncbi.nlm.nih.gov/3153671/'],['Singh et al. · 2023','https://www.jmir.org/2023/1/e45028/']]
  },
  memory: {
    title:'Two-Back', short:'Two-back', domain:'Working memory', seconds:109, count:62, unit:'patterns',
    goal:'Can you spot each pattern that matches the one two steps back?',
    intro:'Watch the patterns. Tap Match only if the current pattern is the same as the one two places earlier. For A, B, A, tap on the second A.',
    rules:'Watch the first two without tapping. Then use the button or space bar for matches and do nothing for other patterns.',
    score:'Your score averages the percentage of matches caught and the percentage of nonmatches correctly ignored. The first two patterns are unscored.',
    method:'Kirchner studied memory for changing information. The Cognition battery used fractals. This version shows 62 geometric patterns, with 15 matches and a 1.75-second response window.',
    sources:[['Kirchner · 1958','https://pubmed.ncbi.nlm.nih.gov/13539317/'],['Basner et al. · 2015','https://pmc.ncbi.nlm.nih.gov/articles/PMC4691281/']]
  },
  symbols: {
    title:'Symbol Match', short:'Symbols', domain:'Processing speed', seconds:90, count:0, unit:'matches',
    goal:'How many symbols can you match to their numbers in 90 seconds?',
    intro:'Find the large symbol in the key above it. Select the number over its column. Two different symbols share each number.',
    rules:'Tap 1, 2 or 3 or use the number keys. The key stays the same for the entire round.',
    score:'One point per correct answer, minus half a point per mistake. Accuracy uses attempted symbols.',
    method:'Singh and colleagues studied digit-symbol matching. Perzl and colleagues examined brief smartphone tests. This version uses original glyphs and a point system that accounts for guessing.',
    sources:[['Singh et al. · 2023','https://www.jmir.org/2023/1/e45028/'],['Perzl et al. · 2024','https://journals.sagepub.com/doi/10.1177/10731911231213845']]
  },
  pictures: {
    title:'Picture Recall', short:'Pictures', domain:'Recognition memory', seconds:150, count:50, unit:'pictures',
    goal:'Which scenes have you already seen in this round?',
    intro:'Tap Repeat every time a scene returns, even on its third appearance. Look at the object, the landscape and where the sun is. You can ignore colour.',
    rules:'Use the button or space bar to mark repeats. Each picture stays on screen for three seconds. Some scenes appear once, others twice or three times.',
    score:'One point per repeat caught and per new picture correctly ignored. You need at least one response to score.',
    method:'Continuous recognition research asks whether an item has appeared before. We use 25 original scenes. Five appear once, 15 appear twice and five appear three times. The first three are new. At most four new scenes or four repeats appear in a row. We keep a fixed three-second pace, while the study advanced when participants responded.',
    sources:[['Shepard & Teghtsoonian · 1961','https://pubmed.ncbi.nlm.nih.gov/13911664/'],['Ashford et al. · 2019','https://doi.org/10.3233/JAD-190167']]
  }
};

export const ids = Object.keys(library);
export const duration = id => ({tracking:96000, memory:108500}[id] ?? library[id].seconds*1000);
export const timeLabel = id => {
  const s=library[id].seconds;
  return Math.floor(s/60)+' min'+(s%60 ? ' '+s%60+' sec' : '');
};
export const parts = id => library[id].count ? library[id].count+' '+library[id].unit : 'Speed round';
export const clock = ms => {
  const s=Math.ceil(Math.max(0,ms)/1000);
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
export function resultText(r) {
  if(!r.valid) return 'No responses';
  const max={rotation:24,words:20,tracking:r.possible??(r.version===1?30:18),pictures:50}[r.exercise];
  return max ? r.score+' / '+max : r.exercise==='memory' ? r.score+'%' : r.score+' pts';
}
