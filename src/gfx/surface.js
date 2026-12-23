// Surface detail for every prop and figure: one array texture with eight tiling height maps (stone wood bark metal cloth hide fur scales,
// made by tools/blender/surf.py), projected along the grain of each part, plus baked occlusion and highlights. No extra triangles, no UVs.
// Every vertex carries `sf` = [grain direction x, y (octahedral), kind, occlusion]. Models from Blender bring it along (tools/blender/kit.py);
// for all other meshes surfOf() works it out from the mesh name and the colours it was modelled with, before any repainting.
import * as T from '../../lib/three.module.min.js';
export const KIND={none:0,stone:1,wood:2,bark:3,metal:4,cloth:5,hide:6,fur:7,scales:8,bone:9,skin:10,ice:11,snow:12,leaf:13,wet:14,plate:15};
//        layer, tiles per metre, bump, colour       | highlight, sharpness, mirror
const TAB=[[0,1,0,0, 0,8,0],[0,.5,1.15,.5, .1,10,0],[1,.85,.85,.6, .07,12,0],[2,.75,1.5,.7, .04,8,0],[3,1.1,.5,.4, 1.1,34,.75],[4,2.4,.6,.26, .03,6,0],[5,2.2,.32,.2, .3,16,.04],[6,1.5,1.1,.5, .1,9,0],[7,1.5,1.1,.5, .5,22,.12],[0,1.3,.55,.32, .16,14,0],[5,3,.08,.05, .1,12,0],[0,.8,.45,.2, 1.3,46,.5],[0,.8,.3,.08, .12,20,0],[1,.6,.25,.2, .08,10,0],[0,.8,.12,.06, 1.2,50,.3],[3,.7,.35,.3, .7,22,.4]];
const f=x=>x.toFixed(3),N=256,L=8;
const tex=new T.DataArrayTexture(new Uint8Array(4*L).fill(128),1,1,L);tex.needsUpdate=true;
export const SU={uSurf:{value:tex},uDet:{value:1}};
/* heights -> slopes (r,g), cavity shade (b), height (a) */
async function load(){const im=new Image();im.src=new URL('../../assets/tex/surf.jpg',import.meta.url).href;await im.decode();const c=document.createElement('canvas');c.width=N;c.height=N*L;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const s=x.getImageData(0,0,N,N*L).data,d=new Uint8Array(N*N*L*4),cl=v=>v<0?0:v>255?255:v;
 for(let l=0;l<L;l++){let sum=0;for(let i=0;i<N*N;i++)sum+=s[(l*N*N+i)*4];const av=sum/(N*N),h=(x,y)=>s[(l*N*N+((y+N)%N)*N+((x+N)%N))*4];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(l*N*N+y*N+x)*4,v=h(x,y),b=(h(x-2,y)+h(x+2,y)+h(x,y-2)+h(x,y+2)+h(x-5,y)+h(x+5,y)+h(x,y-5)+h(x,y+5))/8;d[o]=cl(128+(h(x+1,y)-h(x-1,y))*.9);d[o+1]=cl(128+(h(x,y+1)-h(x,y-1))*.9);d[o+2]=cl(128+(v-av)*.75+(v-b)*.7);d[o+3]=v}}
 const t=new T.DataArrayTexture(d,N,N,L);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;SU.uSurf.value=t;tex.dispose()}
export const surfReady=load().catch(e=>console.warn('surf',e.message));
/* ---- shader pieces, shared by propMat and actorMat ---- */
export const VDEF=`attribute vec4 sf;
#ifdef USE_SKINNING
uniform float uSK;
#endif
flat varying vec4 vSF;varying vec3 vSP,vSN;varying float vAO;`;
export const VMAIN=`{vec2 o=sf.xy/127.5-1.;vec3 d=vec3(o.x,1.-abs(o.x)-abs(o.y),o.y);if(d.y<0.)d.xz=(1.-abs(d.zx))*vec2(d.x<0.?-1.:1.,d.z<0.?-1.:1.);vSF=vec4(normalize(d),sf.z);vAO=sf.w<1.5?1.:sf.w/255.;
 vec3 sc=vec3(length(modelMatrix[1].xyz));
 #ifdef USE_SKINNING
 sc*=uSK;
 #endif
 #ifdef USE_INSTANCING
 sc*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 #endif
 vSP=position*sc;vSN=normal;}`;
