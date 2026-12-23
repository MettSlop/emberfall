// The Gravecaller's host: what you slay gets up and fights for you, with a candle on its skull that burns lower as it loses Life.
// host() = the dead standing now. raise(o) -> one more, or null when there is no room. cap() = how many you may lead. S.host keeps them between areas ({k kind, v foes seen falling, n name}).
// The kind follows the foe: beasts come back as hounds, archers as archers, elites as brutes (one at a time), all others as footmen. After VET foes seen falling a dead is promoted: 35% more damage and Life, better kit.
// Skills move them by hand: set a.held (seconds, refreshed every step) and place them yourself, a.away=1 takes them off the field (sim, targets and picture) until sent back with a.back(x,z).
// Stats: raiseN (places), raiseHp (% Life), minion (% damage). Mechanics may hook raise(a,n,foe), fallen(a,n), promote(a,n).
import {T} from '../gfx/mat.js';
import {G} from './game.js';
import {S,save} from '../core/state.js';
import {Ally} from './allies.js';
import {STAT} from './stats.js';
import {mech,hook,mx} from './mech.js';
import {hit,inShape} from './combat.js';
import {BASE_PACKS} from './area.js';
import {POWER} from '../data/powers.js';
import {TURNS} from '../data/turns.js';
import {makeActor,geo,loadPacks} from '../gfx/assets.js';
import * as fx from '../gfx/fx.js';
import {TEX,put,play,chips,licks} from '../gfx/fx.js';
import {MAT} from '../gfx/spells3d.js';
import {run,gather,glyph,puff} from './skillkit.js';
import {R,TAU,dist,angTo,clamp,chance,pick,damp,emit,on} from '../core/util.js';
import {sfx} from '../core/audio.js';
STAT.raiseN??=['more risen dead at once'];STAT.raiseHp??=['Life of your risen dead','%'];
const {sin,cos,PI,hypot}=Math,NEED=['gv','ch_r2','cr_wolf'],VET=8;
const C=(...h)=>h.map(c=>new T.Color(c));
MAT.bone={...MAT.metal,c:C(0xc8b8a8,0x8a86a4,0x3c3030,0),k:.12};MAT.bviolet={...MAT.metal,c:C(0xa45cff,0x7a68b0,0x2c1648,0),k:.2};MAT.bfrost={...MAT.metal,c:C(0x7fd0ff,0x86a4c8,0x1c3450,0),k:.24};
MAT.tallow={...MAT.fire,c:C(0xffffff,0xffe6a4,0x9a7038,0x1c140c),k:1.05,amp:.2,fq:2.3};MAT.wake={...MAT.soul,k:1.25,amp:.2};MAT.drown={...MAT.blue,c:C(0xf4ffff,0x86d8ff,0x2a62c8,0x081428),amp:.22};
/* how a calling's dead look: flame, bone material, colours, tint of the body, light in the eyes */
export const LIVERY={marshal:{el:'shadow',fl:'wake',mt:'bviolet',c:0xb070ff,c2:0x3a1470,tint:[.5,.42,.64,.45],glow:[.02,.005,.04],eye:[205,150,255]},bonewright:{el:'phys',fl:'tallow',mt:'bone',c:0xffe2a4,c2:0x6a4a2a,tint:[.62,.56,.47,.45],glow:[.015,.012,.006],eye:[255,226,160]},ferryman:{el:'frost',fl:'drown',mt:'bfrost',c:0x86d8ff,c2:0x1a4a8a,tint:[.42,.6,.78,.4],glow:[.004,.02,.04],eye:[150,226,255]}};
export const liv=()=>LIVERY[S.path]||LIVERY.marshal;
export const isGrave=()=>S.origin==='grave';
/* No Rest, the class power, is burning */
export const noRest=()=>isGrave()&&G.P?.form>0;
export const host=()=>G.allies.filter(a=>a.host&&a.alive&&!a.away);
export const cap=()=>Math.min(10,3+(S.lv>=6)+(S.lv>=14)+(S.lv>=24)+(S.path==='marshal')+Math.floor(G.P?.s.raiseN||0))+(noRest()?S.turn==='allup'?5:3:0);
let coming=0;
/* ===================== models: every dead is one skinned mesh, weapon and candle melted in ===================== */
const GEO=new Map(),pool={};
const V=new T.Vector3(),N=new T.Vector3();
/* add:[{b bone, m mesh, scale, rot, pos, fn paint} | {top:bone, m, scale} on the crown of the head | {at:bone, off, rot, scale} beside a bone, in the space of the standing figure] */
export function weld(spec,add,key){const A=makeActor(spec),sk=A.mesh.skeleton;let w=GEO.get(key);
 if(!w){const k=A.root.scale.x;A.root.scale.setScalar(1);A.root.updateMatrixWorld(true);const g=A.mesh.geometry,at=n=>g.attributes[n].array,p=[...at('position')],parts=[];let anchor=null,nv=g.attributes.position.count,ni=g.index.count;const nv0=nv;
  for(const o of add){const bn=A.bones[o.b||o.top||o.at],i=sk.bones.indexOf(bn),M=new T.Matrix4();if(i<0)continue;const g2=geo(o.m,o.key||'',o.fn);
   if(o.top){const B=new T.Matrix4().multiplyMatrices(bn.matrixWorld,sk.boneInverses[i]),J=at('skinIndex'),W=at('skinWeight');let ty=-1e9,sx=0,sz=0,n=0;const L=[];for(let v=0;v<nv0;v++)if(J[v*4]===i&&W[v*4]>120||J[v*4+1]===i&&W[v*4+1]>120){V.set(p[v*3],p[v*3+1],p[v*3+2]).applyMatrix4(B);L.push(V.x,V.y,V.z);sx+=V.x;sz+=V.z;n++}
     sx/=n||1;sz=sz/(n||1)+(o.dz||0);const rad=o.rad||.16;for(let q=0;q<L.length;q+=3)if(hypot(L[q]-sx,L[q+2]-sz)<rad)ty=Math.max(ty,L[q+1]);M.makeTranslation(sx,ty-.03+(o.dy||0),sz).multiply(new T.Matrix4().makeScale(o.scale,o.scale,o.scale)).premultiply(B.clone().invert());
     anchor={b:o.top,v:new T.Vector3(sx,ty+.36*o.scale,sz).applyMatrix4(bn.matrixWorld.clone().invert())}}
   else if(o.at){const B=new T.Matrix4().multiplyMatrices(bn.matrixWorld,sk.boneInverses[i]);V.setFromMatrixPosition(bn.matrixWorld);M.compose(new T.Vector3(V.x+o.off[0],V.y+o.off[1],V.z+o.off[2]),new T.Quaternion().setFromEuler(new T.Euler(...o.rot,'YXZ')),new T.Vector3().setScalar(o.scale)).premultiply(B.invert())}
   else M.compose(new T.Vector3(...(o.pos||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.rot||[0,0,0]),'XYZ')),new T.Vector3().setScalar(o.scale||1)).premultiply(sk.boneInverses[i].clone().invert());
   parts.push({g2,M,NM:new T.Matrix3().getNormalMatrix(M),i});nv+=g2.attributes.position.count;ni+=g2.index.count}
  const P2=new Float32Array(nv*3),n2=new Int8Array(nv*4),c2=new Uint8Array(nv*4),s2=new Uint8Array(nv*4),j2=new Uint8Array(nv*4),w2=new Uint8Array(nv*4),x2=nv>65535?new Uint32Array(ni):new Uint16Array(ni);P2.set(p);n2.set(at('normal'));c2.set(at('color'));s2.set(at('sf'));j2.set(at('skinIndex'));w2.set(at('skinWeight'));x2.set(g.index.array);let a=nv0,b=g.index.count;
  for(const {g2,M,NM,i}of parts){const q=g2.attributes,n=q.position.count;for(let v=0;v<n;v++){V.fromBufferAttribute(q.position,v).applyMatrix4(M).toArray(P2,(a+v)*3);N.set(q.normal.array[v*4],q.normal.array[v*4+1],q.normal.array[v*4+2]).applyMatrix3(NM).normalize();n2[(a+v)*4]=N.x*127;n2[(a+v)*4+1]=N.y*127;n2[(a+v)*4+2]=N.z*127;j2[(a+v)*4]=i;w2[(a+v)*4]=255}c2.set(q.color.array,a*4);if(q.sf)s2.set(q.sf.array,a*4);const ix=g2.index.array;for(let v=0;v<ix.length;v++)x2[b+v]=ix[v]+a;a+=n;b+=ix.length}
  const o=new T.BufferGeometry(),set=(n,arr,s,nm)=>o.setAttribute(n,new T.BufferAttribute(arr,s,nm));set('position',P2,3);set('normal',n2,4,true);set('color',c2,4,true);set('sf',s2,4);set('skinIndex',j2,4);set('skinWeight',w2,4,true);o.setIndex(new T.BufferAttribute(x2,1));o.boundingSphere=g.boundingSphere;GEO.set(key,w={g:o,anchor});A.root.scale.setScalar(k)}
 A.mesh.geometry=w.g;A.anchor=w.anchor;return A}
