// Dialogue: story scenes over a 3D set or over the live world.
//  talk(node|id, ctx) -> Promise<{node,choice,out}>   queued if something is already being said
//  node = {who, t | p:[beats], set, c:[choices] | fn, go, on(ctx), title, m:music name}
//   beat   = 'who|text' | [who,text,{a:clip, hold, cam:'wide'|castId|{x,y,z,tx,ty,tz}, do:[[castId,clip,{hold}],..]}]. No who = narration. {name} is the hero.
//   choice = {l:label, s:small print, k:KIND id (icon), req:()=>bool, rq:'why it is locked', f:(ctx)=>void|'result text'|[beats], go:node id|node|()=>id|'@town'|'@boss'|'@r.a', g:[tags]}
//   set    = SETS id or diorama options (gfx/studio.js). Leave it out to talk over the live world, camera on the speaker. Later nodes keep the set until one says set:null.
//  bark(castId,text): a passing line.  after(fn): run once the dialogue has closed (fights, travel).
//  TALK.castId = ()=>node|id : what someone says when tapped (emit('talk',castId,thing)).
//  emit('choice',{node,label,tags,lines}) fires on every pick; push 'who|text' into lines to add a reaction.
import {h,tap,icon,svg,$} from './dom.js';
import {closeScreen,isOpen} from './kit.js';
import {showHud,releaseInput} from './hud.js';
import {faceOf} from './icons3d.js';
import {CAST,KINGS} from '../data/cast.js';
import {FOE} from '../data/foes.js';
import {G} from '../sim/game.js';
import {S} from '../core/state.js';
import {heroSpec} from '../sim/hero.js';
import {diorama,studioOff} from '../gfx/studio.js';
import {loadPacks,makeActor} from '../gfx/assets.js';
import {stage,snapshot} from '../gfx/stage.js';
import {T,U} from '../gfx/mat.js';
import * as fx from '../gfx/fx.js';
import {TEX} from '../gfx/fx.js';
import {on,emit,esc,clamp,damp,angTo,turn,R,TAU,dist} from '../core/util.js';
import {sfx,buzz,music} from '../core/audio.js';
import {gains} from '../sim/story.js';
export const NODES={},TALK={},SETS={};
export const node=o=>Object.assign(NODES,o);
/* choice icons: what kind of thing you are about to do */
export const KIND={good:'dove',dark:'evil-eyes',fight:'crossed-swords',gold:'two-coins',wit:'brain',ask:'chat-bubble',vow:'shaking-hands',soul:'soul-vessel',sneak:'footprint',go:'journey',str:'muscle-up',fire:'burning-embers',sun:'sunrise',heart:'heart-inside',gift:'present',lock:'padlock'};
export const person=id=>{const C=CAST[id]||(FOE[id]&&{n:FOE[id].n,t:KINGS[id]?.t||FOE[id].title,spec:FOE[id].model,pack:[FOE[id].pack,...(FOE[id].packs||[])].filter(Boolean),foe:1,c:'#ffb27a'})||(KINGS[id]&&{c:'#ffb27a',...KINGS[id]})||null;return C&&id!=='hero'?C:id==='hero'?{n:S.name||'You',t:'Devourer',c:'#ffc86a',get spec(){return heroSpec(S,G.P?.form>0)},pack:[]}:C};
/* a whole creature fitted into a canvas: for everything that has no human face */
export function figure(spec,cv,{idle,zoom=1,top=0}={}){const A=makeActor(spec);A.loop(idle||(A.has('Idle_A')?'Idle_A':A.has('Idle')?'Idle':'Flying'));A.update(.4);A.root.rotation.y=.5;A.root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(A.root,true),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3()),r=top?z.y*top:Math.max(z.x,z.y)*.56/zoom;if(top)c.y=b.max.y-r*.9;const cam=new T.OrthographicCamera(-r,r,r,-r,.1,r*30);cam.position.set(c.x,c.y+r*.35,c.z+r*12);cam.lookAt(c.x,c.y,c.z);snapshot(A.root,cv,{cam});A.dispose()}
const val=(v,c)=>typeof v==='function'?v(c):v, sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fill=t=>String(t).replace(/\{name\}/g,()=>esc(S.name||'Ash'));
export const beat=b=>{if(typeof b==='string'){const m=b.match(/^([\w]*)\|/);return m?{who:m[1]||null,t:b.slice(m[0].length)}:{who:null,t:b}}if(Array.isArray(b))return{who:b[0]||null,t:b[1],...(b[2]||{})};return b};
export const beatsOf=(n,ctx)=>(n.p?val(n.p,ctx).filter(Boolean).map(beat):n.t!==undefined?[{who:n.who||null,t:val(n.t,ctx)}]:[]);
let ses=null;const Qu=[];
export const talking=()=>!!ses;
export const after=fn=>{ses?ses.af.push(fn):fn()};
export function talk(n,ctx={}){return new Promise(r=>{Qu.push([n,ctx,r]);if(!ses)pump()})}
async function pump(){while(Qu.length){const [n,c,r]=Qu.shift();let out=null;try{out=await run(n,c)}catch(e){console.error('talk '+(typeof n==='string'?n:n?.t||'')+': '+e.stack);shut()}r(out)}}
export const bark=(id,t)=>{const P=person(id);emit('say',P?P.n:id,t);sfx('blip_'+id,null,.7)};
on('talk',async(id,at)=>{const f=TALK[id];if(!f)return;const n=await f(at);if(n)talk(n,{at,id})});
/* ---------- session ---------- */
async function run(n,ctx){if(isOpen())closeScreen();releaseInput();showHud(false);
 const s=ses={ctx,af:[],set:undefined,o:null,D:null,cam:null,tgt:null,hush:0,extra:[],oldCine:stage.c.cine&&!stage.c.cine.mine?stage.c.cine:null,pp:G.paused,ps:G.scripted,ty:null,sh:.2,h:0,t:0};if(G.P){G.P.vx=G.P.vz=0;s.pa=G.P.ang}
 s.el=h('div.dlg',{on:{pointerdown:e=>e.stopPropagation(),click:()=>adv()}},s.cap=h('div.dcap'),s.skip=h('button.dskip',{'aria-label':'Skip ahead',tap:()=>{if(ses)ses.jump=1;adv()}},icon('fast-forward-button')),s.dp=h('div.dpn',s.hd=h('div.dhd',s.cv=h('canvas',{width:176,height:176}),h('div',s.nm=h('b'),s.tt=h('span'))),s.tx=h('p.dtx'),s.gn=h('div.dgn'),s.cs=h('div.dcs'),s.nx=h('i.dnx')),s.fade=h('div.dfd'));
 document.body.append(s.el);requestAnimationFrame(()=>s.el.classList.add('on'));s.last=performance.now();loopT();
 let id=n,out={node:null,choice:null,out:null};
 while(id&&ses===s){const nd=typeof id==='string'?NODES[id]:id;if(!nd){console.warn('no node',id);break}out.node=typeof id==='string'?id:null;if(out.node)S.seen['n_'+out.node]=1;
  if(nd.on)nd.on(ctx);if(nd.m)music(nd.m);await stageSet(nd);s.jump=0;const bs=beatsOf(nd,ctx),cs0=val(nd.c,ctx),cs=cs0&&pickC(cs0,ctx);
  for(let i=0;i<bs.length;i++){if(s.jump&&i<bs.length-1)continue;await say(bs[i],cs&&i===bs.length-1)}
  let nx=null;
  if(cs&&cs.length){const c=await choose(cs,ctx);out.choice=c.l;gains.length=0;const ev={node:out.node,label:c.l,tags:c.g||[],lines:[]};const res=c.f?c.f(ctx):null;const g=gains.splice(0);emit('choice',ev);const rb=[...(res?[].concat(res).map(beat):[]),...ev.lines.map(beat)];
   if(rb.length){for(let i=0;i<rb.length;i++)await say(rb[i],0,i===0?g:null)}else for(const x of g)s.af.push(()=>emit('toast',x.t,'#ffc86a'));nx=val(c.go,ctx)}
  else nx=val(nd.go,ctx);
  if(typeof nx==='string'&&nx[0]==='@'){out.out=nx;break}id=nx}
 const af=s.af;await close();for(const f of af)f();const o=out.out;if(o==='@town')emit('go',{town:1});else if(o==='@boss')emit('go',{r:G.area.r,boss:1});else if(/^@\d/.test(o||'')){const [r,a]=o.slice(1).split('.');emit('go',{r:+r,a:+a})}
 emit('talkEnd',out);return out}
