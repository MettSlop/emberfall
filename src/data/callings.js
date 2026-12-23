// The twelve callings, three for each class (S.origin). Pure data plus the learning rules. A hero learns skills only from the three callings of their class; S.path = the hero's own calling, whose skills cost one point less.
// sk: five skill ids (data/skills*.js) in the order of the levels in LV; the first is the skill a hero of this calling starts with. Within a class no skill stands in two callings; two classes may share one.
// n name, el colour, icon, t line of flavour (hero creation), d what it plays like, who: fallback spells use the hero's better damage base outside the Scholar (sim/skills.js baseFor).
import {S,save} from '../core/state.js';
import {SK,learn} from '../sim/skills.js';
import {STAT} from '../sim/stats.js';
import {emit,on} from '../core/util.js';
export const LV=[1,2,5,11,20];
export const PATHS={
 reaver:{of:'soldier',n:'Reaver',el:'phys',icon:'crossed-swords',t:'The line broke. You did not stop.',d:'Chains, leaps and spinning steel. The more it bleeds, the better.',sk:['hook','leapslam','whirlwind','bloodrite','harvest']},
 warden:{of:'soldier',n:'Warden',el:'phys',icon:'shield-reflect',t:'Someone had to stay standing.',d:'A great shield, a banner and the ground itself. Hard to move, harder to kill.',sk:['shieldrush','faultline','warbanner','bulwark','mountain']},
 stormsworn:{of:'soldier',n:'Stormsworn',el:'storm',icon:'thor-hammer',t:'You swore to the thunder. It swore back.',d:'Weapons made of lightning. Fast in, loud, fast out.',sk:['thunderdash','thunderclap','skyspear','stormguard','skyhammer']},
 pyromancer:{of:'scholar',n:'Pyromancer',el:'fire',icon:'flame',t:'It wants to spread.',d:'Set them burning, then make it spread.',sk:['fireball','cinderwave','breath','drake','meteor']},
 rimewright:{of:'scholar',n:'Rimewright',el:'frost',icon:'snowflake-1',t:'It has all the time in the world.',d:'Slow them, freeze them, shatter them.',sk:['frostlance','frostnova','icewall','hailstorm','zero']},
 stormcaller:{of:'scholar',n:'Stormcaller',el:'storm',icon:'lightning-arc',t:'You read the sky. Then you corrected it.',d:'Leaping bolts, cages of lightning and a storm that stays.',sk:['chainlight','skylash','stormtotem','cage','tempest']},
 nightblade:{of:'thief',n:'Nightblade',el:'shadow',icon:'evil-moon',t:'It was here before the light was.',d:'Strike from where they are not looking.',sk:['shadowstep','umbra','shades','reaper','eclipse']},
 venomhand:{of:'thief',n:'Venomhand',el:'poison',icon:'snake-bite',t:'A small bottle. A long evening.',d:'Stack the doses, then wait.',sk:['venomfan','sporemines','miasma','contagion','serpent']},
 trickster:{of:'thief',n:'Trickster',el:'phys',icon:'thrown-daggers',t:'Nothing up the sleeve. Look closer.',d:'Blades that leap, thorns on the floor, arrows from above and smoke to leave by.',sk:['ricochet','caltrops','arrowrain','smokebomb','thousand']},
 dragonblood:{of:'ember',n:'Dragonblood',el:'fire',icon:'spiked-dragon-head',t:'Something in the family. Very far back.',d:'Breath, wings and falling fire.',sk:['breath','wingbeat','cinderwave','drake','meteor']},
 beast:{of:'ember',n:'Beast',el:'phys',icon:'claw-slashes',t:'It walks on four legs in your dreams.',d:'Pounce, tear, howl. The pack comes when you call.',sk:['pounce','bloodhowl','frenzy','bloodrite','wildhunt']},
 ashwalker:{of:'ember',n:'Ashwalker',el:'shadow',icon:'haunting',t:'You burned down once. It was not so bad.',d:'Leave bodies of ash behind and let the dead do the hunting.',sk:['lostsouls','ashwalk','umbra','lastrites','pyre']}};