const sat=(r,g,b)=>{const M=Math.max(r,g,b);return M?(M-Math.min(r,g,b))/M:0};
/* old cloth and bone in the calling's colours; light surfaces stay bone */
const cloth=(L,k)=>({key:'gv'+L.el+k,fn:(r,g,b,x,y,z)=>{const l=(r*.3+g*.59+b*.11)/255;if(sat(r,g,b)<.3||l>.62)return null;const c=[L.c>>16&255,L.c>>8&255,L.c&255],q=.16+l*.9;return[c[0]*q*.8+18,c[1]*q*.8+14,c[2]*q*.8+18]}});
const eyes=L=>({key:'ey'+L.el,fn:()=>[...L.eye,235]});
const ivory={key:'gvivo',fn:(r,g,b,x,y,z)=>{const l=(r*.3+g*.59+b*.11)/255,k=.42+l*1.05;return[Math.min(255,222*k),Math.min(255,206*k),Math.min(255,172*k)]}};
const each=(L,n,l)=>Object.fromEntries(l.map(p=>[n+'/'+p,/Eyes/.test(p)?eyes(L):cloth(L,n)])),WAX={top:'head',m:'gv_wax',scale:.62};
/* how a dead looks, by kind and rank */
const LOOK={
 blade:(L,v)=>v?{s:{parts:'skeleton_warrior',each:each(L,'skeleton_warrior',['Body','Cloak','Helmet','Eyes','ArmLeft','ArmRight','LegLeft','LegRight']),scale:.92},w:[{b:'handslot.r',m:'Skeleton_Blade',scale:1.12},{b:'handslot.l',m:'Skeleton_Shield_Large_A',scale:.94},{...WAX,scale:.7}]}:{s:{parts:'skeleton_minion',each:each(L,'skeleton_minion',['Body','Cloak','Eyes']),scale:.84},w:[{b:'handslot.r',m:'Skeleton_Blade'},WAX]},
 bow:(L,v)=>({s:{parts:'skeleton_rogue',skip:v?null:/Hood|Cape/,each:each(L,'skeleton_rogue',['Body','Hood','Cape','Eyes']),scale:v?.92:.84},w:[{b:'handslot.l',m:'bow_B_withString',scale:v?1.1:1},WAX]}),
 hound:(L,v)=>({s:{rig:'cr_wolf',parts:'wolf',paint:ivory,scale:v?.6:.52},w:[{top:'Head',m:'gv_wax',scale:.62,rad:.3},...['Torso','Torso2','Torso3'].flatMap((b,i)=>[-1,1].map(d=>({at:b,m:'gv_fang',scale:.62-.05*i,off:[d*.14,.1,0],rot:[-.2,d*1.75,0]})))]}),
 brute:(L,v)=>({s:{rig:'rig_l',parts:'skeleton_golem',each:each(L,'skeleton_golem',['Body','Eyes']),scale:v?.72:.64},w:[{top:'head',m:'gv_wax',scale:1.1,rad:.4},{b:'handslot.r',m:'gv_chip',scale:2.6,pos:[0,.7,0]}]})};
