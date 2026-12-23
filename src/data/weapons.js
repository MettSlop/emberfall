// Weapon classes: how each one attacks. steps = combo. m: damage multiplier, dur: seconds at 100% speed, hit: fraction of dur when it lands,
// ammo:[shots, seconds until one comes back at 100% attack speed]: ranged weapons only, they give no Mana either. Melee strikes do (sim/combat.js).
// r/arc/len/w: shape, a: animation, dir: swing direction. shot: projectile instead of a swing. lunge: metres pulled towards the target.
export const WCLASS={
 sword:{n:'Sword',hand:1,rng:2.7,idle:'Idle_A',tags:['attack','melee'],steps:[
  {a:'1H_Slice_Horizontal',m:.95,dur:.46,hit:.36,r:2.9,arc:2.2,dir:1,lunge:2.2},{a:'1H_Slice_Diagonal',m:1,dur:.44,hit:.36,r:2.9,arc:2.2,dir:-1,lunge:2},{a:'1H_Chop',m:1.6,dur:.56,hit:.42,r:3.3,arc:1.7,dir:1,lunge:2.6,kb:1.8,stag:1.8,big:1}]},
 dagger:{n:'Daggers',hand:1,dual:1,rng:2.2,idle:'Idle_A',tags:['attack','melee'],critC:.05,steps:[
  {a:'Dualwield_Stab',m:.72,dur:.34,hit:.4,r:2.4,arc:1.3,dir:1,lunge:2.6},{a:'Dualwield_Slice',m:.72,dur:.34,hit:.4,r:2.4,arc:1.9,dir:-1,lunge:2},{a:'Dualwield_Stab',m:.72,dur:.32,hit:.4,r:2.4,arc:1.3,dir:1,lunge:2},{a:'Dualwield_Chop',m:1.1,dur:.4,hit:.4,r:2.7,arc:2.4,dir:-1,lunge:2.8,big:1}]},
 axe:{n:'Greataxe',hand:2,rng:3.2,idle:'2H_Idle',tags:['attack','melee'],steps:[
  {a:'2H_Slice',m:1.45,dur:.7,hit:.42,r:3.5,arc:2.7,dir:1,lunge:2.2,kb:1.6,stag:1.7},{a:'2H_Chop',m:1.6,dur:.72,hit:.46,r:3.5,arc:1.6,dir:-1,lunge:2.4,kb:1.6,stag:2},{a:'2H_Spin',m:2.1,dur:.86,hit:.42,r:3.8,arc:6.28,dir:1,lunge:1.6,kb:2.4,stag:2.6,big:1}]},
 hammer:{n:'Maul',hand:2,rng:2.9,idle:'2H_Idle',tags:['attack','melee'],steps:[
  {a:'2H_Chop',m:1.75,dur:.82,hit:.48,r:2.4,at:1.9,arc:7,lunge:2.2,kb:2.2,stag:3,slam:1},{a:'2H_Chop',m:1.75,dur:.78,hit:.48,r:2.4,at:1.9,arc:7,lunge:2,kb:2.2,stag:3,slam:1},{a:'1H_Jump_Chop',m:2.9,dur:.98,hit:.55,r:3.4,at:2,arc:7,lunge:3.4,kb:3.4,stag:5,slam:1,big:1}]},
 spear:{n:'Spear',hand:2,rng:3.9,idle:'2H_Idle',tags:['attack','melee'],steps:[
  {a:'2H_Stab',m:1,dur:.46,hit:.42,shape:'line',len:4.3,w:1.3,lunge:2.2},{a:'2H_Stab',m:1,dur:.42,hit:.42,shape:'line',len:4.3,w:1.3,lunge:2.2},{a:'2H_Slice',m:1.6,dur:.62,hit:.42,r:3.7,arc:3.1,dir:-1,lunge:1.6,kb:1.8,stag:1.8,big:1}]},
 bow:{n:'Bow',hand:2,rng:9.5,ranged:1,ammo:[5,1],idle:'Idle_A',run:'Running_HoldingBow',tags:['attack','proj'],steps:[
  {a:'Bow_Draw',m:1,dur:.52,hit:.46,shot:{spd:25,r:.35,life:.62,fx:{mesh:'arrow_A',ms:1.1,tex:null,w:.12,light:0}}},{a:'Bow_Draw',m:1,dur:.48,hit:.46,shot:{spd:25,r:.35,life:.62,fx:{mesh:'arrow_A',ms:1.1,tex:null,w:.12,light:0}}},{a:'Bow_Draw',m:.8,dur:.7,hit:.56,n:3,spread:.3,big:1,shot:{spd:27,r:.35,life:.62,pierce:1,fx:{mesh:'arrow_A',ms:1.2,tex:null,w:.18,light:6}}}]},
 staff:{n:'Staff',hand:2,rng:8,ranged:1,ammo:[4,1.15],idle:'Idle_A',tags:['attack','proj'],spellish:1,steps:[
  {a:'Magic_Shoot',m:.8,dur:.52,hit:.42,shot:{spd:17,r:.45,life:.72,fx:{s:.8}}},{a:'Magic_Shoot',m:.8,dur:.5,hit:.42,shot:{spd:17,r:.45,life:.72,fx:{s:.8}}},{a:'Magic_Raise',m:1.45,dur:.74,hit:.5,big:1,shot:{spd:15,r:.7,life:.85,pierce:2,fx:{s:1.5}}}]},
 wand:{n:'Wand',hand:1,rng:7.5,ranged:1,ammo:[8,.62],idle:'Idle_A',tags:['attack','proj'],spellish:1,steps:[
  {a:'1H_Shoot',m:.58,dur:.37,hit:.36,shot:{spd:20,r:.4,life:.6,homing:3,fx:{s:.6}}},{a:'1H_Shoot',m:.58,dur:.37,hit:.36,shot:{spd:20,r:.4,life:.6,homing:3,fx:{s:.6}}},{a:'1H_Shoot',m:.58,dur:.37,hit:.36,shot:{spd:20,r:.4,life:.6,homing:3,fx:{s:.6}}},{a:'1H_Shoot',m:.6,dur:.44,hit:.36,n:3,spread:.5,big:1,shot:{spd:20,r:.4,life:.6,homing:5,fx:{s:.7}}}]},
 // draw-cut, return, then a long thrust that carries you through
 katana:{n:'Katana',hand:1,rng:3.1,idle:'Idle_A',tags:['attack','melee'],critC:.04,steps:[
  {a:'1H_Slice_Diagonal',m:.9,dur:.38,hit:.36,r:3.2,arc:2,dir:-1,lunge:3.4},{a:'1H_Slice_Horizontal',m:.9,dur:.38,hit:.36,r:3.2,arc:2.4,dir:1,lunge:2},{a:'1H_Slice_Diagonal',m:.9,dur:.36,hit:.36,r:3.2,arc:2,dir:-1,lunge:2},{a:'2H_Stab',m:2,dur:.56,hit:.46,shape:'line',len:5.6,w:1.5,lunge:4.4,kb:1,stag:1.8,big:1}]},
 // wide, slow, and it pulls: reaped foes slide towards you
 scythe:{n:'Scythe',hand:2,rng:3.4,idle:'2H_Idle',tags:['attack','melee'],steps:[
  {a:'2H_Slice',m:1.2,dur:.64,hit:.42,r:4,arc:3.4,dir:1,lunge:1.8,kb:-1.5,stag:1.3},{a:'2H_Slice',m:1.2,dur:.6,hit:.42,r:4,arc:3.4,dir:-1,lunge:1.6,kb:-1.5,stag:1.3},{a:'2H_Spin',m:1.9,dur:.8,hit:.42,r:4.4,arc:6.28,dir:1,lunge:1.4,kb:-2.6,stag:2.2,big:1}]},
 // five quick rakes that keep you glued to the target
 talon:{n:'Claws',hand:1,dual:1,rng:2,idle:'Idle_A',tags:['attack','melee'],critC:.03,steps:[
  {a:'Dualwield_Slice',m:.6,dur:.29,hit:.4,r:2.3,arc:1.8,dir:1,lunge:3.2},{a:'Unarmed_Punch_A',m:.6,dur:.28,hit:.4,r:2.3,arc:1.4,dir:-1,lunge:2},{a:'Dualwield_Slice',m:.6,dur:.28,hit:.4,r:2.3,arc:1.8,dir:-1,lunge:2},{a:'Unarmed_Punch_A',m:.6,dur:.27,hit:.4,r:2.3,arc:1.4,dir:1,lunge:2},{a:'Dualwield_Chop',m:1.3,dur:.42,hit:.42,r:2.8,arc:2.2,dir:1,lunge:3.4,stag:2,kb:1.8,big:1}]},
 // slow, heavy bolts that go through people; the last one throws them back
 cross:{n:'Crossbow',hand:2,rng:9,ranged:1,ammo:[3,1.55],idle:'Idle_A',tags:['attack','proj'],steps:[
  {a:'2H_Shoot',m:1.25,dur:.66,hit:.3,shot:{spd:30,r:.4,life:.5,pierce:1,fx:{mesh:'arrow_B',ms:.95,tex:null,w:.16,light:4}}},{a:'2H_Shoot',m:1.25,dur:.62,hit:.3,shot:{spd:30,r:.4,life:.5,pierce:1,fx:{mesh:'arrow_B',ms:.95,tex:null,w:.16,light:4}}},{a:'2H_Shoot',m:2.1,dur:.86,hit:.36,kb:4,stag:3.5,big:1,shot:{spd:34,r:.6,life:.5,pierce:6,fx:{mesh:'arrow_B',ms:1.5,tex:null,w:.3,light:9}}}]},
 fist:{n:'Fists',hand:1,rng:2,idle:'Idle_A',tags:['attack','melee'],steps:[{a:'Unarmed_Punch_A',m:.7,dur:.34,hit:.4,r:2.1,arc:1.5,dir:1,lunge:2},{a:'Unarmed_Kick',m:1.1,dur:.5,hit:.42,r:2.4,arc:1.7,dir:-1,lunge:2.2,kb:2}]},
 claws:{n:'Ember Claws',hand:1,rng:3.1,idle:'Unarmed_Idle',tags:['attack','melee','area'],steps:[
  {a:'Dualwield_Slice',m:1.05,dur:.32,hit:.38,r:3.6,arc:2.6,dir:1,lunge:3.4,stag:1.6},{a:'Dualwield_Chop',m:1.05,dur:.32,hit:.38,r:3.6,arc:2.6,dir:-1,lunge:3.2,stag:1.6},{a:'2H_Spin',m:1.7,dur:.5,hit:.4,r:4.2,arc:6.28,dir:1,lunge:3,kb:2.2,stag:3,big:1}]}
};
