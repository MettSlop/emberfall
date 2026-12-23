// Item texts: the card, the comparison with what is worn, cost rows. itemHtml(item, worn|null) is the whole card:
// name and type, the block of what the base brings (baseBlock), its signature, then prefixes and suffixes with their tier, then powers. A tap on the properties shows names and ranges.
import {h,icon} from './dom.js';
import {itemIcon,matPic} from './icons3d.js';
import {itemStats,afVal,afRange,baseVal,impVal,uStat,tryOn,deltaPower,canPair,canHold} from '../sim/loot.js';
import {BASE,UNIQ,RAR,SLOTN,ELN,ELD,MATS} from '../data/items.js';
import {AFX,TN} from '../data/affixes.js';
import {STAT,calcStats,power} from '../sim/stats.js';
import {WCLASS} from '../data/weapons.js';
import {S} from '../core/state.js';
import {G} from '../sim/game.js';
import {fmt} from '../core/util.js';
import {sfx} from '../core/audio.js';
export {deltaPower};
const num=(k,v)=>STAT[k]?.[2]?Math.round(v*10)/10:Math.round(v);
export const statLine=(k,v)=>{if(k==='more_dmg')return Math.abs(v)+'% '+(v>0?'more':'less')+' damage';if(k==='more_hp')return Math.abs(v)+'% '+(v>0?'more':'less')+' Life';if(k==='dr'&&v>0)return num(k,v)+'% less damage taken';if(k==='mpCost'&&v<=-100)return'Skills cost no mana';if(k==='potP'&&v<=-100)return'Potions do not heal';const q=STAT[k]||[k,''];return(v>0?'+':v<0?'\u2212':'')+Math.abs(num(k,v))+(q[1]||'')+' '+q[0]};
/* text of an affix: a stat line, or the power with its number */
export const afText=(it,a)=>{const A=AFX[a.k];return A.mx?A.d.replace('{v}',afVal(it,a)):statLine(A.t,afVal(it,a))};
/* "Rare Falchion, Sword" */
export const typeOf=it=>{const b=BASE[it.base].n,k=it.cls?WCLASS[it.cls].n:SLOTN[it.slot];return RAR[it.rar].n+' '+b+(b.toLowerCase().includes(k.toLowerCase())?'':', '+k)};
const signed=d=>{const a=Math.abs(d);return(d>0?'+':d<0?'\u2212':'')+(a<100&&a%1?String(Math.round(a*10)/10):fmt(a))};
/* what the base brings: [[label, value]] */
const plain=v=>String(v>=10?Math.round(v):Math.round(v*10)/10),cap=t=>t[0].toUpperCase()+t.slice(1);
export function baseRows(it){const b=BASE[it.base],B=b.base,l=[];if(it.cls){const w=WCLASS[it.cls],n=w.steps.length,T=w.steps.reduce((a,s)=>a+s.dur,0);l.push(['Damage',Math.round(itemStats(it).wd)],[w.ranged?'Shots a second':'Attacks a second',(n/T*(1+(B.atkSpd||0)/100)).toFixed(2)],['Critical chance',Math.round(5+(w.critC||0)*100+(B.crit||0))+'%'])}
 for(const k in B){if(it.cls&&(k==='atkSpd'||k==='crit'))continue;const v=baseVal(it,k),q=STAT[k];if(v)l.push([cap(q[0]),(q[1]&&k!=='block'&&k!=='evade'?'+':'')+plain(v)+(q[1]||'')])}return l}
