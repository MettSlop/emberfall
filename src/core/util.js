// Small shared helpers. No game knowledge in here.
export const TAU=Math.PI*2;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sat=x=>x<0?0:x>1?1:x;
export const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), chance=p=>Math.random()<p, pick=a=>a[Math.random()*a.length|0];
export const wpick=(o,rnd=Math.random)=>{let t=0;for(const k in o)t+=o[k];let r=rnd()*t;for(const k in o){r-=o[k];if(r<0)return k}return Object.keys(o)[0]};
export const shuffle=(a,rnd=Math.random)=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export function rng(seed){let s=seed>>>0||1;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.R=(a,b)=>a+f()*(b-a);f.RI=(a,b)=>Math.floor(f.R(a,b+1));f.pick=a=>a[f()*a.length|0];f.chance=p=>f()<p;return f}
export const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export const turn=(a,b,max)=>{const d=angDiff(a,b);return a+clamp(d,-max,max)};
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
// facing convention: angle 0 looks along +Z; dir(a) = (sin a, cos a)
export const angTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const fmt=n=>{n=Math.floor(n);if(n<10000)return String(n);const u=['','K','M','B','T','Qa','Qi'];let i=0;while(n>=1000&&i<u.length-1){n/=1000;i++}return (n<10?n.toFixed(2):n<100?n.toFixed(1):Math.floor(n))+u[i]};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const hex=(c,a=1)=>`rgba(${c>>16&255},${c>>8&255},${c&255},${a})`;
export const css=c=>typeof c==='string'?c:'#'+c.toString(16).padStart(6,'0');
// 2D value noise, deterministic
const H=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return lerp(lerp(H(X,Y),H(X+1,Y),u),lerp(H(X,Y+1),H(X+1,Y+1),u),v)}
export const fbm=(x,y,o=3)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=noise(x,y)*a;t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/t};
// tiny event bus: on(name,fn) -> off(); emit(name,...args)
const L={};
export const on=(n,f)=>{(L[n]||(L[n]=[])).push(f);return()=>{L[n]=L[n].filter(x=>x!==f)}};
export const emit=(n,...a)=>{const l=L[n];if(l)for(const f of [...l])f(...a)};
