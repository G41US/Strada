import * as T from 'three'
import {causeway} from "./places.js"
import {kit,batch,group,iron,white} from './kit.js'
import {furniture,lots,avenue} from './quarter.js'
import {place,real,realMaterial} from '../real.js'
import {common} from '../light.js'

const {PI}=Math
// The things people use, standing outside: furniture id -> model, turn.
const street={1:['ATM',0],4:['Charger',0],5:['Bench',0],6:['Vending',0],8:['Bin',0],10:['Shelter',0],12:['Bicycle',.9]}
const counter=['Laptop',1.5,1.08,-5.72,PI]
const pair=(x,z,turn=0)=>[['Table',x,.03,z],['Armchair',x-1.05,.03,z,PI/2+turn],['Armchair',x+1.05,.03,z,-PI/2+turn]]
const both=f=>[-1,1].flatMap(k=>f(k*5,k))
const cases=[['Bookcase',-9.1,.03,-6.45],['Bookcase',9.1,.03,-6.45]]
const lounge=[...cases,...both(x=>[['Armchair',x-1.7,.03,-1.6,.5],['Armchair',x+1.7,.03,-1.6,-.5],['Armchair',x-1.7,.03,1.7,PI-.5],['Armchair',x+1.7,.03,1.7,PI+.5],['Table',x,.03,0]]),
  ['TV',-7.6,1.02,-6.5,.0],['TV',7.6,1.02,-6.5,.0],['Table',-7.6,.03,-6.5,0,1.25],['Table',7.6,.03,-6.5,0,1.25]]
const aisles=both(x=>[-2.4,0,2.4].flatMap(z=>[['Shelf',x-1.5,.03,z],['Shelf',x-.2,.03,z],['Shelf',x+1.1,.03,z],['Rack',x+2.3,.03,z]]))
// Furniture of each room: model, x, y, z, turn, scale.
export const rooms=[
  [counter,['TV',-8.4,.03,-6.3,.5,1.5]],
  lounge,
  [counter,['Laptop',-1.5,1.08,-5.72,PI],...lounge],
  [counter,...aisles,['Vending',-9.1,.03,-4.6,PI/2],['Vending',-9.1,.03,-3.3,PI/2]],
  [counter,...both(x=>[...pair(x-1.3,-2.1),...pair(x+1.75,-2.1),...pair(x-1.3,1.9),...pair(x+1.75,1.9)])],
  [counter,['Laptop',-1.5,1.08,-5.72,PI],...both(x=>[-2.3,-.2,1.9].flatMap(z=>[['Bench',x-1.2,.03,z],['Bench',x+1.2,.03,z]])),['TV',-8.3,1.6,-6.62,.15,1.6],['TV',8.3,1.6,-6.62,-.15,1.6]],
  [counter,...both((x,k)=>[['Bench',x-1.2,.03,-2.2],['Bench',x+1.2,.03,-2.2],['Bench',x,.03,2.4,PI],['Table',x+k*2.2,.03,.1],['Armchair',x-k*2.1,.03,.1,k*PI/2]]),['TV',-8.3,1.6,-6.62,.15,1.4]],
  [counter,...cases,['Laptop',-2,1.08,-5.72,PI],...both(x=>[-1.9,1.5].flatMap(z=>[['Table',x-.35,.03,z,0,1],['Table',x+.4,.03,z,0,1],['Laptop',x,.84,z,PI],['Armchair',x,.03,z-1.05],['Armchair',x,.03,z+1.05,PI]]))],
  [counter,...both((x,k)=>[['Mannequin-1',x-1.7,.03,-2.2,.3],['Mannequin-2',x,.03,-2.6],['Mannequin-1',x+1.7,.03,-2.2,-.3],['Table',x-1,.03,-.2],['Table',x+1,.03,-.2],['Armchair',x-1,.03,2,PI],['Armchair',x+1,.03,2,PI]]),['Bookcase',-8.7,.03,-6.45],['Bookcase',8.7,.03,-6.45]],
  [counter,['Bookcase',-8.7,.03,-6.45],['Bookcase',-7.3,.03,-6.45],['Bookcase',7.3,.03,-6.45],['Bookcase',8.7,.03,-6.45],['Bin',-9.2,.03,-4.6]]
]
const furnish=(list,g=group(),room)=>{for(const [name,x,y,z,yaw=0,scale=1] of list)place(g,name,{x,y,z,yaw,scale,room});return g}

