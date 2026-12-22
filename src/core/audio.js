// Audio front door: sfx(name, pos?, gain?, rate?), music(name|null), duck(level,hold). Data: data/sounds.js. Files: assets/snd (m_ score, m_<x>_c combat layer, a_ ambience).
// The score runs itself from game events: area > region theme, foes awake > its combat layer fades in on the same bar, boss > boss theme, town. music('sad') plays a scene, music(null) silence, remusic() goes back to the place's own theme.
import {PACK} from '../data/sndpack.js';
import {S} from './state.js';
import {on} from './util.js';
import {SFX,ALIAS,FALL,VOICE,ROAR,KIN,MUSIC,THEME,BOSSMUS,STORY,AMB} from '../data/sounds.js';
const PRE=.15,MAXV=24,url=f=>new URL('../../assets/snd/'+f+'.mp3',import.meta.url),world=()=>globalThis.G||{},clamp=(x,a,b)=>x<a?a:x>b?b:x;
let ac=null,sg,mg,ag,dk,lpM,lpS,out,hidden=false;
/* ---------- the desk: effects, ambience and music into a limiter, so twenty hits at once stay clean ---------- */
function build(){ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});const g=v=>{const n=ac.createGain();n.gain.value=v;return n},lp=()=>{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=19000;f.Q.value=.4;return f};
 sg=g(1);mg=g(1);ag=g(1);dk=g(1);lpM=lp();lpS=lp();const cp=ac.createDynamicsCompressor();cp.threshold.value=-11;cp.knee.value=8;cp.ratio.value=12;cp.attack.value=.002;cp.release.value=.16;
 // the browser adds 4.4 dB of make-up gain to this compressor; the trim keeps some of it. the curve after it rounds what the attack lets through
 const mk=g(.8*.5),ws=ac.createWaveShaper(),c=new Float32Array(1025);for(let i=0;i<1025;i++){const x=(i/512-1)*2,a=Math.abs(x);c[i]=Math.sign(x)*(a<.7?a:.7+.28*Math.tanh((a-.7)/.28))}ws.curve=c;
 const air=ac.createBiquadFilter();air.type='highshelf';air.frequency.value=6500;air.gain.value=2;
 sg.connect(lpS);lpS.connect(cp);ag.connect(lpS);dk.connect(lpM);lpM.connect(air);air.connect(mg);mg.connect(cp);cp.connect(mk);mk.connect(ws);ws.connect(ac.destination);out=ws;vol();
 ac.onstatechange=()=>{if(ac.state==='running')start()}}
