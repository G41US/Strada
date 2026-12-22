// Keep the parked car in world space while the rider changes coordinate frames.
import {GATE} from './city-link.js'
import {heading,roadPoint,curve,clamp} from './route.js'
import {roadWidth} from './contact.js'
import {ridgeEnd} from './ridge.js'
import {seam,inBore} from './zone-tunnel.js'
import {motion} from './transit.js'

function zoneAt(s,zone,x,z,yaw){
  const w=s.walker,v=w.ride,f=zone.frame,home=w.home
  const [px,pz]=f.toLocal(...home.point)
  Object.assign(s,{x:px,z:pz,yaw:home.yaw-f.heading,city:zone.map,zone,frame:f,d:f.d,l:0,
    vel:0,drift:!!zone.drift,flat:true,parkedAt:-9})
  Object.assign(v,{area:f.name,x,z,yaw})
  Object.assign(w,{x,z,yaw,view:yaw})
  s.event('city',f.name)
}
export function crossLoan(s){
  const w=s.walker,v=w.ride,f=s.frame,gate=s.city.tunnel
  w.home??={point:f.toWorld(s.x,s.z),yaw:f.heading+s.yaw}
  let next
  if(gate&&inBore(gate,v.x,v.z)&&(seam(gate)-v.z)*gate.f>1)next=gate.f===1?s.neonZone:s.cityZone
  if(f.name==='city'&&v.z>23350&&v.x>ridgeEnd.x+.35)next=s.padZone
  if(f.name==='pad'&&v.x< -190.35&&Math.abs(v.z)<11)next=s.cityZone
  if(next){
    const [x,z]=next.frame.toLocal(...f.toWorld(v.x,v.z))
    zoneAt(s,next,x,z,v.yaw+f.heading-next.frame.heading)
  }else if(s.city.exit?.(v.x,v.z)){
    const p=f.toRoad(v.x,v.z,v.yaw)
    Object.assign(s,{city:null,zone:null,frame:null,flat:false,drift:false,d:clamp(p.d,0,GATE),l:p.l,yaw:p.yaw,vel:v.speed})
    v.area='road'
    project(s)
    s.event('city',null)
  }
}
function project(s){
  const w=s.walker,v=w.ride,p=roadPoint(s.d,s.l)
  Object.assign(v,{x:p.x,z:p.z,yaw:heading(s.d)+s.yaw})
  Object.assign(w,{x:p.x,z:p.z,yaw:v.yaw,view:v.yaw})
}
// The same bicycle model as in town, integrated along the curved road spline.
export function roadLoan(s,input,dt){
  const v=s.walker.ride
  const {step,yaw}=motion(v,input,dt)
  const d=s.d+Math.cos(s.yaw)*step/Math.max(.8,1-curve(s.d)*s.l)
  let l=s.l+Math.sin(s.yaw)*step
  const angle=yaw-heading(d)
  const reach=v.radius+Math.abs(Math.sin(angle))*v.probes.at(-1)
  const edge=roadWidth(d,l<0?-1:1,s.rails,true)-reach
  if(Math.abs(l)>edge){
    l=Math.sign(l)*edge
    if(Math.abs(l-s.l)>.001)v.speed*=Math.exp(-dt*4)
  }
  s.time+=dt;s.runTime+=dt
  s.updateTraffic(dt)
  const blocked=s.nearby.some(t=>Math.abs(t.l-l)<v.radius+1&&Math.abs(t.d-d)<v.probes.at(-1)+v.radius+2.4&&Math.abs(t.d-d)<Math.abs(t.d-s.d))
  if(blocked)v.speed=0
  else{s.d=d;s.l=l;s.yaw=angle}
  s.vel=v.speed
  project(s)
  const zone=s.d>=GATE?s.cityZone:s.d<=0?s.padZone:null
  if(zone){
    const p=zone.frame.fromRoad(s.d,s.l,s.yaw)
    zoneAt(s,zone,p.x,p.z,p.yaw)
  }
}
