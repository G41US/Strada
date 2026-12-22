import {height} from './san-lupo.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Shared city lighting, one rigid shell and one wheel batch per vehicle.
export function transport(kind,material,loan=false){
  const bus=kind==='Shuttle',bike=kind==='Courier',tow=kind==='Recovery'
  const root=new T.Group(),pieces=[],wheels=[]
  const charcoal=0x19232c,steel=0xb3bac0,glass=0x23455a,ivory=0xe1ddcc,amber=0xf9a22a
  const paint=bus?0x218885:tow?amber:bike?0xcd4032:0x3b6296
  function add(geo,x,y,z,tint,roll=0){
    const g=geo.toNonIndexed().rotateX(roll).translate(x,y,z)
    geo.dispose()
    const c=new T.Color(tint),tone=[]
    for(let i=0;i<g.attributes.position.count;i++)tone.push(c.r,c.g,c.b,tint===0xffeeaf||tint===0xff3720?1:0)
    g.setAttribute('tone',new T.Float32BufferAttribute(tone,4))
    pieces.push(g)
  }
  const box=(x,y,z,w,h,d,c,r)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,r)
  const tube=(x,y,z,r,w,c)=>add(new T.CylinderGeometry(r,r,w,16).rotateZ(Math.PI/2),x,y,z,c)
  const flush=()=>{
    const m=new T.Mesh(mergeGeometries(pieces),material)
    for(const g of pieces)g.dispose()
    pieces.length=0;root.add(m);return m
  }
  if(bike){
    box(0,.57,0,.38,.42,1.03,paint)
    box(0,.85,.22,.4,.14,.71,charcoal)
    box(0,.49,.67,.15,.13,.74,steel,.41)
    box(0,.73,-.68,.14,1.02,.15,steel,.31)
    box(0,loan?1.21:1.14,loan?-.405:-.48,.84,.09,.13,charcoal)
    if(loan)box(0,1.16,-.51,.075,.085,.32,steel,-.42)
    box(0,.97,-.79,.33,.23,.2,0xffeeaf)
    box(0,1.1,.61,.66,.5,.55,amber)
    if(!loan){
      box(0,1.21,-.04,.47,.69,.35,charcoal,-.25)
      add(new T.SphereGeometry(.224,12,9),0,1.71,-.17,ivory)
      box(0,1.7,-.35,.33,.14,.1,glass)
      for(const s of [-1,1]){
        box(s*.245,1.28,-.34,.13,.15,.65,charcoal,-.48)
        box(s*.216,.81,-.055,.15,.18,.64,0x344559)
        box(s*.216,.58,-.23,.15,.51,.14,0x344559,-.37)
        box(s*.216,.34,-.22,.16,.13,.31,charcoal)
      }
    }
  }else{
    const len=bus?8.2:6.1,f=-len/2
    box(0,.68,0,2.15,.48,len,charcoal)
    box(0,1.21,bus?0:f+1.07,2.32,.95,bus?len:2.14,paint)
    box(0,2.15,bus?0:f+1.07,2.25,1.14,bus?len-.04:2.06,glass)
    box(0,2.8,bus?0:f+1.07,2.34,.24,bus?len:2.14,ivory)
    box(0,1.1,f-.025,1.04,.36,.07,charcoal)
    box(0,.68,f-.04,2.31,.19,.12,steel)
    if(bus){
      box(0,3.03,.65,1.52,.25,2.74,steel)
      box(0,2.53,f-.025,1.61,.28,.05,charcoal)
      for(let i=0;i<9;i++)box(-.6+i*.15,2.53,f-.06,.085,.098,.035,0xffeeaf)
    }else if(tow){
      box(0,1.01,1,2.4,.21,4.17,steel)
      box(0,3,f+1,1.36,.16,.24,amber)
      box(0,1.7,-.48,.45,1.49,.49,paint)
      box(0,2.61,.75,.32,.33,3.34,paint,-.32)
      box(0,2.49,2.23,.05,1,.05,charcoal)
    }else{
      box(0,2.09,1.13,2.37,2.38,3.88,ivory)
      for(let i=0;i<4;i++)box(-.88+i*.58,2,3.1,.06,2.1,.09,steel)
    }
    for(const s of [-1,1]){
      for(let j=0;j<=(bus?6:1);j++)box(1.13*s,2.15,f+.09+j*(bus?1.335:1.96),.1,1.15,.105,charcoal)
      box(1.31*s,2.1,f+.18,.18,.42,.25,charcoal)
      box(.87*s,1.09,f-.04,.41,.21,.12,0xffeeaf)
      box(.88*s,1,-f+.05,.3,.18,.12,0xff3720)
      if(bus)box(1.168*s,1.42,0,.032,.16,len,ivory)
    }
  }
  flush()
  for(const z of bike?[-.8,.8]:bus?[-2.63,2.44]:[-1.93,1.85]){
    for(const x of bike?[0]:[-1,1]){
      const r=bike?.32:.46
      tube(x,0,0,r,bike?.155:.39,0x171719)
      tube(x,0,0,r*.59,bike?.17:.4,steel)
      tube(x,0,0,r*.24,bike?.18:.41,charcoal)
    }
    const w=flush();w.position.set(0,bike?.32:.46,z);wheels.push(w)
  }
  root.layers.set(5);root.traverse(o=>o.layers.set(5))
  return {root,wheels}
}
export function displayFleet(models,list,focus,s,car,nearCity=true){
  list.forEach((v,i)=>{
    const {root,wheels}=models[i]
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
    for(const w of wheels)w.rotation.set(-v.spin,w.position.z<0?-(v.steer||0):0,0,"YXZ")
  })
}