export const desk=()=>({ac,out,voices:voices.length,scene,cur,lay:lay&&lay.name,heat,want,ducks:dk&&dk.gain.value,bufs:Object.keys(tracks),sfxLoaded:Object.values(buf).filter(b=>b.b).length,sec:Object.values(buf).reduce((a,b)=>a+(b.b?b.b.duration:0),0)});
export function unlock(){if(!ac){try{build()}catch(e){ac=null;return}}if(ac.state!=='running'&&!hidden)ac.resume().then(()=>{if(ac.state==='running')start()}).catch(()=>{})}
export const vol=()=>{if(!ac)return;const t=ac.currentTime,v=S.opt.sfx**1.5;if(begun&&!!cur!==S.opt.mus>0)retune();mg.gain.setTargetAtTime(S.opt.mus**1.5,t,.03);sg.gain.setTargetAtTime(v,t,.03);ag.gain.setTargetAtTime(v,t,.03)};
// phones only start sound inside a tap, and some calls or tabs stop it again: any later tap brings it back
if(typeof window!=='undefined'){for(const e of['pointerdown','pointerup','touchend','click','keydown'])window.addEventListener(e,()=>{if(!ac||ac.state!=='running')unlock()},{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(!ac)return;if(hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})})}
let begun=false;function start(){if(begun)return;begun=true;warm();retune();air(bedW);setInterval(tick,200)}
/* ---------- files ---------- */
// decoded at 32 kHz where the browser allows it: a third less memory, and the score was made for it
let off=null;const decode=async b=>{try{off=off||new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,32000);return await new Promise((r,j)=>{const p=off.decodeAudioData(b.slice(0),r,j);p&&p.then(r,j)})}catch(e){return new Promise((r,j)=>{const p=ac.decodeAudioData(b,r,j);p&&p.then(r,j)})}};
const raw={},buf={};
const packs={},pack=i=>packs[i]||(packs[i]=fetch(new URL('../../assets/snd/p'+i+'.json',import.meta.url)).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(e=>{delete packs[i];throw e})),b64=t=>{const s=atob(t),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b.buffer};
const fetchSnd=f=>raw[f]||(raw[f]=(f in PACK?pack(PACK[f]).then(o=>b64(o[f])):fetch(url(f)).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()})).catch(()=>null));
// o: where the sound really begins, because some browsers keep the encoder's silence at the front
const load=f=>{const q=buf[f]||(buf[f]={});return q.p||(q.p=fetchSnd(f).then(b=>b&&decode(b)).then(b=>{if(b){const d=b.getChannelData(0),m=Math.min(d.length,b.sampleRate*.08);let i=0;while(i<m&&Math.abs(d[i])<.004)i++;q.o=Math.max(0,i/b.sampleRate-.0015);q.b=b}return q}).catch(()=>q))};
const FIRST=['swing','swingBig','hit','hit_sword','crit','hitSpell','cast_','step_dirt','step_stone','hurt','dodge','coin','drop','click','tab','open','close','devour0','devour','boom','slam','clang','windup','die_foe','alert','shatter','freeze','zap','break','falter','pickup','potion'];
async function warm(){const l=[];for(const k in SFX){const i=FIRST.findIndex(f=>f===k||f.endsWith('_')&&k.startsWith(f));for(const f of SFX[k].f)l.push([i<0?99:i,f])}l.sort((a,b)=>a[0]-b[0]);let i=0;const run=async()=>{while(i<l.length){const[p,f]=l[i++];if(p<99)await load(f);else{await fetchSnd(f);await new Promise(r=>setTimeout(r,20))}}};for(let k=0;k<4;k++)run()}
/* ---------- names ---------- */
const memo={};
function find(n){if(n in memo)return memo[n];let r=null;if(SFX[n])r=[[n,1,1]];else{const a=ALIAS[n]||ALIAS[n.replace(/\d+$/,'')];if(a)r=a[0].split('+').flatMap(b=>(SFX[b]?[[b,1,1]]:find(b)||[]).map(q=>[q[0],q[1]*(a[1]??1),q[2]*(a[2]??1)]));else{const b=n.replace(/\d+$/,'');if(SFX[b])r=[[b,1,1]];else{const f=FALL.find(q=>q[0].test(n));r=f?[[f[1],1,1]]:null}}}return memo[n]=r}
export const soundOf=find;
const kin=(f,i)=>{if(!f||!f.id)return null;const s=(f.id+' '+(f.d&&f.d.pack||'')+' '+(f.n||'')).toLowerCase();for(const k of KIN)if(k[0].test(s))return k[i];return f.mass>3?'big':null};
/* a plain name grows more exact from what is going on: which weapon swings, who roars, what it is made of */
let swungT=-9,swungK='';
function refine(n,p){const g=world(),P=g.P;
 if((n==='swing'||n==='swingBig')&&p&&p===P){const k=S.gear&&S.gear.weapon&&S.gear.weapon.cls;swungT=ac.currentTime;swungK=k;return SFX['swing_'+k]?'swing_'+k:n}
 if(n==='hit'&&ac.currentTime-swungT<.5){const k=swungK==='dagger'||swungK==='spear'?'sword':swungK==='bow'?'arrow':swungK;return SFX['hit_'+k]?'hit_'+k:n}
 if(n==='roar'&&p&&p.id)return ROAR[p.id]||n;
 if(n==='alert'||n==='die_foe'){const k=kin(p,n==='alert'?1:2),q=(n==='alert'?'alert_':'die_')+k;return k&&SFX[q]?q:n}
 if(n.startsWith('blip_')){const w=n.slice(5);return SFX[n]||w==='page'?n:'blip_'+(VOICE[w]||(kin({id:w},1)?'beast':'man'))}
 return n}
