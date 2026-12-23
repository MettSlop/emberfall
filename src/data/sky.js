// The night sky as a layout: twelve constellations, the clusters around them, the hub ring, the roads. Pure data and geometry, no imports.
// build(PLACE) -> {figs,nodes,edges}. PLACE (sky_pos.js) holds where every cluster, dark star, hollow star and side road goes. It is made by
//   node tools/sky.mjs      which finds free room for them and reports overlaps. Run it after every change to this file.
//  sizes (z):  0 tiny star on the way, 1 small star of a cluster, 2 bright star on a figure. r = radius in world units.
//  star value: {stat:value} star, 'id' notable, '!id' keystone (texts in tree.js). Clusters: cl(id,constellation or [x,y],shape,small stars,notable)
//  notable of a cluster: {n,icon,fx:stats,g:[rules]}. Rules are written in plain data, sky_mech.js makes both the text and the mechanic out of them:
//   ['vs',cond,v] | ['on',event,seconds,{stats},max] | ['if',cond,{stats}] | ['get',event,{hp,mp,sh,cd,hunger},gap] | ['st',status,chance,tag] | ['burst',event,percent,radius,el,gap]
export const K=1.42,FIG=1.42*K,HUB=300*K,STEP=84;
const RD=[10,14,19],RT={n:28,k:40,o:36,d:29,h:32};
/* ================= the twelve figures: stars sit on the figure, 0..500 ================= */
export const FIGT=[];const X=830*K,Y=v=>v*K;
const fig=(id,n,c,icon,[x,y],{rot=0,flip=0}={},stars,lines)=>FIGT.push({id,n,c,icon,x,y,rot,flip,stars,lines});
fig('to','The Tortoise','#93b07c','turtle',[-X,Y(-410)],{},[
 [455,232,{hpPct:7}],[345,205,{armorPct:12}],[368,300,{vit:10}],[322,388,{block:5}],[385,455,'riposte'],[252,440,{thorns:3.5}],[182,388,{hpPct:7}],[118,455,'briar'],[136,300,{dr:3}],[160,205,{armorPct:12}],[45,232,'wall'],[252,165,{hpPct:7}],[252,42,'!mount'],[252,300,'!thicket'],[310,262,'slow'],[194,262,'rampart']],
 '0-1 1-2 2-3 3-5 5-6 6-8 8-9 9-11 11-1 3-4 6-7 9-10 11-12 2-14 14-13 8-15 15-13');
fig('sw','The Sword','#d8b48e','broadsword',[-X,Y(410)],{rot:180},[
 [60,442,{attack:12}],[118,384,{str:10}],[177,325,'wake'],[128,272,{phys:14}],[88,214,'grudge'],[232,378,{melee:12}],[290,418,'toll'],[218,222,{phys:14}],[279,285,{stagger:20}],[298,142,{atkSpd:5}],[361,204,{lowdmg:14}],[380,58,'third'],[446,120,'exec'],[484,18,'!titan']],
 '0-1 1-2 2-3 3-4 2-5 5-6 2-7 2-8 7-9 8-10 9-11 10-12 11-13 12-13');
fig('mw','The Maw','#e0604a','dragon-head',[0,Y(-870)],{},[
 [255,414,{hunger:15}],[166,424,{devHeal:25}],[78,408,'left'],[338,398,{hunger:15}],[384,318,{formT:15}],[474,232,'fuse'],[398,215,{formD:12}],[446,126,'glut'],[336,132,{hpPct:7}],[352,44,'!ravenous'],[254,138,{falter:5}],[258,228,'!ever'],[184,206,{formD:12}],[44,306,'dread'],[112,262,{hunger:15}],[226,326,'messy']],
 '0-1 1-2 0-3 3-4 4-6 6-5 6-7 6-8 8-9 8-10 10-12 12-14 14-13 2-13 4-15 15-11');
fig('cr','The Crown','#e6c35c','queen-crown',[0,Y(-1650)],{},[
 [252,398,{gold:20}],[120,392,{mf:12}],[385,392,{gold:20}],[82,280,{potP:20}],[54,106,'coin'],[142,238,{xpPct:5}],[186,92,'shake'],[252,232,{all:5}],[318,92,'purse'],[364,238,{mf:12}],[448,106,'finder'],[423,280,{gold:20}],[252,318,'!merc']],
 '0-1 0-2 1-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-2 7-12');
