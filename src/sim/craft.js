// The anvil's rules: Temper, Reforge, Awaken, Imprint. Costs are {gold, mat:{ash:2}}. Salvage lives in loot.js.
import {S,save} from '../core/state.js';
import {G} from './game.js';
import {rollAf,affixPool,nameOf} from './loot.js';
import {AFX,UNIQ} from '../data/items.js';
import {emit,wpick} from '../core/util.js';
export const TMAX=10;
export const canPay=c=>S.gold>=(c.gold||0)&&Object.keys(c.mat||{}).every(k=>(S.mat[k]||0)>=c.mat[k]);
export const pay=c=>{if(!canPay(c))return false;S.gold-=c.gold||0;for(const k in c.mat||{})S.mat[k]-=c.mat[k];return true};
const worn=it=>S.gear[it.slot]===it;
const done=(it,look)=>{if(worn(it)&&G.P){G.P.recalc();if(look&&!(G.P.form>0))G.P.dress()}save();emit('gear')};
export const temperCost=it=>{const n=it.up||0,g=Math.round((12+it.lv*5)*(1+n*.7)*[.6,.8,1,1.3,1.7][it.rar]);return{gold:g,mat:n<3?{ash:2+n}:n<6?{ash:4,iron:n-2}:n<9?{iron:4,bloodglass:n-5}:{bloodglass:4,starsteel:2}}};
export function temper(it){if((it.up||0)>=TMAX||!pay(temperCost(it)))return false;it.up=(it.up||0)+1;done(it,it.up===5||it.up===10);return true}
export const canReforge=it=>!it.uq&&it.af.length>0;
export const reforgeCost=(it,i)=>({gold:Math.round((20+it.lv*7)*(1+(it.rf||0)*.35)),mat:AFX[it.af[i].k].mx?{iron:2,bloodglass:1}:{ash:3,iron:1}});
/* three new candidates for affix i, all different and none of them what is already there */
export function reforgeRolls(it,i){const mech=!!AFX[it.af[i].k].mx,out=[],t={...it,af:[...it.af]};for(let n=0;n<3;n++){const w=affixPool(t,mech);if(!Object.keys(w).length)break;const a={k:wpick(w),q:+(.25+Math.random()*.75).toFixed(2)};out.push(a);t.af.push(a)}return out}
export function setAffix(it,i,a){it.af[i]=a;if(it.rar<3)it.n=nameOf(it);done(it)}
export const markReforge=it=>{it.rf=(it.rf||0)+1;save()};
export const canAwaken=it=>it.rar===2;
export const awakenCost=it=>({gold:Math.round(120+it.lv*24),mat:{iron:5,bloodglass:3}});
export function awaken(it){if(!canAwaken(it)||!pay(awakenCost(it)))return false;it.rar=3;rollAf(it,1,1);const m=it.af.filter(a=>AFX[a.k].mx);m[m.length-1].q=Math.max(.4,m[m.length-1].q);it.n=nameOf(it);done(it);return true}
/* Imprint: a legendary gives up its power for good. Same slot, and weapons only onto their own kind */
export const canTake=it=>it.rar===3&&!it.imp;
const quiv=i=>i.base.startsWith('quiver');
export const canImprint=(it,u)=>canTake(it)&&u&&u.uq&&!u.lk&&u!==it&&u.slot===it.slot&&(it.slot!=='weapon'||u.cls===it.cls)&&(it.slot!=='offhand'||quiv(it)===quiv(u))&&S.bag.includes(u);
export const imprintCost=it=>({gold:Math.round(300+it.lv*45),mat:{bloodglass:3,starsteel:2}});
export function imprint(it,u){if(!canImprint(it,u)||!pay(imprintCost(it)))return false;S.bag.splice(S.bag.indexOf(u),1);it.imp=u.uq;done(it);return UNIQ[u.uq]}