const lookKey=(k,v)=>k+(v?1:0)+liv().el;
export function deadActor(k,v){const key=lookKey(k,v),l=pool[key];let A=l&&l.pop();const L=liv();
 if(A){A.mixer.stopAllAction();A.cur=A.one=null;A.root.visible=true;A.root.rotation.set(0,0,0);const u=A.mat.u;u.uDis.value=u.uGhost.value=u.uFlash.value=0}
 else{const q=LOOK[k](L,v);A=weld(q.s,q.w,key);A.pk=key}
 A.mesh.castShadow=k==='brute';A.mat.u.uTint.value.set(...L.tint);A.mat.u.uGlow.value.set(...L.glow);return A}
const stash=A=>{const l=pool[A.pk]||(pool[A.pk]=[]);if(A.pk&&l.length<4){A.root.removeFromParent();l.push(A)}else A.dispose()};
/* ===================== the dead ===================== */
const KD={
 blade:{hp:.32,atk:.25,spd:6.7,kind:'melee',idle:'Skeletons_Idle',h:1.8,lure:1.1,say:'Footman'},
 bow:{hp:.24,atk:.27,spd:6.2,kind:'bow',keep:6,h:1.8,lure:1.7,say:'Archer'},
 hound:{hp:.27,atk:.28,spd:8.2,kind:'beast',h:1.2,r:.45,lure:1.05,basic:{cd:.95,lunge:2.2},say:'Hound'},
 brute:{hp:.78,atk:.44,spd:5.6,kind:'giant',h:2.4,r:.65,mass:6,lure:.8,armor:.4,say:'Brute'}};
