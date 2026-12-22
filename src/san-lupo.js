import {onRidge,ridgeY} from './ridge.js'
// City coordinates, metres. The second northbound avenue lines up with
// the harbour below the basilica in art/promontorio.py. u runs along the
// quay, v runs inland. North in the town is turned 16.26° west.
export const approach=-360.5,shore=-970,gate=-473,quay=-54
export const town=(u,v)=>({x:approach+.96*u-.28*v,z:shore-.28*u-.96*v})
export const local=(x,z)=>({u:.96*(x-approach)-.28*(z-shore),v:-.28*(x-approach)-.96*(z-shore)})
// East crossing joins the third city avenue to the ferry side of the quay.
export const eastGate=approach+103,eastLand=town(80,-12)
export const eastX=z=>eastGate+(eastLand.x-eastGate)*(z-gate)/(eastLand.z-gate)
export const eastPath=[{x:eastGate,z:gate},eastLand,town(80,0)]
export const avenues=[-143,-72,0,80,143]
export const streets=[0,75]
export const dock=[14,68,19,65]
export const stairBase=90,stairTop=222
export const terrace=15.16 // 76.87 m above lake level at Chiesa di San Lupo
const {abs,max,min,hypot}=Math
// A constant grade between two vertical curves. Both junctions are level.
export function deck(z){
  const s=gate-z,n=480,r=36
  if(s<=0)return 0
  if(s>=n)return quay
  const run=s<r?s*s/(2*r):s>n-r?n-r-(n-s)**2/(2*r):s-r/2
  return quay*run/(n-r)
}
export function steps(v){
  const d=min(132,max(0,v-stairBase))
  // Eleven flights separated by level landings.
  return quay+(terrace-quay)*(Math.floor(d/12)+min(1,(d%12)/10.5))/11
}
export function height(x,z){
  if(onRidge(x,z))return ridgeY(z)
  if(z>=gate||x>0)return 0
  if(z>eastLand.z-3&&abs(x-eastX(z))<9||z>shore&&abs(x-approach)<9)return deck(z)
  const {v}=local(x,z)
  return steps(v)
}
export function placeName(x,z){
  if(z>gate)return ''
  if(z>eastLand.z&&abs(x-eastX(z))<9)return 'Ponte Levante'
  if(z>shore+20&&abs(x-approach)<9)return 'Ponte San Lupo'
  const {u,v}=local(x,z)
  return v>=219?'Piazza San Lupo':v>89?'Scalinata dei Limoni':u>10&&u<75?'Imbarcadero':'San Lupo'
}
// Share the footprints with the kit, road sheet and compass. A basin
// between the second and third quays preserves the original ferry.
export const blocks=[[-135,-80,9,66],[-64,-9,9,66],[88,135,9,66]]
export const houses=[]
for(const [left,right] of blocks){
  const n=4,w=(right-left)/n
  for(let i=0;i<n;i++)for(const side of [1,-1]){
    const u=left+(i+.5)*w,v=side===1?14:61
    houses.push({u,v,side,width:w-.5,id:houses.length})
  }
}
const walls=[]
function wall(a,b,c,d,car=false){
  const p=town(a,b),q=town(c,d)
  walls.push([p.x,p.z,q.x,q.z,car])
}
function box([a,b,c,d]){
  wall(a,c,b,c);wall(b,c,b,d);wall(b,d,a,d);wall(a,d,a,c)
}
box(dock)
for(const [a,b] of blocks)box([a,b,13.7,61.3])
const throat=(x,v)=>(x+.28*v)/.96
for(const side of [-1,1]){
  const end=town(throat(side*6,-12),-12)
  walls.push([approach+6*side,gate+1,end.x,end.z])
  const landing=town(80+side*6/.96,-12)
  walls.push([eastGate+side*6,gate+1,landing.x,landing.z])
  if(side<0)wall(throat(-6,-12),-12,-155,-12)
  else{
    wall(throat(6,-12),-12,73.75,-12)
    wall(86.25,-12,155,-12)
  }
  wall(155*side,-12,155*side,89)
  wall(155*side,89,7*side,89)
  wall(7*side,89,7*side,221)
  wall(7*side,221,19*side,221)
  wall(19*side,221,19*side,229)
}
wall(-19,229,19,229)
wall(-7,89,7,89,true)
// Nearest point contacts include rounded corners at each bridge mouth.
// Cars use two 1.02 m circles. Pedestrians can pass the stair bollards.
export function harbourContacts(x,z,r,test){
  for(const [a,b,c,d,car] of walls){
    if(car&&r<.65)continue
    if(x<min(a,c)-r||x>max(a,c)+r||z<min(b,d)-r||z>max(b,d)+r)continue
    const t=max(0,min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)))
    const px=a+t*(c-a),pz=b+t*(d-b),dx=x-px,dz=z-pz
    const len=hypot(dx,dz)
    if(len<r){
      if(len>1e-8)test(px,pz,dx/len,dz/len,r-len)
      else test(px,pz,0,1,r)
    }
  }
}
export function drawHarbour(g){
  g.save()
  g.fillStyle='#d8b46a';g.fillRect(approach-7,shore,14,gate-shore+3)
  g.beginPath();g.moveTo(eastGate,gate)
  g.lineTo(eastLand.x,eastLand.z);g.lineWidth=13;g.strokeStyle='#d8b46a';g.stroke()
  g.translate(approach,shore);g.transform(.96,-.28,-.28,-.96,0,0)
  g.fillStyle='#777b7b';g.fillRect(-155,-12,310,101)
  g.fillStyle='#34393d'
  for(const [a,b] of blocks)g.fillRect(a,12,b-a,51)
  g.fillStyle='#23475a';g.fillRect(14,19,54,46)
  g.fillStyle='#d8b46a';g.fillRect(-7,89,14,132);g.fillRect(-19,221,38,8)
  g.restore()
}

export function roadGrade(x,z){
  return z<gate&&z>gate-480&&(abs(x-approach)<8||abs(x-eastX(z))<8)?(deck(z-1)-deck(z+1))*.5:0
}
export function roadHeading(x,z){
  if(z<gate&&z>eastLand.z&&abs(x-eastX(z))<9)return Math.atan2(eastLand.x-eastGate,gate-eastLand.z)
  if((z>shore&&abs(x-approach)<9)||z>shore+80)return 0
  return -Math.atan2(.28,.96)
}