function pickC(cs,ctx){const l=cs.filter(c=>!c.hide||!c.hide(ctx)).map(c=>({...c,l:c.l,s:val(c.s,ctx),go:c.go,ok:!c.req||!!c.req(ctx)}));while(l.length>4){let i=-1;for(let k=l.length-1;k>=0;k--)if(!l[k].ok){i=k;break}if(i<0)break;l.splice(i,1)}return l}
async function close(){const s=ses;if(!s)return;if(s.D){s.fade.classList.add('on');await sleep(220)}s.el.classList.remove('on');shut();setTimeout(()=>s.el.remove(),260)}
function shut(){const s=ses;if(!s)return;ses=null;for(const q of s.crowd||[])if(q.h)see(q.r,1);if(s.D||stage.studio)studioOff();for(const e of s.extra){e.A.dispose();fx.burst({x:e.x,y:.9,z:e.z,n:12,tex:[TEX.glow,TEX.flame],c:[0xffd080,0xff4a10],s:[.4,.05],life:[.3,.7],spd:[.5,2],up:[1,3]})}
 if(stage.c.cine){if(s.oldCine&&s.oldCine!==stage.c.cine&&!s.ctx.free){stage.c.cine=s.oldCine;s.oldCine.t=1;delete s.oldCine.out}else stage.c.cine.out=1}
 G.paused=s.pp;G.scripted=s.ps;showHud(true);if(s.el.isConnected)setTimeout(()=>s.el.remove(),400)}
