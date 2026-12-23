// Loads model packs (assets/m/*.json: base64 of a gzipped binary, see tools/pack3d.mjs) and builds animated actors out of character parts.
import {T,actorMat} from './mat.js';
import {surfOf,surfReady} from './surface.js';
const MESH=new Map(),RIG={},GEO=new Map(),PACKS=new Map();
export const progress={n:0,d:0};
async function gunzip(b){const a=new Uint8Array(b);if(a[0]!==0x1f||a[1]!==0x8b)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
const b64=s=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s).buffer;const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<a.length;i++)a[i]=t.charCodeAt(i);return a.buffer};
/* our own models (tools/blender/world.py) travel with the stock pack they replace and win over it */
const WITH={k_forest:['wd','wd2','wd3'],k_weap:['wp']},OWN=/^(wd|wp|fo)/;
export function loadPack(name){if(PACKS.has(name))return PACKS.get(name);progress.n++;const more=(WITH[name]||[]).map(loadPack);
 const p=(async()=>{for(let tr=0;;tr++)try{const r=await fetch(new URL('../../assets/m/'+name+'.json',import.meta.url));if(!r.ok)throw Error(name+' '+r.status);const b=await gunzip(b64(await r.json()));parse(name,b);progress.d++;await Promise.all(more);if(more.length)await surfReady;return}catch(e){if(tr>2){PACKS.delete(name);throw e}await new Promise(f=>setTimeout(f,400*(tr+1)))}})();
 PACKS.set(name,p);return p}
export const loadPacks=l=>Promise.all(l.map(loadPack));
function parse(pk,buf){const dv=new DataView(buf),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),o=4+hl;
 for(const n in h.m){if(!OWN.test(pk)&&OWN.test(MESH.get(n)?.pk))continue;const e=h.m[n],q=new Uint16Array(buf,o+e.p,e.v*3),p=new Float32Array(e.v*3),[x,y,z,a,b,c]=e.b;for(let i=0;i<e.v;i++){p[i*3]=x+q[i*3]*a/65535;p[i*3+1]=y+q[i*3+1]*b/65535;p[i*3+2]=z+q[i*3+2]*c/65535}
  MESH.set(n,{v:e.v,p,n:new Int8Array(buf,o+e.n,e.v*3),c:new Uint8Array(buf,o+e.c,e.v*4),x:e.v>65535?new Uint32Array(buf,o+e.x,e.i):new Uint16Array(buf,o+e.x,e.i),j:e.j!==undefined?new Uint8Array(buf,o+e.j,e.v*4):null,w:e.w!==undefined?new Uint8Array(buf,o+e.w,e.v*4):null,s:e.s!==undefined?new Uint8Array(buf,o+e.s,e.v*4):null,a:e.a!==undefined?new Uint8Array(buf,o+e.a,e.v):null,pk})}
 if(h.bones)RIG[pk]={bones:h.bones,pre:h.pre,raw:h.clips,buf,o,clips:{}}}
/* register a mesh made in code (world/shapes.js): {v,p:Float32 xyz,n:Int8 xyz,c:Uint8 rgb+glow,x:index} */
export const addMesh=(n,m)=>MESH.set(n,m);
export const hasMesh=n=>MESH.has(n), meshNames=re=>[...MESH.keys()].filter(n=>re.test(n));
/* static geometry; paint(r,g,b,x,y,z)->[r,g,b,(glow)]|null recolours at build time and is cached under key */
export function geo(name,key='',paint=null){const k=name+'|'+key;if(GEO.has(k))return GEO.get(k);const m=MESH.get(name);if(!m)throw Error('no mesh '+name);return cache(k,build([m],[null],paint,false,[name]))}
const cache=(k,g)=>{GEO.set(k,g);return g};
function build(ms,xf,paint,skin,names){let v=0,ix=0;for(const m of ms){v+=m.v;ix+=m.x.length}
 const p=new Float32Array(v*3),n=new Int8Array(v*4),c=new Uint8Array(v*4),x=v>65535?new Uint32Array(ix):new Uint16Array(ix),j=skin?new Uint8Array(v*4):null,w=skin?new Uint8Array(v*4):null,sf=new Uint8Array(v*4);let a=0,b=0;
 ms.forEach((m,mi)=>{p.set(m.p,a*3);sf.set(surfOf(names[mi],m),a*4);const sk=xf&&xf[mi]&&xf[mi].k;if(sk)for(let i=0;i<m.v;i++){const q=(a+i)*3;p[q]*=sk;p[q+1]=1.5+(p[q+1]-1.5)*sk;p[q+2]*=sk}for(let i=0;i<m.v;i++){n[(a+i)*4]=m.n[i*3];n[(a+i)*4+1]=m.n[i*3+1];n[(a+i)*4+2]=m.n[i*3+2]}c.set(m.c,a*4);const f=(xf&&xf[mi]&&xf[mi].fn)||paint;
  if(f)for(let i=0;i<m.v;i++){const q=(a+i)*4,r=f(c[q],c[q+1],c[q+2],m.p[i*3],m.p[i*3+1],m.p[i*3+2]);if(r){c[q]=r[0];c[q+1]=r[1];c[q+2]=r[2];if(r[3]!==undefined)c[q+3]=r[3]}}
  if(skin){j.set(m.j,a*4);w.set(m.w,a*4)}for(let i=0;i<m.x.length;i++)x[b+i]=m.x[i]+a;a+=m.v;b+=m.x.length});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,4,true));g.setAttribute('color',new T.BufferAttribute(c,4,true));g.setAttribute('sf',new T.BufferAttribute(sf,4));g.setIndex(new T.BufferAttribute(x,1));
 if(!skin&&/^sw_/.test(names[0]))g.setAttribute('lb',new T.BufferAttribute(ms[0].j,4));   // limbs that move in the shader (gfx/swarm.js)
 if(skin){g.setAttribute('skinIndex',new T.BufferAttribute(j,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true))}
 g.computeBoundingSphere();return g}
