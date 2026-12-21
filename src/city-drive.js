// Free driving on the Porto Sera plane, for the mountain road's Drive
// state. The road chassis integrates in its own (d,l) frame; with s.flat
// that frame is a level, straight plane, so each step simply carries the
// distance travelled into city-local x/z. Yaw is city-local while inside.
import {stepChassis,suspension,resetChassis,setup} from './chassis.js'
import {mechanicalDamage} from './contact.js'
import {clamp} from './route.js'
import {CURB} from './city-map.js'
import {stepCones} from './road-cones.js'

const {abs,cos,exp,hypot,max,min,sin}=Math
// Far beyond the mountain route: every roadside table lookup is empty here.
const ORIGIN=40000
const WRECK=15
const contact={}
const sign=x=>x<0?-1:1

// zone: {map, frame, drift}. The pose comes from the road unless given.
export function enterZone(s,zone,at=null){
  const p=at??zone.frame.fromRoad(s.d,s.l,s.yaw)
  Object.assign(s,{city:zone.map,frame:zone.frame,zone,drift:!!zone.drift,flat:true,x:p.x,z:p.z,y:0,yaw:p.yaw,
    odometer:0,hitCool:0,parkedAt:-9,autopilot:false,passing:null,nearby:[],l:0,d:zone.frame.d,walker:null})
  s.event('city',zone.frame.name)
}
export function leaveZone(s){
  const r=s.frame.toRoad(s.x,s.z,s.yaw)
  Object.assign(s,{city:null,frame:null,zone:null,drift:false,flat:false,walker:null,ease:0})
  s.y=0
  const ride=s.ride
  s.groundRate=ride.ground=ride.groundPitch=ride.groundRoll=ride.kerbHit=0
  for(const w of ride.wheels)w.kerb=w.lift=0
  // No clamping: the exit lane already lines the car up with the road.
  s.d=clamp(r.d,0,s.limit??24000);s.l=r.l;s.yaw=r.yaw
  s.event('city',null)
}
// Basis of the body on the plane: forward and right unit vectors.
function basis(s){
  const a=sin(s.yaw),b=cos(s.yaw)
  return [a,-b,b,a]
}
// On foot in Porto Sera: step out beside the driver's door, walk or run,
// and get back in within a few metres of the parked car.
export function toggleWalk(s){
  if(!s.city||s.wrecked)return false
  if(s.walker){
    if(hypot(s.walker.x-s.x,s.walker.z-s.z)>4.5)return false
    s.walker=null
    s.event('walk',false)
    return true
  }
  if(abs(s.vel)>2)return false
  const [,,rx,rz]=basis(s)
  s.walker={x:s.x-rx*1.75,z:s.z-rz*1.75,y:s.y,yaw:s.yaw,step:0}
  s.event('walk',true)
  return true
}
export function walkTick(s,control,dt){
  const w=s.walker
  w.yaw+=clamp(control.turn,-1,1)*1.9*dt
  const pace=(control.throttle-control.brake)*(control.hand?4.4:1.7)
  w.x+=sin(w.yaw)*pace*dt
  w.z-=cos(w.yaw)*pace*dt
  w.step+=abs(pace)*dt
  w.pace=pace
  const hit=s.city.collide(w.x,w.z,.32,contact)
  if(hit){w.x+=hit.nx*hit.depth;w.z+=hit.nz*hit.depth}
  // The parked car is solid too: two circles along its body.
  const [fx,fz]=basis(s)
  for(const o of [1.3,-1.3]){
    const dx=w.x-(s.x+fx*o),dz=w.z-(s.z+fz*o),d=hypot(dx,dz)
    if(d<1.35&&d>1e-4){w.x+=dx/d*(1.35-d);w.z+=dz/d*(1.35-d)}
  }
  w.y+=((s.city.onWalk(w.x,w.z)?CURB:0)-w.y)*min(1,dt*14)
}
// Sample after the collision solver so a wall cannot push the car away
// from a kerb while leaving a wheel perched on it for another frame.
function pavement(s,dt){
  const ride=s.ride,cfg=setup[s.carId],cy=cos(s.yaw),sy=sin(s.yaw)
  let rise=0,hit=0
  for(const w of ride.wheels){
    const x=s.x+w.x*cy-w.z*sy,z=s.z+w.z*cy+w.x*sy
    const height=s.city.kerbHeight?s.city.kerbHeight(x,z,cfg.radius):(s.city.onWalk(x,z)?CURB:0)
    const dh=height-w.kerb
    rise+=max(0,dh)*w.load
    hit=max(hit,abs(dh)/dt)
    w.kerb=height
  }
  const [fl,fr,rl,rr]=ride.wheels
  const front=(fl.kerb+fr.kerb)*.5,rear=(rl.kerb+rr.kerb)*.5
  ride.groundPitch=(front-rear)/cfg.wb
  ride.groundRoll=(fr.kerb+rr.kerb-fl.kerb-rl.kerb)*.5/ride.track
  ride.ground=front+fl.z*ride.groundPitch
  // Work done lifting the car reduces speed, with a compliance allowance
  // for crawling up under power. A parked or level car gets no impulse.
  if(rise>0){
    const speed=hypot(s.vel,s.sideVel)
    const scale=Math.sqrt(1-2*9.81*rise/(9+speed*speed))
    s.vel*=scale;s.sideVel*=scale
  }
  ride.kerbHit=max(ride.kerbHit*exp(-dt*16),min(1,hit*.42)*min(1,hypot(s.vel,s.sideVel)))
  s.curb=max(s.curb,ride.kerbHit)
}
export function cityTick(s,control,dt,step){
  const active=control.throttle||control.brake||control.hand||abs(control.turn)>.12
  s.time+=dt
  s.runTime+=dt
  s.idle=active?0:s.idle+dt
  s.hitCool=max(0,s.hitCool-dt)
  s.hitTimer=max(0,s.hitTimer-dt)
  s.damage*=exp(-dt*5.7)
  s.scrape*=exp(-dt*9.71)
  s.grinding=clamp(s.grinding+(s.scrape>.33?1.31:-2.42)*dt,0,1)
  if(s.wrecked){
    s.wreckTime+=dt
    if(s.wreckTime>4.2)cityRecover(s)
  }
  const n=Math.ceil(dt/step-1e-9)
  for(let i=0;i<n;i++){
    const h=dt/n
    s.d=ORIGIN;s.l=0
    stepChassis(s,control,h)
    // d grows forward along -Z; l grows to the right along +X.
    const dz=s.d-ORIGIN,dx=s.l
    s.z-=dz;s.x+=dx
    s.odometer+=Math.hypot(dx,dz)
    s.d=s.frame.d;s.l=0
    solids(s)
    if(s.city.repairs?.cones)stepCones(s,s.city.repairs.cones,setup[s.carId],h)
    if(!s.drift)pavement(s,h)
    s.lat=0
    suspension(s,h)
  }
  s.peak=max(s.peak,s.kmh)
  if(s.city.exit?.(s.x,s.z))leaveZone(s)
}
export function cityRecover(s){
  const yaw=s.yaw,x=s.x,z=s.z
  resetChassis(s)
  Object.assign(s,{x,z,y:0,yaw})
  s.gear=1;s.rpm=clamp(s.setRatio(true),955,s.maxRPM)
  let probe=0
  while(s.city.collide(s.x,s.z,2.2,contact)&&probe++<40){s.x+=contact.nx*1.5;s.z+=contact.nz*1.5}
  s.event('recover',{penalty:0})
}
// Two circles cover the body from bumper to bumper. A contact removes
// the closing velocity, keeps a little restitution and turns the car.
function solids(s){
  if(s.time-s.parkedAt>.5){s.city.near?.(s.x,s.z);s.parkedAt=s.time}
  const [fx,fz,rx,rz]=basis(s)
  const reach=1.32,radius=1.02
  for(const o of [reach,-reach]){
    const px=s.x+fx*o,pz=s.z+fz*o
    const hit=s.city.collide(px,pz,radius,contact)
    if(!hit)continue
    s.x+=hit.nx*hit.depth;s.z+=hit.nz*hit.depth
    let wx=fx*s.vel+rx*s.sideVel,wz=fz*s.vel+rz*s.sideVel
    // The contact point also moves with yaw (positive rot turns right).
    const vn=(wx+rx*o*s.rot)*hit.nx+(wz+rz*o*s.rot)*hit.nz
    if(vn>=0)continue
    const e=.18,closing=-vn
    wx-=(1+e)*vn*hit.nx;wz-=(1+e)*vn*hit.nz
    const tx=-hit.nz,tz=hit.nx,vt=wx*tx+wz*tz
    wx-=tx*vt*.22;wz-=tz*vt*.22
    s.vel=wx*fx+wz*fz
    s.sideVel=wx*rx+wz*rz
    const side=hit.nx*rx+hit.nz*rz
    s.rot=clamp(s.rot+side*sign(o)*closing*.13,-3,3)
    s.scrape=max(s.scrape,clamp(abs(vt)/14,0,1)*.6)
    // A struck traffic car stops and waits before driving on.
    const traffic=!!hit.ref?.vmax
    if(traffic){hit.ref.speed=min(hit.ref.speed,1);hit.ref.hold=3+closing*.2}
    if(closing>1.2&&s.hitCool<=0)impact(s,closing,hit,traffic?hit.ref:null,abs(vt))
  }
}
// Contact in the car's own frame (+X right, +Y up, +Z rear), normal
// from body to contact, as the mountain road's hull solver reports it.
function impact(s,deltaV,hit,other,slide){
  const traffic=!!other
  s.hitCool=.35
  s.hitTimer=.36
  const critical=deltaV>=WRECK&&!s.wrecked
  const force=clamp(.065+deltaV/12.3,.065,1)
  const [fx,fz,rx,rz]=basis(s)
  const dx=hit.x-s.x,dz=hit.z-s.z
  const point=[clamp(dx*rx+dz*rz,-s.car.edge,s.car.edge),.549,clamp(-(dx*fx+dz*fz),-2.2,2.2)]
  const normal=[-(hit.nx*rx+hit.nz*rz),0,hit.nx*fx+hit.nz*fz]
  s.damage=max(s.damage,force)
  s.bodyWear+=(1-s.bodyWear)*clamp((deltaV-1.65)/17.8,0,.65)
  mechanicalDamage(s,s.carId,point,deltaV)
  if(critical){s.wrecked=true;s.wreckTime=0;s.throttle=0}
  const data={force,side:normal[0]<0?-1:1,traffic,point,normal,
    energyJ:.5*s.car.weight*deltaV**2,normalImpulse:s.car.weight*deltaV,tangentImpulse:s.car.weight*slide*.2,slipSpeed:slide,
    speed:s.vel,deltaV,other:null,otherPoint:null,otherNormal:null,otherDeltaV:0,scrape:slide>deltaV*1.5,closing:deltaV,critical,penalty:0}
  if(other){
    // The same contact seen from the traffic car, which dents its panels.
    const a=sin(other.yaw),b=cos(other.yaw),ox=hit.x-other.x,oz=hit.z-other.z
    Object.assign(data,{other,otherDeltaV:deltaV*s.car.weight/1350,
      otherPoint:[clamp(ox*b+oz*a,-1,1),.55,clamp(-(ox*a-oz*b),-2.3,2.3)],
      otherNormal:[hit.nx*b+hit.nz*a,0,-(hit.nx*a-hit.nz*b)]})
  }
  s.contact=data
  s.event('impact',data)
}
