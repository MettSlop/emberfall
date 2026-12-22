// 3D-rendered icons and portraits, cached as data URLs. itemIcon(it) -> <span class="it r3">; faceOf(castId|spec, canvas)
import {T,propMat} from '../gfx/mat.js';
import {snapshot} from '../gfx/stage.js';
import {geo,hasMesh,makeActor} from '../gfx/assets.js';
import {svg,h} from './dom.js';
import {BASE,UNIQ,visOf} from '../data/items.js';
import {gearGeos,matGeo} from '../gfx/gear.js';
import {CAST} from '../data/cast.js';
import {EL} from '../gfx/fx.js';
const C={};let pm;
const cam=(w,h,x,y,z,s)=>{const c=new T.OrthographicCamera(-s*w/h,s*w/h,s,-s,.01,50);c.position.set(x,y,z);return c};
function shot(k,geos,o={}){if(C[k])return C[k];const g=new T.Group();for(const q of geos)g.add(new T.Mesh(q,pm||(pm=propMat({fade:0}))));g.rotation.set(o.rx??.25,o.ry??-.5,o.rz??0);const r=new T.Group();r.add(g);r.updateMatrixWorld(true);const b=new T.Box3(),v=new T.Vector3();for(const m of g.children){const p=m.geometry.attributes.position,x=m.geometry.index;for(let i=0,n=x?x.count:p.count;i<n;i++)b.expandByPoint(v.fromBufferAttribute(p,x?x.getX(i):i).applyMatrix4(m.matrixWorld))}const c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());const cv=document.createElement('canvas');cv.width=cv.height=136;const ca=cam(1,1,c.x,c.y,c.z+20,Math.max(s.x,s.y)*(o.pad||.54));snapshot(r,cv,{cam:ca,light:1.15});return C[k]=cv.toDataURL()}
const POSE={weapon:{rz:-.75,ry:.35,rx:0},offhand:{ry:.35,rx:.1},helm:{ry:.5,rx:.15},armour:{ry:.45,rx:.08},gloves:{rz:-1.35,ry:.5,rx:.3},boots:{ry:.8,rx:.2},amulet:{ry:.3,rx:.1},ring:{ry:.6,rx:.35}};
/* picture of an item as a data URL, or null when its pack is not loaded yet */
export function itemPic(it){try{const v=visOf(it),k='i'+[it.uq||it.base,it.hu||0,it.el||'',it.up>=10?2:it.up>=5?1:0].join();if(C[k])return C[k];const g=gearGeos(it);if(!g.length)return null;let o=POSE[it.slot];if(it.cls==='bow')o={rx:-1.571,rz:0,ry:.8};if(it.cls==='cross')o={rx:-.9,ry:.5,rz:.35};if(it.base.startsWith('quiver'))o={rz:-.5,ry:.35,rx:0};
  if(it.slot==='weapon'&&v.r&&v.l){const a=g[0],m=a.clone();const l=[a.clone().rotateY(.5).rotateZ(-.62),m.rotateY(-.5).rotateZ(.62).translate(0,0,-.3)];if(it.cls==='talon'){l[0].translate(.42,0,0);l[1].translate(-.42,0,0)}return shot(k,l,{rx:0,ry:0,rz:0})}return shot(k,g,o)}catch(e){return null}}
/* any mesh as a picture: meshPic('chest_gold'), meshPic('Gem_Large',{paint}) ; matPic('iron') */
export const meshPic=(n,o={})=>hasMesh(n)?shot('m'+n+(o.k||'')+(o.paint?.key||''),[geo(n,o.paint?.key||'',o.paint?.fn)],{ry:.6,rx:.35,...o}):null;
export const matPic=k=>{try{return shot('q'+k,[matGeo(k)],{ry:.6,rx:.4})}catch(e){return null}};
export function itemIcon(it,cls=''){const p=itemPic(it),e=h('span.it.r'+it.rar+(cls?'.'+cls.replace(/ /g,'.'):''),p?h('img',{src:p,alt:'',draggable:'false'}):'');if(!p)e.innerHTML=svg((it.uq&&UNIQ[it.uq].icon)||BASE[it.base].icon||'swap-bag');if(it.el)e.append(h('i.el',{style:{background:'#'+EL[it.el][0].toString(16).padStart(6,'0')}}));if(it.up)e.append(h('b','+'+it.up));if(it.lk)e.append(h('i.lk',{html:svg('padlock')}));if(it.nw)e.append(h('i.new'));return e}
export function faceOf(spec,cv,{zoom=1}={}){if(typeof spec==='string'){const k='f'+spec;const Cx=CAST[spec];if(!Cx)return;if(C[k])return paint(C[k],cv);spec=Cx.spec;const A=face(spec,cv,zoom);C[k]=cv.toDataURL();return A}return face(spec,cv,zoom)}
const paint=(u,cv)=>{const i=new Image();i.onload=()=>cv.getContext('2d').drawImage(i,0,0,cv.width,cv.height);i.src=u};
function face(spec,cv,zoom){const A=makeActor({...spec,scale:1});A.loop(A.has('Idle_A')?'Idle_A':'Idle');A.update(.3);A.root.rotation.y=.42;A.root.updateMatrixWorld(true);const b=A.bones.head,p=new T.Vector3();if(b)b.getWorldPosition(p);else p.set(0,1.4,0);const L=(spec.rig==='rig_l');const s=(L?.95:.72)/zoom;const c=new T.PerspectiveCamera(20,cv.width/cv.height,.1,40);c.position.set(p.x,p.y+(L?.5:.42),s/Math.tan(10*Math.PI/180));c.lookAt(p.x,p.y+(L?.42:.36),0);snapshot(A.root,cv,{cam:c});A.dispose()}
