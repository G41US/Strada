import {height} from './san-lupo.js'
import * as T from 'three'
import {fleet,tyre} from './transit.js'
import {real} from './real.js'

// Wheel positions [x, z]; the front axle is listed first and steers.
const axles={
  Courier:[[0,-.7],[0,.64]],
  Freight:[[-.95,-1.79],[.95,-1.79],[-.88,1.56],[.88,1.56]],
  Recovery:[[-.79,-1.93],[.79,-1.93],[-.77,1.23],[.77,1.23]],
  Shuttle:[[-1.12,-4.12],[1.12,-4.12],[-.95,2.51],[.95,2.51]]
}
const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
const under=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;void main(){vec2 a=1.-smoothstep(.45,1.,abs(q));gl_FragColor=vec4(0.,0.,0.,a.x*a.y*.72);}'})
export function transport(kind,loan=false){
  const root=new T.Group(),wheels=axles[kind].map(([x,z])=>{
    const w=new T.Group();w.position.set(x,tyre[kind],z);w.rotation.order='YXZ';root.add(w);return w
  })
  // Soft contact shadow under the floor pan.
  const {radius,probes}=fleet().find(v=>v.kind===kind)
  const patch=new T.Mesh(ground,under);patch.scale.set(radius*2.5,1,(probes.at(-1)+radius)*2.2);patch.position.y=.03;root.add(patch)
  root.traverse(o=>o.layers.set(5))
  const model={root,wheels,kind}
  if(globalThis.document)real(kind).then(({parts})=>{
    root.add(parts.body.clone())
    if(parts.fork){
      // Bars, fork and wheel swing together about the steering head.
      model.fork=new T.Group();model.fork.position.copy(parts.fork.position)
      const f=parts.fork.clone();f.position.set(0,0,0);model.fork.add(f);root.add(model.fork)
    }
    if(parts.rider&&!loan)root.add(parts.rider.clone())
    for(const part of Object.values(parts).filter(p=>p.name.startsWith('wheel'))){
      const near=wheels.reduce((a,b)=>part.position.distanceTo(a.position)<part.position.distanceTo(b.position)?a:b)
      near.position.copy(part.position)
      const w=part.clone();w.position.set(0,0,0);near.add(w)
    }
  }).catch(e=>console.warn('vehicle',kind,e))
  return model
}
export function turnWheels({wheels,fork},spin,steer=0){
  for(const w of wheels)w.rotation.set(-spin,w.position.z<0?-steer:0,0,'YXZ')
  if(fork)fork.rotation.y=-steer
}
export function displayFleet(models,list,focus,s,car,nearCity=true){
  list.forEach((v,i)=>{
    const {root}=models[i]
    if(v.loan&&s){
      const f=s.frame,p=s.walker??s
      root.visible=s.walker?.ride===v||!!f&&f.name===v.area&&Math.hypot(v.x-p.x,v.z-p.z)<470
      if(!root.visible)return
      v.rendered=root
      if(f){
        const [x,z]=f.toWorld(v.x,v.z),city=f.name==='city',dx=Math.sin(v.yaw),dz=-Math.cos(v.yaw)
        const slope=city?Math.atan((height(v.x+dx,v.z+dz)-height(v.x-dx,v.z-dz))*.5):0
        root.position.set(x,f.base+(city?height(v.x,v.z):0),z)
        root.rotation.set(slope,-f.heading-v.yaw,v.lean,'YXZ')
      }else{
        root.position.copy(car.position)
        root.rotation.set(car.rotation.x,-v.yaw,car.rotation.z+v.lean,'YXZ')
      }
    }else{
      root.visible=nearCity&&Math.hypot(focus.x-v.x,focus.z-v.z)<470
      if(!root.visible)return
      root.position.set(v.x,0,v.z);root.rotation.set(0,-v.yaw,v.lean||0,'YXZ')
    }
    turnWheels(models[i],v.spin,v.steer)
  })
}