fig('wo','The Wolf','#a3b8dc','wolf-head',[-X,Y(-1240)],{},[
 [440,275,{minion:18}],[478,140,'pack'],[332,138,{agi:10}],[232,128,{minion:18}],[172,44,'!lone'],[142,184,{hpPct:7}],[38,152,'shared'],[108,258,{minion:18}],[24,268,'howl'],[28,370,'proc'],[128,346,{moveSpd:4}],[92,458,'lantern'],[225,322,{all:4}],[204,456,'!light'],[330,292,{atkSpd:5}]],
 '0-1 1-2 2-3 3-4 3-5 5-6 5-7 7-8 7-10 10-9 10-11 10-12 11-13 12-14 14-0');
fig('th','The Thunderbird','#ded57e','eagle-emblem',[X,Y(-1240)],{},[
 [257,472,{storm:14}],[257,360,{int:10}],[156,418,'live'],[358,418,'stat'],[166,292,{castSpd:6}],[350,292,{shockP:20}],[108,196,{storm:14}],[408,196,{cdr:7}],[36,204,'fork'],[480,204,'cond'],[108,100,{spell:12}],[36,28,'!blade'],[408,100,{storm:14}],[480,28,'!eye'],[248,158,'sky'],[257,258,{mpPct:10}]],
 '0-1 1-2 1-3 1-4 1-5 4-6 5-7 6-8 7-9 6-10 7-12 10-11 12-13 1-15 15-14');
