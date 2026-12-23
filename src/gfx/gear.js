// Real geometry for any item: used by icons, drops on the ground, the anvil and the shop.
// gearGeos(item) -> [BufferGeometry] (vertex colours, alpha = glow). matGeo('iron') for materials. jewel() builds rings and amulets, which have no model.
import {T} from './mat.js';
import {geo,hasMesh} from './assets.js';
import {visOf,MATS} from '../data/items.js';
const C=new Map(),memo=(k,f)=>{if(!C.has(k))C.set(k,f());return C.get(k)};
/* part of a mesh: keeps triangles whose corners all pass */
const clip=(g,key,ok)=>memo('c'+key,()=>{const p=g.attributes.position,x=g.index.array,o=[];for(let i=0;i<x.length;i+=3)if([0,1,2].every(k=>ok(p.getX(x[i+k]),p.getY(x[i+k]),p.getZ(x[i+k]))))o.push(x[i],x[i+1],x[i+2]);const q=new T.BufferGeometry();for(const n of['position','normal','color'])q.setAttribute(n,g.attributes[n]);q.setIndex(o);
 const b=new T.Box3(),v=new T.Vector3();for(const i of o)b.expandByPoint(v.fromBufferAttribute(p,i));q.boundingBox=b;q.boundingSphere=b.getBoundingSphere(new T.Sphere());return q});
const METAL={copper:[205,120,72],iron:[120,122,134],silver:[205,214,228],gold:[238,186,84],black:[58,50,66]},GEM={amber:[255,160,50,90],blood:[220,40,44,70],moon:[140,205,255,90],void:[150,90,255,120],ember:[255,110,30,200],sun:[255,215,110,220],sand:[240,205,140,40],flesh:[215,90,96,30],emerald:[70,215,110,100]};
const paintG=(g,c)=>{const n=g.index?g.toNonIndexed():g;n.computeVertexNormals();const k=n.attributes.position.count,a=new Uint8Array(k*4);for(let i=0;i<k;i++)a.set([c[0],c[1],c[2],c[3]||0],i*4);n.setAttribute('color',new T.BufferAttribute(a,4,true));n.deleteAttribute('uv');return n};
const join=l=>{let n=0;for(const g of l)n+=g.attributes.position.count;const o=new T.BufferGeometry();for(const [k,s,A] of[['position',3,Float32Array],['normal',3,Float32Array],['color',4,Uint8Array]]){const a=new A(n*s);let i=0;for(const g of l){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length}o.setAttribute(k,new T.BufferAttribute(a,s,s===4))}o.computeBoundingBox();o.computeBoundingSphere();return o};
export const jewel=v=>memo('j'+v.j+v.metal+v.gem+(v.q||0),()=>{let mt=METAL[v.metal];const gm=GEM[v.gem];if(v.q)mt=[Math.min(255,mt[0]+40),mt[1]*.95,mt[2]*.8,v.q>1?90:35];const l=[],put=(g,c,x=0,y=0,z=0,s=1)=>{g=paintG(g,c);g.scale(s,s,s);g.translate(x,y,z);l.push(g)};
 if(v.j==='ring'){put(new T.TorusGeometry(.42,.085,8,26),mt);put(new T.CylinderGeometry(.17,.12,.12,8),mt,0,.5);put(new T.OctahedronGeometry(.19,0).scale(1,.85,1),gm,0,.63);for(const s of[-1,1])put(new T.OctahedronGeometry(.07,0),gm,s*.2,.42,.02)}
 else{for(let i=0;i<=16;i++){const a=(i/16-.5)*4.3,x=Math.sin(a)*.5,y=Math.cos(a)*.62;put(new T.TorusGeometry(.055,.02,5,8).rotateY(i%2?1.2:.2),mt,x,y+.18)}put(new T.TorusGeometry(.2,.05,7,18),mt,0,-.42);put(new T.OctahedronGeometry(.17,1).scale(1,1.1,.7),gm,0,-.42);put(new T.OctahedronGeometry(.07,0),mt,0,-.68)}
 return join(l)});
const G1=(m,p)=>hasMesh(m)?geo(m,p?.key||'',p?.fn):null;
export function gearGeos(it){const v=visOf(it);if(!v)return[];const s=it.slot;
 if(s==='weapon')return[v.r||v.l].map(h=>G1(h.m,h.paint)).filter(Boolean);if(s==='offhand')return[G1(v.m,v.paint)].filter(Boolean);if(s==='helm')return v.m.map(n=>G1(n,v.paint)).filter(Boolean);
 if(s==='armour')return['Body','Chest','ArmLeft','ArmRight'].map(p=>{const g=G1(v.set+'/'+p,v.paint);return g&&p[0]==='A'?clip(g,'s'+p+v.set+(v.paint?.key||''),x=>Math.abs(x)<.56):g}).filter(Boolean);
 if(s==='gloves'){const g=G1(v.set+'/ArmRight',v.paint);return g?[clip(g,v.set+(v.paint?.key||''),x=>x<-.52)]:[]}
 if(s==='boots')return['Left','Right'].map(q=>{const g=G1(v.set+'/Leg'+q,v.paint);return g&&clip(g,q+v.set+(v.paint?.key||''),(x,y)=>y<.44)}).filter(Boolean);
 return[jewel(v)]}
export const matGeo=k=>{const M=MATS[k];return G1(M.m,M.paint)};
