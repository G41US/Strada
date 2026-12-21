import * as T from 'three'

// Each end has a local road frame, with the same scale, elevation and
// heading. Positive station runs from Porto Sera north towards Neon.
export const boreLength=640,halfWidth=8.5
export const station=(gate,z)=>gate.f===1?gate.wall-z:boreLength+gate.wall-z
export const seam=gate=>gate.wall-gate.f*boreLength/2
export function inBore(gate,x,z,margin=0){
  const d=station(gate,z)
  return Math.abs(x-gate.x)<halfWidth+margin&&d>=-margin&&d<=boreLength+margin
}
// End caps extend to the city wall so a vehicle cannot slip around
// either jamb. Vehicles and the pedestrian capsule use the same faces.
export function boreContact(gate,x,z,r,test){
  const dx=x-gate.x,h=halfWidth-.15,side=dx<0?-1:1
  const inside=(z-gate.wall)*gate.f
  if(inside>1.8+r||Math.abs(dx)>halfWidth+2+r)return false
  const px=gate.x+side*h,pz=gate.wall+gate.f*1.8
  if(inside>1.8){
    const a=Math.min(0,Math.abs(dx)-h),b=inside-1.8,len=Math.hypot(a,b)
    if(len<r)test(x-side*a,pz,side*a/len,gate.f*b/len,r-len)
  }else if(Math.abs(dx)>h&&inside>-.2){
    test(x,pz,0,gate.f,1.8+r-inside)
  }else if(Math.abs(dx)+r>h)test(px,z,-side,0,Math.abs(dx)+r-h)
  return Math.abs(dx)<=halfWidth
}
// Only the local coordinates change at the centre. Leave velocity,
// steering, wheel animation, damage and the parked car in world space.
export function followBore(s){
  const gate=s.city.tunnel,focus=s.walker??s
  if(!gate||!inBore(gate,focus.x,focus.z))return
  if((seam(gate)-focus.z)*gate.f<=1)return
  const zone=gate.f===1?s.neonZone:s.cityZone
  if(!zone)return
  const other=zone.map.tunnel
  function rebase(p){
    p.x+=other.x-gate.x
    p.z+=seam(other)-seam(gate)
  }
  rebase(s)
  if(s.walker)rebase(s.walker)
  Object.assign(s,{city:zone.map,frame:zone.frame,zone,d:zone.frame.d,parkedAt:-9})
}

// wall: z of the face the portal is set into; f: +1 if the city lies at
// larger z than the wall, -1 otherwise. Boxes are in the zone's local frame.
export function portal({x,wall,f,half=8.5,height=6.6}){
  const z=(a,b)=>[Math.min(wall+f*a,wall+f*b),Math.max(wall+f*a,wall+f*b)]
  const box=(x0,x1,y0,y1,[z0,z1],role)=>({x0,x1,y0,y1,z0,z1,role})
  const depth=1.8,pier=1.3,list=[]
  // Concrete head beam and piers standing proud of the wall.
  list.push(box(x-half-pier,x+half+pier,height,height+1.7,z(0,depth),'concrete'))
  for(const s of [-1,1])list.push(box(s<0?x-half-pier:x+half,s<0?x-half:x+half+pier,0,height,z(0,depth),'concrete'))
  // The bore: open lining, lamp rows down both sides.
  for(const s of [-1,1])list.push(box(s<0?x-half:x+half-.12,s<0?x-half+.12:x+half,0,height,z(.06,depth),'lining'))
  list.push(box(x-half,x+half,height-.12,height,z(.06,depth),'lining'))
  for(const s of [-1,1])for(let d=.25;d<depth-.2;d+=.5)
    list.push(box(x+s*(half-.4)-.18,x+s*(half-.4)+.18,height-.5,height-.3,z(d,d+.3),'lamp'))
  return list
}
// A green expressway sign above the portal, facing the city.
export function portalSign({x,wall,f,height=6.6},title,sub){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=256
  const g=cv.getContext('2d')
  g.fillStyle='#0b5a33';g.fillRect(0,0,1024,256)
  g.strokeStyle='#f2f2ea';g.lineWidth=10;g.strokeRect(14,14,996,228)
  g.fillStyle='#f2f2ea';g.textAlign='center';g.textBaseline='middle'
  g.font='600 92px system-ui,sans-serif';g.fillText(title,512,108)
  g.font='500 46px system-ui,sans-serif';g.fillText(sub,512,190)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const mesh=new T.Mesh(new T.PlaneGeometry(9,2.25),new T.MeshBasicMaterial({map:tex,color:new T.Color(.62,.62,.62)}))
  mesh.position.set(x,height+2.9,wall+f*1.83)
  if(height===6.6)for(const side of [-1,1]){
    const post=new T.Mesh(new T.BoxGeometry(.14,1.6,.14),new T.MeshBasicMaterial({color:0x596269}))
    post.position.set(side*3.4,-.9,-.15)
    mesh.add(post)
  }
  mesh.rotation.y=f>0?0:Math.PI
  mesh.name='Expressway sign'
  return mesh
}
