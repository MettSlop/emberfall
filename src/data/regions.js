// The six regions. Areas are played in order, then the boss arena. Flow: sim/area.js, sim/boss.js.
// region: {id, n, lv, biome, boss: FOE id, elite:[FOE ids], arenaN: arena name, bossT: 'the ...' on the gate, bossGen:'path'|'halls', arena:{generator options}}
// area: {n, gen:'path'|'halls', o:{generator options, see world/gen.js}, foes:{id:weight}, swarm:{fodder id:weight} (data/swarms.js), elite?, enc:{pack:2,ambush:1,...}?, biome?, extra:[foe ids to preload]}
export const REG=[
 {id:'ashen',n:'Ashen Woods',lv:1,biome:'ashen',boss:'hking',bossT:'Hollow King',arenaN:'The Empty Throne',elite:['hknight'],areas:[
  {n:'The Burnt Road',o:{rooms:6,sides:2},foes:{thornling:3,ashwolf:2},swarm:{tumblethorn:1}},
  {n:'Scarecrow Fields',o:{rooms:7,sides:3},foes:{scarecrow:2,thornling:2,bandit:2,cultist:1},swarm:{crow:2,tumblethorn:1}},
  {n:'The Hollow Chapel',o:{rooms:7,sides:3},foes:{shieldman:1.5,bandit:2,cultist:2,ashwolf:1},swarm:{tumblethorn:1,crow:1}}]},
 {id:'pass',n:'Howling Pass',lv:8,biome:'pass',boss:'skadi',bossT:'Wolf Queen',arenaN:'The Moot of Howls',elite:['frostgolem'],areas:[
  {n:'The Frozen Stair',o:{rooms:7,sides:3},foes:{frostwolf:3,raider:2},swarm:{rimehopper:1}},
  {n:'Wolfcut Ravine',o:{rooms:7,sides:3,r:[6.5,9],cw:[2,2.8]},foes:{frostwolf:2,skyblade:2,icehurler:1.5},swarm:{rimehopper:1}},
  {n:'The Raider Camp',o:{rooms:8,sides:3},foes:{raider:3,icehurler:1.5,skyblade:1,frostwolf:1},swarm:{rimehopper:1}}]},
 {id:'crypt',n:'Bone Crypt',lv:15,biome:'crypt',boss:'saint',bossT:'Saint of Bones',arenaN:'The Ossuary',bossGen:'halls',elite:['bonegolem','necro'],areas:[
  {n:'The Pilgrim Steps',gen:'halls',o:{rooms:7,sides:3},foes:{bonewalker:3,gravebat:2},swarm:{bonehand:1}},
  {n:'Hall of Names',gen:'halls',o:{rooms:8,sides:3},foes:{bonewalker:2,bonearcher:2,bonemage:1.5},swarm:{bonehand:1}},
  {n:'The Quiet Choir',gen:'halls',o:{rooms:8,sides:4},foes:{bonearcher:1.5,bonemage:2,cryptspider:2,bonewalker:1.5},swarm:{bonehand:1}}]},
 {id:'marsh',n:'Mirror Marsh',lv:22,biome:'marsh',boss:'morwen',bossT:'Wraith Queen',arenaN:'The Black Mirror',elite:['bogmaw','wraith'],areas:[
  {n:'Lantern Shallows',o:{rooms:8,sides:3},foes:{bogslime:3,hornet:2},swarm:{puffcap:1}},
  {n:'The Drowned Village',o:{rooms:8,sides:4},foes:{drowned:3,marshwitch:1.5,bogslime:1.5},swarm:{puffcap:1}},
  {n:'Glasswater',o:{rooms:8,sides:3},foes:{mirrorling:1.5,marshwitch:1.5,eel:2,hornet:1},swarm:{puffcap:1}}]},
 {id:'steps',n:'Titan Steps',lv:30,biome:'steps',boss:'orum',bossT:'last Titan',arenaN:'The Forge of Ages',elite:['colossus','berserker'],areas:[
  {n:'The First Step',o:{rooms:8,sides:3},foes:{stonekin:3,ram:2},swarm:{cairnling:1}},
  {n:'Broken Aqueduct',o:{rooms:8,sides:3},foes:{runeguard:2,stormcaller:1.5,ram:1.5},swarm:{cairnling:1},extra:['stonekin']},
  {n:'The Rune Terraces',o:{rooms:9,sides:4},foes:{runeguard:2,stormcaller:2,stonekin:2,stagspirit:1},swarm:{cairnling:1}}]},
 {id:'maw',n:"Dragon's Maw",lv:38,biome:'maw',boss:'ashfather',bossT:'Ashfather',arenaN:'The Buried Sun',elite:['pyrelord','ashknight'],areas:[
  {n:'Cinder Field',o:{rooms:8,sides:3},foes:{emberkin:3,cinderhound:2},swarm:{whelp:1}},
  {n:'The Burning Stair',o:{rooms:8,sides:3},foes:{zealot:2,flamewitch:1.5,cinderhound:2},swarm:{whelp:1}},
  {n:'The Throat',o:{rooms:9,sides:4},foes:{drake:2,zealot:2,flamewitch:1.5,emberkin:1},swarm:{whelp:1}}]}
];
