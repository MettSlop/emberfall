// Shared materials. Everything is vertex-coloured: rgb = albedo (sRGB), alpha = how much it glows.
import * as T from '../../lib/three.module.min.js';
import {patch} from './surface.js';
export const U={ // global uniforms, updated once per frame by gfx/stage.js
  uTime:{value:0},uFocus:{value:new T.Vector3(0,0,1)},uFocusR:{value:110},uWind:{value:new T.Vector2(.6,.35)},uRimC:{value:new T.Color(.35,.45,.7)},uEmisK:{value:2.2},
  uPush:{value:new T.Vector4(0,-99,0,1)}}; // player position: grass bends away
const VC=`#include <color_vertex>
 vColor=vec4(pow(color.rgb,vec3(2.2)),color.a);
 #ifdef USE_INSTANCING_COLOR
 vColor.rgb*=instanceColor.rgb;
 #endif`;
const FC=`diffuseColor.rgb*=vColor.rgb*(1.-.85*vColor.a);`,FS=FC+'/*SURF*/';
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bay(vec2 p){ivec2 q=ivec2(mod(p,4.));int i=q.x+q.y*4;float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (m[i]+.5)/16.;}`;
/* Actor material. Per-actor uniforms: uFlash (hit white 0..1), uDis (dissolve 0..1), uTint (rgb, a=amount), uGlow (extra emissive rgb), uRim */
export function actorMat(o={}){
 const m=new T.MeshLambertMaterial({vertexColors:true});
 const u=m.u={uFlash:{value:0},uDis:{value:0},uTint:{value:new T.Vector4(1,1,1,0)},uGlow:{value:new T.Color(0,0,0)},uRim:{value:o.rim??1},uFlashC:{value:new T.Color(1.05,.95,.85)},uDisC:{value:new T.Color(2.8,.85,.15)},uGhost:{value:o.ghost||0},uEm:{value:1},uSK:{value:1},uMolt:{value:new T.Vector4(1,.32,.05,0)}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uTime:U.uTime,uRimC:U.uRimC,uEmisK:U.uEmisK});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <color_vertex>',VC).replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vOP;uniform float uFlash,uDis,uRim,uTime,uEmisK,uGhost,uEm;uniform vec4 uTint,uMolt;uniform vec3 uGlow,uRimC,uFlashC,uDisC;${NOISE}`)
  .replace('#include <color_fragment>',`${FS}
   float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,uTint.rgb*(lum*1.6+.04),uTint.a);
   float mc=0.;if(uMolt.a>0.){vec3 mp=vOP*3.4+vec3(0.,-uTime*.05,0.);float a1=abs(n3(mp)-.5),a2=abs(n3(mp*2.1+7.)-.5);mc=smoothstep(.055,.0,a1)+.6*smoothstep(.06,.0,a2)*smoothstep(.2,.05,a1);mc*=.65+.35*sin(uTime*3.+vOP.y*4.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.006,.007)+diffuseColor.rgb*.03,uMolt.a);}
   float dn=0.;if(uDis>0.){dn=n3(vOP*7.)*.75+n3(vOP*19.)*.25;if(dn<uDis)discard;}
   if(uGhost>0.){if(bay(gl_FragCoord.xy)<uGhost)discard;}`)
  .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=vColor.rgb*vColor.a*uEmisK*uEm+uGlow+mix(uMolt.rgb,uMolt.rgb+vec3(.3,.3,.08),mc*mc)*mc*uMolt.a*1.55;`)
  .replace('#include <opaque_fragment>',`/*SPEC*/float fr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6);
   outgoingLight+=mix(uRimC,uMolt.rgb*vec3(1.,.7,.6),uMolt.a)*fr*uRim*(.35+.65*clamp(vNormal.y*.7+.5,0.,1.));
   if(uDis>0.)outgoingLight+=uDisC*smoothstep(uDis+.13,uDis,dn);
   outgoingLight=outgoingLight*(1.+1.7*uFlash)+uFlashC*uFlash*(.1+.3*clamp(vNormal.y*.6+.4,0.,1.));   // hit flash keeps the shading readable
   #include <opaque_fragment>`);patch(s)};
 m.customProgramCacheKey=()=>'actor';return m}
