// Renderer, camera, lights and post-processing. `stage` is a singleton created by initStage(canvas).
import {T,U} from './mat.js';
import {damp,lerp,clamp,R} from '../core/util.js';
export const stage={q:2}; // q: quality 0 low, 1 mid, 2 high
const TIERS=[{dpr:1,ms:0,sh:0,bloom:0},{dpr:1.5,ms:2,sh:1024,bloom:1},{dpr:2,ms:4,sh:2048,bloom:1}];
export const MOODS={}; // filled by world/biomes.js: {fog,near,far,sky,ground,hemi,sun,sunI,sunDir,grade:{lo,hi,sat,con,exp},rim}
export function initStage(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,depth:true});
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;r.autoClear=true;r.info.autoReset=false;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.5,130);scene.fog=new T.Fog(0x101018,24,58);scene.background=new T.Color(0x101018);
 const hemi=new T.HemisphereLight(0x8899cc,0x332222,1.2),sun=new T.DirectionalLight(0xaabbff,1.6),ember=new T.PointLight(0xff8a3c,0,13,1.2);
 sun.castShadow=true;sun.shadow.bias=-.0008;sun.shadow.normalBias=.05;const sc=sun.shadow.camera;sc.near=1;sc.far=60;scene.add(hemi,sun,sun.target,ember);
 const pts=[];for(let i=0;i<5;i++){const p=new T.PointLight(0xffaa55,0,9,1.7);p.visible=true;scene.add(p);pts.push(p)}
 Object.assign(stage,{r,scene,cam,hemi,sun,ember,pts,lights:new Set(),flashes:[],w:1,h:1,dpr:1,post:null,studio:null,
  c:{x:0,z:0,y:0,zoom:1,zt:1,shake:0,yaw:0,pitch:.93,lookX:0,lookZ:0,cine:null},fade:0,hurt:0,form:0,grey:0});
 stage.post=makePost(r);setQuality(stage.q);resize();addEventListener('resize',()=>setTimeout(resize,60));return stage}
export function setQuality(q){stage.q=clamp(q,0,2);const t=TIERS[stage.q],s=stage.sun;s.castShadow=t.sh>0;if(t.sh){s.shadow.mapSize.set(t.sh,t.sh);if(s.shadow.map){s.shadow.map.dispose();s.shadow.map=null}}stage.scale=1;resize()}
export function resize(){const {r,cam}=stage;if(!r)return;const w=innerWidth,h=innerHeight,t=TIERS[stage.q];stage.w=w;stage.h=h;stage.dpr=Math.min(devicePixelRatio||1,t.dpr)*(stage.scale||1);r.setPixelRatio(stage.dpr);r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 const W=Math.round(w*stage.dpr),H=Math.round(h*stage.dpr);stage.post.size(W,H,t);
 // keep a useful width of ground visible in portrait
 stage.distBase=w<h?clamp(23.5*(.52/(w/h))**.35,21,27):17.5}