fig('py','The Pyre','#ee9054','flame',[X,Y(-410)],{},[
 [142,476,{fire:14}],[62,388,{spell:12}],[36,258,'walk'],[116,298,{burnP:20}],[150,152,'kindle'],[204,226,{fire:14}],[242,22,'!candle'],[312,112,{int:10}],[366,214,{area:12}],[438,164,'cloak'],[442,284,{fire:14}],[486,364,'star'],[400,466,{aoe:10}],[236,344,'back'],[326,378,{dmg:9}]],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 5-13 13-14 14-12');
fig('st','The Winter Stag','#92cdea','deer-head',[X,Y(410)],{},[
 [52,248,{frost:14}],[168,258,{freezeP:20}],[336,258,{int:10}],[452,248,{armorPct:12}],[172,360,{frost:14}],[332,360,{resAll:7}],[252,460,'reply'],[112,165,{mpPct:10}],[46,70,'comf'],[158,30,'icicle'],[392,165,{frost:14}],[458,70,'deep'],[346,30,'!mind'],[252,222,{castSpd:6}],[252,338,'night']],
 '0-1 1-13 13-2 2-3 1-4 4-6 6-5 5-2 1-7 7-8 7-9 2-10 10-11 10-12 13-14');
fig('ra','The Raven','#ab92ea','raven',[0,Y(870)],{},[
 [318,24,{crit:4}],[482,94,'cut'],[372,132,{critMul:16}],[214,76,'behind'],[150,190,{agi:10}],[164,316,{shadow:14}],[118,454,'van'],[212,476,{critMul:16}],[306,460,'omen'],[278,352,{crit:4}],[352,238,{shadow:14}],[374,376,'crows'],[250,226,'!all']],
 '0-1 1-2 0-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-2 9-11 5-12');
fig('ha','The Hare','#86d8b8','rabbit',[X,Y(1240)],{flip:1},[
 [476,205,{moveSpd:4}],[388,108,{evade:4}],[236,28,'slip'],[166,88,'twice'],[304,138,{agi:10}],[304,222,{cdr:7}],[176,214,{moveSpd:4}],[80,308,{atkSpd:5}],[30,206,'gift'],[132,446,{evade:4}],[288,452,'wind'],[236,338,'!feather'],[412,288,'blur'],[388,392,{moveSpd:4}],[462,454,'!rest']],
 '0-1 1-4 4-2 4-3 4-5 0-5 5-6 6-7 7-8 7-9 9-10 10-11 5-12 12-13 13-14 10-13');
fig('se','The Serpent','#93c862','snake',[0,Y(1650)],{},[
 [290,36,{poison:14}],[458,84,'quick'],[396,168,'!blood'],[170,70,{poisonP:20}],[150,162,'venom'],[240,215,{dot:14}],[346,240,{agi:10}],[430,318,'wound'],[412,412,{bleedP:20}],[310,464,{dot:14}],[200,454,'rot'],[102,396,{poison:14}],[52,310,'leech'],[128,276,{hpPct:7}],[300,346,'!rotk'],[210,342,'contag']],
 '0-1 1-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 12-13 13-15 15-14');
fig('bo','The Bow','#dba08e','high-shot',[-X,Y(1240)],{},[
 [478,24,{proj:12}],[348,158,{atkSpd:5}],[232,92,'twin'],[122,70,{proj:12}],[26,26,'!splin'],[54,196,{agi:10}],[70,346,'needle'],[412,276,{proj:12}],[438,382,'rico'],[482,482,{moveSpd:4}],[322,454,{fulldmg:14}],[182,442,'volley'],[236,282,'far'],[132,394,{attack:12}],[38,472,'!still']],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-13 1-7 7-8 8-9 9-10 10-11 11-13 1-12 12-13 13-14');
/* ================= clusters: small wheels, crescents and forks with a notable to walk to ================= */
export const CL=[];const cl=(id,at,shape,s,n)=>CL.push({id,at,shape,s,n});
/* The Tortoise */
cl('callus','to','wheel',[{armorPct:6}],{n:'Callus',icon:'stone-sphere',fx:{armorPct:15},g:[['if','crowd',{dr:8}]]});
cl('bigheart','to','crescent',[{hpPct:3},{vit:5}],{n:'Big Heart',icon:'nested-hearts',fx:{hpPct:10,regenPct:.5}});
cl('gate','to','lens',[{block:2},{armorPct:6}],{n:'Gatekeeper',icon:'gate',fx:{block:4},g:[['on','block',5,{dmg:10},3]]});
cl('scars','to','flower',[{resAll:3},{hpPct:3}],{n:'Old Scars',icon:'bandaged',fx:{resAll:8},g:[['on','hurt',5,{armorPct:15,dmg:5},4]]});
/* The Sword */
cl('cleaver','sw','lens',[{attack:5},{phys:6}],{n:"Butcher's Arm",icon:'meat-cleaver',fx:{phys:12},g:[['vs','low',22]]});
cl('groove','sw','spiral',[{bleedP:9},{phys:6}],{n:'Blood Groove',icon:'dripping-knife',fx:{bleedP:20},g:[['st','bleed',20,'melee']]});
cl('footwork','sw','crescent',[{atkSpd:2},{agi:5}],{n:'Footwork',icon:'footprint',fx:{moveSpd:3},g:[['on','dash',4,{attack:24,atkSpd:10}]]});
cl('mill','sw','wheel',[{melee:5},{str:5}],{n:'The Mill',icon:'giant',fx:{aoe:10},g:[['if','crowd',{melee:28}]]});
/* The Maw */
cl('bottom','mw','spiral',[{hunger:6}],{n:'Bottomless',icon:'stomach',fx:{hunger:12},g:[['get','kill',{hunger:1.5}]]});
cl('fatyears','mw','crescent',[{hpPct:3},{devHeal:8}],{n:'Fat Years',icon:'meal',fx:{hpPct:6},g:[['on','devour',10,{dmg:22}]]});
cl('fever','mw','wheel',[{formT:5},{formD:5}],{n:'Fever',icon:'thermometer-hot',fx:{formT:12},g:[['if','form',{atkSpd:15,castSpd:15}]]});
cl('scraps','mw','flower',[{devHeal:10},{mpPct:4}],{n:'Table Scraps',icon:'bread-slice',fx:{devHeal:15},g:[['get','devour',{mp:20,sh:12}]]});
/* The Crown */
cl('tithe','cr','lens',[{gold:8},{all:2}],{n:"The King's Tenth",icon:'crown',fx:{gold:35},g:[['on','elite',12,{dmg:15,moveSpd:8}]]});
cl('flush','cr','wheel',[{all:2}],{n:'A Good Hand',icon:'card-ace-spades',fx:{all:10,crit:3}});
cl('mortar','cr','crescent',[{potP:8},{hpPct:3}],{n:'Apothecary',icon:'mortar',fx:{potP:20},g:[['on','potion',6,{dr:15,regenPct:2}]]});
cl('magnet','cr','flower',[{mf:5},{gold:8}],{n:'A Nose for It',icon:'magnet',fx:{mf:15},g:[['vs','big',14]]});
/* The Wolf */
cl('firstwolf','wo','wheel',[{minion:7}],{n:'First Among Wolves',icon:'wolf-head',fx:{minion:22},g:[['if','ally',{dmg:12}]]});
cl('chase','wo','lens',[{moveSpd:1},{agi:5}],{n:'The Chase',icon:'paw-print',fx:{moveSpd:4},g:[['if','run',{attack:18,spell:18}]]});
cl('den','wo','crescent',[{hpPct:3},{resAll:2}],{n:'The Den',icon:'cave-entrance',fx:{hpPct:8},g:[['get','elite',{hp:15,mp:15}]]});
cl('bloodmoon','wo','flower',[{crit:1},{minion:7}],{n:'Blood Moon',icon:'moon-orbit',fx:{crit:3},g:[['on','kill',5,{crit:2,minion:8},4]]});
/* The Thunderbird */
cl('current','th','wheel',[{storm:6}],{n:'Live Current',icon:'electrical-crescent',fx:{storm:14},g:[['vs','shock',18]]});
cl('quicktongue','th','crescent',[{castSpd:2},{int:5}],{n:'Quick Tongue',icon:'tongue',fx:{castSpd:5},g:[['on','cast',4,{castSpd:4},4]]});
cl('reservoir','th','lens',[{mpPct:4},{spell:5}],{n:'Reservoir',icon:'water-tank',fx:{mpPct:14},g:[['if','mana',{spell:24}]]});
cl('discharge','th','spiral',[{shockP:8},{storm:6}],{n:'Discharge',icon:'power-lightning',fx:{shockP:20},g:[['st','shock',25,'any']]});
/* The Pyre */
cl('fuel','py','wheel',[{fire:6}],{n:'Dry Wood',icon:'log',fx:{fire:14},g:[['vs','burn',18]]});
cl('bellows','py','lens',[{burnP:9},{fire:6}],{n:'Bellows',icon:'bellows',fx:{burnP:15},g:[['on','kill',5,{fire:8},5]]});
cl('wideflame','py','flower',[{aoe:3},{area:5}],{n:'Room to Burn',icon:'flame-spin',fx:{aoe:12},g:[['if','blaze',{area:24}]]});
cl('hotblood','py','spiral',[{spell:5},{hpPct:3}],{n:'Hot Blood',icon:'boiling-bubbles',fx:{hpPct:6},g:[['if','low',{fire:35,castSpd:12,atkSpd:12}]]});
/* The Winter Stag */
cl('hardfrost','st','wheel',[{frost:6}],{n:'Hard Frost',icon:'ice-cube',fx:{frost:14},g:[['vs','chill',18]]});
cl('snowblind','st','crescent',[{freezeP:8},{frost:6}],{n:'Snow Blind',icon:'ice-cubes',fx:{freezeP:15},g:[['st','chill',35,'any']]});
cl('coat','st','lens',[{armorPct:6},{resAll:3}],{n:'Winter Coat',icon:'templar-shield',fx:{armorPct:14},g:[['if','still',{dr:12}]]});
cl('breath','st','flower',[{mpPct:4},{int:5}],{n:'Long Breath',icon:'lungs',fx:{mpPct:8},g:[['get','kill',{mp:3}]]});
/* The Raven */
cl('keen','ra','lens',[{crit:1},{critMul:5}],{n:'Keen Eye',icon:'eye-target',fx:{crit:3},g:[['vs','full',35]]});
cl('nightfall','ra','wheel',[{shadow:6}],{n:'Nightfall',icon:'night-sky',fx:{shadow:12},g:[['on','crit',4,{shadow:6},6]]});
cl('carrion','ra','crescent',[{lowdmg:6},{shadow:6}],{n:'Carrion',icon:'vulture',fx:{lowdmg:10},g:[['get','kill',{hp:2}]]});
cl('plume','ra','spiral',[{evade:1},{agi:5}],{n:'Lost Feather',icon:'feathered-wing',fx:{evade:4},g:[['on','perfect',5,{crit:18,moveSpd:15}]]});
/* The Hare */
cl('grass','ha','lens',[{moveSpd:1},{evade:1}],{n:'Tall Grass',icon:'rabbit',fx:{moveSpd:4},g:[['if','run',{evade:9}]]});
cl('burrow','ha','wheel',[{evade:1},{hpPct:3}],{n:'Three Burrows',icon:'rabbit-head',fx:{evade:5},g:[['get','evade',{mp:5,sh:5},.5]]});
cl('hands','ha','crescent',[{atkSpd:2},{castSpd:2}],{n:'Restless Hands',icon:'trefoil-shuriken',fx:{atkSpd:4,castSpd:4},g:[['on','dodge',3,{atkSpd:14,castSpd:14}]]});
cl('ears','ha','flower',[{cdr:2},{int:5}],{n:'Long Ears',icon:'human-ear',fx:{cdr:8},g:[['get','perfect',{cd:2}]]});
/* The Serpent */
cl('dose','se','wheel',[{poison:6}],{n:'Strong Dose',icon:'poison',fx:{poison:14},g:[['vs','poison',18]]});
cl('slowburn','se','spiral',[{dot:6}],{n:'Patience of Snakes',icon:'snake-spiral',fx:{dot:28}});
cl('needle2','se','lens',[{poisonP:8},{atkSpd:2}],{n:'Hollow Fang',icon:'syringe',fx:{poisonP:14},g:[['st','poison',30,'attack']]});
cl('scales','se','crescent',[{resAll:3},{hpPct:3}],{n:'New Scales',icon:'coiling-curl',fx:{resAll:6},g:[['on','kill',6,{regenPct:.4,dr:2},5]]});
/* The Bow */
cl('steady','bo','lens',[{proj:5},{charged:8}],{n:'Steady Hand',icon:'targeting',fx:{proj:12},g:[['vs','far',20]]});
cl('fletch','bo','wheel',[{proj:5}],{n:"Fletcher's Pride",icon:'arrow-flights',fx:{proj:14,pierce:1}});
cl('quickdraw','bo','crescent',[{charged:8},{agi:5}],{n:'Quick Draw',icon:'bow-arrow',fx:{charged:20},g:[['on','dodge',4,{proj:30}]]});
cl('close','bo','flower',[{attack:5},{hpPct:3}],{n:'Too Close',icon:'pointy-sword',fx:{hpPct:5},g:[['vs','near',16]]});
/* the open sky: one beside every origin, the others between the constellations (at = roughly where) */
cl('veteran',[-330,300],'flower',[{vit:5},{str:5}],{n:'Veteran',icon:'medal',fx:{hpPct:6},g:[['get','counter',{hp:12,sh:10}],['on','counter',6,{attack:30}]]});
cl('student',[330,-300],'flower',[{int:5},{mpPct:4}],{n:'Night Lessons',icon:'graduate-cap',fx:{spell:14,mpPct:8},g:[['get','crit',{mp:2},.5]]});
cl('oldtrick',[300,330],'flower',[{agi:5},{crit:1}],{n:'An Old Trick',icon:'card-exchange',fx:{critMul:18},g:[['on','dodge',3,{crit:12}]]});
cl('tinder',[-330,-300],'flower',[{blazeT:6},{str:5}],{n:'Tinder',icon:'flint-spark',fx:{blazeT:18},g:[['if','blaze',{dmg:14}]]});
cl('siege',[-560,560],'wheel',[{stagger:8},{charged:8}],{n:'Siege Work',icon:'ram-profile',fx:{stagger:20,charged:25},g:[['on','broke',6,{dmg:25}]]});
cl('metronome',[540,60],'lens',[{castSpd:2},{atkSpd:2}],{n:'Metronome',icon:'metronome',fx:{},g:[['on','cast',5,{attack:22}],['on','charged',5,{spell:28}]]});
cl('trinity',[620,-840],'wheel',[{elem:5}],{n:'Trinity',icon:'triple-corn',fx:{fire:16,frost:16,storm:16}});
cl('bane',[-560,-760],'lens',[{boss:5},{attack:5}],{n:"Giant's Bane",icon:'minotaur',fx:{boss:14},g:[['vs','big',10]]});
cl('wander',[480,-1400],'crescent',[{moveSpd:1},{gold:8}],{n:'Wanderer',icon:'hiking',fx:{moveSpd:5,xpPct:5},g:[['if','calm',{moveSpd:15}]]});
cl('lifeline',[-480,-1400],'wheel',[{hpPct:3},{leech:.2}],{n:'Lifeline',icon:'life-support',fx:{leech:.8},g:[['if','low',{leech:2,dr:8}]]});
cl('hourglass',[560,880],'wheel',[{cdr:2}],{n:'Hourglass',icon:'hourglass',fx:{cdr:8},g:[['get','blaze',{cd:5}],['get','kill',{cd:.2},.4]]});
cl('beasteye',[-520,960],'crescent',[{critMul:5},{fulldmg:6}],{n:"Beast's Eye",icon:'beast-eye',fx:{critMul:20},g:[['on','crit',5,{critMul:5},5]]});
cl('campfire',[430,1500],'spiral',[{resAll:3},{vit:5}],{n:'Campfire',icon:'campfire',fx:{resAll:6,regenPct:.4},g:[['if','full',{dmg:16}]]});
cl('lonely',[-440,1500],'lens',[{dmg:3},{hpPct:3}],{n:'One on One',icon:'swan',fx:{dmg:8},g:[['if','alone',{dr:10,crit:6}]]});
cl('second',[-440,-160],'crescent',[{armorPct:6},{evade:1}],{n:'Second Skin',icon:'leather-armor',fx:{armorPct:12,evade:3},g:[['on','evade',4,{dmg:16}]]});
cl('match',[190,-420],'lens',[{blazeT:6},{spell:5}],{n:'Slow Match',icon:'match-tip',fx:{blazeT:14},g:[['on','blaze',9,{spell:22,castSpd:12}]]});
cl('redapp',[-190,-420],'lens',[{attack:5},{hunger:6}],{n:'Red Appetite',icon:'flame-claws',fx:{attack:10},g:[['get','crit',{hunger:1.5},.4]]});
cl('reading',[610,330],'lens',[{spell:5},{elem:4}],{n:'Second Reading',icon:'open-book',fx:{spell:12},g:[['on','crit',5,{spell:9},3]]});
cl('fog',[470,810],'flower',[{evade:1},{mpPct:4}],{n:'Fog Walker',icon:'fog',fx:{evade:3},g:[['on','dodge',3,{dr:14}]]});
cl('boot',[230,560],'crescent',[{shadow:6},{atkSpd:2}],{n:'Knife in the Boot',icon:'stiletto',fx:{attack:10},g:[['vs','bleed',18]]});
cl('mercy',[-400,1260],'flower',[{proj:5},{poison:6}],{n:"Hunter's Mercy",icon:'barbed-spear',fx:{},g:[['vs','poison',12],['vs','bleed',12]]});
cl('longway',[520,1680],'crescent',[{dot:6},{moveSpd:1}],{n:'The Long Way Round',icon:'path-distance',fx:{moveSpd:3},g:[['if','run',{dot:28}]]});
cl('brother',[-930,-800],'lens',[{block:2},{minion:7}],{n:'Shield Brother',icon:'vibrating-shield',fx:{minion:14},g:[['if','shield',{dmg:15,minion:20}]]});
cl('drystorm',[1080,-800],'flower',[{fire:6},{storm:6}],{n:'Dry Storm',icon:'cloud-ring',fx:{},g:[['vs','burn',12],['vs','shock',12]]});
cl('blunt',[-820,-10],'wheel',[{charged:8},{phys:6}],{n:'Blunt Truth',icon:'warhammer',fx:{phys:10,stagger:12},g:[['vs','stun',28]]});
cl('steam',[960,30],'lens',[{fire:6},{frost:6}],{n:'Steam',icon:'steam',fx:{},g:[['vs','burn',12],['vs','chill',12]]});
cl('broads',[-660,1760],'wheel',[{bleedP:9},{proj:5}],{n:'Broadheads',icon:'wave-crest',fx:{bleedP:16},g:[['st','bleed',25,'proj']]});
cl('gazer',[-700,-1800],'wheel',[{all:2},{mpPct:4}],{n:'Stargazer',icon:'spyglass',fx:{all:8,xpPct:8}});
cl('fool',[700,-1800],'wheel',[{critMul:5},{gold:8}],{n:"Fortune's Fool",icon:'rolling-dices',fx:{crit:4,gold:20},g:[['get','crit',{hp:.6},.3]]});
cl('world',[930,1850],'wheel',[{hpPct:3},{evade:1}],{n:'The End of the World',icon:'sunset',fx:{hpPct:7},g:[['if','low',{evade:12,dr:8}]]});
cl('light',[-1000,1000],'crescent',[{fulldmg:6},{moveSpd:1}],{n:'Far Lights',icon:'lighthouse',fx:{moveSpd:3,fulldmg:14},g:[['on','elite',10,{atkSpd:12,castSpd:12}]]});
cl('ice2',[1080,1150],'flower',[{frost:6},{cdr:2}],{n:'Thin Ice',icon:'island',fx:{cdr:5},g:[['on','perfect',4,{frost:40}]]});
/* ================= shapes, entry at 0 on the left, all distances in world units ================= */
const ring=(n,r,a0=180)=>Array.from({length:n},(_,i)=>{const a=(a0+i*360/n)*Math.PI/180;return[Math.cos(a)*r,Math.sin(a)*r,1]});
export const SHAPE={
 wheel:()=>({p:[...ring(6,84),[0,0,'n']],e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[3,6]]}),
 crescent:()=>{const p=[];for(let i=0;i<5;i++){const a=(180+i*52)*Math.PI/180;p.push([Math.cos(a)*88,Math.sin(a)*88,1])}p.push([Math.cos(1.31)*18,Math.sin(1.31)*18+6,'n']);return{p,e:[[0,1],[1,2],[2,3],[3,4],[4,5]]}},
 lens:()=>({p:[[-124,0,1],[-60,-54,1],[-60,54,1],[20,-66,1],[20,66,1],[92,0,'n']],e:[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5]]}),
 flower:()=>({p:[[-84,0,1],[0,0,2],...[[-62],[62]].map(([a])=>[Math.cos(a*Math.PI/180)*84,Math.sin(a*Math.PI/180)*84,1]),[96,0,'n']],e:[[0,1],[1,2],[1,3],[1,4]]}),
 spiral:()=>{const p=[];for(let i=0;i<6;i++){const a=(180-i*58)*Math.PI/180,r=116-i*7;p.push([Math.cos(a)*r,Math.sin(a)*r,1])}p.push([0,0,'n']);return{p,e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]}}};

