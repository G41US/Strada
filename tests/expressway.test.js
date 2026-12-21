import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive} from '../src/drive.js'
import {enterZone} from '../src/city-drive.js'
import {cityFrame} from '../src/city-link.js'
import {buildCity} from '../src/city-map.js'
import {neonFrame,neonMap,buildDistrict} from '../src/neon-district.js'
import {station,boreLength,followBore} from '../src/zone-tunnel.js'
import {nearestPin,worldPoint} from '../src/world-map.js'
import {routeTo} from '../src/gps.js'

const cityZone={frame:cityFrame,map:buildCity()},neonZone={frame:neonFrame,map:neonMap(buildDistrict())}
const world=s=>s.frame.toWorld(s.x,s.z)
const near=(a,b)=>assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-5)
for(const [from,to] of [[cityZone,neonZone],[neonZone,cityZone]]){
  const gate=from.map.tunnel
  test('Drive from '+from.frame.name+' across the entire tunnel without a jump',()=>{
    const s=Object.assign(new Drive(),{cityZone,neonZone})
    enterZone(s,from,{x:gate.x+gate.f*1.75,z:gate.wall+gate.f*7,yaw:gate.f===1?0:Math.PI})
    s.vel=24
    let steps=0
    while((station(s.city.tunnel,s.z)*gate.f<(gate.f===1?boreLength+7:7)||s.zone===from)&&steps++<6000){
      const a=world(s)
      s.tick({throttle:.54,brake:0,turn:0,hand:0})
      const b=world(s)
      assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1)
    }
    assert.equal(s.zone,to)
    assert.ok(steps<6000&&s.vel>10&&!s.damage)
  })
  test('Walk from '+from.frame.name+' without displacing parked car',()=>{
    const s={...from,city:from.map,cityZone,neonZone,x:2,z:5,walker:{x:gate.x,z:gate.wall-gate.f*325}}
    const car=world(s),person=world({...s,...s.walker})
    followBore(s)
    assert.equal(s.zone,to)
    near(car,world(s));near(person,world({...s,...s.walker}))
  })
}
test('Tunnel pin and GPS distance match the physical road, including both halves',()=>{
  const s={city:cityZone.map,frame:cityFrame,x:463.5,z:-473,yaw:0}
  for(let d=10;d<640;d+=25){
    const p=worldPoint('city',{x:s.x,z:s.z-d})
    const pin=nearestPin(p,4)
    assert.equal(pin.name,'Galleria Sera')
    assert.ok(Math.abs(routeTo(s,pin).meters-d)<.01)
    assert.ok(s.city.collide(s.x+8,s.z-d,1))
  }
})
