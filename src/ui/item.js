// Item texts: the tooltip, the comparison with what is worn, cost rows. itemHtml(item, worn|null) is the whole card.
import {h,icon} from './dom.js';
import {itemIcon,matPic} from './icons3d.js';
import {itemStats,afVal,uStat,tryOn,deltaPower,canPair,canHold} from '../sim/loot.js';
import {BASE,AFX,UNIQ,RAR,SLOTN,ELN,ELD,MATS} from '../data/items.js';
import {STAT,calcStats,power} from '../sim/stats.js';
import {WCLASS} from '../data/weapons.js';
import {S} from '../core/state.js';
import {G} from '../sim/game.js';
import {fmt} from '../core/util.js';
export {deltaPower};
const num=(k,v)=>STAT[k]?.[2]?Math.round(v*10)/10:Math.round(v);
export const statLine=(k,v)=>{if(k==='more_dmg')return Math.abs(v)+'% '+(v>0?'more':'less')+' damage';if(k==='more_hp')return Math.abs(v)+'% '+(v>0?'more':'less')+' Life';if(k==='mpCost'&&v<=-100)return'Skills cost no mana';if(k==='potP'&&v<=-100)return'Potions do not heal';const q=STAT[k]||[k,''];return(v>0?'+':v<0?'\u2212':'')+Math.abs(num(k,v))+(q[1]||'')+' '+q[0]};
/* text of an affix: a stat line, or the power with its number */
export const afText=(it,a)=>{const A=AFX[a.k];return A.mx?A.d.replace('{v}',afVal(it,a)):statLine(A.t,afVal(it,a))};
export const typeOf=it=>RAR[it.rar].n+' '+(it.cls?WCLASS[it.cls].n:SLOTN[it.slot].toLowerCase());
const signed=d=>{const a=Math.abs(d);return(d>0?'+':d<0?'\u2212':'')+(a<100&&a%1?String(Math.round(a*10)/10):fmt(a))};
/* every line of an item, as <li> */
export function itemLines(it){const b=BASE[it.base],u=it.uq&&UNIQ[it.uq],im=it.imp&&UNIQ[it.imp],st=itemStats(it),l=[];
 if(it.el&&it.slot==='weapon')l.push(h('li.imp',ELD[it.el]));for(const k in b.imp||{}){const v=b.imp[k];l.push(h('li.imp',statLine(k,typeof v==='number'?v:v[0]+v[1]*it.lv)))}if(b.d&&!u)l.push(h('li.imp',b.d));if(it.slot==='weapon'&&!canHold(it))l.push(h('li.imp','Needs both hands'));
 if(u)for(const k in u.s||{})l.push(h('li',statLine(k,uStat(it,k))));for(const a of it.af)if(AFX[a.k]&&!AFX[a.k].mx)l.push(h('li',afText(it,a)));for(const a of it.af)if(AFX[a.k]?.mx)l.push(h('li.mx',afText(it,a)));
 if(u)l.push(h('li.mx.u',u.d));if(im)l.push(h('li.mx.u',im.d,h('small','Imprinted from '+im.n)));return l}
