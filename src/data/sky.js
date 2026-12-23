// The night sky as a layout: twelve constellations, the clusters around them, the hub ring, the roads. Pure data and geometry, no imports.
// build(PLACE) -> {figs,nodes,edges}. PLACE (sky_pos.js) holds where every cluster, dark star, hollow star and side road goes. It is made by
//   node tools/sky.mjs      which finds free room for them and reports overlaps. Run it after every change to this file.
//  sizes (z):  0 tiny star on the way, 1 small star of a cluster, 2 bright star on a figure. r = radius in world units.
//  star value: {stat:value} star, 'id' notable, '!id' keystone (texts in tree.js). Clusters: cl(id,constellation or [x,y],shape,small stars,notable)
//  notable of a cluster: {n,icon,fx:stats,g:[rules]}. Rules are written in plain data, sky_mech.js makes both the text and the mechanic out of them:
//   ['vs',cond,v] | ['on',event,seconds,{stats},max] | ['if',cond,{stats}] | ['get',event,{hp,mp,sh,cd,hunger},gap] | ['st',status,chance,tag] | ['burst',event,percent,radius,el,gap]
export const K=1.42,FIG=1.42*K,HUB=330*K,STEP=84;
const RD=[10,14,19],RT={n:28,k:40,o:36,d:29,h:32,m:23};
/* two rings of eight constellations around the hub; the outer ones look through the gaps of the inner ones. Degrees: 0 right, 90 down */
const AT=(deg,r)=>[Math.round(Math.cos(deg*Math.PI/180)*r),Math.round(Math.sin(deg*Math.PI/180)*r)],R1=1500,R2=2700,IN=d=>AT(d,R1),OUT=d=>AT(d,R2);
/* ================= the sixteen figures: stars sit on the figure, 0..500 ================= */
export const FIGT=[];
const fig=(id,n,c,icon,[x,y],{rot=0,flip=0}={},stars,lines)=>FIGT.push({id,n,c,icon,x,y,rot,flip,stars,lines});
fig('to','The Tortoise','#93b07c','turtle',IN(225),{},[
 [455,232,{hpPct:7}],[345,205,{armorPct:12}],[368,300,{vit:10}],[322,388,{block:5}],[385,455,'riposte'],[252,440,{thorns:3.5}],[182,388,{hpPct:7}],[118,455,'briar'],[136,300,{dr:3}],[160,205,{armorPct:12}],[45,232,'wall'],[252,165,{hpPct:7}],[252,42,'!mount'],[252,300,'!thicket'],[310,262,'slow'],[194,262,'rampart']],
 '0-1 1-2 2-3 3-5 5-6 6-8 8-9 9-11 11-1 3-4 6-7 9-10 11-12 2-14 14-13 8-15 15-13');
fig('sw','The Sword','#d8b48e','broadsword',IN(180),{rot:180},[
 [60,442,{attack:12}],[118,384,{str:10}],[177,325,'wake'],[128,272,{phys:14}],[88,214,'grudge'],[232,378,{melee:12}],[290,418,'toll'],[218,222,{phys:14}],[279,285,{stagger:20}],[298,142,{atkSpd:5}],[361,204,{lowdmg:14}],[380,58,'third'],[446,120,'exec'],[484,18,'!titan']],
 '0-1 1-2 2-3 3-4 2-5 5-6 2-7 2-8 7-9 8-10 9-11 10-12 11-13 12-13');
fig('mw','The Maw','#e0604a','dragon-head',IN(270),{},[
 [255,414,{hunger:15}],[166,424,{devHeal:25}],[78,408,'left'],[338,398,{hunger:15}],[384,318,{formT:15}],[474,232,'fuse'],[398,215,{formD:12}],[446,126,'glut'],[336,132,{hpPct:7}],[352,44,'!ravenous'],[254,138,{falter:5}],[258,228,'!ever'],[184,206,{formD:12}],[44,306,'dread'],[112,262,{hunger:15}],[226,326,'messy']],
 '0-1 1-2 0-3 3-4 4-6 6-5 6-7 6-8 8-9 8-10 10-12 12-14 14-13 2-13 4-15 15-11');
fig('cr','The Crown','#e6c35c','queen-crown',OUT(247.5),{},[
 [252,398,{gold:20}],[120,392,{mf:12}],[385,392,{gold:20}],[82,280,{potP:20}],[54,106,'coin'],[142,238,{xpPct:5}],[186,92,'shake'],[252,232,{all:5}],[318,92,'purse'],[364,238,{mf:12}],[448,106,'finder'],[423,280,{gold:20}],[252,318,'!merc']],
 '0-1 0-2 1-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-2 7-12');
