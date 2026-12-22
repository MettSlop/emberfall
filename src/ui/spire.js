// Endless Spire sheets: the card choice, the entry and the end of a run. Styles in css/spire.css.
import {h,icon} from './dom.js';
import {sheet,btn} from './kit.js';
import {releaseInput,showHud} from './hud.js';
import {CARD} from '../data/spire.js';
import {G} from '../sim/game.js';
import {sfx} from '../core/audio.js';
import {RAR} from '../data/items.js';
const num=n=>n.toLocaleString('en'),hold=()=>{releaseInput();G.paused=true;showHud(false)},free=()=>{G.paused=false;showHud(true)};
const ROM=['','I','II','III','IV','V','VI'];
const spoils=(g,n)=>[num(g)+' gold',n?n+(n>1?' treasures':' treasure'):''].filter(Boolean).join(' and ');
/* three cards; resolves with the card id, or null when the player leaves instead */
export const chooseCard=(run,ids,leave,left)=>new Promise(res=>{hold();sfx('open');let done=0;const own=Object.keys(run.cards);
 const cards=ids.map((id,i)=>{const c=CARD[id],n=(run.cards[id]||0)+1;return h('button.sp-c'+(c.loot?'.pact':''),{style:{'--i':i},tap:e=>{if(done)return;done=1;sfx(c.loot?'cast_shadow':'cast_ember');e.currentTarget.classList.add('got');box.classList.add('chosen');setTimeout(()=>{close();free();res(id)},420)}},h('span.sp-i',icon(c.icon)),h('span.sp-t',h('b',c.n,n>1?h('i',ROM[n]):''),h('span',c.t(n)),c.loot?h('em',`Loot +${c.loot}%`):''))});
 const box=h('div.sp-in',h('h2','Floor '+run.floor),h('p.sp-sub',left?`Choose what you carry up. ${left} to go.`:run.floor%5===0?'Something large is waiting. Choose well.':'Choose what you carry up.'),h('div.sp-l',cards),
  own.length?h('div.sp-own',own.map(id=>h('span'+(CARD[id].loot?'.pact':''),{'aria-label':CARD[id].n},icon(CARD[id].icon),run.cards[id]>1?h('b',run.cards[id]):''))):'',
  leave?h('button.sp-out',{tap:()=>{if(done)return;done=1;sfx('click');close();free();res(null);leave()}},'Leave with '+spoils(run.gold,run.items)):'');
 const close=sheet(box,{cls:'spire',lock:1})});
export function entry(o,f){hold();const r=o.run,go=fn=>()=>{close();free();fn()};const close=sheet(h('div.sp-in',h('div.sp-door',icon('stone-tower')),h('h2','The Endless Spire'),h('p.sp-sub','Every floor is a room it remembers. Clear it, take a card, climb. Leave when you like and keep the spoils. Fall, and you keep half the gold.'),
  o.best?h('p.sp-best','Highest floor cleared: ',h('b',o.best)):'',
  h('div.sp-b',r?btn('Continue from floor '+r.floor,go(f.resume)):'',o.from>1?btn(`Start at floor ${o.from} with ${Math.min(4,1+Math.floor((o.from-1)/5))} cards`,go(()=>f.start(o.from)),r?'ghost':''):'',btn('Start from the bottom',go(()=>f.start(1)),r||o.from>1?'ghost':''),btn('Not today',go(()=>{}),'ghost'))),{cls:'spire',lock:1})}
export function runOver(run,o,then){hold();sfx(o.died?'close':'bigDrop');const n=Object.keys(run.cards),rec=run.floor>=o.best&&!o.died;const close=sheet(h('div.sp-in',h('h2',o.died?'The Spire keeps going':'Down again, richer'),h('p.sp-sub',o.died?`You fell on floor ${run.floor}. Half the gold fell with you.`:`You climbed to floor ${run.floor}.`),
  h('div.sp-sum',h('div',h('b',run.floor),h('span','Floor')),h('div',h('b',o.best),h('span',rec?'New best':'Best')),h('div',h('b',num(o.gold)),h('span','Gold'))),
  o.items.length?h('ul.sp-it',o.items.map(it=>h('li',{style:{color:RAR[it.rar].c||''}},it.n))):'',n.length?h('div.sp-own',n.map(id=>h('span'+(CARD[id].loot?'.pact':''),icon(CARD[id].icon),run.cards[id]>1?h('b',run.cards[id]):''))):'',
  h('div.sp-b',btn('Back to Cinderhold',()=>{close();free();then()}))),{cls:'spire',lock:1})}
