// The anvil's rules: Temper, Reforge, Awaken, Imprint. Costs are {gold, mat:{ash:2}}. Salvage lives in loot.js.
import {S,save} from '../core/state.js';
import {G} from './game.js';
import {affixPool,nameOf,newAf,enrich,settle} from './loot.js';
import {UNIQ} from '../data/items.js';
import {AFX,tierMax} from '../data/affixes.js';
import {emit,wpick} from '../core/util.js';
export const TMAX=10;
export const canPay=c=>S.gold>=(c.gold||0)&&Object.keys(c.mat||{}).every(k=>(S.mat[k]||0)>=c.mat[k]);
export const pay=c=>{if(!canPay(c))return false;S.gold-=c.gold||0;for(const k in c.mat||{})S.mat[k]-=c.mat[k];return true};
const worn=it=>S.gear[it.slot]===it;
const done=(it,look)=>{if(worn(it)&&G.P){G.P.recalc();if(look&&!G.P.beast)G.P.dress()}save();emit('gear')};
export const temperCost=it=>{const n=it.up||0,g=Math.round((12+it.lv*5)*(1+n*.7)*[.6,.8,1,1.3,1.7][it.rar]);return{gold:g,mat:n<3?{ash:2+n}:n<6?{ash:4,iron:n-2}:n<9?{iron:4,bloodglass:n-5}:{bloodglass:4,starsteel:2}}};
export function temper(it){if((it.up||0)>=TMAX||!pay(temperCost(it)))return false;it.up=(it.up||0)+1;done(it,it.up===5||it.up===10);return true}
export const canReforge=it=>!it.uq&&it.af.length>0;
export const reforgeCost=(it,i)=>({gold:Math.round((20+it.lv*7)*(1+(it.rf||0)*.35)),mat:AFX[it.af[i].k].mx?{iron:2,bloodglass:1}:{ash:3,iron:1}});
/* three candidates for property i: of its kind, fitting the rest of the item, all different. The same property may come again, but only better */
const better=(it,a)=>{if(AFX[a.k].fix)return null;if(AFX[a.k].mx)return a.q>.85?null:{k:a.k,q:+(a.q+.1+(.9-a.q)*Math.random()).toFixed(2)};const m=tierMax(it.lv);return a.t<m?{k:a.k,t:m,q:+Math.random().toFixed(2)}:a.q>.85?null:{k:a.k,t:a.t,q:+(a.q+.1+(.9-a.q)*Math.random()).toFixed(2)}};
export function reforgeRolls(it,i){const old=it.af[i],kind=AFX[old.k].kind,out=[],t={...it,el0:undefined,af:it.af.filter((_,k)=>k!==i)};for(let n=0;n<3;n++){const w=affixPool(t,kind);for(const a of out)delete w[a.k];const up=better(it,old);if(!up)delete w[old.k];if(!Object.keys(w).length)break;const k=wpick(w);out.push(k===old.k?up:newAf(it,k,.25))}return out}
export function setAffix(it,i,a){const el=it.el;it.af[i]=a;if(AFX[a.k].kind==='p')delete it.el0;settle(it);if(it.rar<3)it.n=nameOf(it);done(it,el!==it.el)}
export const markReforge=it=>{it.rf=(it.rf||0)+1;save()};
/* one step up: Worn to Fine, Fine to Rare, Rare to Epic. What is on it stays, new properties that fit join it (enrich in loot.js) */
export const canAwaken=it=>!it.uq&&it.rar<3;
export const awakenCost=it=>[{gold:Math.round(25+it.lv*7),mat:{ash:4}},{gold:Math.round(80+it.lv*16),mat:{ash:6,iron:4}},{gold:Math.round(120+it.lv*24),mat:{iron:5,bloodglass:3}}][it.rar];
export function awaken(it){if(!canAwaken(it)||!pay(awakenCost(it)))return null;const old=new Set(it.af),el=it.el;enrich(it,it.rar+1);const fresh=it.af.filter(a=>!old.has(a));for(const a of fresh)if(AFX[a.k].mx)a.q=Math.max(.4,a.q);settle(it);it.n=nameOf(it);done(it,el!==it.el);return fresh}
/* Imprint: a legendary gives up its power for good. Same slot, and weapons only onto their own kind */
export const canTake=it=>it.rar===3&&!it.imp;
const quiv=i=>i.base.startsWith('quiver');
export const canImprint=(it,u)=>canTake(it)&&u&&u.uq&&!u.lk&&u!==it&&u.slot===it.slot&&(it.slot!=='weapon'||u.cls===it.cls)&&(it.slot!=='offhand'||quiv(it)===quiv(u))&&S.bag.includes(u);
export const imprintCost=it=>({gold:Math.round(300+it.lv*45),mat:{bloodglass:3,starsteel:2}});
export function imprint(it,u){if(!canImprint(it,u)||!pay(imprintCost(it)))return false;S.bag.splice(S.bag.indexOf(u),1);it.imp=u.uq;done(it);return UNIQ[u.uq]}
