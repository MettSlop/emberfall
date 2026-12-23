// First-time hints: one line and a gesture, shown the moment it matters, never in the way. Done steps live in S.opt.tut.
// HINT.id={t:text, art:'stick'|'tap'|'hold', on:()=>element to ring, when:()=>bool, done:()=>bool, show:()=>{}}. Off with ?dev (use ?dev&tut to see them).
import {h,icon} from './dom.js';
import {hudEl} from './hud.js';
import {powerOf} from '../data/powers.js';
import {isOpen} from './kit.js';
import {G} from '../sim/game.js';
import {S,save} from '../core/state.js';
import {input} from '../core/input.js';
import {on,dist} from '../core/util.js';
import {sfx} from '../core/audio.js';
const Q=new URLSearchParams(location.search),off=Q.has('dev')&&!Q.has('tut');
let cur=null;const m={walk:0,x:null,z:null,hold:0,cast:0,dev:0,form:0,gear:0,pots:0,pts:0};
const near=d=>G.foes.some(f=>f.alive&&f.awake&&dist(f,G.P)<d),calm=()=>!near(16),danger=()=>G.foes.some(f=>f.alive&&f.cur&&!f.cur.done&&f.cur.tele&&f.cur.tele.length&&f.cur.t<f.cur.wind&&dist(f,G.P)<5.5);
export const HINT={
 form:{get t(){return powerOf().hint},art:'tap',on:()=>hudEl.form,when:()=>G.P.hunger>=100&&G.P.ready&&near(12),done:()=>m.form},
 devour:{t:'It falters. Tap to devour it.',art:'tap',on:()=>hudEl.atk,when:()=>!!G.P.devTgt(),keep:1.3,done:()=>m.dev},
 dodge:{t:'Red ground hurts. Roll out of it.',art:'tap',on:()=>hudEl.dod,when:danger,keep:3.2,show:()=>G.slow(1.1,.3),done:()=>G.P.act&&G.P.act.k==='dodge'},
 potion:{t:'That looks bad. Drink.',art:'tap',on:()=>hudEl.pot,when:()=>G.P.hp<G.P.maxHp*.42&&S.pots>0,keep:2,done:()=>S.pots<m.pots},
 move:{t:'Drag here to walk',art:'stick',on:()=>null,when:()=>G.time>1.2,done:()=>m.walk>4},
 attack:{t:'Tap to strike. Keep tapping for a combo.',art:'tap',on:()=>hudEl.atk,when:()=>S.opt.tut.move&&near(7),keep:2.5,done:()=>m.hold>=3},
 skill:{t:'Your ember knows a trick. Try it.',art:'tap',on:()=>hudEl.sk&&hudEl.sk[S.slots.findIndex(Boolean)],when:()=>S.opt.tut.attack&&S.slots.some(Boolean)&&near(8),keep:2.5,done:()=>m.cast},
 charge:{t:'Hold the button, then let go: a charged strike.',art:'hold',on:()=>hudEl.atk,when:()=>S.opt.tut.attack&&S.opt.tut.skill&&near(9)&&!(G.P.ammoMax>0&&G.P.ammo<1),keep:3,done:()=>m.chg},
 counter:{t:'It glows blue. Hit it with something heavy, now.',art:'tap',on:()=>hudEl.atk,when:()=>G.foes.some(f=>f.alive&&f.cur&&f.cur.glint&&!f.cur.done&&dist(f,G.P)<7),keep:1.6,show:()=>G.slow(1.3,.3),done:()=>m.ctr},
 dash:{t:'Strike right out of a roll.',art:'tap',on:()=>hudEl.dod,when:()=>S.opt.tut.charge&&S.opt.tut.dodge&&near(6),keep:2.5,done:()=>m.dash},
 blaze:{t:'You are ablaze. Keep killing and it grows. Stop, and it goes out.',art:'tap',on:()=>hudEl.bz,when:()=>G.blaze.tier>0,keep:3.5,done:()=>G.blaze.n>11},
 ammo:{t:'Empty. Your shots return by themselves, so use a skill.',art:'tap',on:()=>hudEl.sk&&hudEl.sk[S.slots.findIndex(Boolean)],when:()=>S.opt.tut.skill&&G.P.ammoMax>0&&!(G.P.form>0)&&G.P.ammo<1&&near(9),keep:2.6,done:()=>G.P.ammo>=2},
 mote:{t:'Blue motes are Mana. Walk over them.',art:'stick',on:()=>null,when:()=>S.opt.tut.skill&&G.P.mp<G.P.s.maxMp*.85&&G.drops.some(d=>d.mote&&d.land),keep:2.4,done:()=>!G.drops.some(d=>d.mote)},
 equip:{t:'You found something. Put it on.',art:'tap',on:()=>hudEl.menu,when:()=>S.bag.some(i=>i.nw)&&calm(),keep:2,done:()=>m.gear},
 points:{t:'You grew. Spend your points.',art:'tap',on:()=>hudEl.menu,when:()=>S.pts+S.spts>0&&S.lv>1&&S.opt.tut.move&&calm(),keep:2,done:()=>S.pts+S.spts<m.pts}};
