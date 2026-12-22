import {waypoint,routeTo} from './gps.js'
import {onRidge} from './ridge.js'
import {height} from './san-lupo.js'
import {tyre} from './transit.js'

// A service unit enters on a nearby street and follows the same junctions
// as the GPS. It only charges once the parked vehicle has been reached.
export function requestHelp(c,s){
  if(s.frame?.name!=='city'||onRidge(s.x,s.z)||s.walker||s.wrecked||Math.abs(s.vel)>.5||c.data.heat||c.responder)return false
  const target=waypoint('city',s)
  if(!target||target.gap>18)return false
  for(const [x,z] of [[-700,257.5],[51.5,-154.5],[-257.5,154.5]]){
    const path=routeTo({city:s.city,frame:s.frame,x,z},target).legs[0].points
    const points=[target]
    let left=105
    for(let i=path.length-2;i>=0;i--){
      const a=points[0],b=path[i],len=Math.hypot(b.x-a.x,b.z-a.z)
      if(len<.1)continue
      if(len>=left){
        const p={x:a.x+(b.x-a.x)*left/len,z:a.z+(b.z-a.z)*left/len}
        c.responder={...p,path:points,spin:0,yaw:Math.atan2(a.x-p.x,p.z-a.z),y:height(p.x,p.z),targetX:s.x,targetZ:s.z}
        return true
      }
      points.unshift(b);left-=len
    }
  }
  return false
}
export function respond(c,s,dt,notice){
  const v=c.responder
  if(!v)return
  const clear=()=>{c.responder=s.responder=null}
  if(s.frame?.name!=='city'||c.data.heat||s.walker||Math.hypot(s.x-v.targetX,s.z-v.targetZ)>4){
    clear();notice('Call cancelled · Stay parked for assistance');return
  }
  s.responder=v
  const p=v.path[0],d=Math.hypot(p.x-v.x,p.z-v.z)
  if(Math.hypot(v.x-s.x,v.z-s.z)<8||v.path.length===1&&d<1){
    clear()
    if(!c.data.life.cover&&!c.spend(350)){notice('Insufficient funds');return}
    c.data.life.cover=false;c.save();s.recover();notice('Recovery team · Repair complete');return
  }
  const t=Math.min(d,dt*12)
  if(d>.01){v.x+=(p.x-v.x)*t/d;v.z+=(p.z-v.z)*t/d;v.spin+=t/tyre.Recovery}
  v.y=height(v.x,v.z)
  const yaw=Math.atan2(p.x-v.x,v.z-p.z)
  v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*Math.min(1,dt*9)
  if(d-t<.05&&v.path.length>1)v.path.shift()
}