fig('wo','The Wolf','#a3b8dc','wolf-head',OUT(22.5),{},[
 [440,275,{minion:18}],[478,140,'pack'],[332,138,{agi:10}],[232,128,{minion:18}],[172,44,'!lone'],[142,184,{hpPct:7}],[38,152,'shared'],[108,258,{minion:18}],[24,268,'howl'],[28,370,'proc'],[128,346,{moveSpd:4}],[92,458,'lantern'],[225,322,{all:4}],[204,456,'!light'],[330,292,{atkSpd:5}]],
 '0-1 1-2 2-3 3-4 3-5 5-6 5-7 7-8 7-10 10-9 10-11 10-12 11-13 12-14 14-0');
fig('th','The Thunderbird','#ded57e','eagle-emblem',OUT(292.5),{},[
 [257,472,{storm:14}],[257,360,{int:10}],[156,418,'live'],[358,418,'stat'],[166,292,{castSpd:6}],[350,292,{shockP:20}],[108,196,{storm:14}],[408,196,{cdr:7}],[36,204,'fork'],[480,204,'cond'],[108,100,{spell:12}],[36,28,'!blade'],[408,100,{storm:14}],[480,28,'!eye'],[248,158,'sky'],[257,258,{mpPct:10}]],
 '0-1 1-2 1-3 1-4 1-5 4-6 5-7 6-8 7-9 6-10 7-12 10-11 12-13 1-15 15-14');
