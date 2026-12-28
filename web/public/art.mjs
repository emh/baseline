import {range} from './model.mjs';

const orange='#ff582d',cream='#ffb485',ink='#1c1c19',paper='#fffdf7',blue='#7ca5fb',lime='#c4d973';
const svg=(body,box='0 0 64 64')=>`<svg viewBox="${box}" aria-hidden="true" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const circle=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const block=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const path=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`;
const word=(x,y,size,v)=>`<text x="${x}" y="${y}" fill="${ink}" stroke="none" font-family="Helvetica Neue, Arial, sans-serif" font-size="${size}" font-weight="700" text-anchor="middle">${v}</text>`;

const stamp={
  redraw:block(4,4,56,56,paper,9)+path('M14 14H32V32L50 14V32H32L14 50')+
    range(9).map(i=>circle(14+i%3*18,14+Math.floor(i/3)*18,3,[0,1,2,4,5,6].includes(i)?orange:paper)).join(''),
  echo:path('M13 18 45 12 21 48 51 43')+block(5,10,16,16,cream,4)+block(37,4,16,16,orange,4)+block(13,40,16,16,orange,4)+block(43,35,16,16,paper,4),
  link:path('M24 39 17 46A10 10 0 0 1 4 32L23 13A10 10 0 0 1 37 27Z','#b8a5ff')+path('M40 25 47 18A10 10 0 0 1 60 32L41 51A10 10 0 0 1 27 37Z',cream)+path('M22 42 42 22'),
  quantity:circle(14,22,8,lime)+circle(17,44,8,lime)+path('M32 7V57')+circle(45,14,6,paper)+circle(53,32,6,paper)+circle(44,50,6,paper),
  towers:path('M4 57H60M13 7V57M32 23V57M51 39V57')+block(4,40,18,14,orange,4)+block(4,24,18,14,lime,4)+block(23,40,18,14,blue,4),
  sides:circle(16,30,13,ink)+circle(48,30,13,paper)+path('M42 19V41M48 17V43M54 19V41'),
  grid:block(5,5,54,54,paper,5)+path('M23 5V59M41 5V59M5 23H59M5 41H59')+circle(14,14,6,blue)+circle(50,32,6,blue)+circle(32,50,6,blue),
  parallel:path('M4 43 25 6 34 11 13 48Z',blue)+path('M30 53 51 16 60 21 39 58Z',orange),
  rotation:path('M32 4 57 18 57 46 32 60 7 46 7 18Z',orange)+path('M32 4 57 18 32 32 7 18Z',cream)+path('M32 32 57 18V46L32 60Z',ink)+path('M19.5 11 44.5 25 M44.5 11 19.5 25V53 M7 32 32 46'),
  tracking:path('M5 33Q31 2 56 30Q38 60 5 33Z',paper)+circle(31,31,12,lime)+circle(31,31,4,ink)+path('M43 12 46 6M51 17 57 12'),
  words:`<g transform="rotate(-13 32 32)">${block(11,10,44,46,ink,5)+block(11,6,44,45,'#b8a5ff',5)+word(33,41,36,'A')}</g>`,
  memory:`<g transform="rotate(-15 27 31)">${block(10,9,33,43,paper,5)}</g><g transform="rotate(11 36 32)">${block(20,11,33,43,blue,5)+path('M37 20 46 33 37 45 28 33Z',paper)}</g>`,
  pictures:block(5,9,54,46,'#fb9fb6',4)+circle(19,23,6,paper)+path('M5 47 21 33 29 39 42 24 59 42V50Q59 55 54 55H10Q5 55 5 50Z',paper),
  symbols:circle(18,18,12,'#8adac4')+path('M48 5 60 29H36Z',paper)+block(7,37,22,22,paper,1)+path('M48 34 61 47 48 60 35 47Z','#8adac4')
};
stamp.backwards=stamp.echo;
stamp.arithmetic=block(6,6,52,52,'#ffcc59',8)+path('M13 20H26M19.5 13.5V26.5 M38 20H51 M14 38L25 49M14 49L25 38 M38 44H51')+circle(44.5,38,1,ink)+circle(44.5,50,1,ink);
stamp.math=block(6,6,52,52,blue,8)+word(32,46,44,'−');
for(const [key,sign] of Object.entries({add:'+',subtract:'−',multiply:'×',divide:'÷'}))
  stamp[key]=block(6,6,52,52,'#ffcc59',8)+word(32,46,44,sign);
export const icon=id=>svg(stamp[id]);
export const arrow=svg(path('M4 12H20M13 5L20 12 13 19'),'0 0 24 24');
export const timer=svg(circle(12,12,9,'none')+path('M12 7V12L15 14'),'0 0 24 24');
export const stack=svg(path('M2 8 12 3 22 8 12 13Z M2 12 12 17 22 12 M2 16 12 21 22 16'),'0 0 24 24');

