// A stage for one item, used behind the anvil and the shop: a diorama plus an item that floats, sparks and light.
// const F=await showcase({...diorama options, at:[x,y,z], size}); F.item(it|null); F.strike(power,colour); F.shake(mesh,t); F.tick(dt)
import {T,propMat} from './mat.js';
import {diorama} from './studio.js';
import {gearGeos} from './gear.js';
import {RAR} from '../data/items.js';
import {R,TAU} from '../core/util.js';
let pm,gt;const glowTex=()=>{if(gt)return gt;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return gt=new T.CanvasTexture(c)};
const ROT={weapon:[0,0,-.95],offhand:[.1,.3,0],helm:[.1,.4,0],armour:[.05,.3,0],gloves:[.2,.4,-1.2],boots:[.15,.7,0],amulet:[0,.3,0],ring:[.2,.5,0]};
export async function showcase(o){const D=await diorama(o),s=D.scene,at=o.at||[0,1.2,0],size=o.size||1.15,N=160,p=new Float32Array(N*3).fill(-99),v=[],life=new Float32Array(N);for(let i=0;i<N;i++)v.push(0,0,0);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const sm=new T.PointsMaterial({color:new T.Color(0xffa040).multiplyScalar(4),size:.09,map:glowTex(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}),sp=new T.Points(g,sm);sp.frustumCulled=false;s.add(sp);
 const hm=new T.SpriteMaterial({map:glowTex(),color:0xffffff,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,fog:false}),halo=new T.Sprite(hm);halo.scale.setScalar(2.4);halo.position.set(at[0],at[1],at[2]-.6);halo.visible=false;s.add(halo);
 const L=new T.PointLight(0xffa050,0,9,1.5);L.position.set(at[0],at[1]+.3,at[2]+.8);s.add(L);
 let grp=null,t=0,pop=0,sh=null,shT=0,ph=0,n=0;
 const F={...D,L,strike(k=1,c=0xffa040){pop=k;sm.color.set(c).multiplyScalar(4);L.color.set(c);let q=Math.round(46*k);for(let i=0;i<N&&q>0;i++){const j=(n+i)%N;q--;life[j]=R(.4,1);const a=R(0,TAU),u=R(1,3.6)*(.6+k*.4);p[j*3]=at[0]+R(-.1,.1);p[j*3+1]=at[1]-.12;p[j*3+2]=at[2]+.1;v[j*3]=Math.sin(a)*u;v[j*3+1]=R(1,4.4);v[j*3+2]=Math.cos(a)*u*.7}n=(n+Math.round(46*k))%N},
  shake(m,T=1){sh=m;shT=T},
  item(it){if(grp){s.remove(grp);grp=null}halo.visible=!!it;if(!it)return;const gs=gearGeos(it);if(!gs.length){halo.visible=false;return}const in_=new T.Group(),b=new T.Box3();pm=pm||propMat({fade:0});for(const q of gs){q.boundingBox||q.computeBoundingBox();b.union(q.boundingBox)}const c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3());for(const q of gs){const m=new T.Mesh(q,pm);m.position.set(-c.x,-c.y,-c.z);m.castShadow=true;in_.add(m)}const r=ROT[it.slot]||[0,0,0];if(it.cls==='bow')in_.rotation.set(-1.571,0,0);const w=new T.Group();w.add(in_);w.rotation.set(...r);grp=new T.Group();grp.add(w);const k=size/Math.max(z.x,z.y,z.z)*(it.slot==='weapon'?1.55:1);grp.scale.setScalar(k);grp.userData.k=k;grp.position.set(...at);s.add(grp);hm.color.set(RAR[it.rar].c);F.up=it.up||0},
  tick(dt){t+=dt;pop=Math.max(0,pop-dt*2.6);if(grp){grp.rotation.y=o.spin===0?Math.sin(t*.7)*.35:t*.7;grp.position.y=at[1]+Math.sin(t*1.7)*.035+pop*.08;grp.scale.setScalar(grp.userData.k*(1+pop*.12));hm.opacity=.34+.08*Math.sin(t*2)+Math.min(1,pop)*.25+(F.up>=10?.22:F.up>=5?.1:0);halo.scale.setScalar(2.2+pop*1.1)}L.intensity=Math.min(1.2,pop)*3.5;
   for(let i=0;i<N;i++)if(life[i]>0){life[i]-=dt;v[i*3+1]-=9*dt;p[i*3]+=v[i*3]*dt;p[i*3+1]+=v[i*3+1]*dt;p[i*3+2]+=v[i*3+2]*dt;if(p[i*3+1]<.03){p[i*3+1]=.03;v[i*3+1]*=-.35;v[i*3]*=.6}if(life[i]<=0)p[i*3+1]=-99}g.attributes.position.needsUpdate=true;
   if(sh){shT-=dt;sh.rotation.z=shT>0?Math.sin(t*46)*.07*Math.min(1,shT*3):0;sh.position.x=(sh.userData.x??=sh.position.x)+(shT>0?Math.sin(t*61)*.03:0);if(shT<=0)sh=null}}};
 return F}
