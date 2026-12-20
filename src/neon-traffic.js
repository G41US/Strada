// Kabukichō-9 traffic: left-hand lanes (as in Japan) on the avenue and the
// two cross streets, stopping at the stop lines on red and amber, U-turning
// at the dead ends. Same 44 s signal clock as Porto Sera (city-traffic.js).
import {signal} from './city-traffic.js'
import {AVE,CROSS,CROSS_HALF} from './neon-district.js'

const LANE=1.95,{abs,atan2,cos,hypot,max,min,sin}=Math
// Streets: axis 0 runs along z (the avenue), axis 1 along x at z=c.
const STREETS=[{axis:0,c:0,end:200,junctions:CROSS,stop:9.2},
  ...CROSS.map(c=>({axis:1,c,end:122,junctions:[0],stop:10.2}))]
// Pedestrians may start across while their green has more than 9 s left.
export function walkGo(axis,time){
  const p=((time/44)+(axis?.5:0))%1
  return p>=.5&&(1-p)*44>9
}
export class NeonTraffic{
  constructor(count){
    this.cars=[]
    for(let k=0;k<count;k++){
      const street=STREETS[k%3===2?1+(k>>2)%2:0],dir=k%2?1:-1
      const n=this.cars.filter(c=>c.street===street&&c.dir===dir).length
      const c={street,dir,s:-dir*(street.end-12-n*31),speed:0,vmax:9+(k*7%5),id:k%6,tint:k*3%8,turn:null,x:0,z:0,yaw:0,wheel:0,steer:0,brake:0}
      this.place(c);this.cars.push(c)
    }
  }
  place(c){
    const {axis,c:line}=c.street
    // Left-hand lane: left of travel is (-right).
    if(axis===0){c.x=c.dir*LANE;c.z=c.s;c.yaw=c.dir<0?0:Math.PI}
    else{c.x=c.s;c.z=line-c.dir*LANE;c.yaw=c.dir*Math.PI/2}
  }
  update(dt,time,player){
    for(const c of this.cars){
      let target=c.vmax
      if(!c.turn){
        const st=c.street
        // The nearest stop line ahead on this street.
        for(const j of st.junctions){
          const toLine=(j-c.dir*st.stop-c.s)*c.dir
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
        const u=t.u,a=(1-u)*(1-u),b=2*u*(1-u),e=u*u
        c.x=a*t.p[0]+b*t.p[2]+e*t.p[4];c.z=a*t.p[1]+b*t.p[3]+e*t.p[5]
        const dx=2*(1-u)*(t.p[2]-t.p[0])+2*u*(t.p[4]-t.p[2]),dz=2*(1-u)*(t.p[3]-t.p[1])+2*u*(t.p[5]-t.p[3])
        const yaw=atan2(dx,-dz)
        c.steer=atan2(sin(yaw-c.yaw),cos(yaw-c.yaw))*6
        c.yaw=yaw
        if(u>=1){c.turn=null;c.steer=0;c.dir=-c.dir;this.place(c)}
      }
      c.wheel+=c.speed*dt/.33
    }
  }
  // A wide U at the dead end, from this lane over to the other.
  uturn(c){
    const from=[c.x,c.z]
    c.s=c.dir*c.street.end
    const dir=c.dir
    c.dir=-dir;this.place(c);const to=[c.x,c.z];c.dir=dir
    const fx=c.street.axis?dir:0,fz=c.street.axis?0:dir
    const mid=[(from[0]+to[0])/2+fx*7,(from[1]+to[1])/2+fz*7]
    c.turn={u:0,p:[...from,...mid,...to],length:13}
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
    return best>=1e3?c.vmax:max(0,(best-7)*.85)
  }
}
// The junction boxes, where no car should come to rest.
export const junctionBox=(x,z)=>abs(x)<AVE&&CROSS.some(c=>abs(z-c)<CROSS_HALF)
