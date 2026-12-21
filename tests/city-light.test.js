import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {CityWorld} from '../src/city-world.js'
import {citySun,CityLightTravel} from '../src/city-light.js'
import {LightRig} from '../src/light.js'
import {SunCache} from '../src/sun-cache.js'
import {placeCity} from '../src/city-link.js'
import {collectLamps} from '../src/lamp-field.js'

function vehicle(x,z,angle,brake){
  const obj=new T.Group()
  obj.position.set(x,0,z)
  obj.rotation.y=angle
  obj.params={brake:{value:brake}}
  return obj
}
test('Porto lamps follow the six nearest moving vehicles in the rotated city frame',()=>{
  const {u}=new LightRig({}),w=new CityWorld(u,[],0),slots=[]
  placeCity(w.root)
  for(let i=8;i>0;i--)w.trafficCars.push(vehicle(i*3,0,i*.34,i/10))
  const parked=vehicle(1,0,0,1)
  w.parkedCars.push(parked)
  const first=w.trafficCars.at(-1)
  first.lampHealth=new T.Vector4(1,0,0,1)
  w.updateShadows({x:0,z:0})
  w.roadLights(slots)
  collectLamps(u.lampOutput.value,{},slots)
  assert.equal(slots.length,6)
  assert.equal(slots[0],first)
  assert.equal(slots.at(-1).position.x,18)
  assert.ok(!slots.includes(parked))
  const light=u.cars.value[0]
  assert.equal(light.w,.1)
  assert.ok(new T.Vector3(light.x,light.y,light.z).distanceTo(w.toWorld(3,0,0))<1e-6)
  const dir=new T.Vector3(0,0,-1).applyQuaternion(first.quaternion).transformDirection(w.root.matrixWorld)
  assert.ok(dir.distanceTo(u.axes.value[0])<1e-6)
  assert.deepEqual(u.lampOutput.value[1].toArray(),[1,0,0,1])
  w.updateShadows({x:500,z:500})
  w.roadLights(slots)
  collectLamps(u.lampOutput.value,{},slots)
  assert.equal(slots.length,0)
  assert.ok(u.cars.value.every(v=>v.x>1000&&v.w===0))
  assert.deepEqual(u.lampOutput.value[1].toArray(),[1,1,1,1])
})

test('cars share one ground pass, independent of the static building shadow cache',()=>{
  const {u}=new LightRig({}),w=new CityWorld(u,[],0)
  const moving=vehicle(1,4,1.2,0),hidden=vehicle(0,0,0,0)
  hidden.visible=false
  w.trafficCars.push(moving,vehicle(220,220,0,0))
  w.parkedCars.push(vehicle(2,2,0,0),hidden)
  w.updateShadows({x:0,z:0})
  const mesh=w.shadows,m=new T.Matrix4()
  assert.equal(mesh.count,2)
  assert.equal(mesh.layers.mask,2)
  assert.equal(mesh.material.depthWrite,false)
  moving.position.z=9
  w.updateShadows({x:0,z:0})
  assert.equal(mesh,w.shadows)
  mesh.getMatrixAt(1,m)
  assert.equal(m.elements[14],9)
  assert.ok(Math.abs(m.elements[0]-Math.cos(1.2))<1e-6)
  assert.equal(w.root.children.length,1)
})

test('city shadow refresh follows a turn in place and motion across fixed road distance',()=>{
  const tracker=new CityLightTravel(),cache=new SunCache()
  const start=tracker.update(0,0,0,.3)
  assert.equal(start,tracker.update(0,0,0,.3))
  const turned=tracker.update(0,0,Math.PI/2,.3)
  assert.ok(cache.begin(turned,start,1,1,false,false))
  const shifted=tracker.update(24,0,Math.PI/2,.3)
  assert.equal(shifted-turned,24)
  const after=tracker.update(24,0,Math.PI/2,.5)
  assert.ok(after-shifted>100)
  assert.ok(Math.abs(tracker.update(24,0,Math.PI/2+2*Math.PI,.5)-after)<1e-6)
})

test('daylight and sunset retain the sky azimuth and a unit sun direction',()=>{
  const rig=new LightRig({}),u=rig.u
  let altitude=1
  for(const phase of [0,.5,1]){
    rig.duskOverride=phase
    rig.update(24080,1)
    const sun=u.sun.value,angle=Math.atan2(sun.x,sun.z)
    citySun(u)
    assert.ok(sun.y>0&&sun.y<altitude)
    assert.ok(Math.abs(sun.length()-1)<1e-6)
    assert.ok(Math.abs(Math.atan2(sun.x,sun.z)-angle)<1e-6)
    altitude=sun.y
  }
})
