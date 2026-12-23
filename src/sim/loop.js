// One simulation step. Headless-safe: call step(dt) as often as you like.
import {G} from './game.js';
import {S} from '../core/state.js';
import {tickShots,tickZones} from './combat.js';
import {tickDrops} from './loot.js';
import {tickArea} from './area.js';
import {stage} from '../gfx/stage.js';
import {tickBlaze} from './blaze.js';
export function step(dt){if(G.paused||!G.P)return;G.time+=dt;S.st.time+=dt;
 for(let i=G.Q.length-1;i>=0;i--){const q=G.Q[i];q.t-=dt;if(q.t<=0){G.Q.splice(i,1);q.fn()}}
 const P=G.P;if(P.alive){const c=((P.z|0)*G.level.w+(P.x|0));if(c!==G.fc){G.fc=c;G.level.buildFlow(P.x,P.z)}}
 P.update(dt);const land=stage.w>stage.h,vx=(land?22:12),zn=(land?10:13),zf=(land?17:24);for(const f of [...G.foes])if(f.alive){const dx=Math.abs(f.x-P.x),dz=f.z-P.z,b=f.boss?8:2;f.A.root.visible=dx<vx+b&&dz<zn+b&&dz>-zf-b;if(!f.awake&&dx+Math.abs(dz)>42)continue;f.update(dt)}for(const a of G.allies)a.update(dt);
 for(let i=G.dead.length-1;i>=0;i--)if(G.dead[i].updateDead(dt))G.dead.splice(i,1);
 for(const f of G.tok)if(!f.alive||!f.cur)G.tok.delete(f);
 tickShots(dt);tickZones(dt);tickDrops(dt);tickArea(dt);tickBlaze(dt)}
/* how fast the world runs: calm, normal, fast (Settings) */
const PACE=[.78,.9,1];
/* wall-clock frame -> simulation time (pace, hit-stop, slow motion), sub-stepped */
export function advance(rt){let dt=Math.min(rt,.05)*(PACE[S.opt.pace??1]||.9);G.rt=(G.rt||0)+rt;if(G.hs>0){G.hs-=rt;dt*=.04}else if(G.sl>0){G.sl-=rt;const e=Math.max(0,1-G.sl/.22);dt*=G.slk+(1-G.slk)*e*e}G.sdt=dt;if(dt>.026){step(dt/2);step(dt/2)}else step(dt);return dt}
