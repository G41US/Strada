import {cascade,causeway} from "./places.js"
import {kit,batch,group,glass,iron,white} from './kit.js'
import {furniture,lots,avenue} from './quarter.js'
import {venue} from './buildings.js'
import {prop} from './props.js'

function frontage(l){
 const k=kit(venue(l.i,true,'outside'),true)
 for(const f of furniture)if(Math.abs(f.x-l.x)<12&&f.dir===l.dir){
  prop(f.id,k.child((f.x-l.x)*l.dir,.015,(f.z-l.z)*l.dir))
 }
 prop(18,k.child(8,-.037,15))
 return k.root
}
function wings(){
 const k=kit(undefined,true)
 k.box(0,1.63,0,1.19,3.26,.046,glass,'window')
 k.box(-.56,1.63,0,.06,3.26,.075,iron)
 k.box(0,1.32,0,1.18,.093,.053,white)
 return k.root
}
const asset=id=>prop(id,kit(undefined,true))
function foam(){
 const k=kit(undefined,true)
 for(let i=-32;i<=32;i++){
  k.ball(i*5,0,Math.sin(i)*.86,3,.052,.43,0xb9e7e4)
 }
 return k.root
}
// Build the nearest missing section first, with a fixed number of builds per frame.
export class District{
 constructor(parent){
  this.root=group(parent)
  this.parts=[]
  const part=(x,z,r,build,dir=1,tick)=>this.parts.push({x,z,r,build,dir,tick})
  for(const l of lots){
   part(l.x,l.z,310,()=>frontage(l),l.dir)
   part(l.x,l.z,80,()=>venue(l.i,true,'inside'),l.dir)
   for(const side of [-1,1])part(l.x,l.z+l.dir*7.1,70,wings,side*l.dir,(o,p)=>{
    const distance=Math.hypot(p.x-l.x,p.z-l.z-l.dir*7.1)
    o.position.x=l.x+side*(.6+1.18*Math.min(1,Math.max(0,3.8-distance)))
   })
  }
  part(-1210,-394,305,()=>cascade(true))
  part(-1210,-394,115,()=>{
   const k=kit(undefined,true)
   for(let i=-5;i<=5;i++)k.ball(i*.257,0,.1,.26,.16,.5,white)
   return k.root
  },1,(o,p,t)=>{
   o.position.y=.32+.099*Math.cos(t*5)
   o.scale.z=1.32+.25*Math.sin(t*4)
  })
  for(const z of [-257.5,257.5])part(-541,z,630,causeway)
  part(-1540,70,370,()=>asset(21))
  for(let i=0;i<2;i++)part(-1090+13*i,-375-i*5,280,()=>asset(14+i),1,(o,p,t,rain)=>{
   o.position.y=(i?-.23:-.41)+(.045+.09*rain)*Math.sin(t*1.65+i)
   o.rotation.x=(.04+.06*rain)*Math.cos(t*1.65+i)
  })
  for(let i=0;i<3;i++)part(-1100,-366,330,foam,1,(o,p,t,rain)=>{
   const phase=t*(.72+rain*.28)+i*2.094
   o.position.z=-366-i*3+Math.cos(phase)*2
   o.scale.z=.57+.4*Math.sin(phase)
  })
  for(let i=0;i<6;i++){
   const x=-1005+3*i,z=avenue+7.5
   let since=-100,dx=0,dz=0
   part(x,z,130,()=>asset(i===5?19:7),1,(o,p,t)=>{
    const speed=Math.abs(p.ride?.speed??p.vel??0)
    if(t<since)since=-100
    if(t-since>10&&speed>1&&Math.hypot(p.x-x,p.z-z)<1.85){
     since=t;dx=Math.sin(p.ride?.yaw??p.yaw)*3;dz=-Math.cos(p.ride?.yaw??p.yaw)*3
    }
    const a=t-since
    const k=a>10?0:Math.min(1,a*2)
    o.position.set(x+dx*k,.13*k+2*k*(1-k),z+dz*k)
    o.rotation.x=k*1.48
   })
  }
 }
 update(p,t,night=0,rain=0){
  let next,best=Infinity
  for(const a of this.parts){
   const d=Math.hypot(p.x-a.x,p.z-a.z)
   if(!a.o){
    if(d<a.r&&d<best){next=a;best=d}
    continue
   }
   if(!(a.o.visible=d<a.r+7))continue
   a.tick?.(a.o,p,t,rain)
   for(const m of a.o.children)if(m.name==='solid')m.material.color.setScalar(1-.68*night-.13*rain)
  }
  if(next){
   const o=next.o=batch(next.build())
   o.position.set(next.x,0,next.z)
   o.rotation.y=next.dir===1?0:Math.PI
   next.tick?.(o,p,t,rain)
   this.root.add(o)
  }
 }
}
