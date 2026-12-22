// One reversible 2.65 s shot. Local x points to the passenger side,
// z to the rear. Open the door before stepping into its swept sector.
const {cos,sin,min,max}=Math
const ease=(a,b,t)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export const boardingTime=2.65
export function entryPose(p,mount){
  const open=ease(.115,.36,p),close=ease(.785,.965,p)
  const swing=1.19*(open-close)
  const sit=ease(.425,.73,p),tuck=ease(.60,.815,p)
  const back=ease(.10,.305,p),step=ease(.29,.53,p)
  const turn=ease(0,.12,p),pivot=ease(.295,.495,p)
  const reach=ease(.015,.115,p)*(1-ease(.25,.345,p))
  const lean=ease(.33,.575,p)*(1-ease(.61,.79,p))
  const x=mount.x-.51-.20*back+.42*step+(-.345-mount.x+.29)*sit
  const z=mount.handle+.21+.18*back+(.10-mount.handle-.39)*step+.10*sit
  const yaw=1.54*turn-1.63*ease(.125,.315,p)-1.36*pivot+1.45*tuck
  const radius=mount.handle-mount.z
  const dx=mount.x-.04*cos(swing)-radius*sin(swing)-x
  const dz=mount.z-.04*sin(swing)+radius*cos(swing)-z
  return {
    p,mount,x,z,yaw,grip:[-dx*cos(yaw)-dz*sin(yaw),mount.seat+.35,dx*sin(yaw)-dz*cos(yaw)],
    swing,reach,lean,sit,tuck,seat:mount.seat,
    foot:ease(.246,.35,p)*(1-ease(.36,.49,p)),
    pull:ease(.665,.785,p)*(1-ease(.84,.97,p)),
    seated:p>=.972
  }
}
export function localPoint(s,x,z){
  const a=sin(s.yaw),b=cos(s.yaw)
  return {x:s.x+b*x-a*z,z:s.z+a*x+b*z}
}
// Sweep both the latch and centre of the door, plus the rearward step.
// Collision queries operate on the city map, which excludes the player car.
export function roomToOpen(s,m){
  const probe={}
  for(let i=0;i<=8;i++){
    const angle=1.19*i/8
    for(const r of [.28,.54,.80,1,1.18]){
      const q=localPoint(s,m.x-sin(angle)*r,m.z+cos(angle)*r)
      if(s.city.collide(q.x,q.z,.145,probe))return false
    }
    const q=entryPose(.1+i*.041,m),v=localPoint(s,q.x,q.z)
    if(s.city.collide(v.x,v.z,.32,probe))return false
  }
  return true
}
