// Item content: rarities, bases, legendaries, materials and how gear looks. Properties: data/affixes.js. Logic: sim/loot.js. Mechanics (i_*, u_*): data/item_mech.js.
export const RAR=[{n:'Worn',c:'#b9aea4',h:0xb9aea4},{n:'Fine',c:'#74b0ff',h:0x4a90ff},{n:'Rare',c:'#ffd25e',h:0xffc22a},{n:'Epic',c:'#c98bff',h:0xa24dff},{n:'Legendary',c:'#ff8436',h:0xff6a1a}];
export const SLOTN={weapon:'Weapon',offhand:'Off-hand',helm:'Helm',armour:'Armour',gloves:'Gloves',boots:'Boots',amulet:'Amulet',ring:'Ring'};
export const ELN={fire:'Fire',frost:'Frost',storm:'Storm',shadow:'Shadow',poison:'Poison',phys:'Physical'};
/* what an elemental weapon does with every basic attack */
export const ELST={fire:{burn:[.35,1]},frost:{chill:.7},storm:{shock:[.3,1]},shadow:{doom:[.2,1.4]},poison:{poison:1}};
export const ELD={fire:'35% chance to set foes Burning',frost:'Chills. Enough chill freezes solid',storm:'30% chance to Shock',shadow:'20% chance to Doom: damage taken strikes again',poison:'Poisons with every hit'};
/* ===================== paint =====================
 dye(key,{metal,warm,glow}): grey parts become `metal`, coloured parts become `warm` (both [r,g,b]). glow 0..255 on the metal, or fn(isMetal,light,x,y,z)->alpha */
const satOf=(r,g,b)=>{const M=Math.max(r,g,b);return M?(M-Math.min(r,g,b))/M:0},cl=v=>v>255?255:v;
export const dye=(key,o)=>({key,fn:(r,g,b,x,y,z)=>{const me=satOf(r,g,b)<(o.cut||.24),l=(r*.3+g*.59+b*.11)/150,c=me?o.metal:o.warm,q=c?[cl(c[0]*l),cl(c[1]*l),cl(c[2]*l)]:[r,g,b];q[3]=typeof o.glow==='function'?o.glow(me,l,x,y,z):o.glow&&me?o.glow:undefined;return q}});
const both=(a,b)=>a&&b?{key:a.key+'+'+b.key,fn:(r,g,b2,x,y,z)=>{const q=a.fn(r,g,b2,x,y,z)||[r,g,b2],w=b.fn(q[0],q[1],q[2],x,y,z)||q;if(w[3]===undefined)w[3]=q[3];return w}}:a||b;
const ELC={fire:[255,120,40],frost:[110,195,255],storm:[255,225,80],shadow:[165,95,255],poison:[125,220,70]};
const mixTo=(key,c,k,gl)=>({key,fn:(r,g,b,x,y,z)=>{if(satOf(r,g,b)>.24)return null;const l=(r+g+b)/3/255;return[cl(r+(c[0]*(.35+l)-r)*k),cl(g+(c[1]*(.35+l)-g)*k),cl(b+(c[2]*(.35+l)-b)*k),gl*l]}});
const elTint=e=>mixTo('e'+e,ELC[e],.55,70),heat=n=>mixTo('h'+n,[255,130,50],n>1?.7:.38,n>1?150:55);
/* cloth and leather come in a few colours; skin keeps its own */
const HUES=[null,[.33,.8,.9],[.62,.7,.85],[-.12,1.05,.95],[.5,.55,.7],[.02,.25,.62]];
const vary=i=>{const [dh,sm,lm]=HUES[i];return{key:'v'+i,fn:(r,g,b)=>{const M=Math.max(r,g,b),m=Math.min(r,g,b),d=(M-m)/255;let l=(M+m)/510;if(d<=.06)return null;let s=d/(1-Math.abs(2*l-1)+1e-6),h=M===r?((g-b)/255/d)%6:M===g?(b-r)/255/d+2:(r-g)/255/d+4;if(h>.1&&h<.95&&l>.52)return null;h=h/6+dh;h-=Math.floor(h);s=Math.min(1,s*sm);l=Math.min(1,l*lm);const a=s*Math.min(l,1-l),f=n=>{const k=(n+h*12)%12;return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))};return[f(0),f(8),f(4)]}}};
/* ===================== bases =====================
 W(name, class, first level, look, damage factor, {built-in stats}, {signature}, 'tags', more)   weapons. Inside a class they are about equally strong: a quicker or sharper one hits less hard.
 B(name, slot, first level, archetype str|agi|int|'', look, {built-in stats}, {signature}, 'tags', more)   everything else
 Built-in stats stand in the block at the top of the card (base), the signature (imp) below it: one line that gives the base its character. Values are numbers or [at level 0, per level].
 heavy pieces bring armour, light ones evade, cloth ones Mana. tags steer which properties roll (sim/loot.js, data/affixes.js).
 more: el innate element, mx:{mechanic:value} + d:'its text' as signature */
