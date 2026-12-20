// The drift pad behind the start line at Lago di Sera: a level asphalt
// platform over the lake, fenced with concrete barriers, open to the road
// at its north-east corner. NPC drivers slide a figure of eight and hold
// a donut while the player drifts among them.
import {roadPoint,heading,terrainHeight,random} from './route.js'

// The pad's north edge meets the road this far behind the start line.
export const PAD_D=-6
export const W=190,E=10,L=110
const head=heading(PAD_D),join=roadPoint(PAD_D)
const c=Math.cos(-head),s=Math.sin(-head)
// Local frame: x east, z south (behind the start), road centre at x = 0.
const ox=join.x-(0*c+(-L)*s),oz=join.z-(-0*s+(-L)*c)
const toWorld=(x,z)=>[ox+x*c+z*s,oz-x*s+z*c]
const toLocal=(wx,wz)=>{const dx=wx-ox,dz=wz-oz;return [dx*c-dz*s,dx*s+dz*c]}
function roadFrame(x,z){
  const [wx,wz]=toWorld(x,z)
  let d=PAD_D,l=0
  for(let i=0;i<5;i++){
    const p=roadPoint(d),a=heading(d),dx=wx-p.x,dz=wz-p.z
    l=Math.cos(a)*dx+Math.sin(a)*dz
    d+=Math.sin(a)*dx-Math.cos(a)*dz
  }
  return {d,l}
}
export const padFrame={
  name:'pad',heading:head,base:join.y,d:PAD_D,toWorld,toLocal,
  // Clip rectangle for the original world: x from -W to E, z from -L to L.
  clip:[ox,oz,c,s],bounds:[-W-1.5,E+1.5,-L-1.5,L+1.5],
  fromRoad(d,l,yaw){
    const p=roadPoint(d,l),[x,z]=toLocal(p.x,p.z)
    return {x,z,yaw:yaw+heading(d)-head}
  },
  toRoad(x,z,yaw){
    const r=roadFrame(x,z)
    return {d:r.d,l:r.l,yaw:yaw+head-heading(r.d)}
  },
  terrainAbove(x,z){const r=roadFrame(x,z);return terrainHeight(r.d,r.l)-join.y}
}

// Figure of eight about (CX, CZ): two circles of radius R touching at the
// centre, plus a donut ring further south.
export const CX=-95,CZ=-10,R=30,DONUT={x:-95,z:72,r:11}
export const spawn={x:-40,z:80,yaw:0}
const GAP=6.5,BARRIER=1.2

// Contact with the barriers (inner faces), the exit gap, and the drifters.
export function padMap(drifters){
  const x0=-W+BARRIER,x1=E-BARRIER,z0=-L+BARRIER,z1=L-BARRIER
  const map={drifters,movers:drifters}
  map.collide=(x,z,r,out={})=>{
    let best=0
    const test=(px,pz,nx,nz,depth,ref=null)=>{if(depth>best){best=depth;Object.assign(out,{x:px,z:pz,nx,nz,depth,ref})}}
    if(x<x0+r)test(x0,z,1,0,x0+r-x)
    if(x>x1-r)test(x1,z,-1,0,x-x1+r)
    if(z>z1-r)test(x,z1,0,-1,z-z1+r)
    // North barrier, open where the exit lane meets the road.
    if(z<z0+r&&Math.abs(x)>GAP)test(x,z0,0,1,z0+r-z)
    for(const p of drifters)for(const o of [-1.3,1.3]){
      const px=p.x+Math.sin(p.yaw)*o,pz=p.z-Math.cos(p.yaw)*o
      const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)
      if(d<r+1&&d>1e-4)test(px+dx/d,pz+dz/d,dx/d,dz/d,r+1-d,p)
    }
    return best>0?out:null
  }
  map.onWalk=()=>false
  // Leaving through the gap rejoins the road just behind the start line.
  map.exit=(x,z)=>z<-L-1&&Math.abs(x)<GAP+2
  return map
}