function sculpture(){
  const coords=[[0,0,0],[1,0,0],[2,0,0],[2,0,1],[2,0,2],[3,0,2],[3,-1,2],[3,-1,3],[2,-1,3],[0,0,1],[0,1,1],[0,2,1],[0,2,2]];
  return coords.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]).map(([x,y,z])=>`<g transform="translate(${208+(x-y)*46} ${224+(x+y)*26-z*52})">
    ${path('M0 -52 46 -26 0 0 -46 -26Z',cream)}
    ${path('M-46 -26 0 0 0 52 -46 26Z',orange)}
    ${path('M0 0 46 -26 46 26 0 52Z','url(#hatch)')}</g>`).join('');
}
export function illustration(id){
  const main=id==='rotation'?sculpture():`<g transform="translate(137 52) rotate(-9 128 128) scale(4)" stroke-width="1.1">${stamp[id]}</g>`;
  return svg(`<defs>
    <pattern id="hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(31)">
      <rect width="5" height="5" fill="${orange}" stroke="none"/><path d="M1 0V5" stroke-width="2.9"/>
    </pattern></defs>
    <g stroke-width="1.5">${path('M45 72h14m-7-7v14 M465 320h14m-7-7v14 M395 27h14m-7-7v14 M100 338h14m-7-7v14')}</g>
    <g transform="rotate(-15 263 185)">
      <ellipse cx="263" cy="185" rx="238" ry="90" stroke-dasharray="5 8" stroke-width="1.7"/>
    </g>
    ${main}
    <g transform="rotate(-15 263 185)">${path('M25 185 A238 90 0 0 0 435 247 M501 185 A238 90 0 0 0 416 116')}
      ${path('M433 247 416 244 422 258Z M416 116 433 113 429 127Z',ink)}
    </g>
    ${id==='rotation'?'<text x="455" y="231" font-family="monospace" font-size="17" fill="#191919" stroke="none">90°</text>':''}`,'0 0 526 368');
}

export function shape({shape,base,angle,flip},right){
  const [x,y]=[0,1].map(axis=>-14*(1+Math.max(...shape.map(p=>p[axis]))));
  return svg(`<g transform="rotate(${base+(right?angle:0)}) scale(${right&&flip?-1:1} 1) translate(${x} ${y})">${
    shape.map(([a,b])=>block(28*a,28*b,28,28,ink,2)).join('')}</g>`,'-100 -100 200 200');
}
const glyphs=['M8 16H56L32 56Z M32 8V33','M9 8V52H55V8 M9 30H55','M8 50 32 9 56 50 M19 32H45','M12 8V56 M52 8V56 M12 8 52 56','M8 8H56V56H8Z M8 56 56 8','M8 32H56 M32 8V56 M8 8 56 56'];
export const glyph=i=>svg(`<path d="${glyphs[i]}" stroke-width="5"/>`);
// Self-similar branches with silhouette differences independent of hue.
export function pattern(i){
  const n=3+i%7,angle=i>=7?54:28;
  function branch(depth){
    if(!depth)return i>=7?path('M0 2L-3 -2L0 -6L3 -2Z',ink):circle(0,-2,3,orange);
    const twig=branch(depth-1);
    return '<path d="M0 0V-12"/>'+[-angle,angle].map(a=>
      `<g transform="translate(0 -12) rotate(${a}) scale(.63)">${twig}</g>`).join('');
  }
  const arm=branch(3);
  return svg(range(n).map(j=>`<g transform="translate(32 32) rotate(${360*j/n})">${arm}</g>`).join('')+
    (i>=7?block(28,28,8,8,ink):circle(32,32,5,orange)));
}
export function scene(i){
  const k=Math.floor(i/25);
  const sky=['#ffb592','#87b7fd','#c3b3fa','#ffc9d7','#a6e1dc'][i%5];
  const bg=[path('M0 95 54 30 129 95 210 35 240 96V160H0Z','#628881'), path('M0 88Q72 26 155 84T240 78V160H0Z','#93b87f'),path('M0 78H240V160H0Z','#5f9ed0')][k%3];
  const motif=[
    circle(0,-30,24,orange)+path('M-13 -10 -7 2H7L13 -10M-7 2H7V13H-7Z',paper),
    block(-21,-16,42,31,paper)+path('M-29 -16 0 -40 29 -16Z',orange)+block(-6,-4,12,19,ink),
    path('M-3 17V-6H3V17Z',ink)+path('M0 -48 19 -20 12 -20 25 0H-25L-12 -20H-19Z',lime),
    path('M-29 2H29L19 15H-19Z',orange)+path('M0 2V-43L25 -3H-25L0 -32',paper),
    path('M-12 15 -6 -40H6L12 15Z',paper)+block(-10,-42,20,12,orange)+path('M-12 -42 0 -54 12 -42Z',ink)
  ][Math.floor(i/5)%5];
  return svg(block(0,0,240,160,sky)+circle([39,120,201][Math.floor(k/3)],31,17,'#ffe882')+bg+
    path('M0 123Q90 74 240 115V160H0Z',k%3===2?'#92d4ea':'#dfe791')+`<g transform="translate(${[66,120,174][(k+1)%3]} 99)">${motif}</g>`,'0 0 240 160');
}
