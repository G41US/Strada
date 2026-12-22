// City-local survey. The final tangent matches the west entrance of the
// drift pad. The endpoint and height are regression-tested against both frames.
export const ridgeEnd={x:860.453271379,z:23413.440682497}
export const width=10
export const ridge=[{x:-1080,z:257.5},{x:-1080,z:420}]
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
for(let i=1;i<=220;i++){
  const z=420+100*i
  const k=ease(i/13)*ease((220-i)/17)
  const x=-1080+k*(165*Math.sin(i*.18)+53*Math.cos(i*.39))
  ridge.push({x,z})
}
const start=ridge.at(-1)
for(let i=1;i<=24;i++){
  const t=i/24,u=1-t
  const blend=(a,b,c,d)=>u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d
  ridge.push({x:blend(start.x,start.x,-780,ridgeEnd.x),z:blend(start.z,23210,23478.856,ridgeEnd.z)})
}
export function ridgeY(z){
  if(z<=420)return 0
  const t=(z-420)/22000
  return .88913*ease(t)+ease(t*8)*ease((1-t)*8)*(184-95*Math.cos(4*Math.PI*t)+24*Math.sin(t*9*Math.PI))
}
export function onRidge(x,z){return z>500||x< -610&&z>420}
const segments=ridge.slice(1).map((b,i)=>{
  const a=ridge[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
  return {a,dx:dx/len,dz:dz/len,len}
})
export function ridgeContact(x,z,r,test){
  const index=Math.floor((z-420)/100)+1
  const first=index>=219?217:Math.max(0,index-2),end=index>=219?segments.length:Math.min(segments.length,index+4)
  let best=Infinity,nx,nz
  for(let i=first;i<end;i++){
    const {a,dx,dz,len}=segments[i],u=x-a.x,v=z-a.z
    const t=Math.max(0,Math.min(len,u*dx+v*dz)),cx=u-t*dx,cz=v-t*dz
    const gap=cx*cx+cz*cz
    if(gap<best){best=gap;nx=cx;nz=cz}
  }
  const d=Math.sqrt(best)
  if(d>width-r)test(x-nx*(1-width/d),z-nz*(1-width/d),-nx/d,-nz/d,d-width+r)
}
export function ridgeTransfer(s){
  if(!s.padZone||!s.cityZone||s.walker)return
  const toPad=s.zone===s.cityZone&&s.z>23350&&s.x>ridgeEnd.x+.35
  if(!toPad&&!(s.zone===s.padZone&&s.x< -190.35&&Math.abs(s.z)<11))return
  const zone=toPad?s.padZone:s.cityZone
  const [x,z]=zone.frame.toLocal(...s.frame.toWorld(s.x,s.z))
  Object.assign(s,{x,z,yaw:s.yaw+s.frame.heading-zone.frame.heading,zone,city:zone.map,frame:zone.frame,
    drift:!!zone.drift,d:zone.frame.d,parkedAt:-9})
  s.event('city',s.frame.name)
}