fig('py','The Pyre','#ee9054','flame',IN(315),{},[
 [142,476,{fire:14}],[62,388,{spell:12}],[36,258,'walk'],[116,298,{burnP:20}],[150,152,'kindle'],[204,226,{fire:14}],[242,22,'!candle'],[312,112,{int:10}],[366,214,{area:12}],[438,164,'cloak'],[442,284,{fire:14}],[486,364,'star'],[400,466,{aoe:10}],[236,344,'back'],[326,378,{dmg:9}]],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 5-13 13-14 14-12');
fig('st','The Winter Stag','#92cdea','deer-head',IN(0),{},[
 [52,248,{frost:14}],[168,258,{freezeP:20}],[336,258,{int:10}],[452,248,{armorPct:12}],[172,360,{frost:14}],[332,360,{resAll:7}],[252,460,'reply'],[112,165,{mpPct:10}],[46,70,'comf'],[158,30,'icicle'],[392,165,{frost:14}],[458,70,'deep'],[346,30,'!mind'],[252,222,{castSpd:6}],[252,338,'night']],
 '0-1 1-13 13-2 2-3 1-4 4-6 6-5 5-2 1-7 7-8 7-9 2-10 10-11 10-12 13-14');
fig('ra','The Raven','#ab92ea','raven',IN(90),{},[
 [318,24,{crit:4}],[482,94,'cut'],[372,132,{critMul:16}],[214,76,'behind'],[150,190,{agi:10}],[164,316,{shadow:14}],[118,454,'van'],[212,476,{critMul:16}],[306,460,'omen'],[278,352,{crit:4}],[352,238,{shadow:14}],[374,376,'crows'],[250,226,'!all']],
 '0-1 1-2 0-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-2 9-11 5-12');
fig('ha','The Hare','#86d8b8','rabbit',OUT(112.5),{flip:1},[
 [476,205,{moveSpd:4}],[388,108,{evade:4}],[236,28,'slip'],[166,88,'twice'],[304,138,{agi:10}],[304,222,{cdr:7}],[176,214,{moveSpd:4}],[80,308,{atkSpd:5}],[30,206,'gift'],[132,446,{evade:4}],[288,452,'wind'],[236,338,'!feather'],[412,288,'blur'],[388,392,{moveSpd:4}],[462,454,'!rest']],
 '0-1 1-4 4-2 4-3 4-5 0-5 5-6 6-7 7-8 7-9 9-10 10-11 5-12 12-13 13-14 10-13');
fig('se','The Serpent','#93c862','snake',OUT(67.5),{},[
 [290,36,{poison:14}],[458,84,'quick'],[396,168,'!blood'],[170,70,{poisonP:20}],[150,162,'venom'],[240,215,{dot:14}],[346,240,{agi:10}],[430,318,'wound'],[412,412,{bleedP:20}],[310,464,{dot:14}],[200,454,'rot'],[102,396,{poison:14}],[52,310,'leech'],[128,276,{hpPct:7}],[300,346,'!rotk'],[210,342,'contag']],
 '0-1 1-2 0-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 12-13 13-15 15-14');
fig('bo','The Bow','#dba08e','high-shot',OUT(157.5),{},[
 [478,24,{proj:12}],[348,158,{atkSpd:5}],[232,92,'twin'],[122,70,{proj:12}],[26,26,'!splin'],[54,196,{agi:10}],[70,346,'needle'],[412,276,{proj:12}],[438,382,'rico'],[482,482,{moveSpd:4}],[322,454,{fulldmg:14}],[182,442,'volley'],[236,282,'far'],[132,394,{attack:12}],[38,472,'!still']],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-13 1-7 7-8 8-9 9-10 10-11 11-13 1-12 12-13 13-14');
fig('hd','The Hand','#b9c7a4','raise-skeleton',IN(45),{},[
 [262,455,{minion:18}],[170,425,'soil'],[92,460,{hpPct:7}],[20,486,'!graveyard'],[350,432,'toll2'],[425,462,{shadow:14}],[487,486,'!lastone'],[262,370,{raiseHp:20}],[262,270,'grip'],[203,205,{lowdmg:14}],[150,158,'finger'],[192,92,'candles'],[258,178,{all:4}],[258,70,'crown'],[318,192,{minion:18}],[342,90,'ferry'],[384,202,'cold2']],
 '0-1 1-2 2-3 0-4 4-5 5-6 0-7 7-8 8-9 9-10 9-11 8-12 12-13 8-14 14-15 14-16');
fig('wh','The Wheel','#d9a066','big-gear',IN(135),{},[
 [360,140,{area:12}],[405,250,{rigP:16}],[360,360,'powder'],[250,405,{stagger:20}],[140,360,{armorPct:12}],[95,250,{cdr:7}],[140,140,'spring'],[250,95,{charged:22}],[250,28,'flywheel'],[472,250,'!clockwork'],[250,472,'counterw'],[28,250,'!fuse2'],[250,250,'axle'],[408,92,'spares']],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-7 7-0 7-8 1-9 3-10 5-11 1-12 12-5 0-13');
fig('hg','The Hourglass','#8fc9d6','sands-of-time',OUT(337.5),{},[
 [115,25,{cdr:7}],[258,18,'early'],[401,25,{castSpd:6}],[388,135,'lateh'],[312,232,{cdr:7}],[388,378,{formT:15}],[401,487,'overtime'],[258,492,{int:10}],[115,487,'!borrowed'],[128,378,'rewind'],[204,232,{mpPct:10}],[128,135,{blazeT:12}],[258,132,'grain'],[258,342,{atkSpd:5}],[258,424,'!now'],[258,236,'stillness']],
 '0-1 1-2 2-3 3-4 4-15 15-10 10-11 11-0 4-5 5-6 6-7 7-8 8-9 9-10 15-12 15-13 13-14');
fig('sc','The Scales','#cfb8c4','scales',OUT(202.5),{},[
 [254,42,'verdict'],[254,135,{all:5}],[164,118,{attack:12}],[74,108,'tip'],[27,262,{hpPct:7}],[80,328,'!evenhand'],[134,262,'debt'],[344,118,{spell:12}],[436,108,'tare'],[489,262,{mpPct:10}],[434,328,'!glasssc'],[382,262,'interest'],[254,275,{dmg:9}],[254,388,{resAll:7}],[108,466,'ballast'],[402,466,'measure']],
 '0-1 1-2 2-3 3-4 4-5 5-6 6-3 1-7 7-8 8-9 9-10 10-11 11-8 1-12 12-13 13-14 13-15');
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
/* The Hand */
cl('bier','hd','wheel',[{minion:7},{raiseHp:8}],{n:'Pallbearers',icon:'coffin',fx:{minion:20,raiseHp:20},g:[['per','ally',{dr:3},5]]});
cl('wake2','hd','crescent',[{lowdmg:6},{hpPct:3}],{n:'The Long Wake',icon:'candles',fx:{hpPct:6},g:[['on','kill',6,{regenPct:.5,minion:6},4]]});
cl('worms','hd','spiral',[{dot:6},{shadow:6}],{n:'Food for Worms',icon:'earth-worm',fx:{dot:12},g:[['burst','kill',{m:.9,r:3,el:'poison',gap:.4,st:'poison'}]]});
cl('mourn','hd','lens',[{leech:.2},{minion:7}],{n:'Mourning Band',icon:'black-hand-shield',fx:{leech:.6},g:[['if','low',{minion:40,dmg:20}]]});
/* The Wheel */
cl('gearbox','wh','wheel',[{rigP:7},{area:5}],{n:'Gearbox',icon:'gear-hammer',fx:{rigP:18},g:[['on','cast',5,{rigP:10,area:6},3]]});
cl('rivets','wh','crescent',[{armorPct:6},{stagger:8}],{n:'Rivets',icon:'nails',fx:{armorPct:14},g:[['on','broke',8,{dr:12,dmg:16}]]});
cl('blastcap','wh','spiral',[{area:5},{aoe:3}],{n:'Blasting Caps',icon:'dynamite',fx:{area:14},g:[['burst','elite',{m:3,r:5,el:'fire',st:'burn'}]]});
cl('oilcan','wh','lens',[{rigT:7},{cdr:2}],{n:'A Drop of Oil',icon:'oil-drum',fx:{rigT:16,cdr:5},g:[['get','kill',{cd:.3},.5]]});
/* The Hourglass */
cl('minute','hg','wheel',[{cdr:2}],{n:'The Extra Minute',icon:'pocket-watch',fx:{cdr:6},g:[['per','cd',{dmg:5},4]]});
cl('dusk2','hg','crescent',[{formT:5},{blazeT:6}],{n:'Long Evening',icon:'sunset',fx:{formT:12,blazeT:12},g:[['if','form',{cdr:25}]]});
cl('tick','hg','lens',[{atkSpd:2},{castSpd:2}],{n:'Tick',icon:'alarm-clock',fx:{},g:[['every',4,'shot',{n:3,m:.9,el:'storm'}]]});
cl('patience','hg','flower',[{spell:5},{charged:8}],{n:'Good Things Wait',icon:'candle-holder',fx:{charged:15},g:[['on','charged',4,{castSpd:18,spell:18}]]});
/* The Scales */
cl('ledger','sc','wheel',[{all:2}],{n:'The Ledger',icon:'notebook',fx:{},g:[['conv','str','int',50],['conv','int','str',50]]});
cl('halves','sc','lens',[{attack:5},{spell:5}],{n:'Two Halves',icon:'broken-heart-zone',fx:{attack:12,spell:12},g:[['on','cast',4,{attack:20}],['on','charged',4,{spell:20}]]});
cl('featherw','sc','crescent',[{evade:1},{armorPct:6}],{n:'Lighter than Truth',icon:'feather',fx:{evade:3},g:[['conv','armorPct','evade',12]]});
cl('usury','sc','spiral',[{gold:8},{mpPct:4}],{n:'Usury',icon:'receive-money',fx:{gold:25},g:[['get','crit',{mp:3,hp:.4},.4]]});
/* first steps: five short branches beside every class star, a notable three points away */
cl('sd1','soldier','bud',[{attack:5},{moveSpd:1}],{n:'Boot First',icon:'boot-kick',fx:{stagger:15},g:[['on','dash',4,{attack:30}],['put','dash','stun',.7,2.5]]});
cl('sd2','soldier','bud',[{armorPct:6},{str:5}],{n:'Loud Armour',icon:'abdominal-armor',fx:{armorPct:12},g:[['conv','armorPct','attack',25]]});
cl('sd3','soldier','bud',[{hpPct:3},{vit:5}],{n:"A Soldier's Breakfast",icon:'camp-cooking-pot',fx:{hpPct:10},g:[['if','full',{dr:10}]]});
cl('sd4','soldier','budm',[{charged:8},{str:5}],{n:'Drill',icon:'sword-spin',fx:{charged:18},g:[['on','charged',5,{atkSpd:22}]]});
cl('sd5','soldier','bud',[{block:2},{melee:5}],{n:'Answer Back',icon:'shield-bash',fx:{block:4},g:[['burst','block',{m:1,r:3,el:'phys',gap:.5}],['burst','counter',{m:2.5,r:4,el:'phys'}]]});
cl('sh1','scholar','bud',[{spell:5},{int:5}],{n:'Notes in the Margin',icon:'quill-ink',fx:{int:8},g:[['on','cast',5,{spell:7},4]]});
cl('sh2','scholar','bud',[{mpPct:4},{int:5}],{n:'Ink in the Blood',icon:'ink-swirl',fx:{mpPct:12},g:[['conv','mpPct','spell',50]]});
cl('sh3','scholar','bud',[{fire:6},{castSpd:2}],{n:'Candle Stub',icon:'candle-light',fx:{},g:[['every',4,'shot',{n:2,m:1.1,el:'fire',st:'burn'}]]});
cl('sh4','scholar','bud',[{spell:5},{proj:5}],{n:'Reading Glass',icon:'magnifying-glass',fx:{aoe:8},g:[['vs','far',18]]});
cl('sh5','scholar','budm',[{hpPct:3},{resAll:3}],{n:'Paper Armour',icon:'papers',fx:{resAll:6},g:[['get','cast',{sh:6},1.5]]});
cl('tf1','thief','bud',[{crit:1},{agi:5}],{n:'Loaded Dice',icon:'dice-six-faces-six',fx:{crit:3},g:[['on','crit',3,{moveSpd:10,atkSpd:10}]]});
cl('tf2','thief','bud',[{proj:5},{agi:5}],{n:'Knife up the Sleeve',icon:'daggers',fx:{},g:[['shot','dodge',{n:3,m:.8,el:'phys',st:'bleed'}]]});
cl('tf3','thief','bud',[{fulldmg:6},{attack:5}],{n:'First Impressions',icon:'domino-mask',fx:{},g:[['vs','full',45]]});
cl('tf4','thief','bud',[{evade:1},{moveSpd:1}],{n:'Soft Soles',icon:'barefoot',fx:{evade:3},g:[['if','run',{dr:12}]]});
cl('tf5','thief','budm',[{cdr:2},{agi:5}],{n:'Busy Night',icon:'night-sleep',fx:{cdr:5},g:[['get','kill',{cd:.6},.5]]});
cl('em1','ember','bud',[{hunger:6},{crit:1}],{n:'Hungry Hands',icon:'grab',fx:{crit:2},g:[['get','crit',{hunger:2},.5]]});
cl('em2','ember','budm',[{hpPct:3},{blazeT:6}],{n:'Warm Blood',icon:'heart-drop',fx:{hpPct:6,regenPct:.4},g:[['if','blaze',{regenPct:1,dr:6}]]});
cl('em3','ember','bud',[{fire:6},{agi:5}],{n:'Spit and Spark',icon:'sparky-bomb',fx:{},g:[['burst','dash',{m:1.2,r:2.8,el:'fire',st:'burn'}]]});
cl('em4','ember','bud',[{formT:5},{formD:5}],{n:'Slow Embers',icon:'campfire',fx:{formT:15},g:[['if','form',{dr:14}]]});
cl('em5','ember','bud',[{fire:6},{str:5}],{n:'Two Fires',icon:'flaming-claw',fx:{fire:12},g:[['conv','fire','attack',40]]});
cl('gr1','grave','bud',[{minion:7},{vit:5}],{n:'Good Company',icon:'haunting',fx:{minion:12},g:[['per','ally',{dmg:4},6]]});
cl('gr2','grave','bud',[{raiseHp:8},{hpPct:3}],{n:'Shovel Work',icon:'spade',fx:{raiseHp:25},g:[['get','kill',{hp:1.5}]]});
cl('gr3','grave','bud',[{frost:6},{spell:5}],{n:'Cold Ground',icon:'frozen-orb',fx:{},g:[['st','chill',30,'any'],['vs','chill',14]]});
cl('gr4','grave','budm',[{spell:5},{minion:7}],{n:'Late Mass',icon:'church',fx:{spell:10},g:[['on','elite',14,{minion:35,spell:25}]]});
cl('gr5','grave','bud',[{hpPct:3},{lowdmg:6}],{n:'One Foot In',icon:'coffin',fx:{hpPct:5},g:[['if','low',{dr:14,minion:35,dmg:15}]]});
cl('tk1','tinker','bud',[{rigP:7},{int:5}],{n:'Spare Spring',icon:'spring',fx:{rigP:14},g:[['on','cast',5,{rigP:9},3]]});
cl('tk2','tinker','bud',[{area:5},{vit:5}],{n:'Short Temper',icon:'bright-explosion',fx:{area:10},g:[['burst','hurt',{m:1.3,r:3.2,el:'fire',gap:1}]]});
cl('tk3','tinker','bud',[{armorPct:6},{hpPct:3}],{n:'Safety Goggles',icon:'steampunk-goggles',fx:{dr:4},g:[['on','cast',3,{dr:10}]]});
cl('tk4','tinker','budm',[{charged:8},{str:5}],{n:'Measured Twice',icon:'compass',fx:{charged:18},g:[['on','charged',5,{area:25,rigP:20}]]});
cl('tk5','tinker','bud',[{agi:5},{moveSpd:1}],{n:'Pocketful of Nails',icon:'caltrops',fx:{},g:[['burst','dodge',{m:.7,r:3,el:'phys',st:'bleed'}],['put','dodge','slow',2.5,3]]});
/* the open sky, between the constellations (at = roughly where) */
cl('veteran',AT(191,1050),'flower',[{vit:5},{str:5}],{n:'Veteran',icon:'medal',fx:{hpPct:6},g:[['get','counter',{hp:12,sh:10}],['on','counter',6,{attack:30}]]});
cl('student',AT(326,1050),'flower',[{int:5},{mpPct:4}],{n:'Night Lessons',icon:'graduate-cap',fx:{spell:14,mpPct:8},g:[['get','crit',{mp:2},.5]]});
cl('oldtrick',AT(112,1050),'flower',[{agi:5},{crit:1}],{n:'An Old Trick',icon:'card-exchange',fx:{critMul:18},g:[['on','dodge',3,{crit:12}]]});
cl('tinder',AT(247,1050),'flower',[{blazeT:6},{str:5}],{n:'Tinder',icon:'flint-spark',fx:{blazeT:18},g:[['if','blaze',{dmg:14}]]});
cl('siege',AT(157,1100),'wheel',[{stagger:8},{charged:8}],{n:'Siege Work',icon:'ram-profile',fx:{stagger:20,charged:25},g:[['on','broke',6,{dmg:25}]]});
cl('metronome',AT(348,1900),'lens',[{castSpd:2},{atkSpd:2}],{n:'Metronome',icon:'metronome',fx:{},g:[['on','cast',5,{attack:22}],['on','charged',5,{spell:28}]]});
cl('trinity',AT(315,2300),'wheel',[{elem:5}],{n:'Trinity',icon:'triple-corn',fx:{fire:16,frost:16,storm:16}});
cl('bane',AT(225,2350),'lens',[{boss:5},{attack:5}],{n:"Giant's Bane",icon:'minotaur',fx:{boss:14},g:[['vs','big',10]]});
cl('wander',AT(232,2900),'crescent',[{moveSpd:1},{gold:8}],{n:'Wanderer',icon:'hiking',fx:{moveSpd:5,xpPct:5},g:[['if','calm',{moveSpd:15}]]});
cl('lifeline',AT(264,2450),'wheel',[{hpPct:3},{leech:.2}],{n:'Lifeline',icon:'life-support',fx:{leech:.8},g:[['if','low',{leech:2,dr:8}]]});
cl('hourglass',AT(352,2550),'wheel',[{cdr:2}],{n:'Hourglass',icon:'hourglass',fx:{cdr:8},g:[['get','blaze',{cd:5}],['get','kill',{cd:.2},.4]]});
cl('beasteye',AT(128,2300),'crescent',[{critMul:5},{fulldmg:6}],{n:"Beast's Eye",icon:'beast-eye',fx:{critMul:20},g:[['on','crit',5,{critMul:5},5]]});
cl('campfire',AT(45,2350),'spiral',[{resAll:3},{vit:5}],{n:'Campfire',icon:'campfire',fx:{resAll:6,regenPct:.4},g:[['if','full',{dmg:16}]]});
cl('lonely',AT(184,2350),'lens',[{dmg:3},{hpPct:3}],{n:'One on One',icon:'swan',fx:{dmg:8},g:[['if','alone',{dr:10,crit:6}]]});
cl('second',AT(213,1900),'crescent',[{armorPct:6},{evade:1}],{n:'Second Skin',icon:'leather-armor',fx:{armorPct:12,evade:3},g:[['on','evade',4,{dmg:16}]]});
cl('match',AT(292,1050),'lens',[{blazeT:6},{spell:5}],{n:'Slow Match',icon:'match-tip',fx:{blazeT:14},g:[['on','blaze',9,{spell:22,castSpd:12}]]});
cl('redapp',AT(281,1950),'lens',[{attack:5},{hunger:6}],{n:'Red Appetite',icon:'flame-claws',fx:{attack:10},g:[['get','crit',{hunger:1.5},.4]]});
cl('reading',AT(4,2350),'lens',[{spell:5},{elem:4}],{n:'Second Reading',icon:'open-book',fx:{spell:12},g:[['on','crit',5,{spell:9},3]]});
cl('fog',AT(96,2350),'flower',[{evade:1},{mpPct:4}],{n:'Fog Walker',icon:'fog',fx:{evade:3},g:[['on','dodge',3,{dr:14}]]});
cl('boot',AT(78,1900),'crescent',[{shadow:6},{atkSpd:2}],{n:'Knife in the Boot',icon:'stiletto',fx:{attack:10},g:[['vs','bleed',18]]});
cl('mercy',AT(146,1900),'flower',[{proj:5},{poison:6}],{n:"Hunter's Mercy",icon:'barbed-spear',fx:{},g:[['vs','poison',12],['vs','bleed',12]]});
cl('longway',AT(90,2850),'crescent',[{dot:6},{moveSpd:1}],{n:'The Long Way Round',icon:'path-distance',fx:{moveSpd:3},g:[['if','run',{dot:28}]]});
cl('brother',AT(33,1900),'lens',[{block:2},{minion:7}],{n:'Shield Brother',icon:'vibrating-shield',fx:{minion:14},g:[['if','shield',{dmg:15,minion:20}]]});
cl('drystorm',AT(309,2850),'flower',[{fire:6},{storm:6}],{n:'Dry Storm',icon:'cloud-ring',fx:{},g:[['vs','burn',12],['vs','shock',12]]});
cl('blunt',AT(169,1950),'wheel',[{charged:8},{phys:6}],{n:'Blunt Truth',icon:'warhammer',fx:{phys:10,stagger:12},g:[['vs','stun',28]]});
cl('steam',AT(326,1900),'lens',[{fire:6},{frost:6}],{n:'Steam',icon:'steam',fx:{},g:[['vs','burn',12],['vs','chill',12]]});
cl('broads',AT(135,2850),'wheel',[{bleedP:9},{proj:5}],{n:'Broadheads',icon:'wave-crest',fx:{bleedP:16},g:[['st','bleed',25,'proj']]});
cl('gazer',AT(272,2850),'wheel',[{all:2},{mpPct:4}],{n:'Stargazer',icon:'spyglass',fx:{all:8,xpPct:8}});
cl('fool',AT(236,1900),'wheel',[{critMul:5},{gold:8}],{n:"Fortune's Fool",icon:'rolling-dices',fx:{crit:4,gold:20},g:[['get','crit',{hp:.6},.3]]});
cl('world',AT(84,2350),'wheel',[{hpPct:3},{evade:1}],{n:'The End of the World',icon:'sunset',fx:{hpPct:7},g:[['if','low',{evade:12,dr:8}]]});
cl('light',AT(178,2850),'crescent',[{fulldmg:6},{moveSpd:1}],{n:'Far Lights',icon:'lighthouse',fx:{moveSpd:3,fulldmg:14},g:[['on','elite',10,{atkSpd:12,castSpd:12}]]});
cl('ice2',AT(12,1050),'flower',[{frost:6},{cdr:2}],{n:'Thin Ice',icon:'island',fx:{cdr:5},g:[['on','perfect',4,{frost:40}]]});
/* ================= shapes, entry at 0 on the left, all distances in world units ================= */
const ring=(n,r,a0=180)=>Array.from({length:n},(_,i)=>{const a=(a0+i*360/n)*Math.PI/180;return[Math.cos(a)*r,Math.sin(a)*r,1]});
export const SHAPE={
 wheel:()=>({p:[...ring(6,84),[0,0,'n'],[121,70,'m']],e:[[0,1],[1,2],[2,3],[0,5],[5,4],[3,6],[4,6],[6,7]]}),
 crescent:()=>{const p=[];for(let i=0;i<5;i++){const a=(180+i*52)*Math.PI/180;p.push([Math.cos(a)*88,Math.sin(a)*88,1])}p.push([Math.cos(1.31)*18,Math.sin(1.31)*18-4,'n'],[-20,92,'m']);return{p,e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]]}},
 lens:()=>({p:[[-124,0,1],[-60,-54,1],[-60,54,1],[20,-66,1],[20,66,1],[92,0,'n'],[170,0,'m']],e:[[0,1],[0,2],[1,3],[2,4],[3,5],[4,5],[5,6]]}),
 bud:()=>({p:[[-66,0,1],[8,14,1],[84,0,'n']],e:[[0,1],[1,2]]}),
 /* a branch that ends in a nameless star */
 budm:()=>({p:[[-66,0,1],[8,14,1],[84,0,'n'],[150,30,'m']],e:[[0,1],[1,2],[2,3]]}),
 flower:()=>({p:[[-84,0,1],[0,0,2],...[[-62],[62]].map(([a])=>[Math.cos(a*Math.PI/180)*84,Math.sin(a*Math.PI/180)*84,1]),[96,0,'n'],[172,0,'m']],e:[[0,1],[1,2],[1,3],[1,4],[4,5]]}),
 spiral:()=>{const p=[];for(let i=0;i<6;i++){const a=(180-i*58)*Math.PI/180,r=116-i*7;p.push([Math.cos(a)*r,Math.sin(a)*r,1])}p.push([0,0,'n'],[-68,-45,'m']);return{p,e:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]}}};

