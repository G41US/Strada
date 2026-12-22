import * as T from 'three'
import {venues} from './venues.js'

// One static draw per building, with face shading and warm pools of light
// baked into the vertices to avoid extra dynamic lights on phones.
export function venueShell(v){
  const cube=new T.BoxGeometry().toNonIndexed(),pos=[],colors=[]
  const {position:p,normal:n}=cube.attributes
  for(const b of v.parts){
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
export function addVenues(root,area,displayCar){
  for(const v of venues.filter(v=>v.area===area)){
    const group=new T.Group()
    group.name=v.name;group.position.set(v.x,v.y,v.z);group.rotation.y=v.yaw
    group.add(venueShell(v))
    const cv=document.createElement('canvas')
    cv.width=1024;cv.height=128
    const ctx=cv.getContext('2d')
    ctx.fillStyle='#14212b';ctx.fillRect(0,0,1024,128)
    ctx.fillStyle='#'+v.accent.toString(16).padStart(6,'0')
    ctx.textAlign='center';ctx.font='bold 84px sans-serif'
    ctx.fillText(v.name.toUpperCase(),512,96,955)
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
    const sign=new T.Mesh(new T.PlaneGeometry(7.4,.925),new T.MeshBasicMaterial({map}))
    sign.position.set(0,3.5,.17);group.add(sign)
    const inside=sign.clone()
    inside.position.set(0,2.63,-7.77);group.add(inside)
    if(v.kind==='studio'){
      const car=displayCar()
      car.position.set(0,.17,-4.9);car.rotation.y=-1.42
      car.setParked(true);car.pose(0,0,0,0,0,0,0)
      group.add(car)
    }
    if(v.price){
      const door=new T.Mesh(new T.BoxGeometry(2.62,3,.14),new T.MeshBasicMaterial({color:0x664739}))
      door.position.set(0,1.5,-.1);door.visible=false
      group.add(door);root.userData.gates??=[];root.userData.gates.push({door,id:venues.indexOf(v)})
    }
    root.add(group)
  }
}