const W=(n,cls,lv,vis,wd,base,imp,tags,o)=>({n,slot:'weapon',cls,lv,vis,wd,base,imp,tags:tags.split(' '),...o}),B=(n,slot,lv,t,vis,base,imp,tags,o)=>({n,slot,lv,t,vis,base,imp,tags:tags.split(' '),...o});
const bow=(m,o)=>({l:{m,rot:[0,-1.57,0],...o}}),two=(m,o)=>({r:{m,...o},l:{m,...o}}),bleed=n=>({mx:{i_bleed:n},d:`Attacks have a ${n}% chance to make foes Bleed`}),SPL=[8,.25];
export const BASE={
 sword1:W('Broadsword','sword',1,{r:'sword_B'},1.04,{},{attack:[12,.3]},'attack phys'),
 sword2:W('Rapier','sword',9,{r:{m:'sword_E',scale:.76}},.9,{atkSpd:10,crit:6},{critMul:[24,.3]},'crit speed light'),
 sword3:W('Falchion','sword',17,{r:{m:'Skeleton_Blade',scale:1.3}},1.12,{atkSpd:-5},{},'bleed phys heavy',bleed(30)),
 sword5:W('Blood Sabre','sword',23,{r:{m:'Vampire_Sword',scale:1.05}},1.02,{atkSpd:4,crit:1},{leech:[1.6,.02]},'blood life'),
 sword4:W('Ice Blade','sword',29,{r:{m:'sword_G',scale:.86}},1.06,{crit:1},{freezeP:[24,.25]},'frost',{el:'frost'}),
 katana1:W('Katana','katana',5,{r:{m:'sword_C',scale:1.02}},1.02,{crit:3},{fulldmg:[18,.25]},'phys crit'),
 katana2:W('Crane Blade','katana',20,{r:{m:'Ninja_Katana',scale:1.2}},.96,{atkSpd:7,crit:4},{critMul:[22,.3]},'crit speed'),
 dagger1:W('Twin Knives','dagger',1,two('dagger_A'),.97,{crit:3},{critMul:[20,.3]},'crit speed'),
 dagger2:W('Sai','dagger',11,two('dagger_B',{scale:1.05}),1.03,{crit:1},{evade:[5,.04]},'light speed'),
 dagger3:W('Serpent Fangs','dagger',23,two('dagger_C',{scale:1.05}),1,{atkSpd:4,crit:2},{poisonP:[24,.3]},'poison dot',{el:'poison'}),
 talon0:W('Burnt Claws','talon',1,two('fistweapon_B',{scale:1.1,paint:dye('bcl',{metal:[150,104,84],warm:[96,48,36]})}),.97,{atkSpd:3},{hunger:[12,.15]},'hunger speed fire'),
 talon1:W('Raking Claws','talon',4,two('fistweapon_B',{scale:1.25}),.96,{atkSpd:6},{},'bleed speed',bleed(18)),
 talon2:W('Iron Fists','talon',19,{r:{m:'fistweapon_C_right',scale:1.3},l:{m:'fistweapon_C_left',scale:1.3}},1.1,{atkSpd:-5},{stagger:[26,.4]},'heavy stagger phys'),
 axe1:W('Felling Axe','axe',1,{r:{m:'axe_A',scale:1.3}},1.02,{},{},'bleed phys',bleed(30)),
 axe2:W('Battle Axe','axe',10,{r:{m:'Skeleton_Axe',scale:1.3}},1.05,{atkSpd:2},{aoe:[18,.2]},'area attack'),
 axe4:W("Headsman's Axe",'axe',18,{r:{m:'axe_D',scale:1.05}},1.07,{crit:2},{lowdmg:[20,.25]},'kill crit phys'),
 axe3:W('Great Cleaver','axe',26,{r:{m:'Orc_Axe',scale:1.7}},1.2,{atkSpd:-10},{phys:[14,.3]},'heavy phys bleed'),
 hammer1:W('Nail Club','hammer',2,{r:{m:'hammer_C',scale:1.1}},1,{atkSpd:4},{},'bleed phys',bleed(35)),
 hammer2:W('Morning Star','hammer',11,{r:{m:'hammer_B',scale:1.25}},1.02,{crit:5},{critMul:[24,.3]},'crit phys'),
 hammer4:W('Stone Maul','hammer',19,{r:{m:'hammer_D',scale:1.05}},1.16,{atkSpd:-7},{stagger:[32,.4]},'stagger heavy area'),
 hammer3:W('Temple Hammer','hammer',27,{r:{m:'paladin_hammer',scale:1.6}},1.08,{},{boss:[14,.2]},'boss heavy life'),
 spear1:W('Boar Spear','spear',3,{r:'spear_A'},1.02,{crit:1},{fulldmg:[18,.25]},'phys attack'),
 spear2:W('Halberd','spear',14,{r:'halberd'},1.1,{atkSpd:-5},{aoe:[20,.2]},'area heavy'),
 spear3:W('Sun Pike','spear',26,{r:'spear_B'},1.04,{atkSpd:3},{burnP:[24,.25]},'fire',{el:'fire'}),
 scythe0:W('Churchyard Scythe','scythe',1,{r:{m:'scythe',scale:.93,paint:dye('cy',{metal:[150,152,138],warm:[74,62,58]})}},1.02,{},{minion:[12,.25]},'minion phys area'),
 scythe1:W('Harvest Scythe','scythe',7,{r:'scythe'},1.03,{crit:1},{lowdmg:[18,.25]},'kill phys area'),
 scythe2:W('Night Scythe','scythe',24,{r:{m:'scythe',scale:1.12,paint:dye('nh',{metal:[95,70,140],warm:[60,45,60],glow:(m,l)=>m?90*l:undefined})}},1.03,{crit:2},{onKillHp:[8,1.2]},'shadow kill',{el:'shadow'}),
 bow1:W('Hunting Bow','bow',1,bow('bow_A_withString'),.98,{atkSpd:2},{proj:[12,.25]},'proj attack'),
 bow2:W('Thorn Bow','bow',12,bow('bow_B_withString'),1,{atkSpd:4},{},'bleed proj',bleed(25)),
 bow3:W('Horn Bow','bow',25,bow('bow_C_withString',{scale:.9}),1.08,{atkSpd:-6,crit:2},{pierce:1},'heavy proj phys'),
 cross1:W('Light Crossbow','cross',6,{r:{m:'crossbow_1handed',scale:1.2}},.98,{atkSpd:6},{ammo:1},'speed proj'),
 cross2:W('Bone Crossbow','cross',21,{r:{m:'Skeleton_Crossbow',scale:1.1}},1.1,{atkSpd:-3},{stagger:[28,.35]},'heavy stagger proj'),
 staff1:W('Ash Staff','staff',1,{r:'staff_A'},1,{spell:SPL},{mp:[12,1.3]},'spell mana'),
 staff2:W('Crystal Staff','staff',9,{r:'staff_B'},1,{spell:SPL},{freezeP:[24,.25]},'frost spell',{el:'frost'}),
 staff5:W('Goat Skull Staff','staff',16,{r:'Skeleton_Staff'},1,{spell:SPL},{castSpd:[9,.06]},'shadow spell',{el:'shadow'}),
 staff4:W('Root Crook','staff',21,{r:'staff_C'},1,{spell:SPL},{poisonP:[24,.3]},'poison dot spell',{el:'poison'}),
 staff3:W('Sun Orrery','staff',28,{r:'staff_D'},1,{spell:SPL},{aoe:[18,.2]},'fire area spell',{el:'fire'}),
 wand1:W('Willow Wand','wand',1,{r:{m:'wand_A',scale:1.1}},.97,{spell:[8,.2]},{castSpd:[9,.06]},'spell speed'),
 wand2:W('Void Rod','wand',15,{r:{m:'wand_B',scale:1.1}},1,{spell:[8,.2]},{cdr:[9,.06]},'shadow skill spell',{el:'shadow'}),
 shield1:B('Buckler','offhand',1,'str','shield_A',{block:9,armor:[5,1.1]},{evade:4},'light shield'),
 shield2:B('Kite Shield','offhand',10,'str','shield_B',{block:9,armor:[7,1.6]},{resAll:[7,.05]},'def shield'),
 shield3:B('Tower Shield','offhand',18,'str','shield_C',{block:13,armor:[9,2.1]},{dr:4},'heavy shield life'),
 shield5:B('Skull Shield','offhand',22,'str','Skeleton_Shield_Large_A',{block:11,armor:[6,1.4]},{thorns:[4,1.6]},'heavy shield'),
 shield4:B('Star Targe','offhand',28,'str','shield_D',{block:10,armor:[6,1.4]},{cdr:[7,.05]},'shield skill def'),
 tome1:B('Spellbook','offhand',3,'int','spellbook_open',{spell:[9,.12]},{mpRegen:[1,.05]},'mana spell'),
 tome2:B('Grimoire','offhand',14,'int',{m:'journal_closed',scale:1.1},{spell:[9,.12]},{cdr:[8,.06]},'skill spell'),
 skull1:B('Whispering Skull','offhand',12,'int',{m:'skull',scale:.55},{minion:20},{shadow:[12,.2]},'shadow minion'),
 lantern1:B('Pilgrim Lantern','offhand',5,'int',{m:'lantern',scale:.8},{hpRegen:[1,.3]},{hunger:[14,.15]},'hunger life'),
 quiver1:B('Hide Quiver','offhand',2,'agi',{part:'ranger/Quiver',m:'quiver'},{proj:[10,.1]},{atkSpd:[5,.05]},'speed proj'),
 quiver2:B('Barbed Quiver','offhand',13,'agi',{part:'ranger/Quiver',m:'quiver',paint:dye('qbar',{metal:[120,112,110],warm:[116,44,40]})},{proj:[10,.1]},{},'bleed proj',bleed(20)),
 quiver3:B("Marksman's Quiver",'offhand',22,'agi',{part:'ranger/Quiver',m:'quiver',paint:dye('qmar',{metal:[220,180,90],warm:[52,60,92]})},{proj:[10,.1]},{crit:[3,.03]},'crit proj'),
 helm0:B('Straw Hat','helm',1,'','farmer_a/Hat',{evade:2,hp:[6,2]},{gold:[18,.2]},'light gold'),
 helm1:B('Hood','helm',1,'agi',{m:['skeleton_rogue/Hood'],k:.95,paint:dye('hd',{cut:0,warm:[96,78,64]})},{evade:3,hp:[6,2]},{agi:[3,.12]},'light crit'),
 helm3:B('Wizard Hat','helm',2,'int','mage/Hat',{mp:[8,1],hp:[4,1.4]},{spell:[7,.12]},'cloth spell'),
 helm2:B('Sallet','helm',3,'str',{m:['knight/Helmet'],k:.9},{armor:[5,1.1],hp:[7,2.2]},{vit:[3,.12]},'heavy life'),
 helm4:B('Bear Hood','helm',8,'str',{m:['barbarian/BearHat'],k:.9},{hp:[13,3.6]},{lowdmg:[8,.12]},'life kill attack'),
 helm7:B('Goggles','helm',11,'','engineer/Goggles',{hp:[6,2]},{crit:[3.5,.03]},'crit area'),
 helm8:B('Night Mask','helm',13,'agi',{m:['ninja/Mask','ninja/Headband'],k:.97},{evade:4,hp:[5,1.6]},{critMul:[12,.2]},'light crit'),
 helm6:B('Horned Helm','helm',16,'str',{m:['skeleton_warrior/Helmet'],k:.96},{armor:[4,.8],hp:[9,2.4]},{stagger:[14,.2]},'heavy stagger'),
 helm5:B('Great Helm','helm',20,'str',{m:['knight/Helmet','knight/HelmetVisor'],k:.88},{armor:[8,1.7],hp:[5,1.6]},{block:4},'heavy def shield'),
 helm9:B('Winged Helm','helm',26,'str',{m:['paladin_with_helmet/Helmet'],hide:1},{armor:[6,1.2],hp:[6,1.8]},{resAll:[6,.05]},'def life'),
 armour1:B('Leather Jerkin','armour',1,'agi','rogue',{evade:4,armor:[4,1],hp:[8,3]},{moveSpd:3},'light move'),
 armour3:B('Robe','armour',2,'int','mage',{mp:[12,1.4],hp:[8,2.7]},{spell:[8,.12]},'cloth spell mana'),
 armour2:B('Plate Armour','armour',4,'str','knight',{armor:[12,2.6],hp:[10,3.5]},{armorPct:10},'heavy def'),
 armour4:B("Hunter's Garb",'armour',8,'agi','ranger',{evade:5,armor:[3,.8],hp:[8,3]},{atkSpd:[4,.03]},'light speed'),
 armour5:B('Berserker Hide','armour',10,'str','barbarian',{armor:[3,.8],hp:[16,5]},{lowdmg:[10,.12]},'life blood attack'),
 armour6:B("Witch's Apron",'armour',11,'int','witch',{mp:[10,1.2],hp:[8,3]},{},'cloth poison',{mx:{i_brew:120},d:'Potions also splash poison around you for 120% damage'}),
 armour7:B("Smith's Rig",'armour',13,'str','engineer',{armor:[8,1.8],hp:[10,3]},{},'heavy fire kill',{mx:{i_mine:10},d:'Kills have a 10% chance to leave an ember mine that bursts for 180% damage'}),
 armour8:B("Druid's Weave",'armour',14,'int','druid',{mp:[8,1],hp:[12,4]},{},'life cloth',{mx:{i_moss:3},d:'Standing still heals 3% Life per second'}),
 armour9:B('Night Wraps','armour',16,'agi','ninja',{evade:5,hp:[6,2.4]},{dodgeN:1},'light move crit'),
 armour10:B("Chaplain's Mail",'armour',18,'str','cleric',{armor:[9,2],block:3,hp:[10,3.4]},{},'heavy shield life',{mx:{i_blockheal:3},d:'Blocking heals 3% Life'}),
 armour11:B('Bone Harness','armour',20,'str','skeleton_warrior',{armor:[10,2.2],hp:[8,3]},{thorns:[5,2]},'heavy def'),
 armour12:B("Gravecaller's Robe",'armour',22,'int','necromancer',{mp:[12,1.4],hp:[8,2.8]},{},'cloth minion kill',{mx:{i_tenth:70},d:'Every tenth kill raises a spirit that fights for you'}),
 armour13:B('Crimson Coat','armour',25,'agi','vampire',{evade:3,hp:[12,3.6]},{leech:[1,.01]},'blood life light'),
 armour14:B('Sun Plate','armour',28,'str','paladin',{armor:[13,2.8],hp:[10,3.6]},{resAll:[7,.05]},'heavy def life'),
 gloves1:B('Hand Wraps','gloves',1,'agi','rogue',{evade:2},{atkSpd:[4,.04]},'light speed'),gloves3:B('Silk Cuffs','gloves',2,'int','mage',{mp:[4,.5]},{castSpd:[7,.05]},'cloth spell'),
 gloves2:B('Gauntlets','gloves',6,'str','knight',{armor:[4,.9]},{stagger:[10,.15]},'heavy stagger'),gloves4:B('Fur Bracers','gloves',12,'str','barbarian',{hp:[4,1.2]},{lowdmg:[9,.12]},'life attack kill'),
 gloves5:B('Bone Hands','gloves',19,'int','skeleton_warrior',{mp:[4,.5]},{dot:[12,.2]},'dot poison bleed cloth'),gloves6:B('Sun Bracers','gloves',25,'str','paladin',{armor:[5,1.1]},{crit:[3,.03]},'heavy crit'),
 boots1:B('Travel Boots','boots',1,'agi','rogue',{evade:2,moveSpd:5},{hpRegen:[.8,.25]},'light life'),boots3:B('Soft Shoes','boots',2,'int','mage',{mp:[4,.5],moveSpd:5},{mpRegen:[.6,.03]},'cloth mana'),
 boots2:B('Greaves','boots',7,'str','knight',{armor:[4,.9],moveSpd:4},{hp:[5,1.6]},'heavy life'),boots4:B('Fur Boots','boots',12,'str','barbarian',{hp:[5,1.6],moveSpd:4},{resAll:[4,.04]},'def frost'),
 boots5:B('Tabi','boots',17,'agi','ninja',{evade:3,moveSpd:6},{critMul:[8,.12]},'light crit move'),boots6:B('Gilded Sabatons','boots',26,'str','paladin',{armor:[6,1.2],moveSpd:4},{gold:[20,.2]},'heavy gold'),
 amulet1:B('Copper Pendant','amulet',3,'','a:copper:amber',{},{all:[2,.12]},'life'),amulet2:B('Hunger Stone','amulet',7,'','a:iron:blood',{},{hunger:[14,.15]},'hunger'),amulet3:B('Moon Locket','amulet',15,'int','a:silver:moon',{},{cdr:[7,.06]},'skill spell'),
 amulet4:B('Ember Amulet','amulet',9,'','a:gold:ember',{},{fire:[14,.25]},'fire'),amulet5:B('Frost Amulet','amulet',9,'','a:iron:moon',{},{frost:[14,.25]},'frost'),amulet6:B('Amber Amulet','amulet',12,'','a:gold:amber',{},{storm:[14,.25]},'storm'),
 amulet7:B('Void Amulet','amulet',12,'','a:silver:void',{},{shadow:[14,.25]},'shadow'),amulet8:B('Viper Amulet','amulet',12,'','a:copper:emerald',{},{poison:[14,.25]},'poison dot'),amulet9:B('Duelist Medallion','amulet',18,'','a:silver:blood',{},{critMul:[14,.25]},'crit'),amulet10:B('Sun Medallion','amulet',24,'','a:copper:sun',{},{hp:[8,2.6]},'life def'),
 ring1:B('Iron Ring','ring',2,'','r:iron:amber',{},{dmg:[5,.08]},'attack phys'),ring2:B('Signet Ring','ring',8,'','r:gold:blood',{},{resAll:[5,.05]},'def life'),ring3:B('Moonstone Ring','ring',14,'','r:silver:moon',{},{crit:[3,.03]},'crit'),
 ring4:B('Ember Ring','ring',5,'','r:copper:ember',{},{fire:[12,.2]},'fire'),ring5:B('Frost Ring','ring',5,'','r:iron:moon',{},{frost:[12,.2]},'frost'),ring6:B('Amber Ring','ring',5,'','r:gold:amber',{},{storm:[12,.2]},'storm'),
 ring7:B('Void Ring','ring',10,'','r:gold:void',{},{shadow:[12,.2]},'shadow'),ring8:B('Viper Ring','ring',10,'','r:copper:emerald',{},{poison:[12,.2]},'poison dot'),ring9:B('Blood Ring','ring',12,'','r:iron:blood',{},{leech:[.9,.01]},'blood life'),
 ring10:B('Coin Ring','ring',4,'','r:gold:sand',{},{gold:[16,.2]},'gold'),ring11:B("Seer's Ring",'ring',11,'int','r:silver:emerald',{},{mpRegen:[1,.04]},'mana spell'),
};
/* ===================== legendaries =====================
 id:{n, base, el, vis, s:{stat:[at lv1, per level]}, mx, d:'power', lore, src:'boss id' (only that boss drops it), w} */