/* ================= the hub ================= */
export const ORIG={ember:270,scholar:337.5,grave:405,thief:450,tinker:495,soldier:562.5};
/* tiny stars on the way: a taste of what the constellation is about */
export const TINY={to:[{vit:3},{armorPct:3}],sw:[{str:3},{attack:3}],mw:[{str:3},{hunger:3}],cr:[{all:1},{gold:4}],wo:[{agi:3},{minion:4}],th:[{int:3},{storm:3}],py:[{int:3},{fire:3}],st:[{int:3},{frost:3}],ra:[{agi:3},{critMul:3}],ha:[{agi:3},{moveSpd:1}],se:[{vit:3},{poison:3}],bo:[{agi:3},{proj:3}],hd:[{vit:3},{minion:4}],wh:[{str:3},{area:3}],hg:[{int:3},{cdr:1}],sc:[{all:1},{dmg:1}],
 '':[{str:3},{int:3},{agi:3},{vit:3}]};
/* roads: from, to (class or constellation), stars worth a stop. tools/sky.mjs finds the way */
export const ROAD=[
 ['ember','mw',[{hunger:15}]],['ember','to',[{hpPct:7},{attack:12}]],['ember','py',[{fire:14},{melee:12}]],
 ['scholar','py',[{int:10}]],['scholar','st',[{int:10}]],
 ['grave','hd',[{minion:18}]],['grave','st',[{spell:12},{frost:14}]],['grave','ra',[{shadow:14},{lowdmg:14}]],
 ['thief','ra',[{agi:10}]],['thief','wh',[{moveSpd:4},{area:12}]],
 ['tinker','wh',[{rigP:16}]],['tinker','sw',[{stagger:20},{str:10}]],
 ['soldier','sw',[{str:10}]],['soldier','to',[{vit:10}]],
 ['mw','py',['heart']],['py','st',['alch']],['st','hd',[{all:4}]],['hd','ra',['weave']],['ra','wh',[{critMul:16}]],['wh','sw',['ground']],['sw','to',[{melee:12}]],['to','mw',[{hunger:15}]],
 ['th','mw',[{storm:14},{formT:15}]],['th','py',[{castSpd:6},{int:10}]],['hg','py',[{spell:12},{cdr:7}]],['hg','st',[{mpPct:10},{castSpd:6}]],
 ['wo','st',[{minion:18},{evade:4}]],['wo','hd',['meal',{minion:18}]],['se','hd',[{dot:14},{raiseHp:20}]],['se','ra',[{crit:4},{poison:14}]],
 ['ha','ra',[{critMul:16},{evade:4}]],['ha','wh',[{moveSpd:4},{cdr:7}]],['bo','wh',[{proj:12},{area:12}]],['bo','sw',[{agi:10},{attack:12}]],
 ['sc','sw',[{str:10},{all:4}]],['sc','to',[{armorPct:12},{resAll:7}]],['cr','to',[{potP:20},{hpPct:7}]],['cr','mw',['toast',{gold:20}]],
 ['cr','th',[{mf:12},{castSpd:6},{all:4}]],['th','hg',[{storm:14},{cdr:7},{blazeT:12}]],['hg','wo',[{moveSpd:4},{all:4},{formT:15}]],['wo','se',[{minion:18},{hpPct:7},{dot:14}]],
 ['se','ha',['barb',{agi:10},{poison:14}]],['ha','bo',[{atkSpd:5},{proj:12},{agi:10}]],['bo','sc',[{attack:12},{dmg:9},{resAll:7}]],['sc','cr',[{gold:20},{all:4},{hpPct:7}]]];
