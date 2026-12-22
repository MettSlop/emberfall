// UI kit: the shell for every full-screen menu, sheets, dialogs. Screens register themselves:
//   SCREENS.id={n:'Title',icon,order,tab:true|false,badge:()=>bool, open(body,ctx){ build into body; return {close(){},tick(dt){}} }, studio:true if it draws a 3D set behind}
import {h,$,tap,icon} from './dom.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {on,emit} from '../core/util.js';
import {sfx} from '../core/audio.js';
import {studioOff} from '../gfx/studio.js';
import {stage} from '../gfx/stage.js';
import {showHud,releaseInput,hudEl} from './hud.js';
export const SCREENS={};
let root,cur=null,id=null;export const isOpen=()=>!!cur;
export function openScreen(k,arg){const s=SCREENS[k];if(!s)return;if(id!==k)closeSheets();releaseInput();if(cur){cur.close&&cur.close();if(!s.studio)studioOff()}else sfx('open');G.paused=true;stage.skip=!s.studio;showHud(false);root=$('#ui');id=k;const body=h('div.scr.scr-'+k);const tabs=Object.entries(SCREENS).filter(e=>e[1].tab).sort((a,b)=>a[1].order-b[1].order);
 const w=h('div.menu'+(s.studio?'.see':''),h('header',h('h1',s.n),k==='settings'?'':h('div.purse',icon('two-coins'),h('span#gold',fmtG())),k!=='settings'&&SCREENS.settings?h('button.x.cogb',{'aria-label':'Settings',tap:()=>{sfx('tab');openScreen('settings')}},icon('big-gear')):'',h('button.x',{'aria-label':'Close',tap:closeScreen},icon('cancel'))),body,s.tab?h('nav',tabs.map(([q,t])=>h('button.tb'+(q===k?'.on':''),{tap:()=>{if(q!==id){sfx('tab');openScreen(q)}}},icon(t.icon),h('span',t.n),t.badge&&t.badge()?h('i.dot.on'):''))):'');root.replaceChildren(w);root.className='on';cur=s.open(body,arg)||{};if(!cur.keep)cur.id=k}
const fmtG=()=>S.gold.toLocaleString('en');
export const refreshGold=()=>{const e=$('#gold');if(e)e.textContent=fmtG()};
export function closeScreen(){if(!cur)return;closeSheets();const c=cur;cur=null;id=null;stage.skip=false;c.close&&c.close();studioOff();root.className='';root.replaceChildren();G.paused=false;showHud(true);sfx('close');save();emit('menuClosed')}
export const kitTick=dt=>{if(cur&&cur.tick)cur.tick(dt)};
on('menu',k=>openScreen(typeof k==='string'?k:'hero'));
/* bottom sheet over anything. sheet(content..., {cls}) -> close() */
const openSheets=new Set();
/* leaving a screen also closes the sheets that belong to it */
export const closeSheets=()=>{for(const [f,lock] of [...openSheets])if(!lock)f()};
export function sheet(...c){const o=c[c.length-1]&&c[c.length-1].cls!==undefined?c.pop():{};const s=h('div.sheet'+(o.cls?'.'+o.cls:''),{on:{pointerdown:e=>e.stopPropagation()}},c),v=h('div.veil',{on:{click:e=>{if(e.target===v&&!o.lock)close()}}},s);document.body.append(v);requestAnimationFrame(()=>v.classList.add('on'));let ent;const close=()=>{if(!openSheets.has(ent))return;openSheets.delete(ent);v.classList.remove('on');setTimeout(()=>v.remove(),200);o.onClose&&o.onClose()};close.el=s;ent=[close,!!o.lock];openSheets.add(ent);return close}
/* ask('Text',{yes:'Sell',no:'Keep'}) -> promise<bool> */
export const ask=(t,o={})=>new Promise(r=>{let d=0;const c=sheet(h('p.askt',t),h('div.row',h('button.btn.ghost',{tap:()=>{d=1;c();r(false)}},o.no||'Cancel'),h('button.btn',{tap:()=>{d=1;c();r(true)}},o.yes||'Yes')),{cls:'ask',onClose:()=>{if(!d)r(false)}})});
export const btn=(t,f,c='')=>h('button.btn'+(c?'.'+c.replace(/ /g,'.'):''),{tap:e=>{sfx('click');f(e)}},t);
export const seg=(opts,cur,f)=>{const e=h('div.seg',Object.entries(opts).map(([k,n])=>h('button'+(k===String(cur)?'.on':''),{tap:ev=>{e.querySelectorAll('button').forEach(b=>b.classList.remove('on'));ev.currentTarget.classList.add('on');sfx('tab');f(k)}},n)));return e};