const NAMES='Nib,Old Tam,Gristle,Marrow,Pip,Aunt Sedge,Rattle,Knuckle,Bede,Wormwood,Half Jack,Molly Bones,Stub,Crook,Thimble,Sexton,Barrow,Hob,Uncle Loam,Tess,Widow Clay,Short Will,Mutter,Dab,Cousin Ash,Tolly,Grim Nan,Peat,Ditch,Yew'.split(',');
const freeName=()=>{const u=new Set(G.allies.map(a=>a.n));return pick(NAMES.filter(n=>!u.has(n)))||'Someone'};
/* places behind you, never between you and the camera */
const spot=(a,P)=>{const l=host(),n=l.length,i=Math.max(0,l.indexOf(a)),f=Math.min(5,n),r2=i>=f,c=r2?n-f:f,j=r2?i-f:i,g=P.ang+PI+(c>1?(j/(c-1)-.5)*(r2?2.2:2.7):.4),q=r2?3.2:2.2;let x=P.x+sin(g)*q,z=P.z+cos(g)*q;if(z>P.z+.6&&Math.abs(x-P.x)<1.7){x=P.x+(x<P.x||x===P.x&&i&1?-1:1)*(1.9+.5*(i>>1));z=P.z+.4}return[x,z]};
export class Dead extends Ally{
 constructor(o){const K=KD[o.k]||KD.blade;super({...K,...o,basic:{...(K.basic||{}),c:liv().c},model:{make:()=>deadActor(o.k,(o.v||0)>=VET),rig:o.k==='hound'?'cr_wolf':o.k==='brute'?'rig_l':'rig_m'},follow:1,brave:1,bar:0,spot,cls:null,el:liv().el});
  this.host=1;this.k=o.k;this.v=o.v||0;this.held=0;this.away=0;this.gh=0;this.wick=0;this.seed=Math.random();this.hp=this.maxHp}
 get vet(){return(this.v??this.o.v??0)>=VET}
 scale(){const s=G.P.s;this.maxHp=Math.max(20,G.P.maxHp*this.hpK*(1+(s.minion||0)/250)*(1+(s.raiseHp||0)/100)*(this.vet?1.35:1)*(this.big?.hp||1))}
 /* they strike with the better of your weapon and your spells, and carry two thirds of what makes you strong */
 h(m=1,o={}){const s=G.P.s,w=s.weapon*(100+(s.attack||0))>s.spellB*(100+(s.spell||0)),b=(w?s.weapon:s.spellB)/(s.spellB*1.15);return super.h(m*b*(this.vet?1.35:1)*(this.big?.dmg||1)*(noRest()?1.3:1),{inc:(w?s.attack||0:s.spell||0)*.65+(s[this.basic.el]||0)*.5,...(S.path==='ferryman'?{st:{chill:.12}}:{}),...o})}
 lure(f){return this.untgt||this.held>0?99:super.lure(f)*(this.big?.lure||1)}
 hurt(d,o={}){if(this.held>0||this.away)return;if(noRest()||this.ward>G.time){this.flash(liv().c);return}super.hurt(d*(this.big?.arm||1),o)}
 bars(){}
 update(dt){if(this.gone)return;if(this.away)return void(this.t+=dt);
  if(this.up>0){this.up-=dt;const k=1-Math.max(0,this.up)/this.upT;this.sink=this.upH*(1-Math.min(1,k*1.5))**2;this.iframe=.2;this.anim(dt);this.place();return this.see(dt)}
  this.sink=0;if(this.held>0){this.held-=dt;this.t+=dt;this.iframe=.15;this.tgt=null;this.act=null;this.anim(dt);return this.see(dt)}
  const q=(noRest()?.4:0)+(this.quick>G.time?.35:0);if(q)this.cd-=dt*q;this.spd=(this.o.spd||6.3)*(1+q*.5);super.update(dt);if(this.big&&this.big.t<G.time)this.demote();if(!this.gone)this.see(dt)}
 /* see-through while they stand on a marked attack, or before you or a foe that winds up */
 see(dt){if(!this.A)return;if((this.seT=(this.seT||0)-dt)<=0){this.seT=.12;const P=G.P,g=this.height/1.8;let w=this.z>P.z&&this.z-P.z<1.2+.9*g&&Math.abs(this.x-P.x)<.45+.45*g?.42+.08*g:0;const me={x:this.x,z:this.z,r:.5};for(const f of G.foes){const c=f.cur;if(!c||c.done||!f.alive)continue;if(this.z>f.z&&this.z-f.z<1.3+.9*g&&Math.abs(this.x-f.x)<.5+.5*g){w=.5;break}if(c.s&&c.s.shape&&c.tele&&c.tele.length){const p=f.origin(c.s,c);if(inShape({...c.s,x:p.x,z:p.z,ang:c.ang},me)){w=.5;break}}}this.ghW=w}
  this.gh=damp(this.gh,this.ghW||0,9,dt);this.A.mat.u.uGhost.value=this.gh<.12?0:this.gh}
 /* taken off the field by a skill, and put back */
 leave(){this.away=1;this.act=null;this.tgt=null;this.untgt=1;if(this.A)this.A.root.visible=false}
 back(x,z,o={}){this.away=0;this.untgt=0;this.held=0;this.fly=0;if(this.A)this.A.root.visible=true;if(x!==undefined){this.at(x,z);G.level.resolve(this,this.r);this.place()}if(o.rise!==0)this.climb(o.t||.5);return this}
 climb(t=.8){this.up=this.upT=t;this.upH=this.height*1.05;if(!this.A)return;const a=['Skeletons_Awaken_Floor','Spawn_Ground'].find(n=>this.A.has(n));if(a&&t>=.7){this.upH=.3;this.A.shot(a,{dur:t,fade:0})}else this.A.shot(this.A.has('Skeletons_Taunt')?'Skeletons_Taunt':'Gallop_Jump',{dur:t})}
 mend(k){if(this.alive)this.hp=Math.min(this.maxHp,this.hp+this.maxHp*k)}
 wear(){if(this.gone||!this.A)return;const o=this.A,v=o.root.visible;stash(o);this.model(deadActor(this.k,this.vet));this.A.root.visible=v;this.size();this.A.loop(this.idleN)}
 size(){const k=this.big?.size||1;if(this.A)this.A.mesh.castShadow=k>1||this.k==='brute';if(this.A)this.A.root.scale.setScalar((LOOK[this.k](liv(),this.vet).s.scale)*k)}
 promote(q){if(this.vet||this.gone)return;this.v=VET;this.wear();const k=this.hp/this.maxHp;this.scale();this.hp=this.maxHp*Math.max(k,.7);const L=liv();fx.ring({x:this.x,z:this.z,r:1.9,c:L.c,t:.5});licks(4,.7,i=>({x:this.x+sin(i*1.57)*.55,z:this.z+cos(i*1.57)*.55}),{mt:L.fl,h:[.7,1.2]});if(!q)fx.num(this.x,this.height+.9,this.z,this.n+' is promoted',{c:L.c,size:16,t:1.3});sfx('levelup',this,.35);keep();hook('promote',this)}
 /* a captain: {t until, size, dmg, hp, arm, lure, blow(a,T,g)} */
 lift(b){const k=this.hp/this.maxHp;this.big=b;this.scale();this.hp=this.maxHp*Math.max(k,b.hp>1?1:k);this.size()}
 demote(){const b=this.big;if(!b)return;this.big=null;const k=this.hp/this.maxHp;this.scale();this.hp=this.maxHp*Math.min(1,k*1.4);this.size();b.end&&b.end(this)}
 swing(t){if(this.big?.blow)return this.big.blow(this,t);super.swing(t);if(this.k==='bow'&&this.vet&&t)G.later(.34,()=>{if(this.alive&&this.A&&t.alive)this.fire(angTo(this,t)+R(-.12,.12),{},this.basic.m*.6)})}
 end(dead){if(this.gone)return;const b=this.big;this.big=null;if(dead&&dead!==2){const L=liv();chips('gv_chip',L.mt,this.x,this.z,{n:5,s:[.22,.42],spd:[1,4],up:[2,5],life:[.7,1.2],y:.7});puff(this.x,this.z,[0xb0a498,0x2a2226],7,{y:.6,s:.8});sfx('boneDown',this,.7);if(S.path==='bonewright'&&isGrave())splinter(this.x,this.z,1.1,2.5)}
  super.end(2);if(b&&b.end)b.end(this);keep();if(dead)hook('fallen',this)}
 remove(){if(this.A){const A=this.A;this.A=null;stash(A)}}}
