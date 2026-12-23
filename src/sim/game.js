// G: the running world. Owns the lists, the clock and small helpers everyone needs. Import it anywhere.
import {dist,angTo,emit,R,TAU,chance} from '../core/util.js';
import {stage} from '../gfx/stage.js';
import {S} from '../core/state.js';
/* the three worlds a hero can walk (S.diff, Settings): Life and damage of foes, how many attack at once, rewards */
export const DIFF=[{n:'Kind',hp:.72,dmg:.62,tok:-1,xp:.85,loot:.85,mf:0},{n:'Grim',hp:1,dmg:1,tok:0,xp:1,loot:1,mf:0},{n:'Merciless',hp:1.45,dmg:1.4,tok:1,xp:1.3,loot:1.35,mf:60}];
export const diff=()=>DIFF[S.diff??1]||DIFF[1];
export const G={P:null,foes:[],allies:[],dead:[],shots:[],zones:[],things:[],drops:[],level:null,area:null,time:0,over:false,scripted:false,paused:false,safe:false,
 mod:{},                       // area modifiers: foeHp, foeDmg, foeSpd, wind (longer telegraphs), loot, xp
 ts:1,hs:0,sl:0,slk:1,Q:[],tok:new Set(),
 near(x,z,r,skip){const l=[];for(const f of this.foes)if(f.alive&&f!==skip&&!f.hidden){const d=Math.hypot(f.x-x,f.z-z)-f.r;if(d<r)l.push([d,f])}return l.sort((a,b)=>a[0]-b[0]).map(a=>a[1])},
 nearest(x,z,r,seen){let b=null,bd=r;for(const f of this.foes)if(f.alive&&!f.hidden&&!(seen&&seen.has(f))){const d=Math.hypot(f.x-x,f.z-z)-f.r;if(d<bd){bd=d;b=f}}return b},
 later(t,fn){this.Q.push({t,fn})},                       // game time, cleared on area change
 /* freezes and slow motion are for the moments that count: G.rt (real seconds) keeps them apart */
 hitstop(t){const n=this.rt||0;if(n<(this.hsN||0)&&!(t>=.065&&n>=(this.hsB||0)))return;this.hsN=n+.7;this.hsB=n+.3;this.hs=Math.max(this.hs,t*.8)},   // full freeze
 slow(t,k=.3){const n=this.rt||0;if(t<.7&&n<(this.slN||0))return;this.slN=n+t+5;this.sl=Math.max(this.sl,t);this.slk=k},   // slow motion
 crowd(){const l=this.area?.lv||1;return Math.max(2,(l<4?2:l<9?3:l<20?4:5)+diff().tok)},   // how many ordinary foes may attack at the same moment
 token(f){if(this.tok.size>=(this.maxTok||this.crowd()))return false;this.tok.add(f);return true},untoken(f){this.tok.delete(f)},
 shoveAll(src,f){const P=this.P;if(P&&dist(P,src)<7){P.push(angTo(src,P),f)}},
 clear(){for(const l of['foes','dead','allies'])for(const a of this[l])a.remove();for(const q of this.shots){q.rb&&q.rb.end();q.m&&q.m.removeFromParent()}for(const d of this.drops)d.m&&d.m.removeFromParent();this.foes=[];this.dead=[];this.allies=[];this.shots=[];this.zones=[];this.things=[];this.drops=[];this.Q=[];this.tok.clear();this.over=false;this.scripted=false;this.hs=this.sl=0},
 spawn(){},souls(){},smash(){},jolt(){}  // filled in by foe spawner (area.js) and drops
};
globalThis.G=G;