const gl=k=>(me,l)=>me?k*l:undefined,tip=(k,y0)=>(me,l,x,y)=>me&&y>y0?k*Math.min(1,(y-y0)*1.6)*l:undefined;
export const UNIQ={
 /* ---- bosses ---- */
 nobody:{n:"Nobody's Crown",base:'helm6',src:'hking',vis:{m:['necromancer/Crown'],paint:dye('nob',{metal:[210,150,60],warm:[210,150,60],glow:(me,l)=>l>1?90:20})},s:{hp:[14,5],hunger:[15,.2]},mx:{u_nobody:1},d:'Each foe you devour adds a blade that circles you, up to 5. Being hit breaks one and halves that blow.',lore:'The king gave it away. It came back.'},
 tithe:{n:'Tithe of the Throne',base:'axe4',src:'hking',vis:{r:{m:'axe_D',scale:1.35,paint:dye('tit',{metal:[70,62,72],warm:[70,40,38],glow:(me,l)=>me&&l>1?170:undefined})}},s:{attack:[20,.6],aoe:[15,.2]},mx:{u_tithe:1},d:'Finishers send out two more shockwaves, each wider than the last, for 70% damage.',lore:'He collected until nobody was left to pay.'},
 moonfang:{n:'Moonfang',base:'dagger2',src:'skadi',el:'frost',vis:two('dagger_B',{scale:1.3,paint:dye('moo',{metal:[170,215,255],warm:[52,60,92],glow:gl(120)})}),s:{crit:[6,.08],critMul:[20,.5]},mx:{u_wolf:1},d:'Critical hits call a ghost wolf that savages your target for 220% damage.',lore:'The queen buried it with her smallest. He keeps bringing it back.'},
 winter:{n:'The Long Winter',base:'armour5',src:'skadi',vis:{set:'barbarian',paint:dye('win',{metal:[190,220,255],warm:[150,175,215]})},s:{hp:[22,7],resFrost:[20,.3]},mx:{u_winter:1},d:'Frozen foes freeze everything near them when they die. Chilled foes deal 40% less to you.',lore:'It snowed once. It never got round to stopping.'},
 ossuary:{n:'Ossuary Bell',base:'hammer3',src:'saint',vis:{r:{m:'paladin_hammer',scale:1.95,paint:dye('oss',{metal:[235,222,190],warm:[120,96,70],glow:(me,l)=>me&&l>1.15?60:undefined})}},s:{stagger:[40,.4],attack:[18,.5]},mx:{u_bones:1},d:'Kills leave their bones with you, up to 12. Your next finisher hurls them all, 55% damage each.',lore:'Rung once for each of the faithful. It has not been quiet since.'},
 relic:{n:'Reliquary',base:'shield5',src:'saint',vis:{m:'Skeleton_Shield_Large_A',scale:1.1,paint:dye('rel',{metal:[240,200,110],warm:[150,50,46],glow:(me,l)=>me&&l>1?80:undefined})},s:{block:[14,.08],hp:[12,4]},mx:{u_relic:1},d:'Every third blow you block calls down holy fire for 400% damage and heals 10% Life.',lore:'Holds one tooth of a good man. The rest of him went wrong.'},
 drowned:{n:'The Drowned Echo',base:'staff5',src:'morwen',el:'frost',vis:{r:{m:'Skeleton_Staff',scale:1.1,paint:dye('dro',{metal:[150,235,225],warm:[34,62,72],glow:gl(110)})}},s:{spell:[20,.55],mp:[14,1.6],mpCost:[25,0]},mx:{u_drowned:1},d:'Your reflection casts every skill again for 60% strength. Skills cost 25% more mana.',lore:'Speak over still water. Wait for her to finish the sentence.'},
 mirror:{n:'Black Mirror',base:'amulet3',src:'morwen',vis:'a:black:void',s:{hp:[10,4],cdr:[8,.1]},mx:{u_mirror:1},d:'Every 8 s your reflection steps in front of a blow, and the attacker takes it back five times over.',lore:'You look tired, it says. Let me.'},
 toll:{n:"Titan's Toll",base:'hammer4',src:'orum',vis:{r:{m:'hammer_D',scale:1.6,paint:dye('tol',{metal:[110,170,190],warm:[112,118,132],glow:(me,l)=>me?170:l>1.2?40:undefined})}},s:{atkSpd:[-25,0],aoe:[30,.4],stagger:[60,.5]},mx:{u_toll:1},d:'You swing 25% slower. Every slam strikes again half a second later, twice as wide.',lore:'One stroke for each age of the world. There is one left.'},
 runeheart:{n:'Runeheart',base:'armour14',src:'orum',vis:{set:'paladin',paint:dye('run',{metal:[112,122,140],warm:[104,112,130],glow:(me,l,x,y,z)=>l>1.25?150:undefined})},s:{armor:[16,3.2],hp:[16,5]},mx:{u_rune:1},d:'Once blows have cost you half your Life, the runes erupt for 900% damage and shield you for a quarter of it.',lore:'It beat in his chest for nine thousand years. Yours will do for now.'},
 sunswallower:{n:'Sunswallower',base:'sword4',src:'ashfather',el:'fire',vis:{r:{m:'sword_F',scale:1.12}},s:{fire:[24,.7],formT:[20,.2]},mx:{u_sun:1},d:'Each kill keeps your class power burning 1 s longer, up to half its length in all. While it burns your attacks call down fire for 120% damage.',lore:'He tried to eat the last sunset. It lodged in his throat.'},
 daylight:{n:'Last Daylight',base:'ring2',src:'ashfather',vis:'r:gold:sun',s:{hunger:[20,.2],formD:[15,.2]},mx:{u_daylight:1},d:'While your Hunger is full and unspent, you deal 40% more damage and burn everything within 5 m.',lore:'Do not blow it out.'},
 /* ---- weapons ---- */
 vow:{n:'The Thirteenth Vow',base:'sword2',vis:{r:{m:'sword_E',scale:.84,paint:dye('vow',{metal:[235,225,195],warm:[90,30,34],glow:tip(80,.6)})}},s:{atkSpd:[10,.1],phys:[18,.5]},mx:{u_vow:1},d:'Every 13th hit deals 13 times the damage.',lore:'Twelve were broken.'},
 supper:{n:'Red Supper',base:'sword5',vis:{r:{m:'Vampire_Sword',scale:1.25,paint:dye('sup',{metal:[190,60,66],warm:[60,14,24],glow:gl(70)})}},s:{leech:[4,.02],attack:[16,.5]},mx:{u_supper:1},d:'At full Life, what you leech becomes a blood shield worth up to half your Life.',lore:'Set the table. Someone always comes.'},
 stillwater:{n:'Stillwater',base:'katana2',vis:{r:{m:'Ninja_Katana',scale:1.35,paint:dye('sti',{metal:[165,225,240],warm:[26,42,66],glow:gl(85)})}},s:{crit:[7,.1],moveSpd:[8,0]},mx:{u_still:1},d:'A perfect dodge holds the world still. Your next cut then reaches every foe within 8 m for 350% damage.',lore:'The pond does not hurry the stone.'},
 griefs:{n:'A Hundred Small Griefs',base:'dagger1',vis:two('dagger_A',{scale:.95,paint:dye('gri',{metal:[200,120,130],warm:[70,40,60],glow:gl(40)})}),s:{atkSpd:[95,0],bleedP:[20,.5]},mx:{u_griefs:1},d:'Attacks strike nearly twice as fast for 45% less damage, and every one makes foes Bleed.',lore:'None of them was enough on its own.'},
 ledger:{n:'The Red Ledger',base:'axe3',vis:{r:{m:'Orc_Axe',scale:2,paint:dye('led',{metal:[150,40,44],warm:[50,34,36],glow:tip(120,.1)})}},s:{bleedP:[40,.8],attack:[16,.5]},mx:{u_ledger:1},d:'Bleeding never stops. Your finishers collect: every wound bursts for four seconds of blood and heals you 1% Life.',lore:'Every drop is written down.'},
 errand:{n:"Lightning's Errand",base:'spear3',el:'storm',vis:{r:{m:'spear_B',scale:1.05,paint:dye('err',{cut:.05,metal:[255,240,170],warm:[250,215,100],glow:(me,l,x,y)=>Math.abs(y)>.9?150:20})}},s:{storm:[22,.6],crit:[5,.08]},mx:{u_errand:1},d:'Thrusts fly on as lightning for 11 m, dealing 80% damage and Shocking all they pass.',lore:'It was only ever delivering something.'},
 argument:{n:'The Long Argument',base:'spear2',vis:{r:{m:'halberd',scale:1.22,paint:dye('arg',{metal:[120,140,165],warm:[60,60,84],glow:tip(70,1)})}},s:{attack:[18,.55],aoe:[25,.3]},mx:{u_far:1},d:'The farther the foe, the harder the hit: 18% more for every metre. Hits push foes away.',lore:'He never let anyone finish. Or start.'},
 harvest:{n:'A Gentle Harvest',base:'scythe2',vis:{r:{m:'scythe',scale:1.3,paint:dye('har',{metal:[190,240,200],warm:[58,66,58],glow:gl(95)})}},s:{lowdmg:[25,.4],moveSpd:[6,0]},mx:{u_reap:1},d:'Foes below 20% Life are reaped at once, bosses below 6%. Each reaping heals 4% Life and gives back a dodge.',lore:'She always says sorry first.'},
 homesick:{n:'Homesick',base:'bow1',vis:bow('bow_A_withString',{scale:1.15,paint:dye('hom',{metal:[150,220,235],warm:[70,110,130],glow:(me,l,x)=>Math.abs(x)>.7?120:15})}),s:{proj:[18,.5],atkSpd:[8,.1]},mx:{u_home:1},d:'Arrows fly back to you, hitting everything a second time.',lore:'It only ever wanted to be carried in the other direction.'},
 rainmaker:{n:'Rainmaker',base:'bow2',vis:bow('bow_B_withString',{scale:1.15,paint:dye('rai',{metal:[96,120,160],warm:[60,74,104],glow:(me,l)=>me?60*l:undefined})}),s:{proj:[20,.55],aoe:[20,.3]},mx:{u_rain:1},d:'Every fourth shot goes up instead of out, and comes down as a storm of arrows on your target.',lore:'Farmers prayed for it. Then they prayed for it to stop.'},
 quietword:{n:'A Quiet Word',base:'cross2',vis:{r:{m:'Skeleton_Crossbow',scale:1.28,paint:dye('qui',{metal:[84,78,96],warm:[120,40,40],glow:(me,l)=>me?undefined:70})}},s:{crit:[6,.08],stagger:[30,.3]},mx:{u_bolts:1},d:'Bolts stay stuck in your foes, up to 8 each. Your finisher sets them all off, 90% damage apiece.',lore:'Lean closer.'},
 candle:{n:"Ilyra's Candle",base:'staff2',el:'fire',vis:{r:{m:'staff_B',scale:1.1,paint:{key:'can',fn:(r,g,b)=>b>r+20?[255,170,70,230]:null}}},s:{fire:[22,.6],spell:[14,.4]},mx:{u_candle:1},d:'Your third bolt is a small sun. It drifts, burns all it touches and bursts for 300% damage.',lore:'She left it lit for you.'},
 prism:{n:'Splinter of the Prism',base:'wand1',vis:{r:{m:'wand_A',scale:1.3,paint:{key:'pri',fn:(r,g,b,x,y)=>b>r+20?[170+80*Math.sin(y*14),150+90*Math.sin(y*14+2),170+80*Math.sin(y*14+4),200]:null}}},s:{castSpd:[12,.15],elem:[16,.45]},mx:{u_prism:1},d:'Every bolt is a random element. The third different element on a foe bursts for 350% damage.',lore:'White light is only the others agreeing.'},
 lives:{n:'Nine Lives',base:'talon1',vis:two('fistweapon_B',{scale:1.5,paint:dye('liv',{metal:[255,170,90],warm:[40,30,40],glow:gl(80)})}),s:{atkSpd:[12,.1],crit:[5,.08]},mx:{u_lives:1},d:'Every eighth finisher stores a life, up to 2. Death takes one of those instead of you.',lore:'Seven were careless. This one is paying attention.'},
 /* ---- off-hand ---- */
 door:{n:'Door of the Last House',base:'shield3',vis:{m:'shield_A',scale:1.6,paint:dye('doo',{metal:[90,84,96],warm:[110,72,48]})},s:{block:[12,.08],armor:[14,2.4]},mx:{u_door:1},d:'While you stand still the door holds: you take 75% less damage and attackers are burned for 150%.',lore:'Nobody got in. That was the trouble.'},
 unfinished:{n:'Book of Unfinished Spells',base:'tome1',vis:{m:'spellbook_open',scale:1.2,paint:{key:'unf',fn:(r,g,b)=>satOf(r,g,b)<.3?[180,150,220,60]:[40,24,56]}},s:{cdr:[45,.2],spell:[16,.45],mpCost:[-100,0]},mx:{u_blood:1},d:'Skills cost 4% of your Life instead of mana. Cooldowns run far faster.',lore:'Every author ran out of the same ink.'},
 bottomless:{n:'Bottomless Grudge',base:'quiver1',vis:{part:'ranger/Quiver',m:'quiver',paint:dye('bot',{metal:[90,90,110],warm:[96,44,60]})},s:{projN:[2,0],more_dmg:[-22,0],proj:[14,.4]},mx:{projAll:1,u_none:1},d:'Two more projectiles with every attack and skill. All your damage is 22% lower.',lore:'One arrow for each name. She keeps thinking of more.'},
 lantern:{n:'Lantern of the Lost Child',base:'lantern1',vis:{m:'lantern',scale:1,paint:{key:'lan',fn:(r,g,b)=>r>190&&g>120?[120,220,235,230]:[r*.55,g*.6,b*.75]}},s:{minion:[30,.6],hpRegen:[2,.5]},mx:{u_lantern:55},d:'Three small spirits walk with you. When you attack, they throw their light for 55% damage.',lore:'He is still looking for you. He brought friends.'},
 /* ---- helms ---- */
 stag:{n:'The First Stag',base:'helm4',vis:{m:['druid/Head'],hide:1},s:{hp:[14,4.5],moveSpd:[8,0]},mx:{u_stag:1},d:'Run for a second and you charge: foes in your path are gored for 180% damage and thrown aside.',lore:'The forest had to start somewhere.'},
 bearword:{n:"The Bear's Last Word",base:'helm4',vis:{m:['barbarian/BearHat'],k:.9,paint:dye('bea',{metal:[70,66,76],warm:[62,46,44]})},s:{hp:[18,6.5],lowdmg:[14,.2]},mx:{u_bear:1},d:'Below half Life you become the bear: larger, 40% more damage dealt, 40% less taken.',lore:'It was "ow".'},
 decisions:{n:'Hat of Poor Decisions',base:'helm3',vis:{m:['witch/Hat'],paint:dye('dec',{cut:.05,warm:[150,70,170],glow:(me,l)=>l>1.1?30:undefined})},s:{spell:[16,.5],mp:[12,1.4]},mx:{u_hat:1},d:'One skill in three is cast three times over. One in eight also sets you on fire.',lore:'Worn by four great wizards. Briefly.'},
 hush:{n:'Winged Hush',base:'helm9',vis:{m:['paladin_with_helmet/Helmet'],hide:1,paint:dye('hus',{metal:[235,235,245],warm:[205,210,235],glow:(me,l)=>l>1.2?50:undefined})},s:{falter:[14,0],armor:[8,1.6]},mx:{u_hush:1},d:'Devouring one foe devours every faltering foe within 10 m. Foes falter twice as often.',lore:'Even the birds stopped to listen.'},
 /* ---- armour ---- */
 redcount:{n:'Coat of the Red Count',base:'armour13',vis:{set:'vampire',add:['vampire/WingLeft','vampire/WingRight']},s:{hp:[16,5],potP:[-100,0]},mx:{u_count:1},d:'Potions do nothing for you. Kills heal 7% Life, and above half Life you deal 25% more damage.',lore:'He counted his guests twice. On arrival, and after.'},
 sister:{n:"The Ninth Sister's Apron",base:'armour6',vis:{set:'witch',paint:dye('sis',{warm:[96,140,70],glow:0})},s:{poisonP:[25,.6],hp:[12,4]},mx:{u_sister:1,stack_poison:28},d:'Your Poison never wears off and stacks up to 40 times.',lore:'The other eight ate her soup.'},
 thin:{n:'Worn Thin',base:'armour9',vis:{set:'ninja',paint:dye('thi',{warm:[120,70,190],metal:[70,56,104],glow:(me,l)=>me?18:60})},s:{dodgeN:[1,0],evade:[5,.05],hp:[8,3]},mx:{u_thin:90},d:'One more dodge charge, and every dodge leaves a shade that strikes for 90% damage.',lore:'Hold it to the light and you can see who had it before.'},
 greenmantle:{n:'Greenmantle',base:'armour8',vis:{set:'druid',paint:dye('gre',{cut:.05,warm:[90,150,80],glow:(me,l)=>l>1.2?30:undefined})},s:{hp:[18,6],resAll:[8,.1]},mx:{u_green:1},d:'Stand still and a grove grows around you: it heals 4% Life per second, slows and poisons foes.',lore:'It has rooted twice. Both times it was persuaded.'},
 cathedral:{n:'Glass Cathedral',base:'armour3',vis:{set:'mage',paint:dye('cat',{cut:.05,metal:[190,230,240],warm:[130,190,215],glow:(me,l)=>30+50*l})},s:{more_dmg:[55,0],more_hp:[-40,0],mp:[16,1.8]},mx:{u_none:1},d:'You deal 55% more damage. You have 40% less Life.',lore:'No stones, please.'},
 martas:{n:"Marta's Second Apron",base:'armour7',vis:{set:'engineer',paint:dye('mar',{metal:[90,80,84],warm:[130,58,34]})},s:{aoe:[25,.3],armor:[10,2]},mx:{u_mines:1},d:'Every kill plants an ember mine, and mines set each other off.',lore:'The first one is why the forge has a new roof.'},
 /* ---- gloves and boots ---- */
 thiefking:{n:'Hands of the Thief King',base:'gloves1',vis:{set:'rogue',paint:dye('tki',{metal:[250,205,90],warm:[205,150,50],glow:(me)=>me?60:12})},s:{gold:[40,.5],atkSpd:[8,.1]},mx:{u_gold:1},d:'Every attack throws a little of your gold with it, for 45% more damage.',lore:'He spent it all. That was the plan.'},
 thirdhand:{n:'The Third Hand',base:'gloves5',vis:{set:'skeleton_warrior',paint:dye('trd',{cut:.4,metal:[160,130,235],warm:[80,60,120],glow:(me)=>me?60:undefined})},s:{crit:[4,.06],atkSpd:[6,.1]},mx:{u_third:1},d:'A third hand repeats every attack a moment later for 45% damage.',lore:'It has never said whose it is.'},
 pyre:{n:'Pyre Hands',base:'gloves3',vis:{set:'mage',paint:dye('pyr',{cut:.05,warm:[170,60,30],metal:[255,150,60],glow:(me,l)=>l>1?130:24})},s:{burnP:[25,.6],fire:[16,.45]},mx:{u_pyre:1},d:'Burning piles up with every hit instead of starting over.',lore:'Warm the house, they said.'},
 coldsteps:{n:'Seven Cold Steps',base:'boots4',vis:{set:'barbarian',paint:dye('col',{warm:[130,180,220],metal:[200,230,255],glow:(me,l)=>l>1.1?50:undefined})},s:{moveSpd:[12,.1],freezeP:[20,.4]},mx:{u_cold:1,shatterK:4},d:'You leave frozen ground wherever you run. Shattering a frozen foe hits twice as hard.',lore:'On the eighth, the lake gave way.'},
 hurry:{n:"Storm's Hurry",base:'boots5',vis:{set:'ninja',paint:dye('hur',{warm:[240,210,90],metal:[90,88,110],glow:(me)=>me?undefined:80})},s:{moveSpd:[14,.1],storm:[14,.4]},mx:{u_hurry:1},d:'Your dodge is a bolt of lightning: far longer, and 160% damage to everything on the way.',lore:'Late again.'},
 /* ---- amulets and rings ---- */
 cinderheart:{n:'Heart of Cinders',base:'amulet1',vis:'a:black:ember',s:{burnP:[20,.5],fire:[14,.4]},mx:{u_cinder:1},d:'Whatever you set alight spreads to every foe within 6 m.',lore:'It beats once a year. Stand back.'},
 hourglass:{n:'Cracked Hourglass',base:'amulet3',vis:'a:gold:sand',s:{cdr:[10,.12],castSpd:[8,.1]},mx:{u_hour:1},d:'Every 12 s all your cooldowns are gone.',lore:'The sand found a quicker way.'},
 stomach:{n:'The Second Stomach',base:'amulet2',vis:'a:iron:flesh',s:{hunger:[20,.3],devHeal:[25,.4]},mx:{u_stomach:1},d:'Your hits make any foe below 15% Life falter. Devouring them fills twice the Hunger.',lore:'For afters.'},
 coal:{n:'Undying Coal',base:'amulet1',vis:'a:iron:ember',s:{hp:[16,5.5],hpRegen:[2,.6]},mx:{u_coal:1},d:'Once every 2 minutes, death gives you back with 40% Life and a blast of fire.',lore:'It has been thrown away eleven times.'},
 kingsbane:{n:'Kingsbane',base:'ring1',vis:'r:black:blood',s:{crit:[4,.06],dmg:[8,.25]},mx:{u_kings:1},d:'70% more damage to elites and bosses. 20% less to everything else.',lore:'Small enough to slip onto a sleeping finger.'},
 loops:{n:'Loop of Loops',base:'ring3',vis:'r:silver:void',s:{spell:[14,.4],mpCost:[-100,0]},mx:{u_loops:1},d:'Skills cost no mana. Their cooldowns are 35% longer.',lore:'See: Loop of Loops.'},
 debt:{n:'A Patient Debt',base:'ring2',vis:'r:gold:moon',s:{hp:[10,3.6],armor:[6,1.4]},mx:{u_debt:1},d:'Two thirds of every blow is paid over 5 s. A kill writes off whatever you still owe.',lore:'Interest is discussed separately.'},
};
export const NAMEA=['Ash','Grave','Cinder','Hollow','Dusk','Bone','Thorn','Wyrm','Pale','Crow','Salt','Rust','Widow','Star','Ember','Gloom','Winter','Bramble'],NAMEB={weapon:['fang','bite','song','edge','thirst','spike','wail','call','tongue','verdict'],armour:['shell','ward','hide','mantle','coat','skin'],helm:['crown','brow','veil','gaze'],s:['wall','oath','guard','gate'],t:['page','whisper','glow','riddle'],q:['flight','quills','barb','rain'],gloves:['grip','touch','grasp','claw'],boots:['stride','step','path','trail'],amulet:['heart','eye','knot','promise'],ring:['loop','coil','band','vow']};
/* ===================== materials ===================== */
export const MATS={ash:{n:'Ash',c:'#b8aca6',h:0xb8aca6,m:'Stone_Chunks_Small',paint:dye('mash',{metal:[120,112,112],warm:[110,100,100],glow:(me,l)=>l>1.05?26:0}),d:'From Worn and Fine gear'},iron:{n:'Iron',c:'#c8d4e4',h:0xb0c4e0,m:'Iron_Bar',d:'From Rare gear and elites'},bloodglass:{n:'Bloodglass',c:'#ff7a7a',h:0xff4a4a,m:'Gem_Medium',paint:dye('mblo',{cut:0,warm:[225,40,46],glow:60}),d:'From Epic gear and guarded chests'},starsteel:{n:'Starsteel',c:'#8fe6ff',h:0x7fd8ff,m:'Iron_Nugget_Large',paint:dye('msta',{cut:1,metal:[120,205,240],glow:(me,l)=>40+90*Math.max(0,l-.8)}),d:'From Legendary gear and bosses'}};
/* ===================== looks =====================
 visOf(item) -> what it looks like, with colour, element and Temper glow applied:
 weapon {r,l:{m,scale,rot,pos,paint}}, off-hand {m,...|part}, helm {m:[parts],hide,k(shrink the head under it),paint}, armour/gloves/boots {set,paint,add}, amulet/ring {j:'ring'|'amulet',metal,gem} */