/* a burst of bone, scaled like a blow of the dead */
export function splinter(x,z,m,r=2.6,o={}){const s=G.P.s,L=liv(),w=s.weapon*(100+(s.attack||0))>s.spellB*(100+(s.spell||0)),b=(w?s.weapon:s.spellB)/(s.spellB*1.15),l=[];chips('gv_chip',L.mt,x,z,{n:7,s:[.2,.42],spd:[4,9],up:[2,6],life:[.4,.8],y:.7,al:0});fx.ring({x,z,r:r*s.aoeM,c:L.c,t:.28});
 for(const f of[...G.foes])if(f.alive&&inShape({x,z,r:r*s.aoeM},f)){hit(f,{m:m*b,ally:1,src:G.P,el:L.el,tags:['minion','area'],inc:(w?s.attack||0:s.spell||0)*.65,kb:2,stag:2,ang:Math.atan2(f.x-x,f.z-z),proc:1,...o});l.push(f)}return l}
/* ===================== raising ===================== */
export const room=(over=0)=>cap()+over-host().length-G.allies.filter(a=>a.host&&a.away&&!a.gone).length-coming;
const BR=()=>G.allies.some(a=>a.host&&a.k==='brute'&&!a.gone);
/* what a slain foe comes back as */
export const kindOf=f=>f.elite?'brute':/^cr_/.test(f.d?.model?.rig||'')&&!f.boss?'hound':f.d?.keep?'bow':'blade';
export function graveFx(x,z,k=1){const L=liv();fx.slabs(x,z,.62*k,.95,{n:8,heat:0,k:.85});fx.decal({x,z,r:1.5*k,tex:TEX.magic2,c:L.c,add:1,t:1,spin:1.4,a:.8,fadeIn:.08});fx.im&&play(.45,q=>fx.im(x,G.level.height(x,z)+.5,z,2.6*k*(1-q*.4),TEX.glow,L.c,.6*(1-q)));licks(3,.65,i=>({x:x+sin(i*2.1)*.45*k,z:z+cos(i*2.1)*.45*k}),{mt:L.fl,h:[.8,1.35]});fx.burst({x,y:.15,z,n:8,tex:[TEX.dirt,TEX.smoke],c:[0x6a5a54,0x1c1618],s:[.35,.9],life:[.35,.7],spd:[1,3.4],up:[1.5,4],grav:11,add:0,a:.8})}
/* raise({x,z,k,v,n,over extra places,life seconds,quiet,by}) */
export function raise(o={}){const P=G.P;if(!P||!G.level||!isGrave()&&!o.any||!ready)return null;if(!o.restore&&room(o.over||0)<=0)return null;let k=o.k||'blade';if(k==='brute'&&BR()&&!o.many)k='blade',o.v=Math.max(o.v||0,VET);
 const b=o.by||P;let x=o.x??P.x+R(-2,2),z=o.z??P.z+R(-2,2);if(!G.level.los(b.x,b.z,x,z)){x=b.x;z=b.z} // never behind a wall
 const a=G.ally({cls:Dead,k,v:o.v||0,n:o.n||freeName(),x,z,ang:o.ang??(o.by?angTo(P,o.by):P.ang),quiet:1,life:o.life||0});a.temp=o.temp||0;
 if(!o.restore){a.climb(o.t||.85);graveFx(a.x,a.z,k==='brute'?1.7:1);sfx('rise',a,.7)}keep();if(!o.restore)hook('raise',a,o.by||null);
 if(!S.flags.gvHint&&!o.restore){S.flags.gvHint=1;emit('toast',a.n+' stands up. The dead you make are yours to lead')}return a}
