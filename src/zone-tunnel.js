import * as T from 'three'

// The expressway tunnel between Porto Sera and Kabukichō-9. Each city has
// one portal at the end of an avenue; driving in carries the car, at the
// same speed, out of the other city's portal.
//
// wall: z of the face the portal is set into; f: +1 if the city lies at
// larger z than the wall, -1 otherwise. Boxes are in the zone's local frame.
export function portal({x,wall,f,half=8.5,height=6.6}){
  const z=(a,b)=>[Math.min(wall+f*a,wall+f*b),Math.max(wall+f*a,wall+f*b)]
  const box=(x0,x1,y0,y1,[z0,z1],role)=>({x0,x1,y0,y1,z0,z1,role})
  const depth=1.8,pier=1.3,list=[]
  // Concrete head beam and piers standing proud of the wall.
  list.push(box(x-half-pier,x+half+pier,height,height+1.7,z(0,depth),'concrete'))
  for(const s of [-1,1])list.push(box(s<0?x-half-pier:x+half,s<0?x-half:x+half+pier,0,height,z(0,depth),'concrete'))
  // The bore: dark lining, a black back face, lamp rows down both sides.
  for(const s of [-1,1])list.push(box(s<0?x-half:x+half-.12,s<0?x-half+.12:x+half,0,height,z(.06,depth),'lining'))
  list.push(box(x-half,x+half,height-.12,height,z(.06,depth),'lining'))
  list.push(box(x-half,x+half,0,height,z(0,.06),'bore'))
  for(const s of [-1,1])for(let d=.25;d<depth-.2;d+=.5)
    list.push(box(x+s*(half-.4)-.18,x+s*(half-.4)+.18,height-.5,height-.3,z(d,d+.3),'lamp'))
  return list
}
// Arrival pose just inside the portal, heading into the city on the
// right-hand lane (laneOffset 1.75 m right of the centre line).
export function arrival({x,wall,f}){
  return {x:x-f*1.75,z:wall+f*7,yaw:f>0?Math.PI:0}
}
// True once the car is about to meet the portal (before the edge wall stops it).
export function entering({x,wall,f,half=8.5},px,pz){
  return Math.abs(px-x)<half+1.3&&(pz-wall)*f<4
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
  mesh.rotation.y=f>0?0:Math.PI
  mesh.name='Expressway sign'
  return mesh
}
