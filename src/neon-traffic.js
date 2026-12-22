// Kabukichō-9 traffic: right-hand lanes on the avenue and the
// two cross streets, stopping at the stop lines on red and amber, U-turning
// at the dead ends. Same 44 s signal clock as Porto Sera (city-traffic.js).
import {cityFleetSize} from './serie.js'
import {signal} from './city-traffic.js'
import {laneOffset} from './city-map.js'
import {AVE,CROSS,CROSS_HALF,END,SIDE,STOP,TURN_CLEAR} from './neon-district.js'

const {abs,atan2,cos,hypot,max,min,sin}=Math
// Streets: axis 0 runs along z (the avenue), axis 1 along x at z=c.
const STREETS=[{axis:0,c:0,end:END-TURN_CLEAR,junctions:CROSS},
  ...CROSS.map(c=>({axis:1,c,end:SIDE-TURN_CLEAR,junctions:[0]}))]
// Allow a full 20.2 m crossing at 1.45 m/s plus a short safety margin.
export const WALK_CLEARANCE=15
export function walkGo(axis,time){
  const p=((time/44)+(axis?.5:0))%1
  return p>=.5&&(1-p)*44>WALK_CLEARANCE
}
export class NeonTraffic{
  constructor(count){
    this.cars=[]
    for(let k=0;k<count;k++){
      const street=STREETS[[0,0,1,2][Math.floor(k/2)%4]],dir=k%2?1:-1
      const n=this.cars.filter(c=>c.street===street&&c.dir===dir).length
      const lane=n%2
      const s=-dir*(street.end-12-Math.floor(n/2)*34-lane*15)
      const c={street,dir,lane,s,speed:0,vmax:9+(k*7%5),id:k%cityFleetSize,tint:k*3%8,turn:null,x:0,z:0,yaw:0,wheel:0,steer:0,brake:0}
      this.place(c);this.cars.push(c)
    }
  }
  place(c){
    const {axis,c:line}=c.street,offset=laneOffset(c.lane)
    // Use the same right-hand rule on the avenue and across it.
    if(axis===0){c.x=-c.dir*offset;c.z=c.s;c.yaw=c.dir<0?0:Math.PI}
    else{c.x=c.s;c.z=line+c.dir*offset;c.yaw=c.dir*Math.PI/2}
  }
  update(dt,time,player){
    for(const c of this.cars){
      if(c.hold>0){c.hold-=dt;c.speed=0;c.brake=1;continue}
      let target=c.vmax
      if(!c.turn){
        const st=c.street
        // The nearest stop line ahead on this street.
        for(const j of st.junctions){
          const toLine=(j-c.dir*(STOP+2.4)-c.s)*c.dir
          if(toLine<-.5||toLine>60)continue
          const light=signal(st.axis,time)
          if(light==='red'||light==='amber'&&toLine>c.speed*1.4)target=min(target,max(0,(toLine-1)*.7))
        }
        target=min(target,this.gap(c,player))
        this.drive(c,target,dt)
        c.s+=c.speed*c.dir*dt
        if(c.s*c.dir>st.end)this.uturn(c)
        else this.place(c)
      }else{
        const t=c.turn
        this.drive(c,min(target*.45,this.gap(c,player)),dt)
        t.u=min(1,t.u+c.speed*dt/t.length)
        // Concentric half circles return each lane to its own offset.
        const a=t.u*Math.PI,along=c.dir*(c.street.end+t.radius*sin(a)),side=-c.dir*t.radius*cos(a)
        const cross=c.street.axis===1
        c.x=cross?along:side
        c.z=cross?c.street.c-side:along
        const yaw=t.yaw-a
        c.steer=atan2(sin(yaw-c.yaw),cos(yaw-c.yaw))*6
        c.yaw=yaw
        if(t.u>=1){c.turn=null;c.steer=0;c.dir=-c.dir;this.place(c)}
      }
      c.wheel+=c.speed*dt/.33
    }
  }
  // A wide U at the dead end, from this lane over to the other.
  uturn(c){
    c.s=c.dir*c.street.end
    this.place(c)
    const radius=laneOffset(c.lane)
    c.turn={u:0,yaw:c.yaw,radius,length:Math.PI*radius}
  }
  drive(c,target,dt){
    const a=target>c.speed?2.6:7.5
    c.brake=target<c.speed-.4||c.speed<.3&&target<.3?1:0
    c.speed+=Math.sign(target-c.speed)*min(abs(target-c.speed),a*dt)
  }
  gap(c,player){
    const fx=sin(c.yaw),fz=-cos(c.yaw)
    let best=1e3
    const look=(x,z,w=2.1)=>{
      const dx=x-c.x,dz=z-c.z,ahead=dx*fx+dz*fz,side=abs(dx*fz-dz*fx)
      if(ahead>0&&ahead<40&&side<w)best=min(best,ahead)
    }
    for(const o of this.cars)if(o!==c)look(o.x,o.z)
    if(player)look(player.x,player.z,2.4)
    for(const a of player?.crowd??[]){
      if(a.fall||a.lane?.signal!=null&&!a.wait)look(a.x,a.z,2.4)
    }
    return best>=1e3?c.vmax:max(0,(best-7)*.85)
  }
}
// The junction boxes, where no car should come to rest.
export const junctionBox=(x,z)=>abs(x)<AVE&&CROSS.some(c=>abs(z-c)<CROSS_HALF)