function shell(l){
  const g=group()
  place(g,'Venue-'+l.i)
  // Only the sun sees this copy.
  if(globalThis.document)real('Venue-'+l.i).then(({scene})=>scene.traverse(o=>{
    if(!o.isMesh||o.material.transparent)return
    const m=new T.Mesh(o.geometry,new T.MeshDepthMaterial({side:T.DoubleSide}));m.layers.set(20);g.add(m)
  })).catch(()=>{})
  const list=[]
  for(const f of furniture)if(Math.abs(f.x-l.x)<12&&f.dir===l.dir&&street[f.id]){
    const [name,yaw]=street[f.id];list.push([name,(f.x-l.x)*l.dir,.012,(f.z-l.z)*l.dir,yaw])
  }
  return furnish(list,g)
}
function interior(l,car){
  const g=furnish(rooms[l.i],group(),'ROOM')
  place(g,'Room-'+l.i,{room:'SHELL'})
  if(l.i===0||l.i===9)for(const k of [-1,1]){
    const c=car?.(l.i,k);if(!c)continue
    c.position.set(k*5,.05,0);c.rotation.y=PI-k*.5;g.add(c)
  }
  return g
}
function wings(){
 const k=kit(undefined,true)
 k.box(0,1.58,0,1.19,3.1,.046,0xa9bcc0,'window')
 k.box(-.56,1.58,0,.06,3.1,.075,iron)
 k.box(0,1.32,0,1.18,.05,.053,white)
 return k.root
}
// A sheet of falling water and the pool it breaks into.
const pour=/*glsl*/`
varying vec3 P;varying vec2 q;
uniform sampler2D botany;
void main(){
  float fall=q.y+clock*.62,x=q.x*3.2;
  float a=texture2D(fields,vec2(x*.31,fall*.23)).r,b=texture2D(fields,vec2(x*.83+.4,fall*.51)).g,c=texture2D(fields,vec2(x*1.9,fall*.97+a*.1)).b;
  float strand=smoothstep(.34,.72,a*.45+b*.35+c*.32),edge=smoothstep(0.,.2,q.x+.12*(a-.5))*smoothstep(0.,.2,1.-q.x+.12*(b-.5));
  float alpha=edge*(.34+.62*strand);
  vec3 water=mix(vec3(.3,.42,.45),vec3(.9,.95,.97),strand);
  vec3 l=ambientLight(vec3(0.,.4,.9),P)*1.05+keyLight*.45*surfaceLight(P+vec3(0.,0.,.4),vec3(0.,1.,0.));
  gl_FragColor=vec4(aerial(water*l,P),alpha);
}`
const spray=/*glsl*/`
varying vec3 P;varying vec2 q;
void main(){
  vec2 c=q*2.-1.;float r=length(c);
  float a=texture2D(fields,c*.6+vec2(clock*.07,-clock*.11)).r,b=texture2D(fields,c*1.7-vec2(clock*.13,clock*.05)).g;
  float alpha=smoothstep(1.,.15,r+.5*(a-.5))*smoothstep(.36,.68,a*.55+b*.5);
  vec3 l=ambientLight(vec3(0.,1.,0.),P)+keyLight*.5;
  gl_FragColor=vec4(aerial(vec3(.9,.95,.96)*l,P),alpha*.86);
}`
function water(u,fragment,w,h,flat){
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec3 P;varying vec2 q;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:common+fragment})
  const g=new T.PlaneGeometry(w,h,1,8)
  if(flat)g.rotateX(-PI/2)
  const mesh=new T.Mesh(g,m);mesh.layers.set(5);mesh.renderOrder=6
  return mesh
}
function falls(u){
  const g=group()
  place(g,'Falls',{y:-1.1,z:-9,scale:.62})
  for(let i=0;i<9;i++)place(g,'Rock',{x:[-9,-6.8,-5,5.2,7,9.4,-3.6,3.9,11][i],y:-.3,z:[0,2,-1.4,-2,.6,-3.5,-2.6,-4.4,-6][i],yaw:i*1.7,scale:[1.9,1.2,1.6,1.7,1.3,2.1,1,.9,1.6][i]})
  if(u){
    const sheet=water(u,pour,5,11);sheet.position.set(0,5.1,-4.9);sheet.rotation.x=-.1;g.add(sheet)
    const thin=water(u,pour,1.6,10.4);thin.position.set(4.2,4.8,-7.2);thin.rotation.x=-.08;g.add(thin)
    const foam=water(u,spray,10,8,true);foam.position.set(0,.1,-2.6);g.add(foam)
  }
  return g
}
// Build the nearest missing section first, with a fixed number of builds per frame.
export class District{
 constructor(parent,{car,u}={}){
  this.root=group(parent)
  this.parts=[]
  const part=(x,z,r,build,dir=1,tick)=>this.parts.push({x,z,r,build,dir,tick})
  for(const l of lots){
   part(l.x,l.z,420,()=>shell(l),l.dir)
   part(l.x,l.z,62,()=>interior(l,car),l.dir)
   for(const side of [-1,1])part(l.x,l.z+l.dir*7.1,70,()=>batch(wings()),side*l.dir,(o,p)=>{
    const distance=Math.hypot(p.x-l.x,p.z-l.z-l.dir*7.1)
    o.position.x=l.x+side*(.6+1.18*Math.min(1,Math.max(0,3.8-distance)))
   })
  }
  part(-1210,-394,380,()=>falls(u))
  for(const z of [-257.5,257.5])part(-541,z,630,()=>batch(causeway(),true))
  part(-1540,70,520,()=>furnish([['Plane',0,0,0,PI]]))
  for(let i=0;i<2;i++)part(-1090+13*i,-375-i*5,280,()=>furnish([[i?'Jet':'Boat',0,i?-.28:-.42,0]]),1,(o,p,t,rain)=>{
   o.position.y=(.045+.09*rain)*Math.sin(t*1.65+i)
   o.rotation.x=(.04+.06*rain)*Math.cos(t*1.65+i)
  })
  for(let i=0;i<6;i++){
   const x=-1005+3*i,z=avenue+7.5
   let since=-100,dx=0,dz=0
   part(x,z,130,()=>furnish([[i===5?'Post':'Cone',0,0,0,i*.4]]),1,(o,p,t)=>{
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
   for(const m of a.o.children)if(m.name==='solid'&&m.material.color)m.material.color.setScalar(1-.68*night-.13*rain)
  }
  if(next){
   const o=next.o=next.build()
   o.position.set(next.x,0,next.z)
   o.rotation.y=next.dir===1?0:PI
   next.tick?.(o,p,t,rain)
   this.root.add(o)
  }
 }
}