/* ---------- where it plays ---------- */
async function stageSet(nd){const s=ses;const w=nd.set===undefined?(s.set===undefined?null:s.set):nd.set;if(s.set!==undefined&&w===s.set&&!nd.reset)return;const first=s.set===undefined;s.set=w;
 if(w){if(!first||G.level){s.fade.classList.add('on');await sleep(first?160:240)}G.paused=true;let o=val(typeof w==='string'?SETS[w]:w,s.ctx);o=s.o={...o,cam:fitCam({fov:36,x:0,y:1.9,z:7,tx:0,ty:1.05,tz:0,...o.cam},o),shift:s.sh};o.cast=(o.cast||[]).filter(Boolean).map(c=>{const P=person(c.id);return c.id==='hero'||CAST[c.id]&&!CAST[c.id].foe?c:{...c,spec:c.spec||P?.spec}});o.packs=[...(o.packs||[]),...o.cast.flatMap(c=>person(c.id)?.pack||[])];
  await loadPacks([...new Set(o.packs)]);s.D=await diorama(o);s.wide={...o.cam};s.cam={...o.cam};s.tgt={...o.cam};s.D.actors.forEach((A,i)=>dressUp(A,o.cast[i]));s.D.actors.push({update:dt=>studioCam(dt),dispose(){},id:'_'});if(o.dress)o.dress(s.D,{T});
  s.cap.innerHTML=nd.title?`<b>${nd.title}</b>${nd.sub?`<span>${nd.sub}</span>`:''}`:'';await sleep(60);s.fade.classList.remove('on')}
 else{if(s.D){s.fade.classList.add('on');await sleep(240);studioOff();s.D=null;s.o=null;s.fade.classList.remove('on')}if(G.safe){G.paused=s.pp;G.scripted=true}else G.paused=true;s.cap.innerHTML=''}}
