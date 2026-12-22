// The island shuttle stops outside Marina, Lido, the hangars and cargo.
const stops=[[-728,-253],[-1080,-253],[-1494,0],[-1080,253],[-731,253]]
const corners=[[-705,-253],[-1494,-253],[-1494,253],[-705,253]]
const points=[]
for(let i=0;i<4;i++){
  const [x,z]=corners[i],prev=corners[(i+3)%4],next=corners[(i+1)%4]
  for(let j=0;j<=8;j++){
    const t=j/8,u=1-t
    points.push([x+16*(Math.sign(prev[0]-x)*u*u+Math.sign(next[0]-x)*t*t),
      z+16*(Math.sign(prev[1]-z)*u*u+Math.sign(next[1]-z)*t*t),false])
  }
  for(const [a,b] of stops){
    if((z===b&&z===next[1])||(x===a&&x===next[0]))points.push([a,b,true])
  }
}
export function fleet(){
  return ['Shuttle','Freight','Courier','Recovery'].map((kind,i)=>{
    const index=[9,21,30,11][i],p=points[index]
    return {kind,x:p[0],z:p[1],index,yaw:0,hold:i===0?12:0,speed:0,spin:0,
      radius:[1.27,1.2,.42,1.14][i],probes:i===2?[-.52,0,.52]:i===0?[-3,-1,1,3]:[-2,0,2]}
  })
}
export function updateFleet(list,s,dt){
  for(const v of list){
    const next=(v.index+1)%points.length,[x,z,stop]=points[next]
    const d=Math.hypot(x-v.x,z-v.z),yaw=Math.atan2(x-v.x,v.z-z)
    const fx=Math.sin(yaw),fz=-Math.cos(yaw)
    const ahead=o=>{
      const dx=o.x-v.x,dz=o.z-v.z,forward=dx*fx+dz*fz
      return forward>0&&forward<10+v.speed*.8&&Math.abs(dx*fz-dz*fx)<2.45
    }
    v.hold=Math.max(0,v.hold-dt)
    const block=s.frame?.name==='city'&&(ahead(s)||s.walker&&!s.walker.ride&&ahead(s.walker))||list.some(o=>o!==v&&ahead(o))
    const waiting=v.kind==='Shuttle'&&stop
    const max=waiting?Math.min(13,Math.sqrt(7*d)):d<15&&!stop?8:14
    v.speed=block||v.hold?Math.max(0,v.speed-9*dt):Math.min(max,v.speed+2.7*dt)
    v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*Math.min(1,10*dt)
    const step=Math.min(d,v.speed*dt)
    v.x+=step*fx;v.z+=step*fz;v.spin+=step/.39
    if(d-step<.025){
      v.index=next;v.x=x;v.z=z
      if(waiting){v.hold=9;v.speed=0}
    }
  }
}