const VC=new Map(),ob=(v,k)=>typeof v==='string'?{[k]:v}:v?{...v}:v;
export function visOf(it){const b=it&&BASE[it.base];if(!b)return null;const u=it.uq&&UNIQ[it.uq],q=it.up>=10?2:it.up>=5?1:0,k=[it.uq||it.base,it.hu||0,it.el||'',q].join('|');if(VC.has(k))return VC.get(k);
 const v=(u&&u.vis)||b.vis;let r;const deco=o=>{o={...o};if(it.el&&!u&&!b.el&&b.slot==='weapon')o.paint=both(o.paint,elTint(it.el));if(it.hu&&!u&&!o.paint)o.paint=vary(it.hu);if(q)o.paint=both(o.paint,heat(q));return o};
 if(b.slot==='weapon'){r={};for(const s of['r','l'])if(v[s])r[s]=deco(ob(v[s],'m'))}else if(b.slot==='offhand')r=deco(ob(v,'m'));else if(b.slot==='helm'){r=deco(ob(v,'m'));r.m=[].concat(r.m)}
 else if(b.slot==='amulet'||b.slot==='ring'){const [a,mt,g]=v.split(':');r={j:a==='r'?'ring':'amulet',metal:mt,gem:g,q}}else r=deco(ob(v,'set'));
 VC.set(k,r);return r}
