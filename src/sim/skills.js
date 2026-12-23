// Active skill runtime. Skill data: data/skills.js (skill({...}) entries).
import {G} from './game.js';
import {S} from '../core/state.js';
import {input} from '../core/input.js';
import {angTo,dist,clamp} from '../core/util.js';
import {hit,area,shoot,zone} from './combat.js';
export const SK={};
/* skill({id,n,icon,el,tags:['spell','area'],mp,cd,rng:reach for auto-aim,castT,hitF,anim,move:0..1 speed while casting,m:damage multiplier,
    d:'text with {m} (damage %), {v:key} (any field)', lv10:{...}, evo5:[{id,n,d},{...}], evo10:[...], cast(x), start(x), mx, src:'path'|'soul'|'comp'|'form' (the claws of Ember Form, data/powers.js)}) */
export const skill=o=>SK[o.id]={castT:.42,rng:9,m:1,cd:4,mp:12,tags:['spell'],el:'phys',...o};
/* learned rank, and the rank that counts in a fight: gear can add to it with skRank (all skills) or rk_fire, rk_frost, ... */
export const skBase=id=>SK[id]?.src==='form'?Math.min(10,1+(S.lv/4|0)):S.skills[id]?.lv||0;
export const skLv=id=>{const l=skBase(id),s=G.P?.s;return l&&s?l+Math.floor((s.skRank||0)+(s['rk_'+SK[id]?.el]||0)):l};
export const skM=id=>1+.11*(skLv(id)-1);
/* only a Scholar lives by spell power alone: in every other hand a spell uses weapon damage when that is the better of the two */
export const baseFor=(s,tags)=>S.origin!=='scholar'&&tags.includes('spell')&&s.weapon*(100+(s.attack||0))>s.spellB*(100+(s.spell||0))?{base:s.weapon,tags:tags.map(t=>t==='spell'?'attack':t)}:{};
/* the context every cast gets */
export function castCtx(P,sk){const x={P,sk,s:P.s,lv:skLv(sk.id)||1,ev:id=>(S.skills[sk.id]?.ev||[]).includes(id),
  aoe:P.s.aoeM,extra:P.s.projN||0,
  refresh(){const t=x.tgt=x.tgt&&x.tgt.alive&&dist(P,x.tgt)<sk.rng+4?x.tgt:P.target(sk.rng);x.ang=t?angTo(P,t):(input.mx||input.mz)?Math.atan2(input.mx,input.mz):P.ang;x.d=t?dist(P,t):Math.min(sk.rng*.6,5);
   x.tx=t?t.x:P.x+Math.sin(x.ang)*x.d;x.tz=t?t.z:P.z+Math.cos(x.ang)*x.d;return x},
  /* damage options for hit/area/shoot/zone; k scales the skill's multiplier */
  h:(k=1,o={})=>({m:sk.m*skM(sk.id)*k*(x.pow||1),el:sk.el,tags:sk.tags,sk:sk.id,...o,...baseFor(P.s,o.tags||sk.tags)}),
  shoot:(o,k=1,ho)=>shoot({x:P.x+Math.sin(o.ang??x.ang)*.7,z:P.z+Math.cos(o.ang??x.ang)*.7,ang:x.ang,team:'p',el:sk.el,tgt:x.tgt,...o,pierce:(o.pierce||0)+(P.s.pierce||0),chain:(o.chain||0)+(P.s.chain||0),hit:x.h(k,ho)}),
  area:(o,k=1,ho)=>area(P,{x:P.x,z:P.z,...x.h(k,ho),...o,r:o.r?o.r*x.aoe:o.r}),
  zone:(o,k=1,ho)=>zone({x:x.tx,z:x.tz,el:sk.el,...o,r:o.r*x.aoe,team:'p',hit:x.h(k,ho)})};
 return x.refresh()}
export const learn=(id,lv=1)=>{if(!S.skills[id]){S.skills[id]={lv,ev:[]};const i=S.slots.indexOf(null);if(i>=0&&!S.slots.includes(id))S.slots[i]=id;return true}return false};
export const skillText=(id,lv=skLv(id)||1)=>{const k=SK[id];return k.d.replace(/\{m\}/g,Math.round(k.m*(1+.11*(lv-1))*100)+'%').replace(/\{v:(\w+)\}/g,(_,q)=>k[q])};
