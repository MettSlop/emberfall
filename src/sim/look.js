// Appearance dyes: skin, hair and cloth colours painted into the hero (and townsfolk) when the body is built.
// S.look = {head,body,cape,build,skin,hair,dye}; the last three are indexes into the lists below, 0 = as modelled.
import {hsl} from '../gfx/assets.js';
export const SKINS=[{n:'Peach',c:[240,184,144]},{n:'Pale',c:[252,214,186]},{n:'Olive',c:[214,160,112]},{n:'Bronze',c:[178,118,78]},{n:'Umber',c:[128,80,56]},{n:'Ebony',c:[86,56,46]},{n:'Ashen',c:[164,172,184]}];
export const HAIRS=[{n:'Natural',c:null},{n:'Raven',c:[34,32,42]},{n:'Chestnut',c:[122,66,40]},{n:'Copper',c:[206,92,34]},{n:'Straw',c:[226,184,110]},{n:'Silver',c:[196,200,210]},{n:'Frost',c:[112,176,214]},{n:'Violet',c:[132,84,176]},{n:'Ember',c:[255,110,34],e:42}];
export const DYES=[{n:'Undyed',c:null},{n:'Crimson',h:.985,s:1.05,l:.9,c:[156,34,42]},{n:'Rust',h:.045,s:.95,l:.95,c:[178,78,34]},{n:'Saffron',h:.115,s:.9,l:1.1,c:[204,150,46]},{n:'Moss',h:.27,s:.6,l:.85,c:[84,116,52]},{n:'Teal',h:.49,s:.8,l:.95,c:[34,128,124]},{n:'Royal',h:.61,s:.85,l:1.05,c:[48,84,170]},{n:'Plum',h:.79,s:.65,l:.95,c:[116,54,130]},{n:'Bone',h:.1,s:.16,l:1.7,c:[206,196,178]},{n:'Soot',h:.72,s:.14,l:.62,c:[52,48,58]}];
const T='ch_town',PK={engineer:T,tiefling:T,witch:T,vampire:T,cleric:T,lorekeeper:T,farmer_b:T,farmer_a:T,paladin:T,ninja:'ch_hero2',paladin_with_helmet:'ch_hero2'};
/* packs the hero's body needs besides the base ones */
export const lookPacks=(look,capes=[])=>[...new Set([look.head,look.body,capes[look.cape||0]].map(p=>PK[(p||'').split('/')[0]]).filter(Boolean))];
/* which colours are hair, and their usual brightness, per head model */
const brown=(r,g,b)=>r>g&&g>b&&r-b>56&&r-b<108&&r<184,orange=(r,g,b)=>r>138&&b<58&&g<118&&r-g>70;
const HAIR={rogue:[brown,100],ranger:[brown,100],ninja:[(r,g,b)=>Math.max(r,g,b)<50,24],paladin:[(r,g,b)=>r<98&&b>=r&&b-r<22&&r>48,72],barbarian:[(r,g,b)=>r>=g&&g>=b&&r-b<30&&r>116&&r<170,144],mage:[(r,g,b)=>Math.max(r,g,b)<62,28],knight:[(r,g,b)=>r>200&&r<235&&r-b>66,176],engineer:[orange,92],farmer_b:[orange,112],farmer_a:[orange,112],witch:[(r,g,b)=>r>194&&g<134&&b>66&&b<112,124],vampire:[(r,g,b)=>r<94&&b-r>2&&b-r<22&&r>48,74],lorekeeper:[(r,g,b)=>r>186&&b>=g&&g>=r,214],tiefling:[(r,g,b)=>g-r>36&&b>g,98]};
const skinC=(r,g,b)=>r>=236&&g>=160&&g<200&&b>=112&&b<168||r>=212&&r<236&&g>=172&&g<218&&b>=132&&r-b>36&&r-b<72;
/* heads whose skin is not the usual peach: how to spot it, its brightness and its natural tone (the hands follow) */
const FACE={paladin:[(r,g,b)=>brown(r,g,b),96,[152,88,64]],ninja:[(r,g,b)=>r>=204&&r<232&&g>=164&&g<192&&b>=108&&b<146,180,[218,178,130]]};
const cl=v=>v>255?255:v;
export function dyePaint(look){const sk=look.skin||0,hr=look.hair||0,dy=look.dye||0,hn=(look.head||'rogue').split('/')[0],fc=FACE[hn];if(!sk&&!hr&&!dy&&!fc)return null;const hd=HAIR[hn],SK=sk||!fc?SKINS[sk].c:fc[2],H=HAIRS[hr],D=DYES[dy],hood=/hood|ninja/.test(look.head||'');
 return{key:'look'+(look.head||'')+sk+'.'+hr+'.'+dy,fn:(r,g,b,x,y,z)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=r*.3+g*.6+b*.1;
  if(fc&&y>1.15&&fc[0](r,g,b)){if(!sk)return null;const k=l/fc[1];return[cl(SK[0]*k),cl(SK[1]*k),cl(SK[2]*k)]}
  if(skinC(r,g,b)){if(!sk&&!fc)return null;const k=l/194;return[cl(SK[0]*k),cl(SK[1]*k),cl(SK[2]*k)]}
  if(hr&&hd&&y>1.02&&!(M<52&&z>.34&&y>1.52&&y<1.7&&Math.abs(x)>.09&&Math.abs(x)<.33)&&hd[0](r,g,b)){const k=Math.min(1.35,Math.max(.6,l/hd[1]));return[cl(H.c[0]*k),cl(H.c[1]*k),cl(H.c[2]*k),H.e?H.e*Math.max(0,Math.min(1,(y-1.3)*1.6)):undefined].slice(0,H.e?4:3)}
  if(dy&&M-m>26&&(y<1.24||hood)){const d=(M-m)/255,L=(M+m)/510,s=d/(1-Math.abs(2*L-1)+1e-6);let h=M===r?((g-b)/255/d)%6:M===g?(b-r)/255/d+2:(r-g)/255/d+4;h=(h/6+1)%1;if(s>.24&&(h<.012||h>.155))return hsl(D.h,Math.min(.95,s*D.s),Math.min(D.l>1.5?.84:.52,L*D.l))}
  return null}}}