/* ================= the hub ================= */
export const ORIG={ember:270,soldier:188,scholar:-8,thief:90};
/* tiny stars on the way: a taste of what the constellation is about */
export const TINY={to:[{vit:3},{armorPct:3}],sw:[{str:3},{attack:3}],mw:[{str:3},{hunger:3}],cr:[{all:1},{gold:4}],wo:[{agi:3},{minion:4}],th:[{int:3},{storm:3}],py:[{int:3},{fire:3}],st:[{int:3},{frost:3}],ra:[{agi:3},{critMul:3}],ha:[{agi:3},{moveSpd:1}],se:[{vit:3},{poison:3}],bo:[{agi:3},{proj:3}],
 '':[{str:3},{int:3},{agi:3},{vit:3}]};
/* roads: from, to, stars worth a stop (spread over the way), bow */
const ROAD=[
 ['soldier','to0',[{vit:10},{armorPct:12}],-26],
 ['soldier','sw0',[{str:10}],14],
 ['scholar','py0',[{int:10},{fire:14}],22],
 ['scholar','st0',[{int:10},{frost:14}],-34],
 ['thief','ra0',[{agi:10}],10],
 ['ember','mw0',[{hunger:15},{hpPct:7}],16],
 ['sw4','bo0',[{agi:10},{attack:12}],-24],
 ['to5','sw6',['ground'],30],
 ['to10','wo11',[{hpPct:7},{minion:18},{armorPct:12}],-44],
 ['wo1','cr1',[{all:4},{gold:20}],-24],
 ['wo0','mw13',[{minion:18},'meal'],-34],
 ['cr0','mw10',[{potP:20},'toast'],20],
 ['cr2','th8',[{castSpd:6},{mf:12}],-24],
 ['th2','mw7',[{storm:14},{formT:15}],-28],
 ['th0','py4',[{castSpd:6},{int:10}],30],
 ['mw5','py2',['heart',{fire:14}],-30],
 ['mw2','to0',[{hunger:15},{hpPct:7}],22],
 ['py12','st11',['alch'],-30],
 ['st6','ha2',[{evade:4}],16],
 ['st0','ra1',['weave',{crit:4}],24],
 ['ra7','se0',[{dot:14}],14],
 ['bo9','se12',['barb'],-16],
 ['ha13','se1',[{agi:10},{poison:14}],26],
 ['rh2','bo0',[{proj:12},{agi:10},{atkSpd:5}],36],
 ['ra11','ha0',[{critMul:16},{evade:4}],20]];
