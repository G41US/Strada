import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {serie} from '../src/serie.js'
import {Motor,coachData,vehicleData} from '../src/motor.js'
import {swingDoor} from '../src/coach-doors.js'
import {entryPose,roomToOpen} from '../src/boarding.js'
import {Avatar} from '../src/people.js'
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
test('Jacket mesh clears ground and the shoes end inside the cabin',async()=>{
  const av=new Avatar({},{
    meta:JSON.parse(await file('people/people.json')),
    buf:Uint8Array.from(await file('people/people.bin')).buffer
  },{})
  const p=new T.Vector3()
  for(const spec of serie){
    const {door}=await coachData(spec,await vehicleData(spec.chassis))
    for(let frame=0;frame<=24;frame++){
      const pose=entryPose(frame/24,door)
      av.pose(p,0,0,0,0,0,pose)
      const a=av.mesh.geometry.attributes.posed.array
      let low=2,high=0
      for(let i=0;i<a.length;i+=3){
        assert(Number.isFinite(a[i]+a[i+1]+a[i+2]))
        low=Math.min(low,a[i+1]);high=Math.max(high,a[i+1])
      }
      assert(low>-.01)
      if(frame===24){assert(low>.16);assert(high<spec.roof)}
    }
  }
})