const col=(a,b)=>`vec4[${TAB.length}](${TAB.map(r=>`vec4(${[0,1,2,3].map(i=>f(r[a+i]??0)).join()})`).join()})`;
export const FDEF=`flat varying vec4 vSF;varying vec3 vSP,vSN;varying float vAO;uniform highp sampler2DArray uSurf;uniform float uDet;
const vec4 SA[${TAB.length}]=${col(0)};const vec4 SB[${TAB.length}]=${col(4)};
float sfHx,sfHy;vec4 sfB;`;
/* after the base colour is known */
export const FCOL=`{int k=int(vSF.w+.5);vec4 P=SA[k];sfB=SB[k];sfHx=sfHy=0.;vec3 px=dFdx(vSP),py=dFdy(vSP);
 if(uDet>0.&&P.z>0.){vec3 D=vSF.xyz,A=normalize(abs(D.y)<.9?cross(D,vec3(0.,1.,0.)):cross(D,vec3(1.,0.,0.))),B=cross(D,A),q=abs(vec3(dot(vSN,A),dot(vSN,B),dot(vSN,D)*.9)),U=q.y>q.x?A:B,V=D;if(q.z>max(q.x,q.y)){U=A;V=B;}
  vec2 uv=vec2(dot(vSP,U),dot(vSP,V))*P.y,gx=vec2(dot(px,U),dot(px,V)),gy=vec2(dot(py,U),dot(py,V));vec4 t=textureGrad(uSurf,vec3(uv,P.x),gx*P.y,gy*P.y);vec2 s=(t.xy-.5)*2.;float al=(t.z-.5)*2.;
  if(k==1||k==12){vec4 t2=textureGrad(uSurf,vec3(uv.yx*.23+.31,0.),gx.yx*P.y*.23,gy.yx*P.y*.23);s+=(t2.yx-.5)*1.4;al+=(t2.z-.5)*1.5;}
  s*=P.z;sfHx=dot(s,gx);sfHy=dot(s,gy);diffuseColor.rgb*=max(.12,1.+al*P.w);}
 diffuseColor.rgb*=vAO*vAO*.45+vAO*.55;}`;
export const FNORM=`if(sfHx!=0.||sfHy!=0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 nb=abs(dt)*normal-sign(dt)*(sfHx*r1+sfHy*r2);float nl=dot(nb,nb);if(nl>1e-24)normal=nb*inversesqrt(nl);}`;
/* highlights: the sun and the sky mirrored in metal, ice, wet scales. Uses the light that really arrives (shadows, lamps) */
export const FSPEC=`if(sfB.x>0.){vec3 V=normalize(vViewPosition),R=reflect(-V,normal),up=viewMatrix[1].xyz,al=max(diffuseColor.rgb,vec3(.03)),I=reflectedLight.directDiffuse*RECIPROCAL_PI*3.1416/al;
 #if NUM_DIR_LIGHTS>0
 float s=pow(max(dot(R,directionalLights[0].direction),0.),sfB.y);
 #else
 float s=0.;
 #endif
 s+=.35*pow(max(dot(R,normalize(up+vec3(0.,0.,.8))),0.),sfB.y*.6);
 vec3 tn=mix(vec3(1.),al*2.6+.12,min(1.,sfB.z*1.3));outgoingLight+=I*tn*s*sfB.x*vAO;
 #if NUM_HEMI_LIGHTS>0
 if(sfB.z>0.){float e=smoothstep(-.25,.95,dot(R,up));float fz=.35+.65*pow(1.-max(dot(V,normal),0.),3.);outgoingLight+=mix(hemisphereLights[0].groundColor*.35,hemisphereLights[0].skyColor,e*e)*tn*fz*sfB.z*.42*vAO;}
 #endif
}`;
export const patch=(s,o={})=>{Object.assign(s.uniforms,SU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDEF).replace('#include <begin_vertex>','#include <begin_vertex>\n'+VMAIN);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FDEF).replace('/*SURF*/',FCOL).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+FNORM).replace('/*SPEC*/',FSPEC)};
/* ---- which surface is it? ---- */
const oct=(x,y,z)=>{const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;z/=l;if(y<0){const a=(1-Math.abs(z))*(x<0?-1:1),b=(1-Math.abs(x))*(z<0?-1:1);x=a;z=b}return[Math.round((x+1)*127.5),Math.round((z+1)*127.5)]};
const K=KIND,UP=oct(0,1,0);
const BARE=/^(Grass|Bush|w_crops|w_mushroom|w_plant|w_lily|candle|coin|Gem|bottle|lollipop|x_(leaves|lily|web|glyph|rune|vine|reed|glow|ember|fire|moth)|map_|journal|spellbook)/,TREE=/^(Tree|tree_|w_trunk|w_stump|w_log|Wood_Log|x_(tree|char|roots|log|twigs|stump|knees|shrub|branch|willow))/,STRAW=/hay|scarecrow|thatch|x_bale|x_straw/,FIRM=/barrel|box|chest|crate|keg|bucket|lantern|cart|wagon|fence|anvil|axe|pick|wheel|gate|lamp|torch|grind|Iron|cage|chain|sword|plate|brazier|sconce/;
function prop(n,r,g,b,e){const M=Math.max(r,g,b),m=Math.min(r,g,b),s=M-m;if(e>50||BARE.test(n))return 0;if(/banner|flag|tent|bedroll|canvas|sack|carpet|cloth|pew_c/.test(n)&&(s>40||/tent|bedroll|canvas|sack/.test(n)))return K.cloth;if(/^x_(drift|snow)|^Hill/.test(n))return K.snow;if(/^x_(ice|icicle|icefall|obs)|frost/.test(n))return K.ice;
 if(/skull|bone|rib/.test(n)&&s<70&&M>90)return K.bone;if(s<34||b>=r)return FIRM.test(n)&&!/^x_/.test(n)?K.metal:K.stone;if(g>r)return K.leaf;if(STRAW.test(n)&&r>140&&g>100)return K.fur;if(TREE.test(n))return K.bark;return r-b>24?K.wood:K.stone}
