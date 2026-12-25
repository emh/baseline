import {alternatives} from './alternatives.mjs';
export const words = `
absorb accent accept access accuse across acting active actual adjust advice advise
afraid agency agenda almost always ankles annual answer anyone appeal appear apples
arctic armour around arrows aspect attack august author autumn avenue awaken awards
backup badges bamboo banana barrel basins beacon beauty beaver become beetle before
behalf behind belong better beyond bigger bitter bonnet bottle bottom bought bounce
branch breeze bricks bright broken bubble bucket budget bullet butter button cabins
cactus canals career casino caught chance change cheese cherry chilli chilly choose
chrome church circus cities clever client clocks closed clouds cloudy coffee coffin
colour common cookie copies copper corner costly cotton county couple cousin cowboy
cracks crafts crisis crispy crowns crunch cursor curves dearly debate decade decide
degree depend depths desert device dinner dishes divide doctor dollar donate donkey
double dozens dragon dreams dreamt drinks driver duties easier effect effort either
eleven emerge encore engine enough escape estate excuse expand expert export expose
extent fabric facial facing fairly family famous favour fellow female fiddle fields
figure finals finish flight floral follow forget forgot formal format fossil friday
fright frozen future galaxy gamble garage garlic gather genius gentle global gloves
goalie gossip grains ground growth guides guilty guitar habits hammer handle happen
hardly hazard health heaven helmet hidden highly hockey hollow honour horses houses
humble humour hungry hunter iconic images immune impact income indeed indoor infant
injury inside intact invest invite island issues jacket jersey jockey joyous jungle
junior kettle kicked kindly kitten knives labour league legacy legend length lesson
letter likely limits liquid little living lizard lonely longer losing loudly luxury
magnet makeup manner market mascot meadow medium melted member memory middle mirror
mixing modest monkey mortal mostly motion movies moving muffin murder museum myself
narrow nature nephew nights ninety nobody noodle normal number object occupy office
online outlaw output oxygen packed paddle palace parade peanut pencil people pepper
period person photos picnic pillow pirate piston plants pocket poetry police policy
polite potato prefer pretty prison proper public puppet pursue puzzle rabbit radius
raised rather really reduce refuse rhythm rising rocket rotate rubber runner safety
sailor salmon sample saving school season second select series sesame severe shadow
shield shirts should shovel shower shrimp signal smooth snacks soccer speech spirit
spoken spring square sticky stones stormy strong studio subway sudden suffer summer
sunday sunset supply surely survey sweets switch swords tackle tailor taking taught
tenant theory thirty though thrive ticket tissue tomato tongue toward trophy turkey
turtle twelve twenty unique unless update useful valley vendor victim vision visual
volume warmth washed wealth weapon weekly weight window winner wisdom writer yellow
zipper zombie
`.trim().split(/\s+/);

const signature=word=>[...word].sort().join('');
const answers=new Map([...words,...alternatives].map(w=>[w,signature(w)]));
// The generic vocabulary is shared by every round. No target or edition order.
export const vocabulary=Array.from(answers.keys()).sort();
export function accepts(target,input){
  return typeof input==='string'&&answers.has(target)&&answers.get(target)===answers.get(input.toLowerCase());
}