/* pull the wide shot back until everyone fits a narrow phone */
function fitCam(c,o){const w=o.fit||Math.max(1.3,...(o.cast||[]).filter(Boolean).filter(q=>!q.far).map(q=>Math.abs((q.x||0)-c.tx)+.62)),as=Math.min(1.2,innerWidth/innerHeight),need=w/(Math.tan(c.fov*Math.PI/360)*as),dx=c.x-c.tx,dy=c.y-c.ty,dz=c.z-c.tz,d=Math.hypot(dx,dy,dz),k=Math.max(1,need/d);return{...c,x:c.tx+dx*k,y:c.ty+dy*k,z:c.tz+dz*k}}
/* flicker and small flames for people made of fire */
function dressUp(A,c={}){if(c.ghost)A.mat.u.uGhost.value=c.ghost;if(c.tint)A.mat.u.uTint.value.set(...c.tint);if(c.glow)A.mat.u.uGlow.value.set(...c.glow);if(c.id!=='ilyra')return;const n=34,p=new Float32Array(n*3),v=[];const col=new Float32Array(n*3);for(let i=0;i<n;i++)v.push({a:R(0,TAU),r:R(.05,.42),y:R(0,2.3),s:R(.7,1.7)});const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(col,3));const m=new T.Points(g,new T.PointsMaterial({size:.17,map:dot(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.frustumCulled=false;A.root.add(m);const L=new T.PointLight(0xff8a3a,5,5,1.7);L.position.set(.25,.95,1.5);A.root.add(L);const up=A.update;let t=0;A.update=dt=>{up(dt);t+=dt;L.intensity=2.3+Math.sin(t*11)*.5+Math.sin(t*17.3)*.4;A.mat.u.uGlow.value.set(.045+.03*Math.sin(t*9),.01,0);for(let i=0;i<n;i++){const q=v[i];q.y+=q.s*dt;if(q.y>2.5){q.y=.1;q.r=R(.05,.42)}const k=Math.max(0,1-q.y/2.5),r=q.r*(1.1-q.y*.32);p[i*3]=Math.sin(q.a+t*1.3)*r;p[i*3+1]=q.y;p[i*3+2]=Math.cos(q.a+t*1.3)*r-.05;const b=k*Math.min(1,q.y*2)*1.6;col[i*3]=b*1.6;col[i*3+1]=b*.55*k;col[i*3+2]=b*.12*k}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}}
let DOT=null;const dot=()=>{if(DOT)return DOT;const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.4,'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,32);return DOT=new T.CanvasTexture(c)};
export const dotTex=dot;
/* camera on a set: glide between a wide shot and whoever speaks */
function studioCam(dt){const s=ses;if(!s||!s.o)return;const k=dt>0?1-Math.exp(-3.1*dt):1,c=s.cam,g=s.tgt;s.t+=dt;for(const q in g)c[q]+=(g[q]-c[q])*k;const push=Math.min(1,s.t*.035)*.35,ox=c.tx-c.x,oy=c.ty-c.y,oz=c.tz-c.z,l=Math.hypot(ox,oy,oz)||1;Object.assign(s.o.cam,c,{x:c.x+ox/l*push,y:c.y+oy/l*push,z:c.z+oz/l*push});s.o.shift=s.sh;if(stage.studio)stage.studio.cam.fov=c.fov}
const tall=A=>(A.rig==='rig_l'?2.5:A.rig==='rig_m'?1.72:1.5)*A.root.scale.y;
/* close shot of A from the first angle where nobody and nothing stands in the way */
const ray=new T.Raycaster();
function shotOn(A){const s=ses,p=A.root.position,hh=tall(A),D=clamp(2.7+hh*1.9,4,11),a0=A.root.rotation.y*.42+(p.x>0?-.16:.16),t=new T.Vector3(p.x,p.y+hh*.78,p.z),low=new T.Vector3(p.x,p.y+hh*.42,p.z),v=new T.Vector3();let best=null;
 const solid=[];s.D.scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.isSkinnedMesh&&o.geometry.boundingSphere!==undefined&&!(o.material&&o.material.transparent)){let q=o,mine=0;while(q){if(s.D.actors.some(b=>b.root===q)){mine=1;break}q=q.parent}if(!mine)solid.push(o)}});
 for(const d of[0,.3,-.3,.6,-.6,.9,-.9]){const a=a0+d,x=p.x*.9+Math.sin(a)*D,z=p.z+Math.cos(a)*D;let bad=Math.abs(d)*.8;for(const B of s.D.actors){if(!B.root||B===A)continue;const b=B.root.position,dx=x-p.x,dz=z-p.z,l=dx*dx+dz*dz,k=((b.x-p.x)*dx+(b.z-p.z)*dz)/l;if(k<.02||k>1.15)continue;const g=Math.hypot(b.x-p.x-dx*k,b.z-p.z-dz*k),w=.62*Math.max(1,B.root.scale.y)+.22*k;if(g<w)bad+=4*(1-g/w)*(.6+k)}
  for(const q of[t,low]){v.set(x,p.y+hh*.98,z).sub(q);const l=v.length();ray.set(q,v.normalize());ray.near=.5;ray.far=l;try{if(ray.intersectObjects(solid,false).length)bad+=2.4}catch(e){}}
  if(!best||bad<best.bad-.01)best={bad,x,z}}
 return{x:best.x,y:p.y+hh*.98,z:best.z,tx:p.x*.94,ty:p.y+hh*.66,tz:p.z,fov:34}}
/* over the live world: find the speaker, or let Ilyra step out of the fire beside you */
const PEOPLE=new Map();export const stand=(id,o)=>PEOPLE.set(id,o);export const leave=id=>PEOPLE.delete(id);
function whereIs(id){const s=ses,c=s.ctx;if(!id)return null;if(id==='hero')return G.P;const e=s.extra.find(x=>x.id===id);if(e)return e;const p=PEOPLE.get(id);if(p&&(!p.A||p.A.root.parent))return p;const q=G.things.find(t=>t.folk&&t.id===id);if(q)return q.folk;const f=G.foes.find(f=>f.id===id||f.castId===id)||G.dead.find(f=>f.id===id);if(f&&f.A)return f;if(c.at&&(c.at.cast===id||c.id===id||id==='coals'))return c.at;const a=G.allies.find(a=>a.id===id);return a&&a.A?a:null}
async function bring(id){const s=ses,P=person(id),H=G.P;if(!P||!P.spec||!H||!G.level)return null;await loadPacks(['rig_m','rig_l',...(P.pack||[])]);if(ses!==s)return null;const o=s.main||s.ctx.at,b=o&&o!==H?angTo(H,o):Math.PI;let best=null;for(const q of[1.25,-1.25,2.2,-2.2,.7,-.7]){const x=H.x+Math.sin(b+q)*1.5,z=H.z+Math.cos(b+q)*1.5,d=G.level.D(x,z);if(!best||d>best.d&&best.d<.6)best={x,z,d}}
 const A=makeActor(P.spec);dressUp(A,{id});stage.scene.add(A.root);const y=G.level.height(best.x,best.z);A.root.position.set(best.x,y,best.z);A.loop(P.idle||'Idle_A');const e={id,A,x:best.x,z:best.z,y,ang:0,own:1};s.extra.push(e);sfx(id==='ilyra'?'ilyra_in':'appear',e);fx.ring({x:e.x,z:e.z,r:1.8,c:0xff9a3a,t:.45});fx.burst({x:e.x,y:.9,z:e.z,n:18,tex:[TEX.glow,TEX.flame],c:[0xffd080,0xff4a10],s:[.5,.05],life:[.3,.8],spd:[.5,2.4],up:[1,4]});return e}
/* how much stands between the camera and a point: walls, roofs, stalls, other people */
const pl=(yaw,pit,d)=>new T.Vector3(Math.sin(yaw)*Math.cos(pit)*d,Math.sin(pit)*d,Math.cos(yaw)*Math.cos(pit)*d);
function blocked(o,tl,yaw,pit,d,solid){let bad=0;const y=o.y||G.level.height(o.x,o.z),v=pl(yaw,pit,d),cx=Math.cos(yaw)*.5,cz=-Math.sin(yaw)*.5;for(const [h,k,w]of[[.82,0,1],[.45,0,1],[.8,1,.5],[.8,-1,.5],[.12,0,.4]]){const q=new T.Vector3(o.x+cx*k,y+tl*h,o.z+cz*k),u=new T.Vector3(o.x,y+tl*.6,o.z).add(v).sub(q);ray.set(q,u.clone().normalize());ray.near=.6;ray.far=u.length();try{if(ray.intersectObjects(solid,false).length)bad+=w}catch(e){}}return bad}
/* passers-by who walk between the camera and the speaker are not drawn while they are in the way */
const see=(r,v)=>r.traverse(o=>{if(o.isMesh||o.isPoints)v?o.layers.enable(0):o.layers.disable(0)});
function crowd(s){if(!s.crowd){const l=new Set();stage.scene.traverse(o=>{if(!o.isSkinnedMesh)return;let q=o;while(q.parent&&q.parent!==stage.scene&&q.parent!==G.level.group)q=q.parent;l.add(q)});s.crowd=[...l].map(r=>({r,h:0}))}const o=s.spk&&s.spk.x!==undefined?s.spk:s.main;if(!o)return;const c=stage.cam.position,dx=c.x-o.x,dz=c.z-o.z,l=dx*dx+dz*dz||1,keep=[G.P?.A?.root,o.A?.root,s.main?.A?.root,...s.extra.map(e=>e.A.root)];for(const q of s.crowd){const p=q.r.position,k=((p.x-o.x)*dx+(p.z-o.z)*dz)/l,g=Math.hypot(p.x-o.x-dx*k,p.z-o.z-dz*k),h=!keep.includes(q.r)&&k>.08&&k<1.2&&g<(q.h?1.25:1.05)?1:0;if(h!==q.h){q.h=h;see(q.r,!h)}}}
function worldShot(o,wide){const s=ses,H=G.P;if(!o)return;if(o!==H&&!o.own)s.main=o;const tl=Math.max(o.A&&/^rig_[ml]$/.test(o.A.rig)?tall(o.A):0,o.height||(o.A?0:1.6))||1.6;const ha=angTo(o,H);let yaw=o===H?.35:clamp(ha-(ha>0?1:-1)*1.05,-.8,.8),pit=.24;const m=wide?.5:o===H?0:.24,D=clamp(3.1+tl*1.9+(wide?1.6:0),5.2,20);
 if(s.shot&&s.shot.o===o){yaw=s.shot.yaw;pit=s.shot.pit}else{if(!s.solid){s.solid=[];G.level.group.updateMatrixWorld();G.level.group.traverse(q=>{if(q.isMesh&&q.visible&&!q.isSkinnedMesh&&!q.material?.transparent)s.solid.push(q)})}let best=null;for(const p of[.24,.42,.66,.95])for(const w of[yaw,-yaw*.8,yaw*.3,yaw>0?1.25:-1.25,2.3,-2.3]){const c=blocked(o,tl,w,p,D+1.2,s.solid)*2+(p-.24)*2+Math.abs(w-yaw)*.35+(o===H?0:Math.max(0,.62-Math.abs(Math.atan2(Math.sin(w-ha),Math.cos(w-ha))))*3);if(!best||c<best.c-.01)best={c,yaw:w,pit:p};if(best.c<.05)break}yaw=best.yaw;pit=best.pit;s.shot={o,yaw,pit}}
 const hd=Math.hypot(H.x-o.x,H.z-o.z)||1,mm=wide?m:Math.min(m,(.35+tl*.16)/hd);const g={x:o.x+(H.x-o.x)*mm,z:o.z+(H.z-o.z)*mm,ey:(o.y||G.level.height(o.x,o.z))+(o.fly||0)+tl*.62,d:D,pitch:pit,yaw,in:.75,k:0,spin:.012};
 const c=stage.c.cine;if(c&&c.mine){s.wt=g;if(!c.live)Object.assign(c,g)}else{stage.c.cine={mine:1,...g,y:g.ey,t:0};s.wt=g}}
function worldCam(dt){const s=ses,c=stage.c.cine,g=s.wt;if(!c||!g)return;const k=1-Math.exp(-3.4*dt);for(const q of['x','z','d','pitch','yaw'])c[q]+=(g[q]-c[q])*k;const y=g.ey-.808*c.d*s.sh;c.y=c.y===undefined?y:c.y+(y-c.y)*(1-Math.exp(-5*dt));c.live=1}
/* ---------- frame ---------- */
function loopT(){const s=ses;if(!s)return;requestAnimationFrame(loopT);const n=performance.now();tick(Math.min(.05,(n-s.last)/1000));s.last=n}
export function tick(dt){const s=ses;if(!s)return;const hp=s.dp.offsetHeight/innerHeight;s.sh=damp(s.sh,clamp(hp/2,.12,.34),6,dt);
 if(s.tp){s.tp(dt)}
 if(!s.D&&G.level){worldCam(dt);crowd(s);const H=G.P;for(const e of s.extra){e.A.update(dt);const b=s.spk&&s.spk!==e&&s.spk.x!==undefined?s.spk:H;e.ang=turn(e.ang||0,angTo(e,b),dt*5);e.A.root.rotation.y=e.ang;const y=e.y+.12+Math.sin(performance.now()*.002)*.05;if(e.id==='ilyra')e.A.root.position.y=y}
  const m=s.spk&&s.spk!==H?s.spk:s.main;if(H&&m&&H.A){H.ang=turn(H.ang,angTo(H,m),dt*6);H.A.root.rotation.y=H.ang}
  if(G.paused){U.uTime.value+=dt;if(H&&H.A){H.A.loop(H.idleN);H.A.update(dt)}fx.updateFx(dt);for(const t of G.things)if(t.update&&H&&dist(t,H)<16)t.update(dt);const f=s.main;if(f&&f.A&&f.d)f.A.update(dt)}}}
/* ---------- a line ---------- */
let tapR=null;const adv=()=>{if(tapR)tapR()};
async function say(b,hold,gn){const s=ses;if(!s)return;const P=b.who?person(b.who):null;if(P&&P.pack)await loadPacks(['rig_m','rig_l',...P.pack]);if(ses!==s)return;
 // who is in frame
 if(s.D){const A=b.who&&s.D.by(b.who);s.spk=A||null;s.t=0;if(b.cam&&typeof b.cam==='object')s.tgt={...s.wide,...b.cam};else if(b.cam==='wide'||!A&&!b.cam)s.tgt={...s.wide};else{const Q=b.cam?s.D.by(b.cam):A;s.tgt=Q?shotOn(Q):{...s.wide}}gest(A,P,b);for(const d of b.do||[]){const Q=s.D.by(d[0]);if(Q)Q.shot(d[1],{fade:.2,out:.25,...(d[2]||{})})}}
 else if(G.level){let o=whereIs(b.who);if(!o&&b.who&&P&&P.spec&&b.who!=='hero')o=await bring(b.who);if(ses!==s)return;s.spk=o||s.spk;if(o)worldShot(o,b.cam==='wide');else if(!stage.c.cine||!stage.c.cine.mine)worldShot(s.ctx.at&&s.ctx.at.x!==undefined?s.ctx.at:G.P,1);if(o&&o.A)gest(o.A,P,b)}
 // panel
 s.hd.className='dhd'+(P?'':' off');s.dp.classList.toggle('nar',!P);s.dp.classList.toggle('noface',!!P&&!P.spec);if(P&&s.face!==b.who){s.face=b.who;s.nm.textContent=P.n;s.tt.textContent=P.t||'';s.nm.style.color=P.c||'#ffc86a';const g=s.cv.getContext('2d');g.clearRect(0,0,176,176);if(P.spec)try{if(P.spec.rig&&!/^rig_[ml]$/.test(P.spec.rig))figure(P.spec,s.cv,{idle:FOE[b.who]?.anim?.idle,zoom:1.25});else if(FOE[b.who]?.rank==='boss')figure(P.spec,s.cv,{idle:FOE[b.who].anim?.idle,top:.3});else faceOf(CAST[b.who]&&b.who!=='hero'?b.who:P.spec,s.cv)}catch(e){console.warn('face',b.who,e.message)}s.hd.classList.add('dhin')}
 if(!P)s.face=null;s.dp.classList.add('rdy');s.cs.replaceChildren();s.gn.replaceChildren();s.nx.className='dnx';if(b.fx)b.fx(s);
 await type(fill(b.t),b.who,s);if(ses!==s)return;
 if(gn&&gn.length){s.gn.replaceChildren(...gn.map((x,i)=>h('div'+(x.c?'.'+x.c:''),{style:{animationDelay:i*.12+'s'}},icon(x.icon||'upgrade'),h('span',x.t))));sfx('gain')}
 if(hold)return;s.nx.className='dnx on';await new Promise(r=>{tapR=r});tapR=null}
function gest(A,P,b){if(!A||!A.shot)return;const l=b.a?[b.a]:P&&P.talk;if(!l||(!b.a&&Math.random()<.35))return;const c=l[Math.random()*l.length|0];if(A.has(c))A.shot(c,{fade:.22,out:.3,hold:!!b.hold})}
/* typewriter without reflow: the whole line is laid out, letters appear in place */
function type(html,who,s){return new Promise(res=>{const box=s.tx;box.innerHTML='<span class="ln">'+html+'</span>';const nodes=[];const walk=n=>{for(const c of[...n.childNodes])if(c.nodeType===3){const t=c.textContent,a=document.createTextNode(''),b=document.createElement('s');b.textContent=t;c.replaceWith(a,b);nodes.push([a,b,t])}else walk(c)};walk(box);
 const L=nodes.reduce((a,n)=>a+n[2].length,0),flat=nodes.map(n=>n[2]).join('');let n=0,acc=0,wt=0,bl=0;const show=k=>{let q=k;for(const [a,b,t]of nodes){const m=clamp(q,0,t.length);if(a.length!==m){a.textContent=t.slice(0,m);b.textContent=t.slice(m)}q-=t.length}};
 const fin=()=>{s.tp=null;tapR=null;show(L);res()};if(s.jump){fin();return}tapR=fin;
 s.tp=dt=>{wt-=dt;if(wt>0)return;acc+=dt*52;while(acc>=1&&n<L){acc--;const ch=flat[n++];if(/[.!?…]/.test(ch)&&/[\s”"]/.test(flat[n]||''))wt=.24;else if(/[,:;]/.test(ch))wt=.09;if(/\w/.test(ch)&&(bl++%3===0))sfx(who?'blip_'+who:'blip_page',null,who?.55:.3);if(wt>0){acc=0;break}}show(n);if(n>=L)fin()}})}
/* ---------- choices ---------- */
function choose(cs,ctx){const s=ses;return new Promise(res=>{let done=0;const t0=performance.now();s.dp.classList.toggle('many',cs.length>3);s.cs.replaceChildren(...cs.map((c,i)=>h('button.dch'+(c.ok?'':'.no')+(c.k?'.k-'+c.k:''),{'aria-disabled':c.ok?null:'true',style:{animationDelay:i*.05+'s'},tap:e=>{const b=e.currentTarget;if(done||performance.now()-t0<220)return;if(!c.ok){sfx('deny');b.classList.remove('shk');void b.offsetWidth;b.classList.add('shk');return}done=1;sfx('choose');buzz(12);b.classList.add('pk');s.cs.classList.add('gone');setTimeout(()=>{s.cs.classList.remove('gone');s.cs.replaceChildren();res(c)},240)}},icon(c.ok?KIND[c.k]||KIND.ask:'padlock'),h('span',h('b',c.l),(c.ok?c.s:c.rq||c.s)?h('small',c.ok?c.s:'Locked: '+(c.rq||'')):''))));s.cs.scrollTop=0;sfx('choices')})}
if(typeof window!=='undefined')window.DLG={talk,NODES,TALK,SETS,get ses(){return ses},adv,tick,person,beatsOf};