/* hollow stars: roughly where */
export const HOLLOWAT=[[292,1150],[247,1150],[22,1150],[67,1150],[112,1150],[157,1150],[202,1150],[337,1150],[270,2150],[315,2150],[0,2150],[45,2150],[90,2150],[135,2150],[180,2150],[225,2150],[292,3150],[22,3150],[112,3150],[202,3150]].map(q=>AT(...q));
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
 tn=0;for(const [a,b,pre,from,n,g] of[['soldier','ember','ro',0,7,[{hpPct:4},{attack:7},{hpPct:4}]],['ember','scholar','rm',0,7,[{mpPct:6},{spell:7},{mpPct:6}]],['scholar','grave','rc',0,5,[{spell:7},{hpPct:4}]],['grave','thief','rd',0,3,[{lowdmg:8}]],['thief','tinker','rh',0,3,[{crit:2}]],['tinker','soldier','rt',0,7,[{cdr:4},{stagger:12},{attack:7}]]]){const A=ORIG[a],B=ORIG[b]<=A?ORIG[b]+360:ORIG[b];let p=a;for(let i=0;i<n;i++){const [x,y]=at(A+(B-A)*(i+1)/(n+1)),big=i%2&&g[i>>1],id=pre+(from+i);star(id,x,y,big||[{str:4},{vit:4},{agi:4},{int:4}][(i>>1)%4],null,big?2:0);edges.push([p,id,'r']);p=id}edges.push([p,b,'r'])}
 for(const [id,s,v] of[['q0','ro3','!patient'],['q1','rm3','!flurry']]){const n=by[s],k=1+150/HUB;star(id,n.x*k,n.y*k,v,null);way(id+'w',s,id,{k:'r'})}
 (PLACE.road||[]).forEach((q,i)=>{if(!q)return;tn=i;way('x'+i,q[0],q[1],{mid:ROAD[i][2].map(soft),pts:q[2],k:'r'})});
 /* what the solver placed: [id,x,y,turn,anchor,[points of the stem]] */
 for(const c of CL){const q=PLACE.cl?.[c.id];if(!q)continue;c.o=typeof c.at==='string'&&c.at in ORIG?c.at:null;const [x,y,rot,anc,pts]=q,S=SHAPE[c.shape](),f=typeof c.at==='string'&&!c.o?c.at:null,C=Math.cos(rot),s=Math.sin(rot);let j=0;S.p.forEach(([u,v,k],i)=>{const X=x+u*C-v*s,Y=y+u*s+v*C,o=k==='m'?node({id:c.id+i,x:X,y:Y,t:'m',f}):star(c.id+i,X,Y,k==='n'?c.id:c.s[j++%c.s.length],f,k);if(c.o)o.org=c.o;o.cl=c.id;if(k===2)o.fx=Object.fromEntries(Object.entries(o.fx).map(([a,b])=>[a,Math.max(1,Math.round(b*1.6))]))});for(const [a,b] of S.e)edges.push([c.id+a,c.id+b,f?'f':'r']);tn=0;way(c.id+'w',anc,c.id+0,{pts,f,k:f?'f':'r'})}
 for(const id in PLACE.dark||{}){const [x,y,ls]=PLACE.dark[id];node({id:'d'+id,x,y,t:'d',f:id});for(const [a,pts] of ls)way('d'+id+a,a,'d'+id,{pts,f:id,k:'f'})}
 (PLACE.hollow||[]).forEach(([x,y,ls],i)=>{node({id:'h'+i,x,y,t:'h'});for(const [a,pts] of ls)way('h'+i+a,a,'h'+i,{pts,k:'r'})});
 (PLACE.web||[]).forEach(([a,b,pts],i)=>{tn=i;way('w'+i,a,b,{pts,k:'r'})});
 return{figs,nodes,edges,by}}
