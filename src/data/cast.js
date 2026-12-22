// Everyone with a face. CAST[id]={n:name, t:title, spec:actor spec (see gfx/assets.js makeActor), pack:[asset packs], idle, talk:[gesture clips], c:name colour, icon: used when there is no body}
// Repaint a kit character without new assets: wear(key,{cloth:[dark,light],hair,skin,leather,metal}) maps each material to a two-colour ramp.
import {heroSpec} from '../sim/hero.js';
import {S} from '../core/state.js';
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t], sat=x=>x<0?0:x>1?1:x;
const HEADY=1.06;
export const wear=(key,o)=>({key:'w'+key,fn:(r,g,b,x,y,z)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),l=(r*.35+g*.5+b*.15)/255,skin=r>205&&g>150&&g<212&&b>112&&b<190&&r-b>50;let k;
 if(skin)k=o.skin&&mix(o.skin[0],o.skin[1],sat((l-.68)/.12));
 else if(y>HEADY&&!(o.hood&&g>r*1.25)){if(M<44&&!o.dark)return null;k=o.hair&&mix(o.hair[0],o.hair[1],sat((l-(o.hl??.2))/(o.hh??.3)))}
 else if(M-m<30)k=o.metal&&mix(o.metal[0],o.metal[1],sat((l-.25)/.5));
 else if(r>=g&&g>=b&&!o.all)k=o.leather&&mix(o.leather[0],o.leather[1],sat((l-.2)/.4));
 else k=o.cloth&&mix(o.cloth[0],o.cloth[1],sat((l-.12)/.4));
 return k?[...k,...(o.glow?[o.glow(y,l,skin)]:[])]:null}});
