import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {asset} from './asset.js'
import {venues} from './venues.js'

// Real interiors draw unlit like the shells: baked (emissive) maps as they are,
// the rest with soft face shading in the vertex colours.
// One load per model; buildings that share it (the two fuel stations) get clones.
const models={},stream=[]
function venueModel(name,u,lite){
  return models[name]??=new GLTFLoader().loadAsync(asset('./venues/'+name+'.glb')).then(async g=>{
    if(lite)await shrink(g.scene)
    g.scene.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material,blend=m.transparent&&(m.opacity<.99||/glass/i.test(m.name))
      if(!m.userData.lit&&o.geometry.attributes.normal){
        // Painted models keep their face colours; the shading multiplies in.
        const n=o.geometry.attributes.normal,base=o.geometry.attributes.color,c=new Float32Array(n.count*3)
        for(let i=0;i<n.count;i++){
          const k=.96+.16*n.getY(i)+.06*n.getZ(i)+.03*n.getX(i)
          c.set(base?[base.getX(i)*k,base.getY(i)*k,base.getZ(i)*k]:[k,k,k],i*3)
        }
        o.geometry.setAttribute('color',new T.BufferAttribute(c,3))
      }
      if(m.userData.gain)m.color.multiplyScalar(m.userData.gain)
      o.material=new T.MeshBasicMaterial({map:m.map,color:m.color,vertexColors:!m.userData.lit,transparent:blend,
        opacity:blend?Math.min(m.opacity,.45):1,alphaTest:m.alphaTest,depthWrite:!blend,side:T.DoubleSide})
      // Daylight is baked into the café's facade; dim it with the city's night.
      if(m.name==='Outside'&&u?.night)o.material.onBeforeCompile=sh=>{
        sh.uniforms.night=u.night
        sh.fragmentShader='uniform float night;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=1.-.62*night;\n#include <opaque_fragment>')
      }
      m.dispose()
    })
    return g.scene
  })
}
// Phones keep interior maps to 1024 px.
async function shrink(scene){
  const maps=new Set()
  scene.traverse(o=>{if(o.material?.map)maps.add(o.material.map)})
  for(const map of maps){
    const {width:w,height:h}=map.image,k=1024/Math.max(w,h)
    if(k>=1)continue
    try{
      const small=await createImageBitmap(map.image,{premultiplyAlpha:'none',colorSpaceConversion:'none',resizeWidth:Math.round(w*k),resizeHeight:Math.round(h*k),resizeQuality:'high'})
      map.image.close?.();map.image=small;map.needsUpdate=true
    }catch{}
  }
}
function release(scene){
  scene.traverse(o=>{
    if(!o.isMesh)return
    o.geometry.dispose();o.material.map?.dispose();o.material.map?.image?.close?.();o.material.dispose()
  })
}
// Whole furnished buildings are heavy, so only those within reach stay loaded.
export function streamVenues(area,p,load=venueModel){
  for(const e of stream){
    if(e.v.area!==area)continue
    const d=p?Math.hypot(p.x-e.v.x,p.z-e.v.z):Infinity,name=e.v.model
    if(!e.on&&d<180){
      e.on=true
      load(name,e.u,e.lite).then(scene=>{
        if(!e.on||e.model)return
        e.group.add(e.model=scene.parent?scene.clone():scene)
        // Nothing is redrawn while the car is parked.
        e.redraw?.()
      }).catch(error=>{e.on=false;delete models[name];console.warn('venue',name,error)})
    }else if(e.on&&d>260){
      e.on=false
      if(e.model){e.group.remove(e.model);e.model=null}
      if(!stream.some(o=>o.on&&o.v.model===name)){models[name]?.then(release).catch(()=>{});delete models[name]}
    }
  }
}

// One static draw per building, with face shading and warm pools of light
// baked into the vertices to avoid extra dynamic lights on phones.
export function venueShell(v){
  const cube=new T.BoxGeometry().toNonIndexed(),pos=[],colors=[]
  const {position:p,normal:n}=cube.attributes
  for(const b of v.parts){
    if(b.color===null)continue
    const tint=new T.Color(b.color)
    for(let i=0;i<p.count;i++){
      const x=b.x+p.getX(i)*b.w,y=b.y+p.getY(i)*b.h,z=b.z+p.getZ(i)*b.d
      const bright=b.color===v.accent||b.color===0xfff3c7||b.h<.06
      const k=bright?1:.52+.22*n.getY(i)+.1*n.getZ(i)+.07*n.getX(i)+.16*Math.min(1,y/3)
      pos.push(x,y,z)
      colors.push(tint.r*k,tint.g*k,tint.b*k)
    }
  }
  cube.dispose()
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}))
}
export function addVenues(root,area,displayCar,u,lite,redraw){
  for(const v of venues.filter(v=>v.area===area)){
    const group=new T.Group()
    group.name=v.name;group.position.set(v.x,v.y,v.z);group.rotation.y=v.yaw
    if(v.parts.length)group.add(venueShell(v))
    if(v.model)stream.push({v,group,u,lite,redraw})
    if(v.cars)v.cars.forEach(([x,z,a],i)=>{
      const car=displayCar(i)
      car.position.set(x,.19,z);car.rotation.y=a
      car.setParked(true);car.pose(0,0,0,0,0,0,0)
      // Painted cars sample the reflection probe, so they cannot be drawn into it.
      car.traverse(o=>o.layers.set(5))
      group.add(car)
    })
    if(v.glass){
      const geo=v.glass.map(g=>new T.BoxGeometry(g.w,g.h,g.d).translate(g.x,g.y,g.z))
      for(const g of geo)group.add(new T.Mesh(g,new T.MeshBasicMaterial({color:0xa9c9d8,transparent:true,opacity:.18,depthWrite:false})))
    }
    if(v.price){
      const door=new T.Mesh(new T.BoxGeometry(2.62,3,.14),new T.MeshBasicMaterial({color:0x664739}))
      door.position.set(0,1.5,-.1);door.visible=false
      group.add(door);root.userData.gates??=[];root.userData.gates.push({door,id:venues.indexOf(v)})
    }
    if(v.shell===false&&!v.sign){root.add(group);continue}
    const cv=document.createElement('canvas')
    cv.width=1024;cv.height=128
    const ctx=cv.getContext('2d')
    const clear=v.glass||v.sign
    if(!clear){ctx.fillStyle='#14212b';ctx.fillRect(0,0,1024,128)}
    ctx.fillStyle=v.signColor??(clear?'#20262c':'#'+v.accent.toString(16).padStart(6,'0'))
    ctx.textAlign='center';ctx.font='bold 84px sans-serif'
    ctx.fillText(v.name.toUpperCase(),512,96,955)
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
    const w=v.sign?.[3]??(v.glass?9.6:7.4)
    const sign=new T.Mesh(new T.PlaneGeometry(w,w/8),new T.MeshBasicMaterial({map,transparent:!!clear}))
    if(v.sign)sign.position.set(...v.sign.slice(0,3))
    else sign.position.set(0,(v.room?.[2]??4)-(v.glass?.6:.5),.17)
    group.add(sign)
    const inside=sign.clone()
    if(v.inSign){inside.position.set(...v.inSign.slice(0,3));inside.scale.setScalar(v.inSign[3]/w)}
    else inside.position.set(0,2.63,v.depth+.23)
    if(!v.sign||v.inSign)group.add(inside)
    root.add(group)
  }
}