/* ---------- effects ---------- */
let ear={x:0,z:0};export const setEar=p=>{ear=p};
const last={},voices=[];
const drop=(v,t)=>{v.dead=1;const i=voices.indexOf(v);if(i>=0)voices.splice(i,1);try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.008);v.s.stop(t+.05)}catch(e){}};
export function sfx(n,pos,gain=1,rate=1){if(!ac||ac.state!=='running'||S.opt.sfx<=0)return;const crit=gain>1.05&&gain<1.2&&(n==='hit'||n==='hitSpell'),l=find(refine(n,pos));if(!l)return;for(const[k,r,g]of l)fire(k,pos,gain*g,rate*r);if(crit)fire('crit',pos,.75,1)}
function fire(k,pos,gain,rate){if(!ac||ac.state!=='running')return;const d=SFX[k],t=ac.currentTime;if(!d||last[k]&&t-last[k].t<(d.gap??.045))return;
 let g=gain*(d.g??1),pan=0,far=0;if(pos&&pos.x!==undefined&&pos!==ear){const dx=pos.x-ear.x,q=Math.hypot(dx,pos.z-ear.z);far=q;g*=1/(1+q*q*.008);pan=clamp(dx/14,-.7,.7)}if(g<.02)return;
 const L=last[k]||(last[k]={t:0,n:0,i:-1});L.n=t-L.t<.14?L.n+1:0;L.t=t;g*=Math.max(.35,.82**L.n);                 // a crowd of the same sound: each one a little softer
 let i=Math.random()*d.f.length|0;if(i===L.i&&d.f.length>1)i=(i+1)%d.f.length;L.i=i;const f=d.f[i],q=buf[f];
 const go=q=>{if(!q.b)return;const pr=d.pr||(pos&&pos===world().P?1:0),now=ac.currentTime;q.u=now;
  if(voices.length>=MAXV){const w=voices.reduce((a,v)=>!a||v.pr<a.pr||v.pr===a.pr&&v.g0<a.g0?v:a,null);if(w.pr>pr||w.pr===pr&&w.g0>g)return;drop(w,now)}
  const s=ac.createBufferSource(),G=ac.createGain();s.buffer=q.b;s.playbackRate.value=rate*(d.r??1)*(1+(Math.random()-.5)*(d.v??.14))*(d.k?2**(tone/12):1);G.gain.value=g;let o=s;
  if(far>9){const m=ac.createBiquadFilter();m.type='lowpass';m.frequency.value=Math.max(1400,9000-far*380);o.connect(m);o=m}o.connect(G);
  if(pan&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;G.connect(p);p.connect(sg)}else G.connect(sg);
  const v={s,g:G,pr,g0:g,k};voices.push(v);s.onended=()=>{if(!v.dead){const i=voices.indexOf(v);if(i>=0)voices.splice(i,1)}G.disconnect()};s.start(0,q.o||0);
  if(d.duck)duck(d.duck>1?.32:.55,q.b.duration*(d.duck>1?.62:.4),d.duck>1?.9:.45)};
 if(q&&q.b)go(q);else load(f).then(q=>{if(ac.currentTime-t<(d.pr>1?.6:.18))go(q)})}