/* world lights: addLight({x,y,z,c,i,r,flick}) -> handle; the 5 nearest to the camera focus are real lights */
export function addLight(o){const l={y:1.5,c:0xffa050,i:10,r:8,flick:.25,...o,s:Math.random()*99};stage.lights.add(l);return l}
export const dropLight=l=>stage.lights.delete(l);
export function flash(x,z,c=0xffaa55,i=26,r=9,t=.22,y=1.4){stage.flashes.push({x,y,z,c,i,r,t,T:t,s:0})}
export function setMood(m){const {scene,hemi,sun}=stage;stage.mood=m;scene.fog.color.set(m.fog);scene.background.set(m.fog);scene.fog.near=m.near||26;scene.fog.far=m.far||62;hemi.color.set(m.sky);hemi.groundColor.set(m.ground);hemi.intensity=m.hemi;sun.color.set(m.sun);sun.intensity=m.sunI;U.uRimC.value.set(m.rim||0x6078b0);stage.post.grade(m.grade||{});stage.ember.color.set(m.emberC||0xff8a3c);stage.emberI=m.emberI??9}
export const shake=(a=.3)=>{stage.c.shake=Math.min(1.2,stage.c.shake+a*(stage.shakeK??1))};
const v=new T.Vector3(),PT=new T.Vector3();
/* follow: {x,y,z}; look: optional offset; called once per frame before render */
export function updateStage(dt,rt,focus,look){const {cam,c,sun,ember,pts}=stage;U.uTime.value+=dt;
 const k=1-Math.exp(-7*dt);if(c.snap){c.x=focus.x;c.y=focus.y;c.z=focus.z;c.snap=0}c.x+=(focus.x-c.x)*k;c.y+=(focus.y-c.y)*k*.6;c.z+=(focus.z-c.z)*k;
 c.lookX=damp(c.lookX,look?look.x:0,2.6,dt);c.lookZ=damp(c.lookZ,look?look.z:0,2.6,dt);c.zoom=damp(c.zoom,c.zt,3,dt);c.shake=Math.max(0,c.shake-rt*2.2);
 let tx=c.x+c.lookX,ty=c.y+.9,tz=c.z+c.lookZ,D=stage.distBase*c.zoom*(c.zx=damp(c.zx||1,c.zxt||1,1.7,dt)),yaw=c.yaw,pit=c.pitch;
 if(c.cine){const q=c.cine;q.t=Math.min(1,(q.t||0)+rt/(q.in||.8));const e=q.out!==undefined?(q.out=Math.max(0,q.out-rt/.7)):q.t,s=e*e*(3-2*e);tx=lerp(tx,q.x,s);ty=lerp(ty,q.y??1.4,s);tz=lerp(tz,q.z,s);D=lerp(D,q.d||9,s);yaw=lerp(yaw,q.yaw||0,s)+(q.spin||0)*(q.k=(q.k||0)+rt);pit=lerp(pit,q.pitch||.45,s);if(q.out===0)c.cine=null}
 const lk=c.cine?.32+.68*Math.min(1,Math.max(0,(D-3)/5.5)):1;   // close-ups: lamps that light a whole clearing would burn a face out
 const cp=Math.cos(pit),sp=Math.sin(pit),s2=c.shake*c.shake;
 cam.position.set(tx+Math.sin(yaw)*cp*D+R(-1,1)*s2*.7,ty+sp*D+R(-1,1)*s2*.7,tz+Math.cos(yaw)*cp*D+R(-1,1)*s2*.35);cam.lookAt(tx,ty,tz);if(s2)cam.rotateZ(R(-1,1)*s2*.018);cam.updateMatrixWorld();
 // occlusion fade focus
 v.set(focus.x,focus.y+.9,focus.z).project(cam);U.uFocus.value.set((v.x*.5+.5)*stage.w*stage.dpr,(v.y*.5+.5)*stage.h*stage.dpr,v.z*.5+.5-.0022);U.uFocusR.value=stage.h*stage.dpr*.13;U.uPush.value.set(focus.x,focus.y,focus.z,1);
 // shadow camera follows, snapped to texels
 if(sun.castShadow){const S=stage.w<stage.h?15:19,sc=sun.shadow.camera;if(sc.right!==S){sc.left=-S;sc.right=S;sc.top=S;sc.bottom=-S;sc.updateProjectionMatrix()}const q=2*S/sun.shadow.mapSize.x*4;const fx=Math.round(tx/q)*q,fz=Math.round((tz-3)/q)*q;const d=stage.mood?.sunDir||[-.5,1,.35];sun.position.set(fx+d[0]*24,d[1]*24,fz+d[2]*24);sun.target.position.set(fx,0,fz);sun.target.updateMatrixWorld()}
 ember.position.set(focus.x,focus.y+3.4,focus.z+1);ember.intensity=lk*(stage.emberI||0)*(stage.emberK??1)*(1+.08*Math.sin(U.uTime.value*7)+.05*Math.sin(U.uTime.value*13.7));
 // dynamic light pool
 const L=[];for(const l of stage.lights){const d=(l.x-tx)**2+(l.z-tz)**2;if(d<900)L.push([d-(l.pri||0)*200,l])}
 for(let i=stage.flashes.length-1;i>=0;i--){const f=stage.flashes[i];f.t-=dt;if(f.t<=0)stage.flashes.splice(i,1);else L.push([-1000,f])}
 L.sort((a,b)=>a[0]-b[0]);for(let i=0;i<pts.length;i++){const p=pts[i],l=L[i]&&L[i][1];if(!l){p.intensity=0;continue}p.position.set(l.x,l.y,l.z);p.color.set(l.c);p.distance=l.r*1.4;p.intensity=lk*(l.T?l.i*(l.t/l.T):l.i*(1-l.flick+l.flick*(.5+.5*Math.sin(U.uTime.value*9+l.s)*Math.sin(U.uTime.value*5.3+l.s*2))))}}
