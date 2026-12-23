// Boot and main loop.
import {initStage,stage,updateStage,renderStage,setQuality} from './gfx/stage.js';
import {loadPacks,progress} from './gfx/assets.js';
import * as fx from './gfx/fx.js';
import {G} from './sim/game.js';
import {S,load,fresh,setS,save} from './core/state.js';
import {advance,step} from './sim/loop.js';
import {enterArea,BASE_PACKS} from './sim/area.js';
import {initHud,tickHud,setMods,showHud,releaseInput} from './ui/hud.js';
import {FOEMOD} from './data/foes.js';
import {learn} from './sim/skills.js';
import {PATHS,callings} from './data/callings.js';
import './content.js';
import {enterBoss} from './sim/boss.js';
import {enterTown} from './world/town.js';
import {START} from './core/start.js';
import {genItem,canPair} from './sim/loot.js';
import {input} from './core/input.js';
import {on,emit,damp} from './core/util.js';
import {$} from './ui/dom.js';
import {openScreen,closeScreen,kitTick,isOpen} from './ui/kit.js';
import {studioTick} from './gfx/studio.js';
import {faceOf} from './ui/icons3d.js';
import {heroSpec} from './sim/hero.js';
import {hudEl,faceStale} from './ui/hud.js';
const Q=new URLSearchParams(location.search);
const look={x:0,z:0};let last=0,acc=0,n=0,slow=0;
/* one frame; draw=false advances everything without rendering (used by tools/play.js) */
export function frame(rt,draw=true){rt=Math.min(rt,.1);const P=G.P;let dt=0;if(P&&G.level&&!G.paused)dt=advance(rt);if(P){const n=G.safe?0:G.foes.reduce((a,f)=>a+(f.awake&&f.alive&&!f.hidden&&Math.abs(f.x-P.x)+Math.abs(f.z-P.z)<16),0),sp=P.sprint||0;stage.c.zxt=1+Math.min(.1,Math.max(0,n-2)*.013)+sp*.05;look.x=input.mx*(1.6+sp);look.z=input.mz*(2.2+sp*1.4)-(G.safe?0:1.6);stage.hurt=Math.max(0,stage.hurt-rt*2.2);updateStage(dt,rt,{x:P.x,y:P.y,z:P.z},look);fx.updateFx(dt);tickHud(rt);fx.flushFx();if(faceStale())faceOf(heroSpec(S,P.beast),hudEl.face)}studioTick(rt);kitTick(rt);if(draw)renderStage(rt)}
function loop(t){requestAnimationFrame(loop);const rt=(t-last)/1000;last=t;if(document.hidden||rt>1)return;frame(rt);
 // adapt quality to the device
 if(S.opt.q<0&&!G.paused){acc+=rt;n++;if(n>=90){const f=acc/n;acc=n=0;if(f>1/38){if(++slow>1&&stage.q>0){setQuality(stage.q-1);slow=0}else if(slow>2&&stage.scale>.7){stage.scale-=.15;setQuality(stage.q);slow=0}}else slow=0}}}
let ldT=0;on('loading',(v,n)=>{const l=$('#load');if(v){l.querySelector('b').textContent=n||'';l.classList.add('on');ldT=setInterval(()=>{l.querySelector('i').style.transform=`scaleX(${progress.n?progress.d/progress.n:1})`},100)}else{clearInterval(ldT);l.classList.remove('on')}});
/* emit('go',{r,a}|{r,boss:1}|{town:1}|{fn}) moves the player */
export async function go(o){if(o.fn)return o.fn();if(o.spire)return void emit('spire');if(o.town)return enterTown(o);if(o.boss)return enterBoss(o.r,o);return enterArea(o.r,o.a??0,o)}
let going=0;on('go',async o=>{if(going)return;going=1;releaseInput();try{await go(o)}catch(e){console.error(e.stack);emit('loading',0)}finally{going=0}});   // one trip at a time: a double tap on a gate must not build the next area twice
async function boot(){const sv=await fetch('assets/icons.svg').then(r=>r.text());document.body.insertAdjacentHTML('afterbegin',sv);await Promise.all([document.fonts.load('800 40px "Alegreya Sans"'),document.fonts.load('700 40px "Grenze Gotisch"')]);
 initStage($('#c'));setQuality(Q.has('q')?+Q.get('q'):S.opt.q<0?1:S.opt.q);await fx.initFx();fx.prewarm();setMods(FOEMOD);
 if(Q.has('dev')||!load()){const s=fresh(),c=Q.get('c')||'reaver';s.origin=PATHS[c]?.of||c;s.path=PATHS[c]?c:callings(c)[0];s.made=1234567;s.name='Ash';s.lv=+(Q.get('lv')||1);setS(s)}
 if(!S.gear.weapon){S.gear.weapon=genItem({base:Q.get('w')||'sword1',rar:1,lv:S.lv});for(const id of PATHS[S.path].sk.slice(0,4))learn(id)}
 if(Q.has('gear')){for(const k of['offhand','helm','armour','gloves','boots','amulet','ring'])S.gear[k]=genItem({slot:k,rar:2,lv:S.lv});S.gear.weapon=genItem({base:Q.get('w')||'sword2',rar:2,lv:S.lv});if(!canPair(S.gear.weapon,S.gear.offhand))delete S.gear.offhand;for(const k in S.gear)S.gear[k].nw=0}
 initHud();if(START.title&&!Q.has('dev'))await START.title(go);else if(Q.has('town'))await go({town:1});else await go(Q.has('boss')?{r:+(Q.get('r')||0),boss:1}:{r:+(Q.get('r')||0),a:+(Q.get('a')||0)});if(!Q.has('manual'))requestAnimationFrame(t=>{last=t;loop(t)});document.title='ready'}
Object.assign(window,{loadPacks,openScreen,closeScreen,genItem,G,stage,fx,input,frame,step,getS:()=>S});
boot().catch(e=>{console.error(e.stack);document.title='ready'});