/* ---------- the score ---------- */
let tone=0,cur=null,lay=null,want=null,scene=null,heat=0,calm=0,dkT=0,dkL=1,hush=0,dim=1,forced=0;const tracks={};
export let musicNow=null;
// makes room for a moment: speech, a big blow, a fanfare
export function duck(level=.5,hold=.3,rel=.5){if(!ac)return;const t=ac.currentTime;if(t+hold<dkT&&level>dkL)return;dkT=t+hold;dkL=level;const p=dk.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.setTargetAtTime(level*dim,t,.03);p.setTargetAtTime(dim,t+hold,rel)}
function track(f,len){const q=tracks[f]||(tracks[f]={});q.u=performance.now();return q.p||(q.p=fetchSnd(f).then(b=>b&&decode(b)).then(b=>{raw[f]=null;if(!b)return delete tracks[f],null;const sr=b.sampleRate,n=sr*.01|0,e=Math.round((PRE+len)*sr),a=Math.round(PRE*sr);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<n&&e-n+i<d.length;i++){const w=i/n;d[e-n+i]=d[e-n+i]*(1-w)+d[a-n+i]*w}}q.b=b;return b}).catch(()=>(delete tracks[f],null)))}
const trim=()=>{const l=Object.entries(tracks).filter(([f,q])=>q.b&&!(cur&&cur.f===f)&&!(lay&&lay.f===f)&&performance.now()-q.u>9000).sort((a,b)=>a[1].u-b[1].u);while(l.length>1)delete tracks[l.shift()[0]];for(const f in buf){const q=buf[f];if(q.b&&q.b.duration>1&&ac.currentTime-(q.u||0)>75&&q.u){delete buf[f]}}};
// a loop that never stops inside its file: the join is baked in track()
function loop(b,len,bus,at,off=0){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+len;g.gain.value=0;s.connect(g);g.connect(bus);s.start(at,PRE+off);return{s,g,at:at-off,len}}
const ramp=(q,v,sec)=>{if(!q)return;const t=ac.currentTime,p=q.g.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.setTargetAtTime(v,t,Math.max(.01,sec/3))};
const end=(q,sec)=>{if(!q)return;ramp(q,0,sec);q.s.stop(ac.currentTime+sec*1.8+.1);q.s.onended=()=>q.g.disconnect()};
const resolve=n=>n&&(STORY[n]&&MUSIC[STORY[n]]?STORY[n]:MUSIC[n]?n:null);
export function music(n,{fade=1.8}={}){if(n==='battle'){forced=1;return}n=resolve(n);scene=n;want=n;musicNow=n;if(ac&&begun)retune(fade)}
/* the theme that belongs to where the hero stands */
const place=()=>{const g=world(),A=g.area;if(!A)return null;if(A.music)return resolve(A.music);if(A.town||A.kind==='town')return'town';if(A.kind==='spire')return'spire';return THEME[A.r]||resolve(g.biome&&(g.biome.id||g.biome.music))||'ashen'};
export const remusic=(o={})=>{forced=0;musicNow=null;music(place(),{fade:2.4,...o});scene=null};
let job=0;
async function retune(fade=1.8){const n=S.opt.mus>0?want:null,id=++job;if(cur&&cur.name===n)return;if(!n){end(cur,fade);end(lay,fade);cur=lay=null;return}const M=MUSIC[n],b=await track('m_'+n,M.len);if(id!==job||!b)return;
 end(cur,fade);end(lay,fade);lay=null;const t=ac.currentTime+.06;cur=loop(b,M.len,dk,t);cur.name=n;cur.f='m_'+n;ramp(cur,1,fade);tone=M.k||0;heat=0;trim();
 if(M.c){const c=await track('m_'+n+'_c',M.c);if(id!==job||!c||!cur)return;const at=ac.currentTime+.08;lay=loop(c,M.c,dk,at,((at-cur.at)%M.c+M.c)%M.c);lay.name=n+'_c';lay.f='m_'+n+'_c'}}