/* one more after a moment; the place is kept for it */
export function raiseSoon(t,o){coming++;G.later(t,()=>{coming--;raise(o)})}
/* what is written down: everyone who would come along to the next area */
let quiet=0;const keep=()=>{if(quiet||!isGrave()||!G.P)return;S.host=G.allies.filter(a=>a.host&&!a.gone&&!a.temp&&!a.life).slice(0,10).map(a=>({k:a.k,v:a.v,n:a.n}))};
let ready=0,frag=0,idleT=0,lastN=-1;
on('state',()=>{ready=0;for(const l of Object.values(pool)){for(const A of l)A.dispose();l.length=0}if(isGrave())for(const p of NEED)if(!BASE_PACKS.includes(p))BASE_PACKS.push(p)});
on('area',()=>muster());
let mus=null;async function muster(){coming=0;frag=0;idleT=2;lastN=-1;if(!isGrave()||!G.P)return;const L=mus=G.level,A=G.area;await loadPacks(NEED);if(G.level!==L||!isGrave())return;ready=1;if(A?.kind==='town'||G.safe)return void G.P.unbuff('host');
 const P=G.P;quiet=1;for(const q of(S.host||[]).slice(0,cap())){const g=R(0,TAU);raise({...q,x:P.x+sin(g)*2,z:P.z+cos(g)*1.4-.6,restore:1})}quiet=0;keep();play(1e9,candles)}
