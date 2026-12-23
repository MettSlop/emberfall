// Mechanics registry: rule-changing effects granted by gear, tree, passives, souls (via mx:{id:n}).
// MECH.id = {hook(ctx,n){...}}. n = how much of it you have. Hooks (all optional):
//  pre(h,n)      before damage: h={src,tgt,el,tags,m,crit,add,more,...}; change h.more (x), h.inc (+%), h.crit, h.el
//  hit(h,n)      after a player hit landed (h.dealt); not called for damage over time or procs (h.proc)
//  crit(h,n)     a player hit was critical        kill(foe,n,h)  something died to you
//  hurt(o,n)     you are about to be hit: o={dmg,src,el}; change o.dmg
//  attack(P,n)   a weapon strike is about to start (P.combo may be changed)    swing(q,n) it lands: q={x,z,h,st,ang,el}
//  dodge(P,n)    dodge started    cast(sk,n) skill used    devour(foe,n)    form(on,n) the class power starts/ends
//  tick(dt,n)    every .25 s      status(o,n) you apply a status: o={tgt,id,pow,t}, may be changed
//  broke(foe,n)  a foe's stagger bar breaks    potion(P,n)    enter(P,n) new area    low(P,n) you drop below 35% life
// A hook always gets (first, n, second). G.P is the player, G.foes the living enemies.
// Prefix ids: t_ tree, k_ keystone, i_ item, u_ unique, p_ passive skill, s_ soul, b_ bond, a_ ascendancy, w_ class power.
export const MECH={};
export const mech=o=>Object.assign(MECH,o);
import {G} from './game.js';
export function hook(name,a,b){const m=G.P&&G.P.s.mx;if(!m)return;for(const id in m){const f=MECH[id]&&MECH[id][name];if(f)f(a,m[id],b)}}
export const mx=id=>G.P?.s.mx[id]||0;