/* Static props (instanced). wind=1 sways with height; fade=1 dithers away when it hides the player */
export function propMat({wind=0,fade=1}={}){
 const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:U.uTime,uFocus:U.uFocus,uFocusR:U.uFocusR,uWind:U.uWind,uEmisK:U.uEmisK,uPush:U.uPush});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform vec2 uWind;uniform vec4 uPush;').replace('#include <color_vertex>',VC);
  if(wind)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   vec3 ip=instanceMatrix[3].xyz;float hy=max(0.,position.y);
   ${wind===2?`float k=hy*hy*.55;`:`float k=hy*hy*.012;`}
   float ph=ip.x*.35+ip.z*.27;vec2 sw=uWind*(sin(uTime*1.3+ph)+.5*sin(uTime*2.9+ph*2.1))*k;
   ${wind===2?`vec2 dp=ip.xz-uPush.xz;float dl=length(dp);if(dl<1.4)sw+=normalize(dp+.001)*(1.4-dl)*hy*.9;`:''}
   mat3 wm=mat3(instanceMatrix);vec3 wd=vec3(sw.x,0.,sw.y);transformed+=wd*wm/dot(wm[0],wm[0]);
   #endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform vec3 uFocus;uniform float uFocusR,uEmisK;${NOISE}`)
  .replace('#include <color_fragment>',`${FS}
   ${fade?`if(gl_FragCoord.z<uFocus.z){float fd=length((gl_FragCoord.xy-uFocus.xy)*vec2(1.,.8))/uFocusR;if(fd<1.&&bay(gl_FragCoord.xy)>smoothstep(.45,1.,fd)*.85+.12)discard;}`:''}`)
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*vColor.a*uEmisK;').replace('#include <opaque_fragment>','/*SPEC*/\n#include <opaque_fragment>');patch(s)};
 m.customProgramCacheKey=()=>'prop'+wind+fade;return m}
/* Terrain: vertex colours + tiling detail (r: grain, g: cracks/pebbles) */
let DT=null;
function detailTex(){if(DT)return DT;const n=256,d=new Uint8Array(n*n*4),g=[];const L=(c,s)=>{const a=[];for(let i=0;i<c*c;i++)a.push(Math.random());return(x,y)=>{x=x/n*c;y=y/n*c;const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),q=(i,j)=>a[((j%c+c)%c)*c+((i%c+c)%c)];return (q(X,Y)*(1-u)+q(X+1,Y)*u)*(1-v)+(q(X,Y+1)*(1-u)+q(X+1,Y+1)*u)*v}};
 const a=L(8),b=L(16),c=L(32),e=L(64),cells=[];for(let i=0;i<90;i++)cells.push([Math.random()*n,Math.random()*n]);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=a(x,y)*.4+b(x,y)*.3+c(x,y)*.2+e(x,y)*.1;let d1=1e9,d2=1e9;for(const p of cells){let dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);if(dx>n/2)dx=n-dx;if(dy>n/2)dy=n-dy;const q=dx*dx+dy*dy;if(q<d1){d2=d1;d1=q}else if(q<d2)d2=q}
  const cr=Math.min(1,(Math.sqrt(d2)-Math.sqrt(d1))/5);const i=(y*n+x)*4;d[i]=v*255;d[i+1]=cr*255;d[i+2]=e(x,y)*255;d[i+3]=255}
 DT=new T.DataTexture(d,n,n);DT.wrapS=DT.wrapT=T.RepeatWrapping;DT.magFilter=T.LinearFilter;DT.minFilter=T.LinearMipmapLinearFilter;DT.generateMipmaps=true;DT.anisotropy=4;DT.needsUpdate=true;return DT}
export function groundMat({grain=.5,crack=0,scale=.12,wet=0}={}){
 const m=new T.MeshLambertMaterial({vertexColors:true});const u={uDT:{value:detailTex()},uG:{value:new T.Vector4(grain,crack,scale,wet)}};m.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uEmisK:U.uEmisK,uTime:U.uTime});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vW;').replace('#include <color_vertex>',VC).replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position.xz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vW;uniform sampler2D uDT;uniform vec4 uG;uniform float uEmisK,uTime;')
  .replace('#include <color_fragment>',`${FC}
   vec4 d1=texture2D(uDT,vW*uG.z),d2=texture2D(uDT,vW*uG.z*3.7+.37);
   float gr=(d1.r*.6+d2.r*.4-.5)*2.;diffuseColor.rgb*=1.+gr*uG.x;
   float ck=smoothstep(.0,.55,d1.g);diffuseColor.rgb*=mix(1.,.55+.45*ck,uG.y);`)
  .replace('#include <emissivemap_fragment>',`float lv=vColor.a;totalEmissiveRadiance+=vColor.rgb*lv*uEmisK*(.75+.5*texture2D(uDT,vW*.07+vec2(uTime*.013,uTime*.009)).r+.5*(1.-ck));`)};
 m.customProgramCacheKey=()=>'ground';return m}
export {T};
