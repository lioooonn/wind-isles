import {routes,gatePlan} from './world.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),lerp=(x,y,k)=> x+(y-x)*k;
export class Race{
 constructor(level){
  this.level=level;this.route=routes[level];this.plan=gatePlan(level);
  this.p={x:0,y:11,z:0,roll:0,yaw:0,pitch:0,boost:0};
  this.vx=0;this.vy=0;this.boostTime=0;
  this.score=0;this.chain=0;this.longest=0;this.hits=0;this.index=0;this.time=0;this.finished=false;
 }
 tick(dt,x,y){
  const p=this.p,r=this.route;
  if(this.finished)return;
  this.time+=dt;this.boostTime=Math.max(0,this.boostTime-dt);
  p.boost=lerp(p.boost,this.boostTime>0?1:0,1-Math.exp(-6*dt));
  let feel=1-Math.exp(-10*dt);
  this.vx=lerp(this.vx,x*(11.4+this.level*1.25),feel);
  this.vy=lerp(this.vy,y*(8.7+this.level*1.3),feel);
  const g=this.plan[this.index],z0=p.z;
  p.z-=dt*r.speed*(1+.22*p.boost);
  if(g&&z0-g.z<15){
   const d=Math.hypot(g.x-p.x,g.y-p.y);
   if(d<r.rad*1.36){
    const assist=(1-d/(r.rad*1.46))*(1-this.level*.24);
    p.x+=(g.x-p.x)*dt*assist*(1.5-Math.abs(x));p.y+=(g.y-p.y)*dt*assist*(1.5-Math.abs(y));
   }
  }
  p.x=clamp(p.x+this.vx*dt,-14.4,14.4);p.y=clamp(p.y+this.vy*dt,4,19.5);
  p.yaw=lerp(p.yaw,-.019*this.vx,feel);p.pitch=lerp(p.pitch,this.vy*.026,feel);
  p.roll=lerp(p.roll,-.052*this.vx,1-Math.exp(-6.8*dt));
  if(!g&&p.z<this.plan.at(-1).z-24){this.finished=true;return {type:'end',pass:this.hits>=r.goal}}
  if(g&&p.z<=g.z){
   this.index++;const d=Math.hypot(g.x-p.x,g.y-p.y);
   if(d<=r.rad-.12){
    this.hits++;this.chain++;this.longest=Math.max(this.longest,this.chain);
    const perfect=d<r.rad*.41,pts=(perfect?200:100)+Math.min(this.chain-1,10)*15;
    this.score+=pts;
    if(this.chain%3===0)this.boostTime=2.65;
    return {type:'hit',g,perfect,pts}
   }
   this.chain=0;this.boostTime=0;return {type:'miss'}
  }
 }
}
