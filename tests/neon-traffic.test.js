import test from 'node:test'
import assert from 'node:assert/strict'
import {NeonTraffic,junctionBox,walkGo} from '../src/neon-traffic.js'
import {signal} from '../src/city-traffic.js'

test('Kabukichō-9 traffic stops for the lights and never stalls in a junction',()=>{
  const t=new NeonTraffic(18)
  let moved=0
  for(let time=0;time<300;time+=1/30){
    t.update(1/30,time,null)
    for(const c of t.cars){
      if(c.speed<.05)assert.ok(!junctionBox(c.x,c.z),'car parked in a junction')
      moved+=c.speed/30
    }
    for(let i=0;i<t.cars.length;i++)for(let j=i+1;j<t.cars.length;j++){
      const a=t.cars[i],b=t.cars[j]
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2.5||a.turn||b.turn,'cars collided')
    }
  }
  assert.ok(moved/18>600,'traffic keeps moving')
})
test('Walkers only start across on their green',()=>{
  for(let time=0;time<88;time+=.5)for(const axis of [0,1])if(walkGo(axis,time))assert.equal(signal(axis,time),'green')
})