/* ---------- ambience ---------- */
let bed=null,bedN=null,bedW=null;
async function air(n){bedW=n;if(!begun||bedN===n)return;bedN=n;const b=n&&AMB[n]&&await track('a_'+n,24);if(bedN!==n)return;end(bed,2.5);bed=null;if(b){bed=loop(b,24,ag,ac.currentTime+.05,Math.random()*20);ramp(bed,AMB[n],2.5)}}
/* ---------- five times a second: how hot is the fight, how close is death ---------- */
let beat=0,sick=0;
function tick(){if(!ac||ac.state!=='running')return;const g=world(),P=g.P,t=ac.currentTime;
 // foes awake nearby raise the combat layer at once; it lets go only when the last one has been quiet for a while
 let n=0;if(P&&g.foes&&!g.safe&&P.alive!==false)for(const f of g.foes)if(f.awake&&f.alive&&!f.hidden&&Math.hypot(f.x-P.x,f.z-P.z)<19)n+=f.elite||f.boss?3:1;
 if(forced)n=Math.max(n,4);calm=n?t:calm;const to=n?clamp(.55+n*.09,0,1):t-calm<2.6&&heat?Math.min(heat,.6):0;
 if(to!==heat&&cur&&!cur.name.startsWith('boss')){if(lay){ramp(lay,to,to>heat?.9:4.5);ramp(cur,1-.3*to,to>heat?.9:4.5);heat=to}}
 // near death the world goes dull and the heart is all there is
 const hp=P&&P.maxHp?P.hp/P.maxHp:1,low=P&&P.alive!==false&&!g.safe&&hp<.28&&!scene?1-hp/.28*.55:0;if(low!==sick){sick=low;lpM.frequency.setTargetAtTime(low?2600-1900*low:19000,t,low?.35:.8);lpS.frequency.setTargetAtTime(low?9000-3500*low:19000,t,.4)}
 if(low&&!g.paused&&t>beat){beat=t+1.12-.4*low;fire('heart',null,.7+.7*low,1)}
 // menus and speech: the music leans back
 const d=menu?.62:(talk=document.querySelector('.dlg')?1:0)?.6:1;if(d!==dim){dim=d;if(t>dkT)dk.gain.setTargetAtTime(d,t,.25)}
 if(++hush%25===0)trim()}
let menu=0,talk=0;
/* ---------- what the game tells us ---------- */
if(typeof window!=='undefined'){
 on('area',A=>{menu=talk=forced=0;const g=world(),bio=g.biome&&(g.biome.id||g.biome.snd);if(A&&A.boss&&ac)track('m_'+(BOSSMUS[A.r]||'boss1'),MUSIC[BOSSMUS[A.r]||'boss1'].len);remusic();const p=place();air(AMB[bio]?bio:AMB[p]?p:null)});
 on('bossIntro',f=>{const A=world().area||{};music(resolve(f&&f.d&&f.d.music)||BOSSMUS[A.r]||'boss1',{fade:.7})});
 on('boss',f=>{if(f){const A=world().area||{};if(!cur||!/^(boss|final)/.test(cur.name))music(BOSSMUS[A.r]||'boss1',{fade:.7})}});
 on('bossDead',()=>{music(null,{fade:1.2});setTimeout(()=>fire('victory',null,1,1),900);setTimeout(()=>{if(want===null)remusic({fade:6})},7000)});
 on('playerDied',()=>{music(null,{fade:.8});fire('die',null,1,1)});on('rise',()=>{fire('rise',null,1,1);if(want===null)remusic()});
 on('phase',()=>duck(.35,.7,.6));
 on('cleared',()=>fire('cleared',null,1,1));on('perfect',()=>fire('perfect',null,1,1));on('soulChoice',()=>fire('soul',null,1,1));
 on('soul',(id,k)=>fire(k==='r'?'soulRelease':'soulDevour',null,1,1));
 on('menu',()=>{menu=1});on('menuClosed',()=>{menu=0});on('say',()=>duck(.78,1.2,.8));on('combo',()=>duck(.6,.4))}
export const buzz=ms=>{if(S.opt.vib&&navigator.vibrate)try{navigator.vibrate(ms)}catch(e){}};
