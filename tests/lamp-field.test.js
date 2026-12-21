import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Motor,vehicleData} from '../src/motor.js'
import {CityWorld} from '../src/city-world.js'
import {buildCity} from '../src/city-map.js'
import {Vector4} from 'three'
import {LightRig} from '../src/light.js'
import {collectLamps,lampField} from '../src/lamp-field.js'

test('Headlamp, tail and puddle brightness follow a change of pooled vehicle ownership',()=>{
  const rig=new LightRig({})
  const out=rig.u.lampOutput.value
  const p={lampHealth:new Vector4(.7,.82,.26,0)},a={lampHealth:new Vector4(.55,0,.4,.7)},b={}
  const reflected=new Vector4(),mirror={params:{mirrorLamps:{value:reflected}}}
  assert.equal(out.length,rig.u.cars.value.length+1)
  collectLamps(out,p,[a,b],mirror)
  assert.deepEqual(out[0].toArray(),[.7,.82,.26,0])
  assert.deepEqual(out[1].toArray(),[.55,0,.4,.7])
  assert.deepEqual(out[2].toArray(),[1,1,1,1])
  assert(reflected.equals(p.lampHealth))
  p.lampHealth.set(1,1,1,1)
  assert(!reflected.equals(p.lampHealth))
  collectLamps(out,p,[b,a],mirror)
  assert(out[2].equals(a.lampHealth))
  assert(out[0].equals(reflected)&&out[1].equals(reflected))
  collectLamps(out,p,[],mirror)
  assert.deepEqual(out,lampField())
})

test('parked cars stay dark at dusk while a stopped driver can brake',async t=>{
  t.mock.method(globalThis,'fetch',async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url))))
  const {u}=new LightRig({})
  u.lampsOn.value=1
  const lite=await Promise.all([0,1,2,3,4,5].map(id=>vehicleData(id,true)))
  const city=buildCity(),w=new CityWorld(u,lite,0)
  w.touch=true
  w.build(city)
  w.parked(city,city.parked[0])
  assert.ok(w.parkedCars.some(c=>c.visible))
  assert.ok(w.parkedCars.every(c=>c.params.lampPower.value===0))
  city.traffic={cars:[{id:0,tint:1,x:0,z:0,yaw:0,wheel:0,steer:0,speed:0,brake:1}]}
  w.traffic(city)
  const [driver]=w.trafficCars
  assert.equal(driver.params.lampPower.value,1)
  assert.equal(driver.params.brake.value,1)
  assert.equal(driver.params.lamps.value,1)
  assert.equal(u.lampsOn.value,1)
})

test('parking removes road spill without repairing damaged lenses or dimming other cars',async t=>{
  t.mock.method(globalThis,'fetch',async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url))))
  const car=new Motor(await vehicleData(0),{},'',0)
  const mirror=new Motor(await vehicleData(0,true),{},'',0)
  const field=lampField(),working=lampField()
  const damage=new Vector4(.3,.7,0,1)
  car.lampHealth=damage.clone()
  for(const parked of [false,true,false]){
    car.setParked(parked)
    mirror.setParked(parked)
    car.pose(0,0,0,0,0,1,1,1)
    collectLamps(field,car,[{},mirror],mirror)
    assert.equal(car.material.uniforms.lampPower.value,parked?0:1)
    assert.ok(field[0].equals(parked?new Vector4(0,0,0,0):damage))
    assert.ok(field[1].equals(working[1]))
    assert.equal(field[2].x,parked?0:1)
    assert.ok(mirror.params.mirrorLamps.value.equals(damage))
    assert.ok(car.lampHealth.equals(damage))
  }
})