/* one flame on every skull: as tall as the Life that is left. Only the big ones cast a real shadow, the others get a soft one that costs nothing */
const W=new T.Vector3();
function candles(){const L=liv(),big=noRest()?1.7:1;for(const a of G.allies){if(!a.host||a.away||!a.A||!a.A.root.visible||!a.A.anchor)continue;if(!a.A.mesh.castShadow&&!(a.up>.3))fx.im(a.x,a.y+.05,a.z,a.k==='hound'?2.1:1.7,TEX.glow,0x04030a,.75,1,0,1,1,0);const an=a.A.anchor,b=a.A.bones[an.b];W.copy(an.v).applyMatrix4(b.matrixWorld);const k=clamp(a.hp/a.maxHp,0,1),lit=a.up>0?clamp(1.6-a.up/a.upT*1.8,0,1):1,s=(.16+.3*k)*(a.vet?1.2:1)*(a.big?1.5:1)*lit*big*(a.k==='brute'?1.5:1)*(1+.06*sin(G.time*17+a.seed*40));if(s>.02){put('fx_lick'+(a.seed*3|0),L.fl,W.x,W.y-.03,W.z,s*.95,s*1.35,s*.95,-(a.vz||0)*.03,0,(a.vx||0)*.03,.02+(1-k)*.12,a.seed,.25);fx.im(W.x,W.y+s*.4,W.z,s*2,TEX.glow,L.c,.2);if(a.big?.crown&&!(a.up>0)){const c=.62*a.A.root.scale.x;put('gv_crown',L.mt,W.x,W.y-(a.k==='brute'?.42:.16)*a.A.root.scale.x,W.z,c,c,c,0,a.ang,0,0,a.seed,.3)}}}}
/* more than you may lead: the last to get up lie down again */
function trim(){let n=host().filter(a=>!a.life).length-cap(),i=0;for(const a of host().reverse())if(n>0&&!a.life){n--;S.turn==='dust'&&G.P.alive?fling(a,i++):a.end(1)}}
/* one last leap at a foe, and it bursts */
function fling(a,i){const f=G.nearest(a.x,a.z,13);if(!f)return a.end(1);const s={x:a.x,z:a.z},w=i*.12,c={x:f.x,z:f.z};a.life=9;run(w+.45,(k,dt,z)=>{if(a.gone){z.dead=1;return}a.held=.12;if(z.age<w)return;if(f.alive){c.x=f.x;c.z=f.z}const q=clamp((z.age-w)/.45,0,1);a.x=s.x+(c.x-s.x)*q;a.z=s.z+(c.z-s.z)*q;a.fly=sin(q*PI)*2.2;a.ang=angTo(s,c);a.place()},()=>{if(a.gone||!G.level)return;const o={x:a.x,z:a.z};a.fly=0;a.end(2);splinter(o.x,o.z,4,3);fx.boom(o.x,o.z,2.8,liv().el,{sh:.3});sfx('boom',o,.7)})}
on('rise',()=>{lastN=-1;if(isGrave())trim()});
/* ===================== the class ===================== */
POWER.grave={n:'No Rest',icon:'raise-skeleton',t:10,min:100,hint:'You are full. Wake them all.',s:'Every grave opens at once',d:'For 10 seconds your host is full and has three more places. Nothing can make your dead fall, they strike 40% faster and 30% harder, and whoever dies near you gets up at once. Then the three extra lie down again.'};
mech({w_grave:{
 kill(f,n,h){const P=G.P;if(!P.alive||dist(f,P)>17||G.safe||!ready)return;const l=host(),x=f.x,z=f.z;for(const a of l){a.v++;if(a.v===VET){a.v--;a.promote()}}if(f.d?.swarm&&++frag<4)return;if(f.d?.swarm)frag=0;
  // a skill may have a claim on the body: f.gvWay={v seasoned, over places above the limit, extra seconds those stay, now, t last seen in it}
  const w=f.gvWay&&(f.gvWay.t===undefined||G.time-f.gvWay.t<.3)?f.gvWay:null,k=f.d?.swarm?'blade':kindOf(f);if(P.colos&&!P.colos.gone&&P.colos.eat<10&&P.colos.cx.ev('eats')&&dist(f,P.colos)<9){P.colos.eat++;P.colos.life+=1}
  if(room()>0)raiseSoon(w?.now||noRest()?.12:.5,{x,z,k,v:w?.v,by:f});else if(w&&room(w.over)>0)raiseSoon(.12,{x,z,k,v:w.v,by:f,over:w.over,life:w.extra});else for(const a of l)a.mend(f.elite?.4:.1)},
 tick(){const P=G.P;if(!ready&&mus!==G.level)muster();if(!ready||!P.alive||!G.area||G.area.kind==='town'||G.safe||G.scripted)return;const l=host();
  if(l.length!==lastN){lastN=l.length;if(l.length)P.buff('host',Infinity,{},{icon:'candle-skull',name:'Your dead',max:99}).n=l.length;else P.unbuff('host')}
  // the big ones shed the dead: one for every tenth of their Life
  for(const f of G.foes)if(f.alive&&f.awake&&(f.boss||f.elite)){const k=Math.floor((1-f.hp/f.maxHp)*(f.boss?10:4));if(k>(f.gvK||0)){f.gvK=k;if(room()>0){const g=R(0,TAU);raiseSoon(.2,{x:f.x+sin(g)*(f.r+1.4),z:f.z+cos(g)*(f.r+1.4),k:chance(.3)?'bow':'blade',by:f})}else for(const a of l)a.mend(.15)}}
  if(l.length+coming<2){if((idleT-=.25)<=0){idleT=5;const g=P.ang+PI+R(-1,1);raiseSoon(.1,{x:P.x+sin(g)*1.9,z:P.z+cos(g)*1.9,k:chance(.25)?'bow':'blade'})}}else idleT=5},
 form(o){const P=G.P,L=liv();if(!o){P.unbuff('w_rest');trim();return}
  P.buff('w_rest',999,{},{icon:'raise-skeleton',name:'No Rest'});gather(P.x,P.z,L.el==='phys'?'holy':L.el,{r:3.4,n:24});glyph(P.x,P.z,5,L.c,1.6,{spin:.9});for(let i=0;i<3;i++)G.later(i*.1,()=>fx.ring({x:P.x,z:P.z,r:2.6+i*1.9,c:L.c,t:.6,w:.09}));fx.shake(.4);sfx('summon',P);sfx('ultCharge',P,.6);
  const n=room(),l=[];for(let i=0;i<n;i++){const g=i/n*TAU+P.ang,d=2.5+(i&1)*.9;l.push([P.x+sin(g)*d,P.z+cos(g)*d])}l.forEach(([x,z],i)=>raiseSoon(.1+i*.09,{x,z,k:i%3===2?'bow':'blade',t:.6}));for(const a of host())a.mend(1);
  run(1e6,(k,dt,z)=>{if(!(P.form>0)||!P.alive){z.dead=1;return}for(const a of host())if(Math.random()<dt*7)fx.burst({x:a.x,y:.2,z:a.z,n:1,tex:TEX.glow,c:[L.c,L.c2],s:[.3,.04],life:[.4,.8],spd:[.1,.5],up:[1.2,2.6],rad:.35,k:1.6})})}}});