PATHS.stoker={of:'tinker',n:'Stoker',el:'fire',icon:'coal-pile',t:'Feed it. It has earned it.',d:'Stoves, pipes and a very large furnace. Stand among them, strike beside them, keep them hot.',sk:['spitkettle','bellows','steamline','crucible','furnace']};
PATHS.sapper={of:'tinker',n:'Sapper',el:'poison',icon:'dynamite',t:'You were paid by the hole.',d:'Kegs, mines and gas. Everything sets off everything else, and you leave with the first blast.',sk:['keg','shortfuse','snapmines','firedamp','undermine']};
PATHS.outrider={of:'tinker',n:'Outrider',el:'phys',icon:'cartwheel',t:'Why walk to a fight you can run over?',d:'A saw on a chain, a cart without brakes, arms that do not tire. Ride it, wear it, throw it.',sk:['sawwheel','winchpost','rattlecart','sparehands','grandfather']};
export const callings=(o=S.origin)=>Object.keys(PATHS).filter(p=>PATHS[p].of===o);
export const pathSkills=p=>PATHS[p].sk.map(id=>SK[id]);
/* the calling of the hero's class that teaches a skill, and the level it wants there */
export const callOf=(id,o=S.origin)=>callings(o).find(p=>PATHS[p].sk.includes(id));
export const lvOf=(id,o=S.origin)=>{const p=callOf(id,o);return p?LV[PATHS[p].sk.indexOf(id)]:99};
export const classSkills=(o=S.origin)=>callings(o).flatMap(pathSkills);
const ELW={fire:'Fire',frost:'Frost',shadow:'Shadow',storm:'Storm',poison:'Poison',phys:'Physical'};
STAT.skRank=['to the rank of all skills'];for(const e in ELW)STAT['rk_'+e]=['to the rank of '+ELW[e]+' skills'];
/* learning: a calling opens step by step, the later skills want a level and some skills of the same calling first */
export const pathKnown=p=>PATHS[p].sk.filter(id=>S.skills[id]).length;
export const learnCost=k=>{const l=lvOf(k.id);return(l>=20?3:l>=11?2:1)+(callOf(k.id)===S.path?0:1)};
const STEP={5:1,11:2,20:3};
/* why a skill cannot be learned yet, or '' */
export function learnBar(k){const p=callOf(k.id),l=lvOf(k.id);if(!p)return'Another class knows this';if(S.lv<l)return'Level '+l;const n=(STEP[l]||0)-pathKnown(p);return n>0?`Learn ${n} more of ${PATHS[p].n} first`:''}
export const canLearn=k=>!S.skills[k.id]&&!learnBar(k)&&S.spts>=learnCost(k);
export function buySkill(id){const k=SK[id];if(!k||!canLearn(k))return false;S.spts-=learnCost(k);learn(id);emit('skills');save();return true}
/* a new calling: its first skill comes with it */
export function setCalling(p){if(PATHS[p]?.of!==S.origin)return;S.path=p;learn(PATHS[p].sk[0]);emit('skills')}
/* everything back: ranks, evolutions and learned skills become points again, only the first skill of the calling stays */
export const spent=()=>Object.keys(S.skills).reduce((a,id)=>a+(callOf(id)?S.skills[id].lv-1+(id===PATHS[S.path].sk[0]?0:learnCost(SK[id])):0),0);
export function unlearn(){S.spts+=spent();for(const id in S.skills)if(callOf(id))delete S.skills[id];S.slots=S.slots.map(id=>S.skills[id]?id:null);learn(PATHS[S.path].sk[0]);emit('skills')}
/* heroes from before the callings, or of a class that changed: skills of other classes become points, the calling nearest to the old one is taken (ui/title.js asks once, flag newCall) */
on('state',()=>{if(!S.origin||!callings().length)return;let n=0;const all=new Set(Object.values(PATHS).flatMap(p=>p.sk));
 if(PATHS[S.path]?.of!==S.origin){const e=PATHS[S.path]?.el||{flame:'fire',frost:'frost',shadow:'shadow'}[S.path],l=callings();S.path=l.find(p=>PATHS[p].el===e)||l[0];if(S.name)S.flags.newCall=1}
 for(const id of Object.keys(S.skills))if(!SK[id]||all.has(id)&&!callOf(id)){n+=S.skills[id].lv-1+(SK[id]?.ult?4:2);delete S.skills[id]}
 if(n){S.spts+=n;S.flags.callBack=(S.flags.callBack||0)+n}S.slots=S.slots.map(id=>S.skills[id]?id:null);if(!Object.keys(S.skills).some(id=>all.has(id)))learn(PATHS[S.path].sk[0])});
