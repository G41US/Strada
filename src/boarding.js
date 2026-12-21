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
    x,z,yaw,grip:[-dx*cos(yaw)-dz*sin(yaw),mount.seat+.35,dx*sin(yaw)-dz*cos(yaw)],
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

// Pose the actual jacket mesh. Rest-space weights keep the hands distinct
// from the trouser legs at the same height. The thigh and shin pivot in
// sequence so the knees clear the sill before the feet enter the footwell.
export function skinBoarding(rest,norm,pos,normal,pose){
  const {sit,tuck,reach,lean,seat,foot,pull}=pose
  const drop=(.94-seat)*sit,twist=.15*reach+.78*lean+.095*sit
  const ct=cos(twist),st=sin(twist)
  const soles=[Infinity,Infinity]
  const liftHand=-.49*reach-1.15*sit-1.20*lean
  const hy=1.355-.56*cos(liftHand)-.14*sin(liftHand)
  const hz=.025-.56*sin(liftHand)+.14*cos(liftHand)
  const delta=[pose.grip[0]-.286,pose.grip[1]-(.94-drop+ct*(hy-.94)-st*hz),
    pose.grip[2]-(st*(hy-.94)+ct*hz)]
  for(let i=0;i<rest.length;i+=3){
    const x=rest[i],y=rest[i+1],z=rest[i+2]
    const nx=norm[i],ny=norm[i+1],nz=norm[i+2]
    const side=x>0?1:-1
    const arm=ease(.174,.238,Math.abs(x-.017))*ease(.68,.755,y)*(1-ease(1.28,1.50,y))
    const upper=max(arm,ease(.835,1.028,y))
    const reachArm=side>0?reach:0
    const lift=arm*(-.49*reachArm-1.15*sit-1.20*lean)
    const ca=cos(lift),sa=sin(lift)
    const ay=1.355+ca*(y-1.355)-sa*(z-.025),az=.025+sa*(y-1.355)+ca*(z-.025)
    const ty=.94-drop+ct*(ay-.94)-st*az,tz=st*(ay-.94)+ct*az
    const ayN=ca*ny-sa*nz,azN=sa*ny+ca*nz
    const lead=side<0?1:0
    const knee=ease(.385,.555,y)
    const stride=foot*(lead?.51:-.36)
    const hip=-1.61*sit-.42*lean-stride
    const flex=(1-knee)*(.54*sit+.69*lean+.32*foot)
    const ch=cos(hip),sh=sin(hip),ck=cos(flex),sk=sin(flex)
    const ly=.49+ck*(y-.49)-sk*(z-.045),lz=.045+sk*(y-.49)+ck*(z-.045)
    const by=.94-drop+ch*(ly-.94)-sh*lz,bz=sh*(ly-.94)+ch*lz
    const fy=ck*ny-sk*nz,fz=sk*ny+ck*nz
    const legTurn=lead?.83*ease(.12,.93,sit)*(1-tuck):-.35*sit*(1-tuck)
    const co=cos(legTurn),si=sin(legTurn)
    const lateral=arm*(side>0?.33*pull+.035*reach:0)
    pos[i]=x+lateral+(1-upper)*si*bz
    pos[i+1]=upper*ty+(1-upper)*by
    pos[i+2]=upper*tz+(1-upper)*co*bz
    if(side>0&&reach>0){
      const hand=arm*reach*(1-ease(.86,1.39,y))
      for(let j=0;j<3;j++)pos[i+j]+=hand*delta[j]
    }
    if(y<.14){
      const leg=side>0?1:0
      soles[leg]=min(soles[leg],pos[i+1])
    }
    normal[i]=nx+(1-upper)*si*(sh*fy+ch*fz)
    normal[i+1]=upper*(ct*ayN-st*azN)+(1-upper)*(ch*fy-sh*fz)
    normal[i+2]=upper*(st*ayN+ct*azN)+(1-upper)*co*(sh*fy+ch*fz)
  }
  // Lift each shoe over the sill in turn and settle into the footwell.
  for(let i=0;i<rest.length;i+=3){
    const y=rest[i+1]
    if(y>.84)continue
    const leg=rest[i]>0?1:0
    const q=leg?ease(.36,.86,sit):ease(.06,.67,sit)
    const clearance=.205*q+.226*sin(Math.PI*q)+foot*(leg?.095:0)
    pos[i+1]+=(clearance-soles[leg])*(1-ease(.19,.84,y))
  }
}
