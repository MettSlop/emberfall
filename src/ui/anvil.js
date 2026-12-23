// The Anvil: Temper, Reforge, Awaken, Imprint, Salvage. Rules in sim/craft.js.
import {h,icon} from './dom.js';
import {SCREENS,sheet,btn,ask,refreshGold} from './kit.js';
import {itemIcon} from './icons3d.js';
import {itemLines,afText,afLine,statLine,typeOf,costRow,matBar,itemHtml} from './item.js';
import {matList,hold} from './hero.js';
import {showcase} from '../gfx/forge.js';
import {S} from '../core/state.js';
import {itemStats,salvage,salvageOf} from '../sim/loot.js';
import {UNIQ,RAR,SLOTN,ELN} from '../data/items.js';
import {AFX} from '../data/affixes.js';
import * as C from '../sim/craft.js';
import {emit} from '../core/util.js';
import {sfx,buzz} from '../core/audio.js';
const MODES={temper:['Temper','anvil-impact'],reforge:['Reforge','cycle'],awaken:['Awaken','star-swirl'],imprint:['Imprint','wax-seal'],salvage:['Salvage','metal-bar']};
const OK={temper:()=>true,reforge:C.canReforge,awaken:C.canAwaken,imprint:C.canTake,salvage:i=>!i.lk&&S.bag.includes(i)};
const NO={temper:'Nothing to temper yet.',reforge:'Only Fine, Rare and Epic items can be reforged. You carry none.',awaken:'Bring a Worn, Fine or Rare item. Marta can wake what sleeps in it.',imprint:'Bring an Epic item without an imprint, and a Legendary of the same kind to give up its power.',salvage:'Your bag holds nothing to break down.'};
let mode='temper',lastId=0;
SCREENS.anvil={n:'The Anvil',icon:'anvil',studio:true,open(b,arg){if(arg&&MODES[arg])mode=arg;let F=null,shut=0,it=null,af=null,leg=null,sel=new Set(),busy=0;
 showcase({packs:['ch_town'],cast:[{id:'smith',x:.85,z:-1.25,ry:-.35}],props:[['anvil',0,0,{s:1.35}],['grindstone',-1.9,-1.2,{ry:.6,s:1.2}],['barrel_large',2.5,-1.9,{}],['crate_large',-2.9,-2.4,{ry:.4}],['Iron_Bars_Stack_Medium',-1.85,-.1,{ry:.5,s:.8}],['Stone_Chunks_Large',1.6,.5,{s:.7}],['sword_A',2.2,-.9,{rz:.25,y:.1}],['shield_B',-2.3,-1.7,{y:.75,rx:-.2,ry:.3}]],light:{top:0x140c14,bot:0x5a220c,key:0xffc890,rim:0xff7a3a,rimI:2.6,keyI:1.6,fillI:.9},lights:[{x:-1.6,y:.7,z:-.4,c:0xff6a20,i:22,r:7},{x:2.4,y:1.6,z:-1.8,c:0xff9a40,i:8,r:6}],cam:{x:.2,y:2.5,z:11,ty:1.3,fov:36},shift:.31,side:.29,at:[0,1.72,.15],size:1.15}).then(f=>{if(shut)return;F=f;F.item(mode==='salvage'?null:it)});
 const mats=h('div.matover'),tabs=h('div.modes'),strip=h('div.strip'),pan=h('div.work'),foot=h('div.foot');
 const pool=()=>[...Object.values(S.gear).filter(Boolean),...[...S.bag].sort((a,b)=>b.rar-a.rar||b.lv-a.lv)].filter(OK[mode]);
 const choose=x=>{it=x;af=null;leg=null;lastId=x?x.id:0;F&&F.item(x)};
 const setMode=k=>{mode=k;sel.clear();const l=pool();if(k==='salvage')F&&F.item(null);else choose(l.find(i=>i.id===lastId)||l[0]||null);draw()};
 const cell=(x,on,f)=>{const e=h('button.slot'+(on?'.pick':''),{'aria-label':x.n},itemIcon(x));if(S.gear[x.slot]===x)e.append(h('i.worn','Worn'));return hold(e,f,()=>{let c=sheet(itemHtml(x,null),h('div.row',btn('Close',()=>c())),{cls:'item'})})};
 const hit=(k,c,snd)=>{sfx(snd||'anvil');buzz(30);if(F){F.strike(k,c);const a=F.by('smith');a&&a.shot(a.has('1H_Chop')?'1H_Chop':'Interact',{dur:.5})}};
 const title=()=>h('div.wt',h('h2',{style:{color:RAR[it.rar].c}},it.n,it.up?h('small',' +'+it.up):''),h('p.ty',typeOf(it)+', level '+it.lv+(S.gear[it.slot]===it?', worn':'')));
 const act=(t,cost,f,off)=>{foot.replaceChildren(cost?costRow(cost):h('div.cost'),h('div.row',btn(t,()=>{if(busy)return;f()},off||(cost&&!C.canPay(cost))?'off':'')))};
 const draw=()=>{refreshGold();mats.replaceChildren(matBar());tabs.replaceChildren(...Object.entries(MODES).map(([k,[n,i]])=>h('button.md'+(k===mode?'.on':''),{tap:()=>{if(k!==mode){sfx('tab');setMode(k)}}},icon(i),h('span',n))));const l=pool(),sc=strip.scrollLeft;strip.className='strip'+(mode==='salvage'?' many':'');
  strip.replaceChildren(...l.map(x=>cell(x,mode==='salvage'?sel.has(x):x===it,()=>{sfx('click');if(mode==='salvage')sel.has(x)?sel.delete(x):sel.add(x);else choose(x);draw()})));strip.scrollLeft=sc;
  if(!l.length||(!it&&mode!=='salvage')){pan.replaceChildren(h('p.empty',NO[mode]));foot.replaceChildren();return}DRAW[mode]()};
 const DRAW={
  temper(){const n=it.up||0;if(n>=C.TMAX){pan.replaceChildren(title(),h('ul.lines',itemLines(it)));act('Fully tempered',null,()=>{},1);return}const a=itemStats(it),c=itemStats({...it,up:n+1}),rows=[];for(const k in c)if(k!=='mx'&&c[k]!==a[k])rows.push(h('div.ba',h('span',statLine(k,a[k]).replace(/^[+\u2212][\d.]+%? /,'').replace(/^./,x=>x.toUpperCase())),h('i',fmtv(a[k])),h('b',fmtv(c[k]))));for(const x of it.af)if(AFX[x.k]?.mx){const p=afText(it,x),q=afText({...it,up:n+1},x);if(p!==q)rows.push(h('p.nx',diff(p,q)))}
   pan.replaceChildren(title(),h('div.pips',Array.from({length:C.TMAX},(_,i)=>h('i'+(i<n?'.on':i===n?'.nx':'')+(i===4||i===9?'.big':'')))),h('div.bas',rows),n<5?h('p.note','At +5 it starts to glow. At +10 it burns.'):n<10?h('p.note','At +10 it burns.'):'');
   act('Temper to +'+(n+1),C.temperCost(it),()=>{if(!C.temper(it))return;const big=it.up===5||it.up===10;hit(big?3:1.3,big?0xffd070:0xffa040,big?'temperBig':'anvil');F&&F.item(it);pan.classList.remove('flash');void pan.offsetWidth;pan.classList.add('flash');if(big)emit('toast',it.up===10?'It burns now':'It holds the glow');draw()})},
  reforge(){const i=af===null?-1:af;pan.replaceChildren(title(),h('p.note','Tap a property to swap it. All three offers will fit the item.'),h('div.opts',it.af.map((a,k)=>h('button.opt'+(AFX[a.k].mx?'.mx':'')+(k===i?'.on':''),{tap:()=>{af=k;sfx('click');draw()}},afLine(it,a)))));
   if(i<0){act('Reforge',null,()=>{},1);return}act('Reforge',C.reforgeCost(it,i),()=>{const c=C.reforgeCost(it,i);if(!C.pay(c))return;C.markReforge(it);const r=C.reforgeRolls(it,i),old=it.af[i];hit(1.6,0x9adfff,'reforge');draw();let done=0;const pick=a=>{done=1;cl();if(a!==old){C.setAffix(it,i,a);sfx('anvil');F&&F.strike(1,0xffd070)}af=null;draw()};
    const turns=a=>{const e=AFX[a.k];return it.slot==='weapon'&&e.kind==='p'&&ELN[e.t]&&e.t!=='phys'&&e.t!==it.el?h('small.inf.el.'+e.t,'The weapon turns to '+ELN[e.t]):''};
    const cl=sheet(h('h2','Choose one'),h('p.note','Now: ',afText(it,old)),h('div.opts.big',r.map((a,n)=>h('button.opt.deal'+(AFX[a.k].mx?'.mx':''),{style:{'--d':n*.09+'s'},tap:()=>pick(a)},afLine(it,a),turns(a)))),h('div.row',btn('Keep what I have',()=>pick(old),'ghost')),{cls:'pickone',lock:1,onClose:()=>{if(!done){af=null;draw()}}})})},
  awaken(){pan.replaceChildren(title(),h('ul.lines',itemLines(it)),h('p.next',icon('star-swirl'),['Becomes Fine and gains one or two properties that suit it.','Becomes Rare: one more property, and a power.','Becomes Epic: one more property, and a second power.'][it.rar]));act('Awaken',C.awakenCost(it),()=>{const r=it.rar;if(!C.awaken(it))return;hit(1.6+r*.7,[0x74b0ff,0xffc84a,0xc070ff][r],'awaken');F&&F.item(it);const x=it;draw();setTimeout(()=>{if(shut)return;let c=sheet(itemHtml(x,null),h('div.row',btn('Good',()=>c())),{cls:'item'})},650)})},
  imprint(){const l=S.bag.filter(u=>C.canImprint(it,u));if(leg&&!l.includes(leg))leg=null;if(!leg&&l.length===1)leg=l[0];pan.replaceChildren(title(),l.length?h('div.give',h('p.note','Gives up its power for good:'),h('div.pickrow',l.map(u=>cell(u,u===leg,()=>{leg=u;sfx('click');draw()})))):h('p.note','You need '+(it.cls?'a Legendary of the same weapon type':(/s$/.test(SLOTN[it.slot])||it.slot==='armour'?'':'a ')+'Legendary '+SLOTN[it.slot].toLowerCase())+' in your bag. Its power moves here, and the Legendary is destroyed.'),leg?h('p.next.u',icon('wax-seal'),h('span',h('b',leg.n+': '),UNIQ[leg.uq].d)):'');
   if(!leg){act('Imprint',l.length?null:C.imprintCost(it),()=>{},1);return}act('Imprint',C.imprintCost(it),async()=>{if(!await ask(`Destroy ${leg.n} to imprint its power?`,{yes:'Imprint',no:'Keep both'}))return;if(!C.imprint(it,leg))return;leg=null;hit(3,0xff8a3a,'imprint');F&&F.item(it);draw()})},
  salvage(){for(const x of[...sel])if(!S.bag.includes(x))sel.delete(x);const t={};for(const x of sel){const o=salvageOf(x);for(const k in o)t[k]=(t[k]||0)+o[k]}const w=S.bag.filter(x=>x.rar<=1&&!x.lk);pan.replaceChildren(h('div.salv',h('p.note',sel.size?'You get':'Tap what you want to break down.'),sel.size?h('div.gain',matList(t)):'',w.length&&!sel.size?h('button.chip',{tap:()=>{for(const x of w)sel.add(x);sfx('click');draw()}},'Select all Worn and Fine ('+w.length+')'):''));
   act(sel.size?'Salvage '+sel.size+(sel.size>1?' items':' item'):'Salvage',null,async()=>{const l=[...sel];if(l.some(x=>x.rar>=3)&&!await ask('This includes Epic or Legendary items. Break them down?',{yes:'Salvage',no:'Wait'}))return;salvage(l);sel.clear();hit(2,0xffa040,'salvage');draw()},!sel.size)}};
 const fmtv=v=>String(Math.abs(v)>=10?Math.round(v):Math.round(v*10)/10);
 const diff=(p,q)=>{const a=p.match(/[\d.]+|[^\d.]+/g)||[],c=q.match(/[\d.]+|[^\d.]+/g)||[];return c.map((x,i)=>x===a[i]?x:h('b',x))};
 b.append(h('div.sceneroom',mats),h('div.low.anv',tabs,strip,pan,foot));setMode(mode);return{tick(dt){F&&F.tick(dt)},close(){shut=1}}}};