/* stars with a price, one beside each constellation: roughly where, and the two stars they hang on */
export const DARKAT={to:[-1110,-242,'to8','to7'],sw:[-1134,446,'sw10','sw12'],mw:[284,-654,'mw4','mw3'],cr:[200,-1986,'cr8','cr10'],wo:[-774,-1540,'wo3','wo2'],th:[562,-1156,'th4','th8'],py:[826,-122,'py0','py14'],st:[778,230,'st13','st9'],ra:[-256,882,'ra4','ra5'],ha:[1138,1456,'ha7','ha9'],se:[200,1290,'se0','se1'],bo:[-726,1372,'bo12','bo7']};
/* hollow stars: roughly where */
export const HOLLOWAT=[[-240,-1220],[320,-1220],[-740,60],[-460,440],[-980,-640],[640,-860],[420,880],[-320,1340],[-500,-740],[-540,-1660],[840,40],[1140,780],[-740,860],[-520,1880]];
/* ================= build ================= */
/* the figures and roads are written in the numbers of the old, small sky */
const soft=v=>typeof v==='string'?v:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,k==='thorns'||k==='crit'?Math.round(x*7.2)/10:Math.max(1,Math.round(x*.72))]));
const D2R=Math.PI/180;
export function build(PLACE={}){const nodes=[],by={},edges=[],figs=[];
 const node=o=>{o.x=Math.round(o.x);o.y=Math.round(o.y);o.r=o.t==='s'?RD[o.z]:RT[o.t];nodes.push(o);by[o.id]=o;return o};
 const star=(id,x,y,v,f,z)=>typeof v==='string'?node({id,x,y,t:v[0]==='!'?'k':'n',ref:v.replace('!',''),f}):node({id,x,y,t:'s',z,fx:v,f});
 let tn=0;const tiny=(f)=>{const l=TINY[f||''];return l[tn++%l.length]};
 /* a way from a to b with tiny stars every STEP; mid = better stars spread over it; bend = sideways bow; prefix of the ids */
 const way=(pre,a,b,{mid=[],bend=0,f=null,k,pts=null}={})=>{const A=by[a],B=by[b],dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy),arc=L*(1+(bend/L)**2*2),n=pts?pts.length:Math.max(mid.length,Math.round(arc/STEP)-1);let p=a;const at={};mid.forEach((v,j)=>at[Math.round((j+1)/(mid.length+1)*(n+1))-1]=v);
  for(let i=0;i<n;i++){const q=(i+1)/(n+1),o=Math.sin(q*Math.PI)*bend,[x,y]=pts?pts[i]:[A.x+dx*q-dy/L*o,A.y+dy*q+dx/L*o],v=at[i],id=pre+'.'+i;star(id,x,y,v||tiny(f),f,v?2:0);edges.push([p,id,k]);p=id}edges.push([p,b,k])};
 for(const q of FIGT){const F={...q,r:undefined};figs.push(F);const a=(q.rot||0)*D2R;tn=0;q.stars.forEach(([x,y,v],i)=>{x=(x-250)*FIG*(q.flip?-1:1);y=(y-250)*FIG;star(q.id+i,q.x+x*Math.cos(a)-y*Math.sin(a),q.y+x*Math.sin(a)+y*Math.cos(a),soft(v),q.id,2)})
  ;for(const e of q.lines.split(' ')){const [m,n]=e.split('-');way(q.id+m+'-'+n,q.id+m,q.id+n,{f:q.id,k:'f'})}}
 /* the ring around the Ember Heart */
 const at=(deg,r=HUB)=>[Math.cos(deg*D2R)*r,Math.sin(deg*D2R)*r];for(const k in ORIG){const [x,y]=at(ORIG[k]);node({id:k,x,y,t:'o'})}
 tn=0;for(const [a,b,g] of[['soldier','ember',[{hpPct:4},{attack:7},{hpPct:4}]],['ember','scholar',[{mpPct:6},{spell:7},{mpPct:6}]],['scholar','thief',[{spell:7},{cdr:4},{crit:2}]],['thief','soldier',[{crit:2},{hpPct:4},{attack:7}]]]){const A=ORIG[a],B0=ORIG[b],B=B0<A-180?B0+360:B0>A+180?B0-360:B0,n=7;let p=a;for(let i=0;i<n;i++){const [x,y]=at(A+(B-A)*(i+1)/(n+1)),big=i%2&&g[i>>1],id='r'+a[1]+i;star(id,x,y,big||[{str:4},{vit:4},{agi:4},{int:4}][(i>>1)%4],null,big?2:0);edges.push([p,id,'r']);p=id}edges.push([p,b,'r'])}
 for(const [id,s,v] of[['q0','ro3','!patient'],['q1','rm3','!flurry']]){const n=by[s],k=1+150/HUB;star(id,n.x*k,n.y*k,v,null);way(id+'w',s,id,{k:'r'})}
 ROAD.forEach(([a,b,mid,bow],i)=>{tn=i;way('x'+i,a,b,{mid:mid.map(soft),bend:bow*K,k:'r'})});
 /* what the solver placed: [id,x,y,turn,anchor,[points of the stem]] */
 for(const c of CL){const q=PLACE.cl?.[c.id];if(!q)continue;const [x,y,rot,anc,pts]=q,S=SHAPE[c.shape](),f=typeof c.at==='string'?c.at:null,C=Math.cos(rot),s=Math.sin(rot);let j=0;S.p.forEach(([u,v,k],i)=>{const o=star(c.id+i,x+u*C-v*s,y+u*s+v*C,k==='n'?c.id:c.s[j++%c.s.length],f,k);o.cl=c.id;if(k===2)o.fx=Object.fromEntries(Object.entries(o.fx).map(([a,b])=>[a,Math.max(1,Math.round(b*1.6))]))});for(const [a,b] of S.e)edges.push([c.id+a,c.id+b,f?'f':'r']);tn=0;way(c.id+'w',anc,c.id+0,{pts,f,k:f?'f':'r'})}
 for(const id in PLACE.dark||{}){const [x,y,ls]=PLACE.dark[id];node({id:'d'+id,x,y,t:'d',f:id});for(const [a,pts] of ls)way('d'+id+a,a,'d'+id,{pts,f:id,k:'f'})}
 (PLACE.hollow||[]).forEach(([x,y,ls],i)=>{node({id:'h'+i,x,y,t:'h'});for(const [a,pts] of ls)way('h'+i+a,a,'h'+i,{pts,k:'r'})});
 (PLACE.web||[]).forEach(([a,b,pts],i)=>{tn=i;way('w'+i,a,b,{pts,k:'r'})});
 return{figs,nodes,edges,by}}