/* ---- rigs ---- */
function clipOf(rig,name){const r=RIG[rig];if(r.clips[name])return r.clips[name];const upper=name.endsWith('@up'),k=upper?name.slice(0,-3):name,c=r.raw[k];if(!c)return null;
 const times=new Float32Array(c.n);for(let i=0;i<c.n;i++)times[i]=i/(c.n-1)*c.d;const tr=[],up=b=>/spine|chest|head|arm|wrist|hand/.test(b);
 const q=new Int16Array(r.buf,r.o+c.q,c.r.length*c.n*4);c.r.forEach((b,i)=>{const nm=r.bones[b].n;if(upper&&!up(nm))return;const v=new Float32Array(c.n*4);for(let k=0;k<v.length;k++)v[k]=q[i*c.n*4+k]/32767;tr.push(new T.QuaternionKeyframeTrack(san(nm)+'.quaternion',times,v))});
 const vec=(l,off,prop)=>l.forEach((b,i)=>{const nm=r.bones[b].n;if(upper&&!up(nm))return;tr.push(new T.VectorKeyframeTrack(san(nm)+'.'+prop,times,new Float32Array(r.buf.slice(r.o+off+i*c.n*12,r.o+off+(i+1)*c.n*12))))});
 vec(c.t,c.tp,'position');vec(c.s,c.sp,'scale');return r.clips[name]=new T.AnimationClip(name,c.d,tr)}
const san=n=>n.replace(/[.\s\[\]:/|]/g,'_');
export const clipNames=rig=>Object.keys(RIG[rig]?.raw||{}), clipDur=(rig,n)=>RIG[rig]?.raw[n]?.d||0;
/* Build an actor.
 spec: {rig:'rig_m'|'rig_l'|'cr_wolf'.., parts:['knight/Body','mage/Head',..] or 'knight' (all parts), skip:/re/, paint:{key,fn}|{'mage/Head':{key,fn}}, tint, scale, yaw, lift, hold:{r:'sword_B',l:'shield_A'}, rim}
 each:{'knight/Body':{key,fn,k}} recolours single parts; k shrinks a head so its hair stays inside a helmet
 returns {root,mesh,mat,bones,play,stop,update,dispose} */
