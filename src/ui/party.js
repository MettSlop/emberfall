// Companions: who walks with you, how they fight, how close you are. Also the small portrait under the hero's on the HUD.
import {h,icon,svg,tap} from './dom.js';
import {SCREENS,btn,closeScreen} from './kit.js';
import {hudEl} from './hud.js';
import {faceOf} from './icons3d.js';
import {studioHero,studioTurn} from '../gfx/studio.js';
import {makeActor,loadPacks} from '../gfx/assets.js';
import {CAST} from '../data/cast.js';
import {S,save} from '../core/state.js';
import {G} from '../sim/game.js';
import {KIT,bond,setMate,theMate} from '../sim/allies.js';
import {BONDS,GIFT,STEP} from '../data/companions.js';
import {PACT,companionTalk} from '../data/pacts.js';
import {REG} from '../data/regions.js';
import {emit,on} from '../core/util.js';
import {sfx} from '../core/audio.js';
{const l=document.createElement('link');l.rel='stylesheet';l.href='css/journal2.css';document.head.append(l)}
export const ORDER=['bram','seren','vex','kit','orum','pell'];
const WHERE={bram:'Holds the wall at Cinderhold. He will want to see you fight first.',seren:'Follow the wolf tracks up the Frozen Pass.',vex:'Somebody is laughing in the Crypts, and it is not the dead.',kit:'Your purse feels light in the marsh.',orum:'He is holding something up at the top of the Titan Steps.',pell:'He keeps the bell tower in Cinderhold.'};
const WORD=b=>b<1?'Strangers':b<3?'Travelling together':b<6?'Trusted':b<8?'Close':b<10?'Family, nearly':'Family';
const meets=()=>ORDER.filter(k=>S.comps[k]);
let sel=null;
SCREENS.party={n:'Companions',icon:'three-friends',order:9,tab:false,studio:true,open(b,arg){let wolf=null,pk=0;sel=arg&&CAST[arg]?arg:S.comp||meets()[0]||'bram';
 const drag=h('div.turn');let px=null;drag.addEventListener('pointerdown',e=>{px=e.clientX;drag.setPointerCapture(e.pointerId)});drag.addEventListener('pointermove',e=>{if(px!==null){studioTurn((e.clientX-px)*.012);px=e.clientX}});drag.addEventListener('pointerup',()=>px=null);
 const name=h('div.pw-n'),faces=h('div.pw-f'),info=h('div.pw-i'),foot=h('div.pw-b');b.append(h('div.pw-s',drag,name),h('div.low.pw-l',faces,info,foot));
 const clean=()=>{if(wolf){wolf.dispose();wolf=null}};
 const stage3=async()=>{const id=sel,n=++pk,C=CAST[id],own=!!S.comps[id];await loadPacks([...(C.pack||[]),...(KIT[id].pack||[])]);if(n!==pk)return;clean();const big=C.spec.rig==='rig_l';const A=studioHero({spec:own?C.spec:{...C.spec,tint:[.05,.04,.07,1],rim:2.6},pose:C.idle&&!/Hammer/.test(C.idle)?C.idle:'Idle_A',dist:big?15:10.4,y:big?1.75:1.05,shift:.2});if(id==='seren'&&own){wolf=makeActor({rig:'cr_wolf',parts:'wolf',scale:.6,tint:[1.35,1.5,1.75,.92],rim:1.6});wolf.loop('Idle_2');wolf.root.position.set(-.95,0,.25);wolf.root.rotation.y=.35;A.root.add(wolf.root)}if(own&&A.has('Waving')&&id!=='bram')A.shot('Waving',{speed:1.1})};
 const draw=()=>{const id=sel,C=CAST[id],K=KIT[id],own=!!S.comps[id],bd=bond(id),st=S.flags['pact_'+id]||0;
  name.replaceChildren(h('h2',own?C.n:'Not met yet'),h('span',own?C.t+(K.role?' · '+K.role:''):''));
  faces.replaceChildren(...ORDER.map(k=>{const c=h('canvas',{width:96,height:96});if(S.comps[k]||1)loadPacks(CAST[k].pack||[]).then(()=>faceOf(k,c));return h('button.pw-c'+(k===sel?'.on':'')+(S.comps[k]?'':'.no')+(S.comp===k?'.with':''),{'aria-label':S.comps[k]?CAST[k].n:'Unknown',tap:()=>{if(sel===k)return;sel=k;sfx('tab');draw();stage3()}},c,S.comp===k?h('i',icon('footprint')):'')}));
  if(!own){info.replaceChildren(h('p.pw-w',WHERE[id]));foot.replaceChildren();info.scrollTop=0;return}
  const row=(ic,n,d,lock)=>h('div.pw-r'+(lock?'.lkd':''),icon(ic),h('div',h('b',n),lock?h('em',lock):'',h('p',d)));
  const pq=PACT[id],six=K.abil.find(a=>a.bond);
  info.replaceChildren(h('div.pw-m',h('div.pw-t',h('b',WORD(bd)),h('span','Bond '+Math.floor(bd)+' of 10')),h('div.pw-g',h('u',{style:{width:bd*10+'%'}}),STEP.map(s=>h('i'+(bd>=s?'.on':''),{style:{left:s*10+'%'}})))),
   ...K.abil.filter(a=>!a.bond).map(a=>row(a.icon,a.n,a.d)),row('linked-rings',K.combo.n,'Together, when an elite breaks near you both. '+K.combo.d),
   row(BONDS[id].icon,BONDS[id].n,BONDS[id].d,bd<3?'Bond 3':''),row(six.icon,six.n,six.d,bd<6?'Bond 6':''),
   st>=2?row('laurel-crown',GIFT[id].n,GIFT[id].d+'. Yours for good.'):row('scroll-unfurled',bd>=10?pq.n:'Something unsaid',bd>=10?'Take '+C.n+' to '+REG[pq.r].areas[pq.a].n+'.':'At the end of a long road, '+C.n+' will ask you for one thing.',bd<10?'Bond 10':''));
  const w=S.comp===id;foot.replaceChildren(btn('Talk',()=>{closeScreen();setTimeout(()=>companionTalk(id,G.safe?'town':'fire'),40)},'ghost'),btn(w?'Send home':'Walk with me',()=>{setMate(w?null:id);sfx(w?'click':'bond');emit('comp');save();draw()},w?'ghost':''));
  if(wolf&&id!=='seren')clean()};
 draw();stage3();return{close:clean,tick(dt){if(wolf)wolf.update(dt)}}}};
/* ---------- HUD portrait ---------- */
let el,cv,ring,shown=null;
function mount(){const r=hudEl.top?.parentElement;if(!r||el&&el.isConnected)return;el=h('div.mate',{tap:()=>emit('menu','party'),'aria-label':'Companion'},ring=h('div.mr'),cv=h('canvas',{width:80,height:80}));r.append(el)}
let t0=0;
export function mateHud(){const m=theMate();mount();if(!el)return;const id=m?m.id:null;if(id!==shown){shown=id;el.classList.toggle('on',!!id);document.documentElement.classList.toggle('hasmate',!!id);if(id){cv.getContext('2d').clearRect(0,0,80,80);faceOf(id,cv)}}if(m){const k=m.alive?m.hp/m.maxHp:1-m.down/(m.o.downT||9);ring.style.setProperty('--h',(k*100|0)+'%');el.classList.toggle('dn',!m.alive)}}
setInterval(()=>{try{if(G.P&&!document.hidden)mateHud()}catch(e){}},250);
