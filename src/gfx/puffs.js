// Particles for studio sets (title, map, story): the same atlas as fx.js, but living inside any scene.
// const p=puffs(scene,400); p.add({x,y,z,vx,vy,vz,s:[a,b],life,tex,c:[from,to],k,a,spin,add}); it advances itself whenever its scene is drawn.
import {T} from './mat.js';
import {TEX} from './fx.js';
import {R,lerp,TAU} from '../core/util.js';
let tex=null;const col=new T.Color(),CC=new Map(),rgb=h=>{let q=CC.get(h);if(!q){col.set(h);CC.set(h,q=[col.r,col.g,col.b])}return q};
export function puffs(scene,max=300){if(!tex){tex=new T.TextureLoader().load(new URL('../../assets/tex/fx.png',import.meta.url).href);tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);const mk=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*k),k);a.setUsage(T.DynamicDrawUsage);g.setAttribute(n,a);return a};const A=mk('ip',4),B=mk('iq',4),C=mk('ic',4);
 // ic.a = opacity, iq.z = how much it hides what is behind (0 light, 1 smoke)
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{t:{value:tex}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec4 ip,iq,ic;varying vec2 vU;varying vec4 vC;varying float vH;void main(){float s=sin(iq.x),c=cos(iq.x);vec2 q=vec2(position.x*c-position.y*s,position.x*s+position.y*c)*ip.w;q.y*=iq.w;vec4 v=modelViewMatrix*vec4(ip.xyz,1.);v.xy+=q;gl_Position=projectionMatrix*v;float i=iq.y;vU=(vec2(mod(i,8.),3.-floor(i/8.))+position.xy+.5)/vec2(8.,4.);vC=ic;vH=iq.z;}`,
  fragmentShader:`uniform sampler2D t;varying vec2 vU;varying vec4 vC;varying float vH;void main(){float a=texture2D(t,vU).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,a*vH);}`}));
 m.frustumCulled=false;m.renderOrder=20;scene.add(m);const L=[];let last=0;const p={m,L,tick:null,
  add(o){if(L.length>=max)return;L.push({t:0,vx:0,vy:0,vz:0,life:1,k:1,a:1,r:R(0,TAU),spin:0,add:1,tex:TEX.glow,asp:1,...o,c0:rgb(o.c[0]),c1:rgb(o.c[o.c.length-1]),s0:o.s[0],s1:o.s[1]??o.s[0]});return L[L.length-1]},
  step(dt){if(p.tick)p.tick(dt);for(let i=L.length-1;i>=0;i--){const q=L[i];q.t+=dt;if(q.t>=q.life&&q.life!==Infinity){L[i]=L[L.length-1];L.pop();continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.r+=q.spin*dt;if(q.up)q.up(q,dt)}}};
 /* a small fire at x,y,z. s: size */
 p.fire=(x,y,z,s=1,n=1)=>{const o=p.tick;p.tick=dt=>{o&&o(dt);const e=n*(p.fireK??1);if(Math.random()<dt*26*e)p.add({x:x+R(-.16,.16)*s,y:y+R(0,.1)*s,z:z+R(-.16,.16)*s,vy:R(.7,1.5)*s,life:R(.45,.85),s:[.62*s,.1*s],tex:Math.random()<.5?TEX.flame:TEX.fire,c:[0xffc860,0xff3400],k:1.5,a:.9,spin:R(-1,1),r:R(-.5,.5)});if(Math.random()<dt*5*e)p.add({x:x+R(-.2,.2)*s,y:y+.4*s,z:z+R(-.2,.2)*s,vx:R(-.25,.25)*s,vy:R(.6,1.5)*s,vz:R(-.2,.2)*s,life:R(1.2,2.6),s:[.07*s,.02*s],c:[0xffc060,0xff4000],k:3})}};
 m.onBeforeRender=()=>{const now=performance.now(),dt=Math.min(.05,last?(now-last)/1000:.016);if(now-last<4)return;last=now;p.step(dt);let n=0;for(const q of L){const k=q.life===Infinity?0:q.t/q.life,f=q.life===Infinity?1:k<.15?k/.15:1-((k-.15)/.85)**1.7,i=n*4,s=lerp(q.s0,q.s1,k);A.array[i]=q.x;A.array[i+1]=q.y;A.array[i+2]=q.z;A.array[i+3]=s;B.array[i]=q.r;B.array[i+1]=q.tex;B.array[i+2]=q.add?0:1;B.array[i+3]=q.asp;for(let c=0;c<3;c++)C.array[i+c]=lerp(q.c0[c],q.c1[c],k)*q.k;C.array[i+3]=q.a*f;n++}g.instanceCount=n;A.needsUpdate=B.needsUpdate=C.needsUpdate=true};
 g.instanceCount=1;return p}
