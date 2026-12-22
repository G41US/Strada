import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {serie} from '../src/serie.js'
import {Motor,coachData,vehicleData} from '../src/motor.js'
import {swingDoor} from '../src/coach-doors.js'
import {entryPose,roomToOpen} from '../src/boarding.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Avatar,footAt,posts} from '../src/lead.js'
import {Drive} from '../src/drive.js'
import {enterZone,toggleWalk} from '../src/city-drive.js'
import {cityFrame} from '../src/city-link.js'
import {buildCity,line} from '../src/city-map.js'

const file=p=>readFile(new URL('../public/'+p,import.meta.url))
const original=globalThis.fetch
test.before(()=>{globalThis.fetch=async p=>new Response(await file(p))})
test.after(()=>{globalThis.fetch=original})
for(const spec of serie)test(spec.name+' driver door, wheels, damage geometry and reflection',async()=>{
  for(const lite of [false,true]){
    const donor=await vehicleData(spec.chassis,lite)
    const offset=donor.offset
    const data=await coachData(spec,donor)
    assert.equal(donor.offset,offset)
    const car=new Motor(data,{},'',0),g=car.shell.geometry
    const {x,z,split}=data.door
    assert(split>0&&split<g.index.count)
    assert.equal(car.rims[0].position.x,-data.offset)
    assert.equal(car.rims[1].position.x,data.offset)
    assert.equal(g.index.count%3,0)
    const src=g.index.array
    const p=g.attributes.position
    for(let i=split;i<src.length;i++){
      assert(p.getX(src[i])<-.34,'passenger side should never swing')
      assert(Math.abs(p.getZ(src[i]))<1.5,'bodywork outside the door')
    }
    car.setParked(true)
    if(!lite)assert.equal(car.params.cabinOccupied.value,0)
    swingDoor(car,1.19)
    car.updateMatrixWorld()
    const rig=car.doorRig
    assert(!car.shell.visible)
    assert.equal(rig.moving.geometry.drawRange.count+rig.body.geometry.drawRange.count,g.index.count)
    const pivot=new T.Vector3(x,0,z)
    assert(rig.moving.localToWorld(pivot.clone()).distanceTo(pivot)<1e-6)
    assert(rig.moving.localToWorld(new T.Vector3(x,0,z+1)).x<x-.85)
    const damaged=g.clone()
    car.shell.geometry=damaged
    swingDoor(car,.61)
    assert.equal(car.doorRig.body.geometry.attributes.position,damaged.attributes.position)
    swingDoor(car,0)
    assert(car.shell.visible&&!car.doorRig.root.visible)
    assert.equal(car.shell.geometry,damaged)
    car.setParked(false)
    if(!lite)assert.equal(car.params.cabinOccupied.value,1)
  }
})

test('All five city cars exit and re-enter at a rotated parking spot',async()=>{
  const s=new Drive()
  enterZone(s,{map:buildCity(),frame:cityFrame},{x:line(4),z:line(4),yaw:1.17})
  for(const spec of serie){
    const model=await coachData(spec,await vehicleData(spec.chassis))
    s.select(spec.chassis)
    s.doorMount=model.door
    for(const entering of [false,true]){
      assert(toggleWalk(s))
      let max=0
      for(let i=0;i<335;i++){
        s.tick()
        if(s.walker){
          assert(Number.isFinite(s.walker.x+s.walker.yaw+s.walker.z))
          assert(!s.walker.fade)
          max=Math.max(max,s.walker.swing)
        }
      }
      assert(max>1.18)
      assert.equal(!!s.walker,!entering)
      assert(!s.walker?.transfer)
    }
  }
})
test('Door sweep catches an obstacle away from the exit point',()=>{
  const s={x:0,z:0,yaw:0,city:{collide:(x,z,r)=>Math.hypot(x+1.98,z+.20)<r}}
  assert(!roomToOpen(s,{x:-.91,z:-.63,seat:.39,handle:.49}))
})
const lead=async()=>{
  globalThis.self??=globalThis
  const b=await file('people/lead.glb')
  return new Avatar({},{gltf:await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''),map:null},{})
}
const extent=av=>{
  av.mesh.updateMatrixWorld(true);av.skin.skeleton.update()
  const v=new T.Vector3(),n=av.skin.geometry.attributes.position.count
  let low=9,high=-9
  for(let i=0;i<n;i+=3){
    av.skin.getVertexPosition(i,v).applyMatrix4(av.skin.matrixWorld)
    assert(Number.isFinite(v.x+v.y+v.z))
    low=Math.min(low,v.y);high=Math.max(high,v.y)
  }
  return [low,high]
}
test('The lead clears the ground getting in and ends with his shoes inside the cabin',async()=>{
  const av=await lead(),p=new T.Vector3()
  for(const spec of serie){
    const {door}=await coachData(spec,await vehicleData(spec.chassis))
    for(let frame=0;frame<=24;frame++){
      av.pose(p,0,0,0,0,0,entryPose(frame/24,door))
      const [low,high]=extent(av)
      assert(low>-.03,spec.id+' '+frame+' '+low)
      if(frame===24){assert(low>.12,'floor '+low);assert(high<spec.roof,spec.id+' head '+high+' roof '+spec.roof)}
    }
  }
})
test('A planted foot stays put on the ground while he steps to the seat',async()=>{
  const {door}=await coachData(serie[0],await vehicleData(serie[0].chassis))
  const a=footAt('L',.21,door),b=footAt('L',.265,door)
  assert(Math.hypot(a.x-b.x,a.z-b.z)<1e-9)
  assert.equal(footAt('R',.9,door).inside,1)
})
test('He stands, walks and runs on the ground, and standing still never drifts',async()=>{
  const av=await lead(),p=new T.Vector3()
  for(const pace of [0,1.7,4.4]){
    let floor=9
    for(let i=0;i<90;i++){av.pose(p,0,pace,i/30);if(i>40&&i%3===0)floor=Math.min(floor,extent(av)[0])}
    assert(Math.abs(floor)<.05,pace+' '+floor)
  }
})

test('Motorcycle rider follows the bars and pegs through left and right lean',async()=>{
  const av=await lead(),{foot,hand}=posts.Courier
  for(const steer of [-.4,0,.4]){
    const ride={kind:'Courier',loan:true,lean:-steer,steer}
    av.pose(new T.Vector3(),0,0,2,0,0,null,{ride})
    const [lo,hi]=extent(av)
    assert.ok(lo>0&&hi<2.4,[lo,hi].join())
    for(const side of ['L','R']){
      const k=side==='L'?1:-1
      assert.ok(av.at('foot'+side).distanceTo(new T.Vector3(k*foot[0],foot[1],foot[2]))<.06)
      assert.ok(av.at('hand'+side).distanceTo(new T.Vector3(k*hand[0],hand[1],hand[2]+k*.16*steer))<.09)
    }
  }
})
