import {driveLoan} from './transit.js'
import {beach} from './ponente.js'
import {boardingTime,entryPose,localPoint,roomToOpen} from './boarding.js'
// City coordinates are +X right, -Z forward at yaw zero. The camera
// maintains its own heading, even as the character turns to walk sideways.
const {sin,cos,atan2,hypot,min,max,abs,exp,PI}=Math
const clamp=(x,lo,hi)=>max(lo,min(hi,x))
const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}
const turn=(from,to,t)=>from+atan2(sin(to-from),cos(to-from))*t
const probe={}
const duration=1.25

function door(s){
  if(s.doorMount)return localPoint(s,s.doorMount.x-.51,s.doorMount.handle+.21)
  const reach=(s.car?.edge??1)+.68
  return {x:s.x-cos(s.yaw)*reach,z:s.z-sin(s.yaw)*reach}
}
function clear(s,a,b){
  const count=Math.ceil(hypot(a.x-b.x,a.z-b.z)/.16)||1
  for(let i=1;i<=count;i++){
    if(s.city.collide(a.x+(b.x-a.x)*i/count,a.z+(b.z-a.z)*i/count,.32,probe))return false
  }
  return true
}
export function atDoor(s){
  const w=s.walker
  if(!w||w.transfer||w.ride)return false
  const d=door(s)
  if(hypot(w.x-d.x,w.z-d.z)>1.55)return false
  const left=(s.x-w.x)*cos(s.yaw)+(s.z-w.z)*sin(s.yaw)
  return left>=(s.car?.edge??1)+.23&&clear(s,w,d)
}
export function walkBlock(s){
  if(s.walker?.seat)return 'Stand up first'
  if(!s.city||s.walker?.transfer)return 'Busy'
  if(s.wrecked)return 'Repair the car first'
  if(s.walker&&!atDoor(s))return 'Move closer to the driver’s door'
  if(hypot(s.vel,s.sideVel??0)>.45||abs(s.rot??0)>.18)return 'Stop to get out'
  if(s.doorMount&&!roomToOpen(s,s.doorMount))return "Driver’s door blocked"
  const d=door(s)
  if(!clear(s,d,{x:d.x+.32*cos(s.yaw),z:d.z+.32*sin(s.yaw)})||
     s.city.collide(d.x,d.z,.32,probe))return 'Driver’s door blocked'
  return ''
}
export function toggleWalk(s){
  if(walkBlock(s))return false
  const entering=!!s.walker,d=door(s)
  s.vel=s.sideVel=s.rot=s.throttle=s.reverseHold=0
  s.autopilot=false
  if(s.walker)s.walker.phone=false
  const w=s.walker??={...d,y:s.y,yaw:s.yaw,view:s.yaw,pitch:.12,step:0,pace:0}
  const dist=hypot(w.x-d.x,w.z-d.z)
  w.transfer={entering,mount:s.doorMount,time:0,approach:dist>.06?dist/1.8:0,
    x:w.x,z:w.z,yaw:w.yaw,view:w.view,pitch:w.pitch}
  transferTick(s,w,0)
  return true
}
// Fitted cars follow the hinge and seat. Other cars keep the short fade.
// Exit plays the same motion in reverse.
function transferTick(s,w,dt){
  const t=w.transfer,d=door(s)
  t.time+=dt
  const a=t.approach?min(1,t.time/t.approach):1
  const u=clamp((t.time-t.approach)/(t.mount?boardingTime:duration),0,1)
  const p=t.entering?u:1-u
  const bend=ease(.28,.79,p),pivot=ease(0,.44,p)
  const x=d.x-t.x,z=d.z-t.z
  const facing=t.approach?turn(t.yaw,atan2(x,-z),ease(0,.17,t.time)):t.yaw
  w.x=t.x+x*a+cos(s.yaw)*.31*bend
  w.z=t.z+z*a+sin(s.yaw)*.31*bend
  w.yaw=turn(facing,s.yaw+PI*.5,pivot)
  w.view=turn(t.view,s.yaw+.86,ease(0,.65,p))
  w.pitch=t.pitch+(.21-t.pitch)*pivot
  w.pace=a<1?1.8:0
  w.bend=bend
  w.reach=ease(.13,.42,p)*(1-ease(.53,.78,p))
  w.fade=ease(.62,.79,p)*(1-ease(.82,1,p))
  w.seated=p>=.8
  if(t.mount&&a===1){
    const pose=entryPose(p,t.mount)
    const q=localPoint(s,pose.x,pose.z)
    w.x=q.x;w.z=q.z
    w.yaw=turn(facing,s.yaw,ease(0,.13,p))+pose.yaw
    w.view=turn(t.view,s.yaw+1.04,ease(0,.3,p))
    w.pitch=t.pitch+(.19-t.pitch)*ease(0,.3,p)
    w.swing=pose.swing;w.pose=pose;w.seated=pose.seated
    w.bend=pose.sit
    w.fade=0
  }
  if(u<1)return
  w.pose=null;w.swing=0
  w.transfer=null
  if(t.entering)s.walker=null
  s.event('walk',!t.entering)
}
export function moveWalker(s,control,dt,curb){
  const w=s.walker
  if(w.seat)return
  if(w.gesture>0){
    w.gesture=Math.max(0,w.gesture-dt)
    w.reach=.74*Math.sin(w.gesture*Math.PI/1.45)
  }
  if(w.climb){
    const m=w.climb
    m.t+=dt
    const f=ease(.22,.83,m.t)
    w.yaw=atan2(m.toX-m.x,m.z-m.toZ)
    w.x=m.x+f*(m.toX-m.x);w.z=m.z+f*(m.toZ-m.z)
    w.bend=Math.sin(Math.PI*min(1,m.t/.93));w.reach=w.bend
    w.y=m.deck.h*ease(.05,.69,m.t)
    if(m.t>=.93){w.climb=null;w.deck=m.deck;w.bend=w.reach=0}
    return
  }
  if(w.ride){
    if(w.ride.loan)driveLoan(s,w.ride,control,dt)
    w.x=w.ride.x;w.z=w.ride.z;w.y=0;w.yaw=w.ride.yaw
    w.view=turn(w.view,w.yaw,1-exp(-8*dt))
    return
  }
  if(w.transfer)transferTick(s,w,dt)
  else{
    const beforeX=w.x,beforeZ=w.z
    w.view+=(control.pan||0)*2.55*dt
    w.pitch=clamp(w.pitch+(control.tilt||0)*1.45*dt,-.12,.87)
    const x=control.moveX||0,z=control.moveZ||0
    const size=hypot(x,z)
    w.swim=s.frame?.name==='city'&&beach(w.x,w.z)
    if(w.swim){w.crouch=false;w.dive=Math.max(0,(w.dive||0)-dt);w.vertical=w.lift=0}
    else{
      w.dive=0
      w.vertical=(w.vertical||0)-9.81*dt
      w.lift=Math.max(0,(w.lift||0)+w.vertical*dt)
      if(!w.lift)w.vertical=0
    }
    const speed=(w.swim?2.1:w.crouch?.92:control.run?4.4:1.7)*min(1,size)
    if(size>.01||w.lift||w.swim)w.phone=false
    if(size>.01)w.yaw=turn(w.yaw,w.view+atan2(x,z),1-exp(-18*dt))
    const d=speed*dt/(size||1)
    w.x+=(cos(w.view)*x+sin(w.view)*z)*d
    w.z+=(sin(w.view)*x-cos(w.view)*z)*d
    // A capsule prevents slipping through the gap between the axles.
    const fx=sin(s.yaw),fz=-cos(s.yaw)
    const reach=clamp((w.x-s.x)*fx+(w.z-s.z)*fz,-1.3,1.3)
    const dx=w.x-s.x-fx*reach,dz=w.z-s.z-fz*reach,len=hypot(dx,dz)
    const radius=(s.car?.edge??1)+.32
    if(len<radius&&len>0){w.x+=dx*(radius/len-1);w.z+=dz*(radius/len-1)}
    const hit=s.city.collide(w.x,w.z,.32,probe,!!w.deck)
    if(hit){w.x+=hit.nx*hit.depth;w.z+=hit.nz*hit.depth}
    const distance=hypot(w.x-beforeX,w.z-beforeZ)
    w.step+=distance
    w.pace=min(speed,distance/max(dt,1e-6))
  }
  if(w.deck){
    const d=w.deck
    if(abs(d.x-w.x)>d.w/2+.33||abs(d.z-w.z)>d.d/2+.33){
      w.lift=(w.lift||0)+w.y;w.y=0;w.deck=null
    }
  }
  w.y+=((w.deck?.h??(s.city.onWalk(w.x,w.z)?curb:0))-w.y)*min(1,dt*14)
}