/* what a target takes in a second of the full combo, crits included */
const dps=it=>{const w=WCLASS[it.cls],B=BASE[it.base].base,T=w.steps.reduce((a,s)=>a+s.dur,0),m=w.steps.reduce((a,s)=>a+s.m*(1+((s.n||1)-1)*.5),0);return Math.round(itemStats(it).wd*m/T*(1+(B.atkSpd||0)/100)*(1+(.05+(w.critC||0)+(B.crit||0)/100)*.5))};
/* the plain numbers of both, side by side */
const numOf=v=>parseFloat(String(v).replace(/[^\d.-]/g,''))||0;
function versus(it,cmp){const r=q=>new Map([...(q.cls&&it.cls&&cmp.cls&&!!WCLASS[it.cls].ranged===!!WCLASS[cmp.cls].ranged?[['Damage a second',dps(q)]]:[]),...baseRows(q).map(([n,v])=>[n==='Shots a second'?'Attacks a second':n,v])]),a=r(cmp),b=r(it),ks=[...new Set([...b.keys(),...a.keys()])];
 const w=it.slot==='weapon'&&it.el,two=it.slot==='weapon'&&!canHold(it);
 return ks.length?h('div.vs',h('div.vsh',h('span','Instead of ',h('em',{style:{color:RAR[cmp.rar].c}},cmp.n)),h('i','Now'),h('i','This')),ks.map(k=>{const x=numOf(a.get(k)??0),y=numOf(b.get(k)??0);return h('div'+(y>x?'.up':y<x?'.dn':''),h('span',k),h('i',String(a.get(k)??'\u2013')),h('b',String(b.get(k)??'\u2013')))}),w||two?h('p',w?[h('span.eltag.'+w,ELN[w]+': '),ELD[w].replace(/^./,c=>c.toLowerCase())+'. ']:'',two?'Needs both hands.':''):''):''}
const baseBlock=it=>{const r=baseRows(it),two=it.slot==='weapon'&&!canHold(it),el=it.slot==='weapon'&&it.el;return r.length?h('div.bblk',r.map(([n,v])=>h('div',h('b',String(v)),h('span',n))),el||two?h('p',el?h('span.eltag.'+el,ELN[el]+': '):'',el?ELD[el].replace(/^./,c=>c.toLowerCase())+'. ':'',two?'Needs both hands.':''):''):''};
/* name, kind and range of a property, for a closer look */
const KD={p:'prefix',s:'suffix',x:'power'};
export const afInfo=(it,a)=>{const A=AFX[a.k],r=afRange(it,a),u=A.mx?'':STAT[A.t][1]||'';return(A.mx?A.pre:A.nm[(a.t||0)>>1])+', '+KD[A.kind]+(r&&r[0]!==r[1]?', '+Math.min(...r)+' to '+Math.max(...r)+u:'')};
export const tierTag=a=>h('i.tr.t'+TN(a.t||0),'T'+TN(a.t||0));
/* a property as content for a line or a button: tier, text, details */
export const afLine=(it,a)=>[AFX[a.k].mx?'':tierTag(a),afText(it,a),h('small.inf',afInfo(it,a))];
/* signature, properties, powers, as <li> */
export function itemLines(it){const b=BASE[it.base],u=it.uq&&UNIQ[it.uq],im=it.imp&&UNIQ[it.imp],l=[];
 for(const k in b.imp||{})l.push(h('li.imp',statLine(k,impVal(it,k))));if(b.d&&!u)l.push(h('li.imp',b.d));
 if(u)for(const k in u.s||{})l.push(h('li',statLine(k,uStat(it,k))));for(const a of it.af)if(AFX[a.k])l.push(h(AFX[a.k].mx?'li.mx':'li.af',afLine(it,a)));
 if(u)l.push(h('li.mx.u',u.d));if(im)l.push(h('li.mx.u',im.d,h('small','Imprinted from '+im.n)));return l}
const SN=[['maxHp','Life'],['maxMp','Mana'],['armorT','Armour'],['weapon','Weapon damage'],['critC','Critical chance',100],['critM','Critical damage',100],['aspd','Attack speed',100],['cspd','Cast speed',100],['mspd','Move speed',100],['evadeC','Evade',100],['blockC','Block',100],['regen','Life per second',0,1],['mreg','Mana per second',0,1]];
const INC=['dmg','attack','spell','phys','fire','frost','storm','shadow','poison','area','proj','boss','lowdmg','fulldmg','dot','minion','leech','cdr','hunger','stagger','thorns','resAll','pen','gold','mf'];
const SHORT={leech:'Leech',lowdmg:'Weak foes',fulldmg:'Fresh foes',resAll:'Resistances',boss:'Elites, bosses',cdr:'Cooldowns',minion:'Allies',dot:'Over time',pen:'Penetration',gold:'Gold',mf:'Rarity'};
/* what changes in the hero's numbers if `it` is put on: [[label, difference, unit]] biggest first */
export function changes(it){const a=calcStats(G.P),b=tryOn(it,()=>calcStats(G.P)),o=[];for(const [k,n,p,d] of SN){const v=(b[k]-a[k])*(p||1);if(Math.abs(v)>=(d?.1:.5))o.push([n,d?Math.round(v*10)/10:Math.round(v),p?'%':'',Math.abs(v)/(Math.abs(a[k]*(p||1))+1)])}
 for(const k of INC){const v=(b[k]||0)-(a[k]||0);if(Math.abs(v)>=.5&&STAT[k])o.push([SHORT[k]||STAT[k][0][0].toUpperCase()+STAT[k][0].slice(1),num(k,v),STAT[k][1]||'',Math.abs(v)/70])}return o.sort((x,y)=>y[3]-x[3])}
