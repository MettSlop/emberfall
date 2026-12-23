// Death and rising again.
import {h} from './dom.js';
import {btn} from './kit.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {stage} from '../gfx/stage.js';
import {on,emit,damp,pick} from '../core/util.js';
import {showHud,releaseInput} from './hud.js';
import {music} from '../core/audio.js';
const L=['The ember will not go out.','Something in you refuses.','Not yet, says the fire.','You have died before. It never took.'];
on('playerDied',src=>{S.st.deaths++;releaseInput();G.over=true;G.slow(1.4,.25);let g=0;const iv=setInterval(()=>{g=Math.min(1,g+.04);stage.grey=g;stage.fade=g*.25;if(g>=1)clearInterval(iv)},40);setTimeout(()=>{showHud(false);const lost=Math.floor(S.gold*.1);const e=h('div.dead',h('h1','You fell'),h('p',src&&src.n?'Slain by '+src.n:'The wounds were too many'),h('p.q',pick(L)),lost?h('p.lost','Lost '+lost+' gold'):'',btn('Rise again',()=>{e.classList.remove('on');setTimeout(()=>e.remove(),300);S.gold-=lost;clearInterval(iv);stage.grey=stage.fade=0;stage.hurt=0;showHud(true);rise()}));document.body.append(e);requestAnimationFrame(()=>e.classList.add('on'))},1500)});
function rise(){const P=G.P,A=G.area;P.alive=true;P.hp=P.maxHp;P.mp=P.s.maxMp;P.st={};P.buffs={};P.act=null;P.form=0;P.formCd=0;P.unseen=0;P.page=0;P.hunger*=.5;P.stun=0;P.iframe=2;S.pots=Math.max(S.pots,3);G.over=false;P.dress();P.recalc();save();if(A.boss)return emit('go',{r:A.r,boss:1});if(A.redo)return A.redo();P.at(G.level.start.x,G.level.start.z);stage.c.snap=1;for(const f of G.foes){f.awake=false;f.cancel&&f.cancel();f.hp=f.maxHp;f.st={};f.stun=0;f.broken=0;f.faltering=0;f.faltered=0;if(f.home&&f.grp!==undefined)f.at(f.home.x,f.home.z)}for(const q of G.shots)q.t=99;emit('rise')}