/* the three turns of No Rest (data/turns.js) */
TURNS.grave=[{id:'allup',n:'Everyone Up',icon:'graveyard',d:'Five more places instead of three.',fx:{}},
 {id:'dust',n:'One Last Favour',icon:'skull-crack',d:'When it ends, the extra dead do not lie down. They leap at your foes and burst for 400% damage each.',fx:{}},
 {id:'stead',n:'In Your Stead',icon:'shadow-follower',d:'While it burns, a deadly blow takes one of your dead instead of you and leaves you a quarter of your Life. Up to three times.',fx:{}}];
mech({u_allup:{},u_dust:{},u_stead:{form(o){G.P.stead=o?3:0},death(o){const P=G.P,a=host().sort((a,b)=>a.v-b.v)[0];if(o.save||!noRest()||!(P.stead>0)||!a)return;P.stead--;o.save=.25;P.iframe=Math.max(P.iframe,.9);const L=liv();fx.beam({ax:P.x,ay:1.2,az:P.z,bx:a.x,by:1.2,bz:a.z,c:L.c,w:.3,t:.35});fx.num(P.x,P.height+1,P.z,a.n+' goes instead',{c:L.c,size:18,t:1.6});gather(P.x,P.z,L.el==='phys'?'holy':L.el,{r:2.4,n:16});a.end(1);sfx('buffOn',P);G.hitstop&&G.hitstop(.08)}}});
