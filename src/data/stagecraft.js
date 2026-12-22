// Small stage tricks shared by the story scenes: puffs of smoke, people leaving, chains of black water.
import * as FX from '../gfx/fx.js';
import {TEX,EL} from '../gfx/fx.js';
import {G} from '../sim/game.js';
import {stand,leave} from '../ui/dialogue.js';
import {rmThing} from '../sim/area.js';
import {sfx} from '../core/audio.js';
import {R} from '../core/util.js';
export const fx={...FX,beamT(t,s,h){FX.im(t.x+s*.75,h,t.z-.35,1.1,TEX.trace,0x58e0c0,.55,1,G.time*.6*s);if(Math.random()<.12)FX.burst({x:t.x+s*R(.4,.9),y:h+R(-.6,.6),z:t.z-.2,n:1,tex:TEX.glow,c:[0x9affe0,0x104038],s:[.22,.03],life:[.4,.9],spd:[0,.2],up:[-1.4,-.4]})}};
export const poof=(o,el='fire')=>{if(!o||o.x===undefined)return;FX.boom(o.x,o.z,2.6,el,{sh:.35,sc:0});FX.burst({x:o.x,y:.8,z:o.z,n:18,tex:[TEX.flame,TEX.glow],c:EL[el]||[0xffc060,0xff4000],s:[.7,.06],life:[.4,.9],spd:[1,3],up:[2,5]})};
/* everyone placed with {scene:id} leaves in a breath of smoke */
export const leaveScene=id=>{for(const t of [...G.things])if(t.scene===id){FX.burst({x:t.x,y:.8,z:t.z,n:12,tex:TEX.smoke,c:[0x8a7a78,0x2a2228],s:[.5,1.3],life:[.4,.8],spd:[.6,2],up:[.5,2],add:0,a:.6});if(t.A)t.A.dispose();if(t.cast)leave(t.cast);rmThing(t)}sfx('leave',G.P)};