// Drift drivers: kinematic, sliding at a set angle with counter-steer.
export class Drifters{
  constructor(count=4,seed=11){
    const r=random(seed)
    this.cars=[]
    for(let k=0;k<count;k++){
      const donut=k===count-1
      this.cars.push({id:[0,1,2,0][k%4],tint:(r()*8)|0,donut,t:donut?0:k*4*Math.PI*R/(count-1),
        speed:donut?9.5:13+r()*1.5,angle:donut?.72:.5+r()*.12,x:0,z:0,yaw:0,wheel:0,steer:0,brake:0,hold:0,
        sign:1,sideVel:0,vmax:14})
    }
    for(const c of this.cars)this.place(c,0)
  }
  // Arc-length path: right-hand circle A, then left-hand circle B.
  path(t){
    const loop=2*Math.PI*R,u=((t%(2*loop))+2*loop)%(2*loop)
    if(u<loop){
      const a=u/R
      return {x:CX+R*Math.sin(a),z:CZ-R+R*Math.cos(a),turn:-1}
    }
    const a=(u-loop)/R
    return {x:CX-R*Math.sin(a),z:CZ+R-R*Math.cos(a),turn:1}
  }
  place(c,dt){
    let p,q,turn
    if(c.donut){
      const a=c.t/DONUT.r
      p={x:DONUT.x+DONUT.r*Math.cos(a),z:DONUT.z+DONUT.r*Math.sin(a)}
      q={x:DONUT.x+DONUT.r*Math.cos(a+.05),z:DONUT.z+DONUT.r*Math.sin(a+.05)}
      turn=1
    }else{
      p=this.path(c.t);q=this.path(c.t+.6);turn=p.turn
    }
    const travel=Math.atan2(q.x-p.x,-(q.z-p.z))
    // Turning right raises yaw: the nose points further into the turn.
    const want=travel+turn*c.angle*Math.min(1,c.speed/8)
    c.yaw=dt?c.yaw+Math.atan2(Math.sin(want-c.yaw),Math.cos(want-c.yaw))*Math.min(1,dt*6):want
    c.x=p.x;c.z=p.z
    c.steer=-turn*.42*Math.min(1,c.speed/8)
    c.sideVel=c.speed*Math.sin(Math.abs(want-travel))
  }
  update(dt){
    for(const c of this.cars){
      if(c.hold>0){c.hold-=dt;c.speed=Math.max(0,c.speed-10*dt);c.brake=1}
      else{c.speed=Math.min(c.vmax*(c.donut?.7:1),c.speed+4*dt);c.brake=0}
      c.t+=c.speed*dt
      c.wheel+=c.speed*dt/.33*1.6
      this.place(c,dt)
    }
  }
}

// Score: angle times speed while sliding, multiplied by an unbroken chain.
export class DriftScore{
  constructor(){this.reset();try{this.best=Number(localStorage.getItem('strada-drift-best'))||0}catch{this.best=0}}
  reset(){this.points=0;this.chain=1;this.idle=0;this.run=0;this.angle=0}
  update(s,dt){
    const speed=Math.hypot(s.vel,s.sideVel)
    this.angle=speed>3?Math.abs(Math.atan2(s.sideVel,Math.abs(s.vel))):0
    if(this.angle>.15&&speed>6&&!s.wrecked){
      this.run+=this.angle*57.3*speed*dt*.12*this.chain
      this.chain=Math.min(5,this.chain+dt*.22)
      this.idle=0
    }else if(this.run>0){
      this.idle+=dt
      if(this.idle>1.6)this.bank()
    }
  }
  bank(){
    this.points+=this.run
    if(this.points>this.best){this.best=this.points;try{localStorage.setItem('strada-drift-best',String(Math.round(this.best)))}catch{}}
    this.run=0;this.chain=1;this.idle=0
  }
  crash(){this.run=0;this.chain=1;this.idle=0}
}

// Drift handling for the pad, layered on the road chassis after each step.
// Once the rear is out (handbrake, lift-off or power), throttle holds the
// slide and keeps the speed up, steering sets the angle: counter-steer to
// tighten it, steer into the turn to open it. Lift off and grip returns.
export function driftAssist(s,control,dt,before){
  const speed=Math.hypot(s.vel,s.sideVel)
  if(s.vel<4||speed<6||s.wrecked){s.drifting=false;return}
  const beta=Math.atan2(s.sideVel,s.vel),side=Math.sign(beta)||1,gas=control.throttle||0
  // Latch into a drift past ~8 degrees with the throttle on; drop out when the
  // angle collapses or the driver lifts and brakes.
  if(!s.drifting&&Math.abs(beta)>.14&&(gas>.25||s.hand>.5))s.drifting=true
  if(s.drifting&&(Math.abs(beta)<.06||gas<.08&&s.hand<.2||control.brake>.5))s.drifting=false
  if(!s.drifting){s.lastBeta=null;return}
  const counter=(control.turn||0)*side
  const want=side*Math.min(1.05,Math.max(.12,.32+.38*gas-.5*counter))
  // Angle: rotate the body toward the wanted slip (r>0 lowers beta).
  const rate=s.lastBeta==null?0:beta-s.lastBeta
  s.lastBeta=beta
  s.rot=Math.max(-3,Math.min(3,s.rot+(beta-want)*7*dt+rate*2.5))
  // Speed: a held slide scrubs only a little; throttle drives it on.
  const keep=Math.max(speed,before*(1-dt*(.35-.25*gas)))+gas*dt*2.2
  const v=Math.min(keep,32),k=v/speed
  s.vel*=k;s.sideVel*=k
}
