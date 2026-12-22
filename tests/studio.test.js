import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {models} from '../src/studio/catalog.js'
import {District} from '../src/studio/district.js'
import {inside,lots,quarterHit,furniture,streetCamera} from '../src/studio/quarter.js'
import {streetAction,useStreet} from '../src/street-life.js'
import {Avatar} from '../src/lead.js'
import {moveWalker} from '../src/on-foot.js'

test('Each studio model has valid bounds and all controls resolve',async()=>{
 for(const m of models){
  if(m.file){
   const b=await readFile('public/people/'+m.file)
   assert.equal(b.readUInt32LE(8),b.length)
   continue
  }
  const o=m.make(),bounds=new T.Box3().setFromObject(o,true)
  assert.ok(!bounds.isEmpty()&&[...bounds.max,...bounds.min].every(Number.isFinite),m.name)
  for(const n of ({Doors:['Door1','Door-1'],Cutaway:['Roof'],Lid:['Lid'],Signal:['Lamp0','Lamp1','Lamp2']})[m.action]??[])assert.ok(o.getObjectByName(n))
 }
})
test('Street entrances clear on foot, reject vehicles and keep the camera inside',()=>{
 for(const l of lots){
  const hit=(x,z,r)=>{
   let h=false
   quarterHit(l.x+l.dir*x,l.z+l.dir*z,r,()=>h=true)
   return h
  }
  assert.equal(inside(l),l)
  for(let i=-4;i<17;i+=.1)assert.equal(hit(0,i,.32),false,l.name)
  assert.ok(hit(0,7,1)&&hit(3,7,.32)&&hit(5,0,.32)&&hit(0,-7,.32))
  assert.ok(streetCamera('city',{...l,z:l.z+6*l.dir,x:l.x+2.8,view:l.dir>0?0:Math.PI},3)<1)
 }
})
test('Seat interaction poses the rig and restores the pedestrian clear of the bench',async()=>{
 const bench=furniture[0],w={x:bench.x,z:bench.z+1,yaw:0,view:0},s={walker:w,frame:{name:'city'}}
 assert.equal(streetAction(s).name,'Sit')
 useStreet({state:s})
 moveWalker(s,{},.04,0)
 assert.equal(streetAction(s).name,'Stand up')
 const b=await readFile('public/people/lead.glb')
 const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
 const av=new Avatar({},{gltf,map:null},{})
 av.pose(new T.Vector3(),0,0,1,0,0,null,w)
 assert.ok(Math.abs(av.at('hips').y-.59)<.01)
 assert.ok(av.at('footL').y>0)
 useStreet({state:s})
 assert.equal(w.z,bench.z+1)
})
test('District loads in batches, opens doors, moves waves and culls distant models',()=>{
 const d=new District(new T.Group())
 for(const p of [...lots,{x:-1100,z:-370},{x:-1540,z:70},{x:-1005,z:-120.5,vel:8,yaw:1}]){
  for(let j=0;j<65;j++)d.update(p,1+j*.015,.6,.4)
 }
 for(const a of d.parts){
  assert.ok(a.o)
  assert.ok(a.o.children.length<=3)
  for(const c of a.o.children)assert.ok(c.layers.isEnabled(5)&&c.geometry.attributes.position.array.every(Number.isFinite))
 }
 d.update({x:lots[0].x,z:lots[0].z+7},3)
 assert.ok(d.parts[2].o.position.x<lots[0].x-1.5)
 d.update({x:400,z:0},4)
 assert.ok(d.parts.every(a=>!a.o.visible))
})

test('GPS ends inside each correct frontage, with a final walking segment',async()=>{
 const {routeTo}=await import('../src/gps.js')
 const {sitePin}=await import('../src/life.js')
 for(const l of lots){
  const pin=sitePin(12+l.i)
  const state={city:{},frame:{name:'city'},x:l.x,z:-128}
  const route=routeTo(state,pin)
  assert.equal(route.arrived,false)
  assert.equal(route.legs.at(-1).walk,true)
  assert.equal(inside(route.legs.at(-1).points.at(-1)),l)
  state.walker={x:l.x,z:l.z}
  assert.equal(routeTo(state,pin).arrived,true)
 }
})

test('Blu Service requires a nearby car and charges the career rate just once',()=>{
 const pump=furniture.find(o=>o.id===4),w={x:pump.x,z:pump.z+1}
 const s={x:pump.x+28,z:pump.z,frame:{name:'city'},walker:w,emptyTank:true}
 const data={fuel:0,cash:200}
 const app={state:s,career:{active:true,data,spend(n){data.cash-=n;return true},save(){}},hud:{toast(){}}}
 useStreet(app)
 assert.equal(data.cash,200)
 s.x=pump.x+5
 useStreet(app);useStreet(app)
 assert.equal(data.fuel,100)
 assert.equal(data.cash,20)
 assert.equal(s.emptyTank,false)
})