export function worldToScreen(x,y,z,out={}){PT.set(x,y,z).project(stage.cam);out.x=(PT.x*.5+.5)*stage.w;out.y=(-PT.y*.5+.5)*stage.h;out.off=PT.z>1;return out}
export function renderStage(dt){if(stage.skip&&!stage.studio)return;   // an opaque menu covers the world
 const {r}=stage;r.info.reset();if(stage.studio)stage.post.render(stage.studio.scene,stage.studio.cam,dt);else stage.post.render(stage.scene,stage.cam,dt)}
/* S(): one broken pixel (NaN, negative) must not spread through the glow */
/* ---------- post: MSAA HDR target -> bloom pyramid -> grade ---------- */
function makePost(r){const gl=r.getContext(),hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')),type=hdr?T.HalfFloatType:T.UnsignedByteType;
 const quad=new T.Mesh(new T.BufferGeometry(),null);quad.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));quad.frustumCulled=false;const qs=new T.Scene(),qc=new T.Camera();qs.add(quad);
 const vs='varying vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
 const mk=(fs,u)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});
 const dn=mk(`varying vec2 vU;uniform sampler2D t;uniform vec2 px;uniform float th;vec3 S(vec2 p){vec3 c=texture2D(t,p).rgb;return c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r+c.g+c.b<1e4?c:vec3(0.);}void main(){vec3 c=S(vU)*4.+S(vU+px)+S(vU+px*vec2(-1.,1.))+S(vU+px*vec2(1.,-1.))+S(vU-px);c/=8.;if(th>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*1.7,l);}gl_FragColor=vec4(c,1.);}`,{t:{value:null},px:{value:new T.Vector2()},th:{value:0}});
 const up=mk(`varying vec2 vU;uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,vU+px*vec2(-1.,0.)).rgb+texture2D(t,vU+px*vec2(1.,0.)).rgb+texture2D(t,vU+px*vec2(0.,1.)).rgb+texture2D(t,vU+px*vec2(0.,-1.)).rgb+2.*(texture2D(t,vU+px*.7).rgb+texture2D(t,vU-px*.7).rgb);gl_FragColor=vec4(c/8.*k+texture2D(b,vU).rgb,1.);}`,{t:{value:null},b:{value:null},px:{value:new T.Vector2()},k:{value:1}});
 const fin=mk(`varying vec2 vU;uniform sampler2D t,b;uniform float bl,ex,sat,con,vig,fade,hurt,form,tm,grey;uniform vec3 lo,hi,fc;uniform vec2 asp;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 u=vU,d=(u-.5)*asp;float r=dot(d,d);
  if(form>0.)u+=sin(vec2(u.y*38.+tm*3.,u.x*31.-tm*2.4))*.0011*form*smoothstep(.1,.5,r);
  vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*bl;c=aces(c*ex);
  c=pow(max(c,0.),vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-grey));c=(c-.5)*con+.5;c*=mix(lo,hi,smoothstep(0.,.8,l));
  c*=1.-vig*smoothstep(.1,.6,r);
  c=mix(c,vec3(.72,.04,.03),hurt*smoothstep(.06,.55,r)*.8);c=mix(c,vec3(1.,.42,.1)*(.35+l),form*smoothstep(.16,.6,r)*.45);
  float g=fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453);c+=(g-.5)*.014;
  c=mix(c,fc,fade);gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},bl:{value:.8},ex:{value:1},sat:{value:1},con:{value:1.05},vig:{value:.55},fade:{value:0},hurt:{value:0},form:{value:0},grey:{value:0},tm:{value:0},lo:{value:new T.Vector3(1,1,1)},hi:{value:new T.Vector3(1,1,1)},fc:{value:new T.Vector3(0,0,0)},asp:{value:new T.Vector2(1,1)}});
 let main=null,lv=[],upR=[],T0=TIERS[2];const black=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
 const RT=(w,h,o)=>new T.WebGLRenderTarget(Math.max(1,w),Math.max(1,h),{type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});
 const pass=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(qs,qc)};
 return {hdr,size(W,H,t){T0=t;main&&main.dispose();[...lv,...upR].forEach(x=>x.dispose());lv=[];upR=[];main=RT(W,H,{depthBuffer:true,samples:t.ms});if(t.bloom){let w=W>>1,h=H>>1;for(let i=0;i<5;i++){w=w>>1;h=h>>1;lv.push(RT(w,h));if(i<4)upR.push(RT(w,h))}}const a=W/H;fin.uniforms.asp.value.set(a>1?1:a**.35,a>1?(1/a)**.35:1)},
  grade(g){const u=fin.uniforms;u.lo.value.fromArray(g.lo||[1,1,1]);u.hi.value.fromArray(g.hi||[1,1,1]);u.sat.value=g.sat??1.05;u.con.value=g.con??1.06;u.ex.value=g.exp??1;u.vig.value=g.vig??.6;u.bl.value=g.bloom??.8;dn.th0=g.th??1},
  render(s,c,dt){const u=fin.uniforms;r.setRenderTarget(main);r.clear();r.render(s,c);
   if(T0.bloom){let src=main.texture,w=main.width,h=main.height;for(let i=0;i<lv.length;i++){dn.uniforms.t.value=src;dn.uniforms.px.value.set(1.1/w,1.1/h);dn.uniforms.th.value=i?0:(dn.th0||1);pass(dn,lv[i]);src=lv[i].texture;w=lv[i].width;h=lv[i].height}
    for(let i=upR.length-1;i>=0;i--){up.uniforms.t.value=src;up.uniforms.b.value=lv[i].texture;up.uniforms.px.value.set(1/w,1/h);up.uniforms.k.value=.9;pass(up,upR[i]);src=upR[i].texture;w=upR[i].width;h=upR[i].height}u.b.value=src}else u.b.value=black;
   u.t.value=main.texture;u.tm.value=(u.tm.value+dt)%60;u.fade.value=stage.fade;u.hurt.value=stage.hurt;u.form.value=stage.form;u.grey.value=stage.grey;pass(fin,null)}}}
/* render an actor/scene to a small 2D canvas (portraits, item icons) */
export function snapshot(root,cv,{cam:cm,light=1,bg=null}={}){const {r}=stage,w=cv.width,h=cv.height,s=new T.Scene();if(bg!==null)s.background=new T.Color(bg);s.add(new T.HemisphereLight(0xbfd0ff,0x40302a,1.6*light));const d=new T.DirectionalLight(0xffe2c0,2.6*light);d.position.set(2,3,4);s.add(d);const b=new T.DirectionalLight(0xff7a3c,1.8*light);b.position.set(-3,2,-3);s.add(b);const par=root.parent;s.add(root);root.updateMatrixWorld(true);
 const rt=new T.WebGLRenderTarget(w*2,h*2,{samples:4}),old=r.getRenderTarget(),sh=r.shadowMap.enabled,ca=new T.Color(),oa=r.getClearAlpha();r.getClearColor(ca);r.shadowMap.enabled=false;const osp=r.outputColorSpace;r.setClearColor(0,0);r.setRenderTarget(rt);r.clear();r.render(s,cm);const px=new Uint8Array(w*h*16);r.readRenderTargetPixels(rt,0,0,w*2,h*2,px);r.setRenderTarget(old);r.setClearColor(ca,oa);r.shadowMap.enabled=sh;rt.dispose();
 const im=new ImageData(w*2,h*2),W=w*8;for(let y=0;y<h*2;y++){const a=(h*2-1-y)*W,o=y*W;for(let x=0;x<W;x+=4){const al=px[a+x+3];for(let k=0;k<3;k++){const c=px[a+x+k]/255;im.data[o+x+k]=255*Math.min(1,Math.pow(c/(c*.55+.62),.4545))}im.data[o+x+3]=al}}
 const t=document.createElement('canvas');t.width=w*2;t.height=h*2;t.getContext('2d').putImageData(im,0,0);const g=cv.getContext('2d');g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(t,0,0,w,h);s.remove(root);if(par)par.add(root)}