/* living flame: dark coals at the feet, white heat in the hair */
const flame={key:'flame',fn:(r,g,b,x,y,z)=>{const M=Math.max(r,g,b),l=(r*.35+g*.5+b*.15)/255;if(y>HEADY&&M<44)return[60,12,4,0];const skin=r>205&&g>150&&g<212&&b>112;if(skin)return[255,158,84,.3];const t=sat(y/2.1);if(y>HEADY)return[255,122+l*110,16+l*70,.5];return[...mix([120,18,6],[255,112,26],sat(t*1.5+l*.4-.15)),t*.42]}};
/* a man who swallowed the sun: ash outside, light in the cracks */
const burnt={key:'burnt',fn:(r,g,b,x,y,z)=>{const l=(r*.35+g*.5+b*.15)/255,q=Math.sin(x*17+y*9)*Math.sin(y*21-z*13)*Math.sin(z*15+x*7);if(y>HEADY)return q>.5?[255,140,50,.8]:[70+l*110,62+l*100,60+l*96,0];return q>.38?[255,120,36,1]:[...mix([40,30,30],[126,98,78],sat(l*1.5)),0]}};
const stone={key:'stone',fn:(r,g,b)=>{const l=(r*.35+g*.5+b*.15)/255;return r>150&&g<90?[150,86,48]:[...mix([54,58,70],[176,178,184],sat((l-.15)/.6))]}};
const B=n=>['Body','ArmLeft','ArmRight','LegLeft','LegRight'].map(p=>n+'/'+p);
const HIDE=wear('sable',{cloth:[[34,20,26],[96,58,54]],leather:[[52,34,30],[140,98,74]],skin:[[214,178,164],[232,200,186]],hair:[[14,10,18],[58,44,70]],dark:1,hl:.02,hh:.12,metal:[[60,52,58],[150,136,130]]});
export const CAST={
 hero:{n:'You',t:'Devourer'},
 ilyra:{n:'Ilyra',t:'The last flame of the old sun',c:'#ffb050',spec:{parts:[...B('witch'),'witch/Head'],paint:flame,rim:1.2,scale:.84},pack:['ch_town'],idle:'Idle_B',talk:['Interact','Waving']},
 coals:{n:'The voice in the coals',t:'It knows your name',c:'#ff6a3a',icon:'burning-embers'},
 bram:{n:'Bram',t:'Shield of Cinderhold',c:'#e0b064',spec:{parts:'paladin',hold:{r:'hammer_C',l:'shield_D'},scale:1.08},pack:['ch_town'],idle:'Idle_A',talk:['Interact']},
 wren:{n:'Wren',t:"Bram's daughter",c:'#e0b064',spec:{parts:[...B('rogue'),'farmer_b/Head'],paint:wear('wren',{cloth:[[70,40,40],[190,120,90]],hair:[[40,22,18],[96,60,44]],skin:[[150,92,62],[172,110,76]],hl:.3,hh:.2}),scale:.58},pack:['ch_town'],idle:'Idle_B',talk:['Waving']},
 child:{n:'A small voice',t:'From the cage',spec:{parts:[...B('rogue'),'rogue/Head'],paint:wear('child',{cloth:[[60,60,80],[150,150,170]],hair:[[120,80,40],[210,160,90]],hl:.25,hh:.25}),scale:.55},pack:[],idle:'Idle_B'},
 seren:{n:'Seren',t:'Snow Ranger',c:'#a8d8f0',spec:{parts:[...B('ranger'),'ranger/Quiver','ranger/Cape','farmer_b/Head'],paint:wear('seren',{cloth:[[40,70,96],[150,190,214]],hair:[[150,160,176],[244,244,240]],leather:[[60,48,46],[206,196,184]],hl:.3,hh:.2}),hold:{l:'bow_B_withString'},scale:.98},pack:['ch_town'],idle:'Idle_B',talk:['Interact']},
 vex:{n:'Vex',t:'Gravewitch',c:'#b4e08a',spec:{parts:'witch',paint:{key:'vex',fn:(r,g,b,x,y)=>{const l=(r*.35+g*.5+b*.15)/255;if(r>205&&g>150&&g<212&&b>112)return[206,196,160];if(r>g*1.6&&y>.9)return[...mix([52,30,72],[150,110,176],sat((l-.3)/.25))];if(r>150&&g>80&&b<60)return[...mix([90,110,40],[176,206,90],sat((l-.3)/.3))];if(g>=r&&g>b)return[...mix([34,26,44],[92,74,104],sat((l-.2)/.25))];return null}},hold:{r:'staff_C'}},pack:['ch_town'],idle:'Idle_A',talk:['Interact','Magic_Raise']},
 kit:{n:'Kit',t:'Thief of the Marsh',c:'#f0c05a',spec:{parts:'rogue_hooded',skip:/Mask/,paint:wear('kit',{hood:1,cloth:[[84,58,20],[204,152,62]],leather:[[40,34,44],[110,92,104]]}),hold:{r:'dagger_B',l:'dagger_B'},scale:.82},pack:[],idle:'Idle_B',talk:['Waving','Interact']},
 orum:{n:'Orum',t:'Last of the Titans',c:'#e0c49a',spec:{rig:'rig_l',parts:'4gtn_forgotten',scale:.9},pack:['ch_r4'],idle:'Idle_A'},
 sable:{n:'Sable',t:'The first ember',c:'#e87a8a',spec:{parts:[...B('druid'),'mage/Head','rogue/Cape'],paint:HIDE,hold:{r:'fistweapon_C_right',l:'fistweapon_C_left'},rim:1.5},pack:[],idle:'Idle_B',talk:['Interact','Waving']},
 aurel:{n:'Aurel',t:'Priest of the sun',c:'#ffcf7a',spec:{parts:[...B('cleric'),'necromancer/Head'],paint:burnt,rim:1.8},pack:['ch_town','ch_r2'],idle:'Idle_A',talk:['Interact']},
 haldis:{n:'Haldis',t:'Smith of the gods. Blind.',c:'#ffb27a',spec:{rig:'rig_l',parts:'orcbrute',paint:stone,hold:{r:'hammer_D'},scale:.95},pack:['ch_r4'],idle:'Idle_B'},
 preacher:{n:'High Priest Osk',t:'First of the Sun-Eaters',c:'#ff8a6a',spec:{parts:'tiefling',hold:{r:'staff_D'}},pack:['ch_town'],idle:'Idle_A',talk:['Magic_Raise']},
 halla:{n:'Halla',t:'Ranger scout',c:'#a8d8f0',spec:{parts:[...B('ranger'),'rogue/Head'],paint:wear('halla',{hair:[[90,40,24],[196,110,60]],hl:.3,hh:.2}),scale:.96},pack:['ch_town'],idle:'Idle_B',talk:['Interact']},
 pup:{n:'White pup',spec:{rig:'cr_wolf',parts:'wolf',scale:.34,tint:[1.5,1.6,1.8,.9]},pack:['cr_wolf'],idle:'Idle_2'},
 toll:{n:'The Toll Keeper',t:'“Toll.”',spec:{parts:'caveman',scale:1.15},pack:['ch_r1'],idle:'Idle_B'},
 otheryou:{n:'The Other You',t:'Half a second late',c:'#9fd8ff',get spec(){return{...heroSpec(S,false),tint:[.42,.5,.72,.62],rim:3}},pack:['ch_hero2','ch_town'],idle:'Idle_A',talk:['Interact']},
 kneeler:{n:'Sun-Eater',spec:{parts:'cleric',paint:wear('kneel',{all:1,cloth:[[60,14,16],[170,50,36]],metal:[[60,30,26],[150,90,60]]})},pack:['ch_town'],idle:'Idle_A'},
 refugee:{n:'A tired man',t:'On the crypt road',spec:{parts:[...B('farmer_a'),'farmer_a/Head'],paint:wear('ref',{hair:[[60,54,56],[150,144,146]],hl:.3,hh:.2,cloth:[[56,56,64],[120,116,118]],leather:[[60,48,40],[120,96,78]]})},pack:['ch_town'],idle:'Idle_B'},
 nan:{n:'Old Nan',t:'Marsh wife',spec:{parts:[...B('witch'),'witch/Head','witch/Glasses'],paint:wear('nan',{cloth:[[50,60,64],[120,136,132]],hair:[[140,136,140],[226,222,220]],leather:[[80,60,50],[160,128,100]],hl:.35,hh:.2}),scale:.88},pack:['ch_town'],idle:'Idle_B'},
 pell:{n:'Pell',t:'Keeper of the Bell',c:'#d8c8a0',spec:{parts:'lorekeeper',hold:{r:'journal_closed'}},pack:['ch_town'],idle:'Idle_A',talk:['Interact']},
 smith:{n:'Marta',t:'Smith',c:'#ffa86a',spec:{parts:[...B('engineer'),'hoarder/Head','engineer/Goggles'],hold:{r:'hammer_A'}},pack:['ch_town'],idle:'Hammering',talk:['Interact']},
 trader:{n:'Odo',t:'Trader',c:'#e8c86a',spec:{parts:[...B('hoarder'),'hoarder/Backpack','hoarder/HipPouch_Left','hoarder/HipPouch_Right','farmer_a/Head']},pack:['ch_town'],idle:'Idle_B',talk:['Interact']},
 priest:{n:'Sister Wen',t:'Healer',c:'#b8d0f0',spec:{parts:'cleric',hold:{l:{m:'lantern_hanging',scale:.8}}},pack:['ch_town'],idle:'Idle_A',talk:['Interact']},
 farmer:{n:'Tam',t:'Farmer',spec:{parts:'farmer_b'},pack:['ch_town'],idle:'Idle_B'},
 farmhand:{n:'Joss',t:'Farmhand',spec:{parts:'farmer_a',hold:{r:'pitchfork'}},pack:['ch_town'],idle:'Idle_A'}
};
/* the kings, when a scene needs one and data/bosses*.js has no body for it yet */
export const KINGS={hking:{n:'The Hollow King',t:'Who wears a crown of nothing',spec:{rig:'rig_l',parts:'blackknight',hold:{r:'axe_D'},scale:1.15},pack:['ch_hero']},skadi:{n:'Skadi',t:'Wolf Queen',spec:{rig:'cr_wolf',parts:'wolf',scale:1.7,tint:[1.3,1.45,1.7,.8]},pack:['cr_wolf']},
 saint:{n:'The Bone Saint',t:'He refuses to walk through the door',spec:{parts:'necromancer',scale:1.2},pack:['ch_r2']},morwen:{n:'Morwen',t:'Wraith Queen',spec:{parts:[...B('mage'),'mage/Head','mage/Cape'],paint:{key:'morw',fn:(r,g,b)=>{const l=(r*.35+g*.5+b*.15)/255;return[90+l*140,120+l*130,150+l*105,.25]}},scale:1.15,rim:3},pack:[]},
 ashfather:{n:'The Ashfather',t:'He is so hungry',spec:{rig:'cr_dragon',parts:'dragon',scale:1.5},pack:['cr_dragon']}};