const skin=(r,g,b)=>r>=205&&g>=150&&g<222&&b>=100&&b<180&&r-b>36;
function body(n,r,g,b,e){const [set,p]=n.split('/'),M=Math.max(r,g,b),m=Math.min(r,g,b),s=M-m;if(e>70)return 0;if(!p)switch(set){case'wolf':case'rat':case'bull':case'stag':return M<40?K.wet:K.fur;case'snake':case'dragon':return K.scales;case'slime':return K.wet;default:return M<34?K.wet:K.hide}
 if(skin(r,g,b))return K.skin;if(/golem/.test(set)&&/frost/.test(set))return b>r+22?K.ice:K.stone;if(/^4gtn|clanker/.test(set))return s<60?K.plate:K.wood;if(/Eyes|Glasses|Goggles/.test(p))return K.wet;
 if(/skeleton|necro/.test(set)&&s<60&&M>120)return K.bone;if(M<46)return /Head/.test(p)?0:K.hide;if(/Head$/.test(p)&&!/hood|knight|plant|avian|orc|frost|monst/.test(set))return K.fur;if(/BearHat|BearPelt|werewolf|avian.*Head/.test(n))return K.fur;if(/orc|monstro|caveman|plant/.test(set)&&g>=r*.9)return K.hide;
 if(s<34)return K.metal;if(r>g&&g>=b&&r-b>40&&r<190&&g<140)return K.hide;return K.cloth}
/* m: a mesh from a pack {v,p,c,x,(s),(a)} -> Uint8 [ox,oy,kind,ao] per vertex, kept on the mesh */
export function surfOf(n,m){if(m.s)return m.s;if(m.sf)return m.sf;const o=new Uint8Array(m.v*4),fig=!!m.j||/^(wolf|rat)$/.test(n)||n.includes('/'),weap=m.pk==='k_weap',c=m.c;let wood=0;
 for(let i=0;i<m.v;i++){const q=i*4,r=c[q],g=c[q+1],b=c[q+2],e=c[q+3];let k;if(weap){const s=Math.max(r,g,b)-Math.min(r,g,b);k=e>70?0:s<40||b>r?K.metal:r>200&&g>150?K.metal:/staff|bow|spear|wand|halberd|scythe/i.test(n)?K.wood:K.hide}else k=fig?body(n,r,g,b,e):prop(n,r,g,b,e);if(k===K.wood||k===K.fur&&!fig)wood=1;o[q]=UP[0];o[q+1]=UP[1];o[q+2]=k;o[q+3]=m.a?Math.max(2,m.a[i]):255}
 if(wood)grain(m,o);return m.sf=o}
/* the grain of a plank runs along it: split the mesh into connected pieces and take the longest side of each */
function grain(m,o){const n=m.v,id=new Map(),par=new Int32Array(n),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},w=new Int32Array(n),q=v=>Math.round(v*400);for(let i=0;i<n;i++){const k=q(m.p[i*3])+','+q(m.p[i*3+1])+','+q(m.p[i*3+2]);const a=id.get(k);if(a===undefined)id.set(k,i);w[i]=a??i;par[i]=i}
 for(let i=0;i<m.x.length;i+=3){const a=find(w[m.x[i]]);par[find(w[m.x[i+1]])]=a;par[find(w[m.x[i+2]])]=a}
 const S=new Map();for(let i=0;i<n;i++){const r=find(w[i]);let s=S.get(r);if(!s)S.set(r,s={n:0,m:[0,0,0],c:[0,0,0,0,0,0],l:[]});s.l.push(i);s.n++;for(let k=0;k<3;k++)s.m[k]+=m.p[i*3+k]}
 for(const s of S.values()){const M=s.m.map(v=>v/s.n),c=s.c;for(const i of s.l){const x=m.p[i*3]-M[0],y=m.p[i*3+1]-M[1],z=m.p[i*3+2]-M[2];c[0]+=x*x;c[1]+=y*y;c[2]+=z*z;c[3]+=x*y;c[4]+=x*z;c[5]+=y*z}
  let v=[c[0]>=c[1]&&c[0]>=c[2]?1:.1,c[1]>c[0]&&c[1]>=c[2]?1:.1,c[2]>c[0]&&c[2]>c[1]?1:.1];for(let t=0;t<12;t++){v=[c[0]*v[0]+c[3]*v[1]+c[4]*v[2],c[3]*v[0]+c[1]*v[1]+c[5]*v[2],c[4]*v[0]+c[5]*v[1]+c[2]*v[2]];const l=Math.hypot(...v)||1;v=v.map(a=>a/l)}
  const u=oct(...v);for(const i of s.l)if(o[i*4+2]===K.wood||o[i*4+2]===K.fur){o[i*4]=u[0];o[i*4+1]=u[1]}}}
