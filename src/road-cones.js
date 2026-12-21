// Local +Z is the direction of the fall. The foot rotates onto a 224 mm
// edge, then the lip of the hollow grip meets the road at the resting angle.
const {abs,atan,atan2,cos,exp,hypot,max,min,sin}=Math
const foot=.224,lip=.045,height=.75
export const restingAngle=Math.PI/2+atan((foot-lip)/height)

function strike(p,s,cfg,fx,fz,rx,rz){
  const dx=p.x-s.x,dz=p.z-s.z
  const side=dx*rx+dz*rz,along=dx*fx+dz*fz
  const width=s.car.edge
  const u=side-max(-width,min(width,side)),v=along-max(-cfg.tail,min(cfg.nose,along))
  // Use the rounded corner of the bumper. One strike per contact, even
  // when the driver continues straight over the fallen base.
  const gap=hypot(u,v)
  if(gap>.29)p.touching=false
  if(gap>.16||p.touching)return
  const lateral=s.sideVel+along*s.rot,forward=s.vel-side*s.rot
  const speed=hypot(lateral,forward)
  if(speed<.12)return
  const nx=gap>1e-6?u/gap:lateral/speed,nz=gap>1e-6?v/gap:forward/speed
  const closing=lateral*nx+forward*nz
  if(closing<.08)return
  // A bumper corner deflects the cone away from the centre of the car.
  const glance=min(1,abs(nz))*side/width
  const across=nx*.72+.28*lateral/speed+.52*glance,down=nz*.72+.28*forward/speed
  const x=rx*across+fx*down,z=rz*across+fz*down
  const impulse=min(9,.8+.64*closing),scale=impulse/hypot(x,z)
  p.touching=true
  // A second hit can kick a fallen cone along the road without righting it.
  if(!p.tilt)p.yaw=atan2(x,z)
  p.motion={vx:x*scale,vz:z*scale,spin:min(6,impulse)*Math.sign(side||1)*.47,
    omega:p.tilt>Math.PI/2?-min(3,impulse*.53):min(16,3.4+closing*.92),
    hop:0,vy:min(2.1,closing*.145)}
}

function tumble(p,city,dt){
  const m=p.motion
  // Stop the rubber base at the kerb. Keep the tangential velocity so
  // a glancing impact can slide a cone along the gutter.
  const dx=m.vx*dt,dz=m.vz*dt
  if(city.onWalk(p.x+dx+Math.sign(dx)*foot,p.z))m.vx*=-.25
  else p.x+=dx
  if(city.onWalk(p.x,p.z+dz+Math.sign(dz)*foot))m.vz*=-.25
  else p.z+=dz
  m.vy-=9.81*dt
  m.hop+=m.vy*dt
  if(m.hop<=0){
    m.hop=0
    m.vy=m.vy<-.65?-m.vy*.22:0
    const scale=max(0,1-6.1*dt/max(.001,hypot(m.vx,m.vz)))
    m.vx*=scale;m.vz*=scale
    m.spin*=exp(-5*dt)
  }
  p.yaw+=m.spin*dt
  if(p.tilt!==restingAngle||m.omega){
    m.omega+=dt*25*sin(p.tilt||0)
    p.tilt=(p.tilt||0)+m.omega*dt
    if(p.tilt>=restingAngle){
      p.tilt=restingAngle
      m.omega=m.omega>1.6?-m.omega*.19:0
    }
  }
  const bed=city.repairs.height(p.x,p.z)
  p.ground=bed
  p.y=bed+foot*sin(p.tilt)+m.hop
  p.version=(p.version||0)+1
  if(!m.hop&&!m.vy&&!m.omega&&!m.vx&&!m.vz&&abs(m.spin)<.03)p.motion=null
}

export function stepCones(s,cones,cfg,dt){
  const fx=sin(s.yaw),fz=-cos(s.yaw)
  for(const p of cones){
    if(p.touching||(abs(p.x-s.x)<4&&abs(p.z-s.z)<4))strike(p,s,cfg,fx,fz,-fz,fx)
    if(p.motion)tumble(p,s.city,dt)
  }
}
