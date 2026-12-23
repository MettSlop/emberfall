// Base for everything that walks: player, foes, allies.
import {G} from './game.js';
import {stage} from '../gfx/stage.js';
import {damp,turn,clamp,TAU} from '../core/util.js';
export class Actor{
 constructor(o){this.x=0;this.z=0;this.y=0;this.ang=0;this.vx=0;this.vz=0;this.kx=0;this.kz=0;this.r=.5;this.hp=1;this.maxHp=1;this.st={};this.stun=0;this.root=0;this.t=0;this.team='f';this.alive=true;this.mass=1;this.walkN='Walking_A';this.runN='Running_A';this.idleN='Idle_A';this.runSpd=/^Running/.test(o.runN||'')?3.9:6;this.flashT=0;this.sink=0;Object.assign(this,o)}
 model(A){this.A=A;stage.scene.add(A.root);this.place();return A}
 at(x,z){this.x=x;this.z=z;this.place();return this}
 place(){this.y=G.level?G.level.height(this.x,this.z):0;if(this.A){const r=this.A.root;r.position.set(this.x,this.y+(this.fly||0)-this.sink,this.z);r.rotation.y=this.ang}}
 /* move with collision. vx,vz in m/s; k* is knockback that decays */
 step(dt,vx,vz){this.x+=(vx+this.kx)*dt;this.z+=(vz+this.kz)*dt;const f=Math.exp(-9*dt);this.kx*=f;this.kz*=f;if(!this.ghost&&G.level.resolve(this,this.r)&&f<1&&this.kx*this.kx+this.kz*this.kz>40)this.wallT=G.time;this.vx=vx;this.vz=vz;this.place()}
 face(a,dt,rate=14){this.ang=turn(this.ang,a,rate*dt)}
 push(ang,f){f/=this.mass;this.kx+=Math.sin(ang)*f;this.kz+=Math.cos(ang)*f}
 /* idle / walk / run by current speed */
 loco(spd){const A=this.A;if(!A)return;if(spd<.25)A.loop(this.idleN,.2);else if(spd<this.runSpd*.55)A.loop(this.walkN,.18,clamp(spd/(this.runSpd*.32),.6,1.8));else A.loop(this.runN,.14,clamp(spd/this.runSpd,.7,1.75))}
 flash(c){this.flashT=.085;if(this.A)this.A.mat.u.uFlashC.value.set(c||0xfff0e0)}
 anim(dt){this.flashT=Math.max(0,this.flashT-dt);if(this.A){this.A.mat.u.uFlash.value=this.flashT>0?Math.min(1,this.flashT/.07):0;if(this.A.root.visible)this.A.update(dt)}}
 get height(){return (this.hgt||2.1)}
 remove(){this.A&&this.A.dispose();this.A=null}
}
