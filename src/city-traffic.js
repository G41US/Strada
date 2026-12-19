// Porto Sera traffic: the mountain road's lite fleet driving the grid on
// the right, turning at junctions and stopping for the signals. Signal
// timing matches the lenses drawn in city-view.js (44 s cycle).
import {random} from './route.js'
import {BLOCKS,ROAD,PITCH,HALF,line,fleetId} from './city-map.js'

const LANE=1.95,H=ROAD/2,STOP=5.4,CYCLE=44
const {abs,atan2,cos,hypot,max,min,sin,round,floor}=Math
// Green for north-south while the phase is in its second half, and the
// opposite for east-west. The last 3 s of each green count as amber.
export function signal(axis,time){
  const p=((time/CYCLE)+(axis?.5:0))%1
  return p<.5?'red':(1-p)*CYCLE<3?'amber':'green'
}
const yawOf=(fx,fz)=>atan2(fx,-fz)
const lanePoint=(jx,jz,fx,fz,along)=>[jx+fx*along-fz*LANE,jz+fz*along+fx*LANE]

export class CityTraffic{
  constructor(count,seed=5){
    this.rnd=random(seed)
    this.cars=[]
    for(let k=0;k<count;k++)this.cars.push(this.spawn(k))
    this.notice=0
  }
  spawn(k){
    const r=this.rnd
    const axis=r()<.5?0:1,dir=r()<.5?1:-1
    const li=floor(r()*(BLOCKS+1)),seg=floor(r()*BLOCKS)
    const s=line(seg)+H+10+r()*(PITCH-ROAD-20)
    const car={id:fleetId(r),tint:floor(r()*8),axis,dir,li,s,speed:6+r()*6,vmax:10+r()*4,turn:null,x:0,z:0,yaw:0,wheel:0,steer:0,brake:0}
    this.place(car)
    return car
  }
  forward(c){return c.axis?[c.dir,0]:[0,c.dir]}
  place(c){
    const [fx,fz]=this.forward(c),j=line(c.li)
    if(c.axis){c.x=c.s;c.z=j+fx*LANE}else{c.z=c.s;c.x=j-fz*LANE}
    c.yaw=yawOf(fx,fz)
  }
  // Index of the next junction ahead along the current street.
  nextJunction(c){
    const t=(c.s+HALF-H)/PITCH
    return c.dir>0?floor(t)+1:Math.ceil(t)-1
  }
  update(dt,time,player){
    for(const c of this.cars){
      // Like the mountain road, traffic lives around the driver: a car
      // that falls far behind reappears on a street ahead of them.
      if(player&&hypot(c.x-player.x,c.z-player.z)>290&&!c.turn)this.recycle(c,player)
      if(c.hold>0){c.hold-=dt;c.speed=Math.max(0,c.speed-9*dt);c.brake=1;continue}
      this.step(c,dt,time,player)
    }
  }
  recycle(c,p){
    const r=this.rnd
    for(let k=0;k<12;k++){
      const a=r()*Math.PI*2,d=110+r()*150
      const axis=r()<.5?0:1
      const x=p.x+Math.sin(a)*d,z=p.z-Math.cos(a)*d
      const li=Math.round(((axis?z:x)+HALF-H)/PITCH)
      if(li<0||li>BLOCKS)continue
      const s=axis?x:z,local=((s+HALF-H)%PITCH+PITCH)%PITCH
      if(Math.abs(s)>HALF-12||local<ROAD+8||local>PITCH-8)continue
      // A recycled car arrives repaired (crash-fx drops its dents).
      Object.assign(c,{axis,dir:r()<.5?1:-1,li,s,speed:c.vmax*.8,turn:null,hold:0,repairs:(c.repairs??0)+1})
      this.place(c)
      return
    }
  }
  step(c,dt,time,player){
    let target=c.vmax
    if(!c.turn){
      const jIndex=this.nextJunction(c)
      const valid=jIndex>=0&&jIndex<=BLOCKS
      const edge=valid?line(jIndex)-c.dir*H:c.s+c.dir*1e3
      const toEdge=(edge-c.s)*c.dir
      const light=signal(c.axis,time)
      if(valid&&light!=='green'&&toEdge>STOP-1.5)target=min(target,max(0,(toEdge-STOP)*.7))
      target=min(target,this.gap(c,player))
      this.drive(c,target,dt)
      c.s+=c.speed*c.dir*dt
      if(valid&&(edge-c.s)*c.dir<=0)this.enter(c,jIndex)
      else if(!valid&&abs(c.s)>HALF-6){c.dir=-c.dir}
      this.place(c)
    }else{
      const t=c.turn
      target=min(target*(t.straight?1:.62),this.gap(c,player))
      this.drive(c,target,dt)
      t.u=min(1,t.u+c.speed*dt/t.length)
      const u=t.u,a=(1-u)*(1-u),b=2*u*(1-u),e=u*u
      c.x=a*t.p[0]+b*t.p[2]+e*t.p[4];c.z=a*t.p[1]+b*t.p[3]+e*t.p[5]
      const dx=2*(1-u)*(t.p[2]-t.p[0])+2*u*(t.p[4]-t.p[2]),dz=2*(1-u)*(t.p[3]-t.p[1])+2*u*(t.p[5]-t.p[3])
      const yaw=atan2(dx,-dz)
      c.steer=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw))*6
      c.yaw=yaw
      if(u>=1){Object.assign(c,t.next);c.turn=null;c.steer=0;this.place(c)}
    }
    c.wheel+=c.speed*dt/.33
  }
  drive(c,target,dt){
    const a=target>c.speed?2.6:7.5
    c.brake=target<c.speed-.4?1:0
    c.speed+=Math.sign(target-c.speed)*min(abs(target-c.speed),a*dt)
  }
  enter(c,j){
    const [fx,fz]=this.forward(c)
    const jx=c.axis?line(j):line(c.li),jz=c.axis?line(c.li):line(j)
    const options=[]
    // The street must continue beyond this junction: k is the junction's
    // grid index along the new direction of travel.
    const ok=(gx,gz)=>{
      const k=gx?(c.axis?j:c.li):(c.axis?c.li:j)
      return (gx||gz)>0?k<BLOCKS:k>0
    }
    for(const [gx,gz,w] of [[fx,fz,3],[-fz,fx,1.2],[fz,-fx,1]])if(ok(gx,gz))options.push([gx,gz,w])
    let pick=options[0],sum=options.reduce((s,o)=>s+o[2],0),r=this.rnd()*sum
    for(const o of options){r-=o[2];if(r<=0){pick=o;break}}
    const [gx,gz]=pick
    const E=lanePoint(jx,jz,fx,fz,-H),X=lanePoint(jx,jz,gx,gz,H)
    const straight=gx===fx&&gz===fz
    const C=straight?[(E[0]+X[0])/2,(E[1]+X[1])/2]:[fx?X[0]:E[0],fz?X[1]:E[1]]
    const length=straight?ROAD:hypot(X[0]-E[0],X[1]-E[1])*1.15
    const axis=gx?1:0,dir=gx||gz
    const li=axis===c.axis?c.li:j
    c.turn={u:0,p:[...E,...C,...X],length,straight,next:{axis,dir,li,s:axis?X[0]:X[1]}}
  }
  // Safe speed for the gap to anything ahead in the same lane.
  gap(c,player){
    const fx=sin(c.yaw),fz=-cos(c.yaw)
    let best=1e3
    const look=(x,z)=>{
      const dx=x-c.x,dz=z-c.z,ahead=dx*fx+dz*fz,side=abs(dx*fz-dz*fx)
      if(ahead>0&&ahead<40&&side<2.1)best=min(best,ahead)
    }
    for(const o of this.cars)if(o!==c)look(o.x,o.z)
    if(player)look(player.x,player.z)
    return best>=1e3?c.vmax:max(0,(best-7.5)*.85)
  }
  // Light-touch road rules for the player: right-hand lanes and signals.
  rules(s,time,toast){
    if(Math.abs(s.vel)<4||s.wrecked)return
    const rx=((s.x+HALF)%PITCH+PITCH)%PITCH,rz=((s.z+HALF)%PITCH+PITCH)%PITCH
    const onX=rx<ROAD,onZ=rz<ROAD
    const fx=sin(s.yaw)*Math.sign(s.vel),fz=-cos(s.yaw)*Math.sign(s.vel)
    const junction=onX&&onZ
    if(this.wasStreet!==undefined&&junction&&!this.inJunction){
      const axis=abs(fx)>abs(fz)?1:0
      if(this.wasStreet===axis&&signal(axis,time)==='red'&&time>this.notice){toast('Red light');this.notice=time+4}
    }
    this.inJunction=junction
    this.wasStreet=onX&&!onZ?0:onZ&&!onX?1:undefined
    if(this.wasStreet===undefined)return
    const u=this.wasStreet?rz-H:rx-H
    const along=this.wasStreet?fx:fz
    // Right-hand traffic: heading +z keeps to -x, heading +x keeps to +z.
    const right=this.wasStreet?along*u:-along*u
    if(abs(along)>.8&&right<-.6){this.wrong=(this.wrong||0)+1/60}else this.wrong=0
    if(this.wrong>1.6&&time>this.notice){toast('Keep to the right');this.notice=time+5}
  }
}
