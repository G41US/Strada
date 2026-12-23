// Where Porto Sera joins the mountain road. Beyond the Punta Stella
// belvedere the coast road runs straight into the city's eastern avenue;
// at GATE the car leaves the road coordinates for the city plane.
import {roadPoint,heading,terrainHeight,smooth} from './route.js'
import {HALF,BLOCKS,line} from './city-map.js'

// A chunk boundary (80 m) so the road mesh can stop cleanly at the gate.
export const GATE=24080
// The grid follows the coast past the cape, clear of the hillside; the
// road meets the eastern avenue with a gentle 14 degree bend to the right.
export const HEADING=.03
const join=roadPoint(GATE)
export const BASE=join.y
// Road centre at GATE meets the eastern avenue just inside the city's
// south edge, clear of the harbour wall that closes the grid behind it.
const LINK_X=line(BLOCKS),LINK_Z=HALF-2.4
const c=Math.cos(-HEADING),s=Math.sin(-HEADING)
// three.js rotation about +Y by a: x' = x c + z s, z' = -x s + z c.
const ox=join.x-(LINK_X*c+LINK_Z*s),oz=join.z-(-LINK_X*s+LINK_Z*c)

// The hillside side gets a terraced strip this wide beyond the city edge.
export const TERRACE=24
// Shader clip for the original world: (origin x, z, cos, sin) and half size.
export const clipFrame=[ox,oz,c,s]
export function placeCity(root){
  root.position.set(ox,BASE,oz)
  root.rotation.set(0,-HEADING,0)
  root.updateMatrixWorld(true)
}
export function toWorld(x,z){return [ox+x*c+z*s,oz-x*s+z*c]}
export function toLocal(wx,wz){
  const dx=wx-ox,dz=wz-oz
  return [dx*c-dz*s,dx*s+dz*c]
}
// True inside the city's footprint (plus margin), in world coordinates.
export function inCity(wx,wz,margin=0){
  const [x,z]=toLocal(wx,wz),e=HALF+margin
  return x>-e&&x<e&&z>-e&&z<e
}
// Height of the original terrain above the streets at a city-local point.
export function terrainAbove(x,z){
  const [wx,wz]=toWorld(x,z)
  let d=GATE,l=0
  for(let i=0;i<5;i++){
    const p=roadPoint(d),a=heading(d),dx=wx-p.x,dz=wz-p.z
    l=Math.cos(a)*dx+Math.sin(a)*dz
    d+=Math.sin(a)*dx-Math.cos(a)*dz
  }
  return terrainHeight(d,l)-BASE
}
export function toRoad(x,z,yaw){
  const [wx,wz]=toWorld(x,z)
  let d=GATE,l=0
  for(let i=0;i<5;i++){
    const p=roadPoint(d),a=heading(d),dx=wx-p.x,dz=wz-p.z
    l=Math.cos(a)*dx+Math.sin(a)*dz
    d+=Math.sin(a)*dx-Math.cos(a)*dz
  }
  return {d,l,yaw:yaw+HEADING-heading(d)}
}
export function fromRoad(d,l,yaw){
  const p=roadPoint(d,l)
  const [x,z]=toLocal(p.x,p.z)
  return {x,z,yaw:yaw+heading(d)-HEADING}
}

// How much of the mountain road's height and camber a car takes on where a
// zone meets it. Far to the side the road projection is meaningless, and can
// land on the junction from anywhere, so only the carriageway itself counts.
export function roadBlend(f,x,z){
  const r=f.toRoad(x,z,0)
  return {l:r.l,w:f.edge==null||Math.abs(r.l)>20?0:(1-smooth(0,14,Math.abs(r.d-f.edge)))*(1-smooth(12,20,Math.abs(r.l)))}
}

// The city as a free-roam zone, in the shape drift-pad.js also follows.
export const cityFrame={name:'city',edge:GATE,heading:HEADING,base:BASE,d:GATE,toWorld,toLocal,fromRoad,toRoad,terrainAbove,
  clip:clipFrame,bounds:[-HALF-1.5,HALF+1.5+TERRACE,-HALF-1.5,HALF+1.5]}
