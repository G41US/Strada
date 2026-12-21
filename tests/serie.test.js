import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as THREE from 'three'
import {Renderer} from '../src/renderer.js'
import {Drive} from '../src/drive.js'
import {Menu} from '../src/menu.js'
import {coachData,vehicleData,lineup} from '../src/motor.js'
import {serie,coachFor,cityFleetSize,paintSlot} from '../src/serie.js'
import {fetchFleet} from '../src/fleet.js'
import {buildCity} from '../src/city-map.js'
import {CityTraffic} from '../src/city-traffic.js'
import {buildDistrict,neonFrame,neonMap} from '../src/neon-district.js'
import {NeonTraffic} from '../src/neon-traffic.js'
import {enterZone} from '../src/city-drive.js'

test('garage switches bodies, mirrors and paint slots while retaining the matching running gear',async t=>{
  t.mock.method(globalThis,'fetch',async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url))))
  const lite=await fetchFleet(vehicleData)
  assert.equal(lite.length,6)
  const cityFleet=[...lite,...await Promise.all(serie.map(c=>coachData(c,lite[c.chassis])))]
  assert.equal(cityFleet.length,cityFleetSize)
  const renderer=Object.assign(Object.create(Renderer.prototype),{
    u:{},garage:new Map(),models:new Map(),scene:new THREE.Scene(),data:{},
    trafficData:lite,cityFleet,trails:{reset(){}}
  })
  const s=new Drive(),district=buildDistrict()
  enterZone(s,{frame:neonFrame,map:neonMap(district)},district.spawn)
  await renderer.changeCar(0)
  const choices=[...lineup,...serie]
  const prefs={paints:choices.map(c=>c.tint),body:0}
  const app={prefs,state:s,audio:{cue(){}},journey:{option:()=>0},setPaint(){},
    async select(id,body){
      await renderer.changeCar(id,prefs.paints[paintSlot(id,body)],body)
      s.select(id)
      prefs.body=body
    }}
  const root={querySelectorAll(){
    return Array.from(this.innerHTML.matchAll(/class="row" data-action="([^"]+)"/g),m=>({
      dataset:{action:m[1]},classList:{toggle(){}},scrollIntoView(){}
    }))
  }}
  const menu=Object.assign(Object.create(Menu.prototype),{root,app,page:'garage',index:0})
  menu.build()
  assert.equal(menu.items.filter(i=>i.dataset.action.startsWith('car-')).length,4+serie.length)
  for(const c of serie){
    await menu.act('car-'+c.id)
    assert.ok(root.innerHTML.includes(c.kind+'</div>')&&root.innerHTML.includes(c.car.power+' hp'))
    assert.equal(ident(menu),c.id)
    const {car,reflector}=renderer
    assert.equal(car.data.coach,c)
    assert.equal(car.shell.name,c.name)
    assert.equal(car.data.id,s.carId)
    assert.equal(car.data.wheel,renderer.data[c.chassis].wheel)
    assert.ok(car.updateCalipers)
    assert.equal(reflector.data,cityFleet[c.traffic])
    assert.ok(reflector.data.lite)
    assert.ok(reflector.data.body.index.count<car.data.body.index.count)
    for(const model of [car,reflector]){
      const g=model.data.body
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      assert.ok(Math.abs(model.data.front-model.data.rear-(s.carId? -2.77:-2.54))<.001)
    }
    s.vel=5
    for(let i=0;i<30;i++)s.tick()
    assert.ok(s.vel>0)
    car.pose(.3,.28,s.pitch,s.roll,s.heave,.4,1,false,.1,s.ride)
    assert.ok(car.rims.every(w=>Number.isFinite(w.position.y)))
    const old=prefs.paints[s.carId]
    await menu.act('paint-5')
    assert.equal(prefs.paints[c.paint],5)
    assert.equal(prefs.paints[s.carId],old)
  }
  function ident(menu){return Number(menu.items[menu.index].dataset.action.slice(4))}
  await menu.act('car-0')
  assert.equal(renderer.car.data.variant,0)
  assert.equal(renderer.scene.children.length,2)
  assert.equal(coachFor(0,7),undefined)
  assert.equal(coachFor(0,serie.find(c=>c.chassis!==0).id),undefined)
  await assert.rejects(coachData(serie[0],lite[1]),/chassis/)
})

test('both city traffic pools use the larger fleet and respect its bounds',()=>{
  for(const rows of [buildCity().parked,new CityTraffic(48).cars,buildDistrict().parked,new NeonTraffic(12).cars]){
    assert.ok(rows.every(p=>p.id>=0&&p.id<cityFleetSize))
    assert.ok(rows.some(p=>p.id>=6))
  }
})
