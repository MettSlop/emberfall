// The hero's look: which character parts to wear, from S.look and equipped gear.
// Gear visuals come from visOf(item) in data/items.js: armour changes the body, gloves the arms, boots the legs, helms sit on the head. Cape from S.look.cape.
import {hueShift,hasMesh} from '../gfx/assets.js';
import {visOf} from '../data/items.js';
import {dyePaint} from './look.js';
export const HEADS=['rogue/Head','ranger/Head','barbarian/Head','mage/Head','knight/Head','paladin/Head','engineer/Head','tiefling/Head','witch/Head','vampire/Head','cleric/Head','lorekeeper/Head','ninja/Head','farmer_b/Head'];
export const CAPES=[null,'rogue/Cape','knight/Cape','mage/Cape','ranger/Cape','rogue_hooded/Cape','paladin_with_helmet/Cape'];
export const BODY=n=>['Body','ArmLeft','ArmRight','LegLeft','LegRight'].map(p=>n+'/'+p);
export function heroSpec(S,form=false){const g=S.gear,parts=[],each={},add=(n,p,k)=>{if(!hasMesh(n))return 0;parts.push(n);if(p||k)each[n]={...(p||{}),k};return 1},ok=v=>v&&hasMesh(v.set+'/ArmLeft')?v:null;
 const a=ok(visOf(g.armour))||ok({set:S.look.body})||{set:'rogue'},gv=ok(visOf(g.gloves))||a,bv=ok(visOf(g.boots))||a;for(const p of['Body','Chest'])add(a.set+'/'+p,a.paint);for(const n of a.add||[])add(n,a.paint);for(const s of['Left','Right']){add(gv.set+'/Arm'+s,gv.paint);add(bv.set+'/Leg'+s,bv.paint)}
 const hv=S.look.noHelm?null:visOf(g.helm),hm=hv&&hv.m.every(hasMesh)?hv:null;if(!(hm&&hm.hide))add(hasMesh(S.look.head)?S.look.head:'rogue/Head',null,hm&&hm.k);if(hm)for(const n of hm.m)add(n,hm.paint);const c=CAPES[S.look.cape||0];if(c)add(c);
 const w=visOf(g.weapon),o=visOf(g.offhand),hold={};if(form){hold.r={m:'sword_F',scale:1.05};hold.l={m:'sword_F',scale:1.05}}else{for(const s of['r','l'])if(w&&w[s]&&hasMesh(w[s].m))hold[s]=w[s];if(o){if(o.part)add(o.part,o.paint);else if(!hold.l&&hasMesh(o.m))hold.l=o}}
 const sp={parts,each,hold,rim:1.15,scale:(form?1.34:1)*(1+(S.look.build||0)*.04)};if(S.look.hue)sp.paint=hueShift(S.look.hue,1,1);const dp=dyePaint(S.look);if(dp)sp.paint=dp;
 if(form){sp.molten=FORM.molten;sp.rim=.55;sp.wings=FORM.wings;for(const f of FORM.mods)f(sp,S)}return sp}
/* Ember Form look. Souls may push fn(spec,S) into FORM.mods: change sp.molten [r,g,b,amount], sp.wings {c,c2}, sp.attach, sp.scale */
export const FORM={molten:[1,.3,.04,1],wings:{c:0xff5a10,c2:0xffd070,size:1.35},mods:[]};