/* doing it unasked counts as knowing it */
const knew=(k,q)=>{m[q]=1;if(cur!==k&&S.opt.tut)S.opt.tut[k]=1};on('cast',()=>knew('skill','cast'));on('devour',()=>knew('devour','dev'));on('form',v=>{if(v)knew('form','form')});on('gear',()=>{m.gear=1});on('charged',()=>knew('charge','chg'));on('counter',()=>knew('counter','ctr'));on('dash',()=>knew('dash','dash'));
let el=null,ring=null,t=0,hold=0,rest=0,last=performance.now();
function place(e){const lf=!!S.opt.lefty,r=e?e.getBoundingClientRect():null;ring.className='tring a-'+HINT[cur].art+(r&&r.right>innerWidth-64&&r.top<innerHeight/2?' flip':'');if(r){ring.style.left=r.left+r.width/2+'px';ring.style.top=r.top+r.height/2+'px';ring.style.setProperty('--s',Math.max(r.width,r.height)+16+'px')}else{const j=S.opt.fixj&&document.querySelector('.joyb')?.getBoundingClientRect();ring.style.left=j?j.left+'px':(lf?72:27)+'%';ring.style.top=j?j.top+'px':'74%';ring.style.setProperty('--s','116px')}}
function start(k){cur=k;t=0;const q=HINT[k];hold=q.keep||0;m.pots=S.pots;m.pts=S.pts+S.spts;m[{devour:'dev',form:'form',equip:'gear',skill:'cast',charge:'chg',counter:'ctr',dash:'dash'}[k]||'_']=0;if(k==='attack')m.hold=0;const root=document.querySelector('#hud');if(!el){el=h('p.tut');ring=h('div.tring',h('i'),h('i.th'),icon('click'));root.append(el,ring)}el.textContent=q.t;el.classList.add('on');place(q.on());ring.classList.add('on');q.show&&q.show();sfx('hint')}
function stop(ok){if(!cur)return;const k=cur;cur=null;rest=ok?1.2:4;el.classList.remove('on');ring.classList.remove('on');const T=S.opt.tut;if(ok)T[k]=1;else{T['_'+k]=(T['_'+k]||0)+1;if(T['_'+k]>3)T[k]=1}if(ok)save()}
function tick(){const now=performance.now(),dt=Math.min(.3,(now-last)/1000);last=now;const P=G.P;if(off||!P||!G.level||!P.alive||!S.made){if(cur)stop(0);return}if(G.paused||G.scripted||isOpen())return;const T=S.opt.tut||(S.opt.tut={});if(m.x!==null){const d=Math.hypot(P.x-m.x,P.z-m.z);if(d<3)m.walk+=d}m.x=P.x;m.z=P.z;if(P.act!==m.act){m.act=P.act;if(P.act?.k==='atk'&&near(9))m.hold++}
 if(cur){el.style.visibility=hudEl.title.classList.contains('on')?'hidden':'';t+=dt;const q=HINT[cur];if(q.done()&&t>.35)return stop(1);const w=q.when();if(w)hold=q.keep||.4;else hold-=dt;const e=q.on();if(t>9||hold<0||e===undefined)return stop(0);const l=Object.keys(HINT),up=l.slice(0,l.indexOf(cur)).find(k=>!T[k]&&k!=='move'&&HINT[k].when());if(up){el.classList.remove('on');return start(up)}place(e);ring.classList.add('on');return}
 if((rest-=dt)>0||hudEl.title.classList.contains('on')||hudEl.cap.classList.contains('on'))return;if(G.safe&&T.move&&!(S.pts+S.spts)&&!S.bag.some(i=>i.nw))return;for(const k in HINT)if(!T[k]&&HINT[k].when()&&HINT[k].on()!==undefined)return start(k)}
if(!off)setInterval(tick,110);
