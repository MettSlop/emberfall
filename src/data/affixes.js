// Item properties. Three kinds: prefixes and suffixes (plain stats in eight tiers) and powers (x_*, rule-changing, Rare and better; mechanics i_* in item_mech.js).
//  P(stat, base value by level, slots, weight, tags, names)  prefix     F(...)  suffix     m(mechanic, value, slots, adjective, text, tags, options)  power
//  slots: w weapon, s shield, t tome/skull/lantern, q quiver, h helm, a armour, g gloves, b boots, n amulet, r ring
//  tags: what a property is about. Loot draws properties that share tags with the base and with what is already on the item (sim/loot.js), so every item has a theme.
//  names: four, one for every two tiers, weakest first. An item is called "Prefix Base of the Suffix".
//  options: cls weapon classes it needs, el wants this element, so its look is of this element, need: only with this tag on base or item, w weight, boost {slot: factor},
//           powers also: int whole number, fix never rolls, inv lower is better, t also gives that stat
/* item level at which each tier starts to appear. T8 is index 0, T1 (the best) is index 7. A tier's range runs from its own level's value to the next one's */
export const TL=[1,8,16,25,35,47,62,80],TN=i=>8-i,tierMax=lv=>{let i=0;while(i<7&&lv>=TL[i+1])i++;return i};
const P=(t,v,sl,w,tg,nm,o)=>({t,v,sl,w,tg:tg.split(' ').filter(Boolean),nm:nm.split('|'),kind:'p',...o}),F=(...a)=>({...P(...a),kind:'s'});
const ML=['sword','katana','dagger','talon','axe','hammer','spear','scythe'],RG=['bow','cross','staff','wand'],SP=['staff','wand'],AT=[...ML,'bow','cross'];
const m=(mx,v,sl,pre,d,tg,o)=>({mx,v:()=>v,sl,pre,d,tg:tg.split(' '),kind:'x',...o}),EV=l=>17+l*.55;
export const AFX={
 /* ---- prefixes ---- */
 hp:P('hp',l=>16+l*6,'sagbhn',1.4,'life','Hale|Stout|Vigorous|Titanic',{boost:{n:.5}}),armor:P('armor',l=>6+l*1.8,'sahgb',1.1,'heavy def','Sturdy|Riveted|Ironclad|Unbreaking'),mp:P('mp',l=>8+l*1.3,'thanr',.5,'mana cloth','Clear|Deep|Brimming|Boundless'),
 dmg:P('dmg',l=>10+l*.35,'wrgn',.8,'','Keen|Fierce|Savage|Ruinous'),attack:P('attack',l=>14+l*.5,'wgrn',1,'attack','Heavy|Brutal|Murderous|Slaughtering',{cls:AT}),spell:P('spell',l=>14+l*.5,'wthnr',1,'spell cloth',"Apprentice's|Adept's|Sorcerous|Archmage's",{cls:SP}),
 fire:P('fire',EV,'wtnr',1,'fire','Warm|Burning|Blazing|Sunborn'),frost:P('frost',EV,'wtnr',1,'frost','Chill|Frozen|Glacial|Winterborn'),storm:P('storm',EV,'wtnr',1,'storm','Humming|Crackling|Thundering|Skybreaking'),shadow:P('shadow',EV,'wtnr',1,'shadow','Dusky|Shaded|Nightbound|Abyssal'),poison:P('poison',EV,'wtnr',1,'poison','Bitter|Venomous|Virulent|Plaguebearing'),
 phys:P('phys',EV,'wgr',1,'phys','Sharp|Honed|Razor|Worldcutting',{cls:AT}),proj:P('proj',l=>15+l*.5,'wq',1.2,'proj','Straight|Fletched|Whistling|Farflying',{cls:['bow','cross']}),
 charged:P('charged',l=>24+l*.6,'wgr',1.1,'heavy attack','Patient|Drawn|Coiled|Thunderous'),moveSpd:P('moveSpd',l=>7+l*.1,'b',3.5,'move light','Light|Brisk|Swift|Windborne'),minion:P('minion',l=>18+l*.5,'tnhr',.06,'minion','Kindred|Leading|Commanding|Sovereign'),dot:P('dot',l=>15+l*.45,'wtgnr',.45,'dot poison bleed','Festering|Lingering|Withering|Agonizing'),boss:P('boss',l=>12+l*.3,'wgr',.5,'boss heavy','Daring|Bold|Giantslaying|Godslaying'),
 /* ---- suffixes ---- */
 crit:F('crit',l=>4+l*.08,'wqgrh',1,'crit','of the Eye|of Precision|of the Duelist|of Perfection',{boost:{h:.4}}),critMul:F('critMul',l=>17+l*.5,'wqgrn',.9,'crit','of Malice|of Cruelty|of the Butcher|of Annihilation'),atkSpd:F('atkSpd',l=>7+l*.12,'wqg',1,'speed light','of Haste|of Fury|of the Gale|of a Hundred Hands',{cls:[...AT,'wand']}),castSpd:F('castSpd',l=>8+l*.14,'wtgr',1,'spell cloth','of Fluency|of Tongues|of the Choir|of a Thousand Words',{cls:SP}),
 cdr:F('cdr',l=>8+l*.15,'thn',.9,'skill cloth','of Focus|of Clarity|of the Hourglass|of Eternity'),aoe:F('aoe',l=>12+l*.25,'wth',.7,'area','of Reach|of Echoes|of the Avalanche|of the Horizon'),leech:F('leech',l=>1.4+l*.03,'wgr',.6,'blood life','of the Leech|of Thirst|of the Bat|of the Blood Moon'),
 onKillHp:F('onKillHp',l=>3+l*.9,'wgr',.6,'kill life','of the Crow|of the Vulture|of the Reaper|of the Feast'),stagger:F('stagger',l=>16+l*.4,'wgs',.5,'heavy stagger','of the Anvil|of the Ram|of the Landslide|of the Earthquake',{cls:ML}),bleedP:F('bleedP',l=>18+l*.5,'wqgr',1.6,'bleed','of Wounds|of Open Veins|of the Flayer|of the Red River',{need:'bleed'}),
 blazeT:F('blazeT',l=>10+l*.2,'bnhr',.8,'hunger move','of Tinder|of the Torch|of the Bonfire|of the Endless Burning'),evade:F('evade',l=>4+l*.07,'habg',.9,'light','of Shadows|of Mist|of Smoke|of the Phantom'),block:F('block',l=>5+l*.07,'s',1.6,'shield def','of the Wall|of the Gate|of the Bastion|of the Last House'),hpRegen:F('hpRegen',l=>1+l*.4,'hansb',.7,'life','of Mending|of Renewal|of the Troll|of the Phoenix'),mpRegen:F('mpRegen',l=>.8+l*.045,'thnbr',.45,'mana cloth','of the Brook|of the Spring|of the River|of the Sea'),
 resAll:F('resAll',l=>7+l*.12,'sahbnr',1,'def','of Warding|of Shelter|of the Sanctuary|of Grace'),gold:F('gold',l=>16+l*.3,'hbr',.35,'gold','of Coin|of Greed|of the Merchant|of the Hoard'),mf:F('mf',l=>10+l*.25,'hnr',.35,'gold','of Luck|of Fortune|of the Magpie|of the Golden Star'),hunger:F('hunger',l=>12+l*.2,'hanr',.7,'hunger','of Appetite|of Hunger|of the Wolf|of the Maw'),
 str:F('str',l=>3+l*.25,'agns',.7,'attack heavy','of the Boar|of the Bull|of the Bear|of the Titan'),int:F('int',l=>3+l*.25,'thna',.7,'spell mana cloth','of the Raven|of the Owl|of the Sage|of the Oracle'),agi:F('agi',l=>3+l*.25,'qbgnah',.7,'crit light','of the Hare|of the Fox|of the Lynx|of the Falcon'),vit:F('vit',l=>3+l*.25,'hans',.7,'life heavy','of the Ox|of the Badger|of the Oak|of the Mountain'),
 /* ---- powers: finishers and hits ---- */
 x_wave:m('i_wave',75,'w','Rending','Finishers release a cutting wave for {v}% damage','area attack',{cls:['sword','katana','dagger','talon','scythe','axe']}),
 x_crack:m('i_crack',110,'w','Quaking','Finishers split the ground, erupting along 8 m for {v}% damage','area heavy stagger',{cls:['hammer','axe','spear']}),
 x_pull:m('i_pull',50,'wg','Grasping','Finishers drag every foe within 6 m to you for {v}% damage','area stagger',{cls:ML}),
 x_rime:m('i_rime',45,'wg','Rimebound','Finishers leave frozen ground: {v}% damage per second and Chill','frost area',{el:'frost',cls:ML}),
 x_fifth:m('i_fifth',130,'wgrq','Detonating','Every fifth hit on the same foe detonates for {v}% damage','speed boss area'),
 x_star:m('i_star',230,'wnr','Starcalling','Every 12th hit calls down an ember star for {v}% damage','fire speed',{so:'fire'}),
 x_arc:m('i_arc',55,'wgrq','Arcing','Critical hits arc lightning to 3 more foes for {v}% damage','crit storm',{so:'storm'}),
 x_vamp:m('i_vamp',2.4,'wgr','Vampiric','Critical hits heal {v}% of your Life','crit blood life'),
 x_exec:m('i_exec',9,'wg','Merciless','Foes below {v}% Life die at once and feed your Hunger. Elites at half that','kill hunger',{w:.8}),
 x_open:m('i_open',70,'wgq','Ambushing','Your first hit on an unhurt foe deals {v}% more damage and stuns','crit light'),
 x_focus:m('i_focus',4,'wr','Obsessive','Each hit in a row on one foe deals {v}% more, up to 10 times','speed boss'),
 x_weave:m('i_weave',75,'wgr','Weaving','After a skill, your next attack deals {v}% more and returns 8 mana','mana attack skill'),
 x_still:m('i_still',60,'whns','Patient','Stand still to gather force: your next hit deals up to {v}% more','heavy boss'),
 x_break:m('i_break',220,'wgs','Shattering','Breaking a foe sends out a shockwave for {v}% damage and scatters the rest in fear','stagger heavy area',{w:.7}),
 /* projectiles */
 x_split:m('i_split',50,'wq','Splitting','Shots split in two when they hit, {v}% damage each','proj area',{cls:RG,w:1.6}),
 x_rico:m('i_rico',1,'wq','Ricocheting','Projectiles bounce to one more foe','proj',{cls:RG,int:1,fix:1,t:'chain'}),
 x_fork:m('projAll',1,'wq','Forked','Attacks and skills fire one more projectile','proj',{cls:RG,int:1,fix:1,t:'projN',w:.45}),
 /* kills */
 x_spread:m('i_spread',4,'wgnr','Kindling','Burning foes set everything within {v} m alight when they die','fire kill',{el:'fire'}),
 x_ice:m('i_ice',90,'wgnr','Brittle','Frozen foes burst when they die, dealing {v}% damage around them','frost kill',{el:'frost'}),
 x_cloud:m('i_cloud',50,'wgr','Toxic','Poisoned foes leave a toxic cloud when they die: {v}% damage per second','poison kill dot',{el:'poison'}),
 x_orb:m('i_orb',5,'wnr','Sanguine','Bleeding foes drop a blood orb when they die. It heals {v}% Life','bleed blood life',{el:'phys',w:.8,need:'bleed'}),
 x_mine:m('i_mine',22,'gr','Trapped','Kills have a {v}% chance to leave an ember mine that bursts for 180% damage','fire kill area',{so:'fire'}),
 x_ghost:m('i_ghost',90,'wtrq','Haunted','Kills release a hunting blade for {v}% damage','kill shadow',{so:'shadow'}),
 x_haste:m('i_haste',6,'bg','Relentless','Kills quicken you: {v}% speed for 5 s, up to 5 times','kill speed move'),
 /* dodge and movement */
 x_trail:m('i_trail',60,'b','Smouldering','Dodging leaves a burning trail: {v}% damage per second','fire move',{w:1.4}),
 x_shade:m('i_shade',80,'ba','Shadowed','A perfect dodge leaves a shadow that strikes three times for {v}% damage','light move'),
 x_whirl:m('i_whirl',90,'wb','Whirling','Your first attack after a dodge also cuts all around you for {v}% damage','light area attack',{cls:ML}),
 x_bolt:m('i_bolt',150,'br','Stormy','Dodging calls lightning on the nearest foe for {v}% damage','storm move',{so:'storm'}),
 x_ram:m('i_ram',110,'bh','Charging','After running for 1.5 s, your next hit knocks foes down for {v}% more damage','heavy move stagger'),
 x_dash:m('i_dash',1,'b','Fleet','One more dodge charge','light move',{int:1,fix:1,t:'dodgeN',w:.8}),
 /* defence */
 x_thorn:m('i_thorn',110,'sah','Thorned','When you are hit, thorns burst around you for {v}% damage','heavy def'),
 x_ripo:m('i_ripo',170,'sag','Vengeful','Blocking or evading answers with a strike for {v}% damage','light shield'),
 x_ward:m('i_ward',9,'sah','Warded','Every {v} s a ward forms and swallows one blow','def cloth',{inv:1}),
 x_cold:m('i_cold',30,'hans','Wintry','Foes within 4 m are Chilled and slowed by {v}%','frost def',{el:'frost',w:1.4}),
 x_last:m('i_last',25,'has','Defiant','Falling below 35% Life freezes everything near and shields you for {v}% of your Life, once in 30 s','life heavy'),
 x_veil:m('i_veil',22,'anh','Veiled','{v}% of the damage you take is paid with mana','mana cloth'),
 x_rage:m('i_rage',22,'ahn','Desperate','Below half Life you attack {v}% faster and leech 3% of damage','blood speed life'),
 /* skills, potions, gold */
 x_echo:m('i_echo',18,'htnr','Echoing','Skills have a {v}% chance to be cast again for free at 60% strength','skill spell'),
 x_shard:m('i_shard',45,'wthn','Prismatic','Casting a skill throws 3 homing shards for {v}% damage each','spell skill',{cls:SP}),
 x_orbit:m('i_orbit',40,'tnh','Circling','Three embers circle you and burn what they touch for {v}% damage','fire area',{so:'fire'}),
 x_react:m('i_react',90,'nrh','Catalytic','Every reaction (Shatter, Combust, Melt, Rupture) sets off a blast for {v}% damage','area skill',{w:.7}),
 x_flask:m('i_flask',260,'nba','Volatile','Drinking a potion erupts in fire for {v}% damage','fire area',{so:'fire',w:.7}),
 x_gild:m('i_gild',2.5,'br','Gilded','Each pile of gold you pick up adds {v}% damage for 8 s, up to 10 times','gold',{w:.8}),
 /* devour and class power */
 x_devel:m('i_devel',20,'nhg','Gluttonous','Devouring a foe charges your weapon with its element and {v}% more damage for 12 s','hunger attack'),
 x_sated:m('i_sated',18,'ahn','Sated','Devouring wraps you in a shield worth {v}% of your Life','hunger life'),
 x_devcd:m('i_devcd',50,'nht','Ravenous','Devouring takes {v}% off every running cooldown','hunger skill'),
 x_soul:m('i_soul',70,'nht','Soulbound','Devouring a foe frees its spirit to fight beside you for 12 s','hunger minion'),
 x_sun:m('i_sun',80,'nh','Sunlit','While your class power burns your attacks throw waves of fire for {v}% damage','hunger fire',{so:'fire'}),
};
for(const k in AFX)AFX[k].w??=1;