export function actorSpecPacks(s){return s}
export function makeActor(spec){if(spec.make)return spec.make(spec);const rigN=spec.rig||'rig_m',R0=RIG[rigN];if(!R0)throw Error('rig not loaded '+rigN);
 let parts=[];for(const p of [].concat(spec.parts)){if(MESH.has(p))parts.push(p);else{const l=meshNames(new RegExp('^'+p+'/'));if(!l.length)console.warn('no parts',p);parts.push(...l)}}if(spec.skip)parts=parts.filter(p=>!spec.skip.test(p));
 const ea=spec.each,pk=(spec.paint?.key||'')+(ea?parts.map(p=>ea[p]?(ea[p].key||'')+(ea[p].k||''):'').join('~'):''),key='act|'+rigN+'|'+parts.join()+'|'+pk;let g=GEO.get(key);
 if(!g){g=cache(key,build(parts.map(p=>MESH.get(p)),ea?parts.map(p=>ea[p]):null,spec.paint?.fn,true,parts))}
 const root=new T.Group(),bones={},list=R0.bones.map(b=>{const o=new T.Bone();o.name=san(b.n);o.position.fromArray(b.t);o.quaternion.fromArray(b.r);o.scale.fromArray(b.s);bones[b.n]=o;return o});
 const arm=new T.Group();if(R0.pre){arm.matrixAutoUpdate=false;arm.matrix.fromArray(R0.pre)}R0.bones.forEach((b,i)=>(b.p<0?arm:list[b.p]).add(list[i]));
 // some creature packs look sideways or float: yaw turns the body, lift raises it (metres before scale)
 if(spec.yaw||spec.lift)arm.matrix.premultiply(new T.Matrix4().makeRotationY(spec.yaw||0).setPosition(0,spec.lift||0,0));
 const mat=actorMat({rim:spec.rim,ghost:spec.ghost});const mesh=new T.SkinnedMesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;
 root.add(arm,mesh);mesh.bind(new T.Skeleton(list,R0.bones.map(b=>new T.Matrix4().fromArray(b.ib))),new T.Matrix4());
 {let b=R0.sk;if(b===undefined){root.updateMatrixWorld(true);const i=Math.min(3,list.length-1);R0.bm=new T.Matrix4().multiplyMatrices(list[i].matrixWorld,mesh.skeleton.boneInverses[i]);b=R0.sk=Math.cbrt(Math.abs(R0.bm.determinant()))}mat.u.uSK.value=b;
  // figures outside the picture are not drawn (nor their shadows): a roomy ball around the rest pose
  const q=g.boundingSphere;mesh.boundingSphere=new T.Sphere(q.center.clone().applyMatrix4(R0.bm),q.radius*b*1.7)}
 if(spec.scale)root.scale.setScalar(spec.scale);if(spec.tint)mat.u.uTint.value.set(...spec.tint);if(spec.molten)mat.u.uMolt.value.set(...spec.molten);
 const mixer=new T.AnimationMixer(root),A={root,mesh,mat,bones,mixer,rig:rigN,spec,cur:null,held:{}};
 const act=n=>{const c=clipOf(rigN,n);return c?mixer.clipAction(c):null};
 A.has=n=>!!R0.raw[n.replace('@up','')];A.dur=n=>clipDur(rigN,n);
 // looped base layer (idle/run) with crossfade
 A.loop=(n,fade=.16,ts=1)=>{if(!A.has(n))return;const a=act(n);a.timeScale=ts;if(A.cur===a)return;a.reset();a.setLoop(T.LoopRepeat);a.enabled=true;a.setEffectiveWeight(1);a.play();if(A.cur)A.cur.crossFadeTo(a,fade,false);else a.fadeIn(fade);A.cur=a;A.curN=n};
 // one-shot on top of the base; hold=true freezes on the last frame. Returns duration in seconds.
 A.shot=(n,{speed=1,fade=.08,out=.16,hold=false,from=0,dur=0}={})=>{if(!A.has(n))return 0;const a=act(n),d=A.dur(n);if(dur)speed=d/dur;if(A.one&&A.one!==a)A.one.fadeOut(fade);a.reset();a.time=from*d;a.setLoop(T.LoopOnce);a.clampWhenFinished=true;a.timeScale=speed;a.enabled=true;a.setEffectiveWeight(n.endsWith('@up')?6:14);a.fadeIn(fade);a.play();A.one=a;A.oneT=hold?1e9:(d*(1-from))/speed;A.oneOut=out;return d*(1-from)/speed};
 A.stopShot=(out=.12)=>{if(A.one){A.one.fadeOut(out);A.one=null}};
 A.update=dt=>{if(A.one&&A.oneT<1e8){A.oneT-=dt;if(A.oneT<=A.oneOut){A.one.fadeOut(Math.max(.03,A.oneOut));A.one=null}}mixer.update(dt)};
 A.hold=(side,name,o={})=>{const b=bones['handslot.'+side];if(!b)return;if(A.held[side]){b.remove(A.held[side]);A.held[side]=null}if(!name)return;const m=new T.Mesh(geo(name,o.paint?.key||'',o.paint?.fn),mat);m.castShadow=true;m.scale.setScalar(o.scale||1);if(o.rot)m.rotation.set(...o.rot);if(o.pos)m.position.set(...o.pos);b.add(m);A.held[side]=m;return m};
 A.attach=(bone,name,o={})=>{const b=bones[bone];if(!b)return;const m=new T.Mesh(geo(name,o.paint?.key||'',o.paint?.fn),mat);m.castShadow=true;m.scale.setScalar(o.scale||1);if(o.rot)m.rotation.set(...o.rot);if(o.pos)m.position.set(...o.pos);b.add(m);return m};
 if(spec.hold)for(const k in spec.hold){const h=spec.hold[k];typeof h==='string'?A.hold(k,h):A.hold(k,h.m,h)}
 if(spec.attach)for(const h of spec.attach)A.attach(h.b,h.m,h);
 A.dispose=()=>{mixer.stopAllAction();mixer.uncacheRoot(root);mesh.skeleton.dispose();mat.dispose();root.removeFromParent()};
 return A}
/* recolour helpers */
export const hueShift=(dh,sm=1,lm=1)=>({key:`h${dh},${sm},${lm}`,fn:(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/510;let h=0,s=0;const d=(M-m)/255;if(d>0){s=d/(1-Math.abs(2*l-1)+1e-6);h=M===r?((g-b)/255/d)%6:M===g?(b-r)/255/d+2:(r-g)/255/d+4}return hsl(h/6+dh,s*sm,l*lm)}});
export function hsl(h,s,l){h-=Math.floor(h);s=Math.min(1,Math.max(0,s));l=Math.min(1,Math.max(0,l));const a=s*Math.min(l,1-l),f=n=>{const k=(n+h*12)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))};return [f(0),f(8),f(4)]}