const powers=it=>{const u=it.uq&&UNIQ[it.uq],im=it.imp&&UNIQ[it.imp];return[...it.af.filter(a=>AFX[a.k]?.mx).map(a=>afText(it,a)),...(u?[u.d]:[]),...(im?[im.d]:[])]};
export function itemHtml(it,cmp){const u=it.uq&&UNIQ[it.uq],d=cmp!==null&&S.gear[it.slot]!==it?deltaPower(it):null;
 const head=h('div.th',itemIcon(it,'xl'),h('div.tn',h('h2',it.n),h('p.ty',typeOf(it)+', level '+it.lv+(it.up?', tempered +'+it.up:'')),d!==null?h('p.dp'+(d>=.5?'.up':d<=-.5?'.dn':''),Math.abs(d)<.5?'Same Power':signed(d)+' Power'):''));
 const ls=itemLines(it),sig=ls.filter(e=>e.classList.contains('imp')),rest=ls.filter(e=>!sig.includes(e)),tiers=it.af.length>0,ul=h('ul'+(tiers?'.tap':''),rest),hint=tiers?h('p.ihint','Tap the properties for their ranges'):'';if(tiers)ul.addEventListener('click',()=>{const on=ul.classList.toggle('det');sfx('click');hint.textContent=on?'T1 is the best tier. Better tiers need a higher item level.':'Tap the properties for their ranges'});
 const vs=d!==null&&cmp?versus(it,cmp):'';const out=[head,vs||baseBlock(it),sig.length?h('ul.sig',sig):'',rest.length?ul:'',hint];if(u&&u.lore)out.push(h('p.lore',u.lore));
 if(d!==null){const c=changes(it).filter(q=>!(cmp&&it.cls&&q[0]==='Weapon damage')).slice(0,8),off=it.slot==='weapon'&&S.gear.offhand&&!canPair(it,S.gear.offhand)?S.gear.offhand:it.slot==='offhand'&&S.gear.weapon&&!canPair(S.gear.weapon,it)?S.gear.weapon:null,lost=cmp?powers(cmp):[];
  out.push(h('div.cmp',vs?h('p.chh','What changes for you'):h('div.cmph',cmp?itemIcon(cmp,'xs'):'',h('span',cmp?['Instead of ',h('b',{style:{color:RAR[cmp.rar].c}},cmp.n)]:'Nothing worn in this slot yet')),c.length?h('div.chg',c.map(([n,v,s])=>h('div'+(v>0?'.up':'.dn'),h('span',n),h('b',signed(v)+s)))):'',lost.length?h('p.lost',h('b','You give up: '),lost.join('. ')+'.'):'',off?h('p.lost',h('b','Also comes off: '),off.n+'.'):''))}
 return h('div.ttip.r'+it.rar,out)}
/* gold and materials, red where they do not suffice */
export const costRow=c=>h('div.cost',c.gold?h('span'+(S.gold<c.gold?'.no':''),icon('two-coins'),c.gold.toLocaleString('en')):'',Object.entries(c.mat||{}).map(([k,n])=>h('span'+((S.mat[k]||0)<n?'.no':''),matImg(k),n+' '+MATS[k].n)));
export const matImg=k=>h('img.mt',{src:matPic(k)||'',alt:MATS[k].n,draggable:'false'});
export const matBar=()=>h('div.mats',Object.keys(MATS).map(k=>h('span',{'aria-label':MATS[k].n},matImg(k),h('b',fmt(S.mat[k]||0)))));