const SN=[['maxHp','Life'],['maxMp','Mana'],['armorT','Armour'],['weapon','Weapon damage'],['critC','Critical chance',100],['critM','Critical damage',100],['aspd','Attack speed',100],['cspd','Cast speed',100],['mspd','Move speed',100],['evadeC','Evade',100],['blockC','Block',100],['regen','Life per second',0,1],['mreg','Mana per second',0,1]];
const INC=['dmg','attack','spell','phys','fire','frost','storm','shadow','poison','area','proj','boss','lowdmg','fulldmg','dot','minion','leech','cdr','hunger','stagger','thorns','resAll','pen','gold','mf'];
const SHORT={leech:'Leech',lowdmg:'Weak foes',fulldmg:'Fresh foes',resAll:'Resistances',boss:'Elites, bosses',cdr:'Cooldowns',minion:'Allies',dot:'Over time',pen:'Penetration',gold:'Gold',mf:'Rarity'};
/* what changes in the hero's numbers if `it` is put on: [[label, difference, unit]] biggest first */
export function changes(it){const a=calcStats(G.P),b=tryOn(it,()=>calcStats(G.P)),o=[];for(const [k,n,p,d] of SN){const v=(b[k]-a[k])*(p||1);if(Math.abs(v)>=(d?.1:.5))o.push([n,d?Math.round(v*10)/10:Math.round(v),p?'%':'',Math.abs(v)/(Math.abs(a[k]*(p||1))+1)])}
 for(const k of INC){const v=(b[k]||0)-(a[k]||0);if(Math.abs(v)>=.5&&STAT[k])o.push([SHORT[k]||STAT[k][0][0].toUpperCase()+STAT[k][0].slice(1),num(k,v),STAT[k][1]||'',Math.abs(v)/70])}return o.sort((x,y)=>y[3]-x[3])}
const powers=it=>{const u=it.uq&&UNIQ[it.uq],im=it.imp&&UNIQ[it.imp];return[...it.af.filter(a=>AFX[a.k]?.mx).map(a=>afText(it,a)),...(u?[u.d]:[]),...(im?[im.d]:[])]};
export function itemHtml(it,cmp){const u=it.uq&&UNIQ[it.uq],st=itemStats(it),d=cmp!==null&&S.gear[it.slot]!==it?deltaPower(it):null;
 const head=h('div.th',itemIcon(it,'xl'),h('div.tn',h('h2',it.n),h('p.ty',typeOf(it)+', level '+it.lv+(it.up?', tempered +'+it.up:'')),st.wd?h('p.wd',h('b',Math.round(st.wd)),' damage',it.el?h('span.eltag.'+it.el,ELN[it.el]):''):'',d!==null?h('p.dp'+(d>=.5?'.up':d<=-.5?'.dn':''),Math.abs(d)<.5?'Same Power':signed(d)+' Power'):''));
 const out=[head,h('ul',itemLines(it))];if(u&&u.lore)out.push(h('p.lore',u.lore));
 if(d!==null){const c=changes(it).slice(0,8),off=it.slot==='weapon'&&S.gear.offhand&&!canPair(it,S.gear.offhand)?S.gear.offhand:it.slot==='offhand'&&S.gear.weapon&&!canPair(S.gear.weapon,it)?S.gear.weapon:null,lost=cmp?powers(cmp):[];
  out.push(h('div.cmp',h('div.cmph',cmp?itemIcon(cmp,'xs'):'',h('span',cmp?['Instead of ',h('b',{style:{color:RAR[cmp.rar].c}},cmp.n)]:'Nothing worn in this slot yet')),c.length?h('div.chg',c.map(([n,v,s])=>h('div'+(v>0?'.up':'.dn'),h('span',n),h('b',signed(v)+s)))):'',lost.length?h('p.lost',h('b','You give up: '),lost.join('. ')+'.'):'',off?h('p.lost',h('b','Also comes off: '),off.n+'.'):''))}
 return h('div.ttip.r'+it.rar,out)}
/* gold and materials, red where they do not suffice */
export const costRow=c=>h('div.cost',c.gold?h('span'+(S.gold<c.gold?'.no':''),icon('two-coins'),c.gold.toLocaleString('en')):'',Object.entries(c.mat||{}).map(([k,n])=>h('span'+((S.mat[k]||0)<n?'.no':''),matImg(k),n+' '+MATS[k].n)));
export const matImg=k=>h('img.mt',{src:matPic(k)||'',alt:MATS[k].n,draggable:'false'});
export const matBar=()=>h('div.mats',Object.keys(MATS).map(k=>h('span',{'aria-label':MATS[k].n},matImg(k),h('b',fmt(S.mat[k]||0)))));
