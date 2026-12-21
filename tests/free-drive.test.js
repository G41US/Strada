import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Drive,TICK} from '../src/drive.js'
import {roadWidth,barrierContact} from '../src/contact.js'
import {roadFixtures} from '../src/villages.js'
import {towns,tunnels,bridges} from '../src/route.js'
import {Crowd,pedestrianImpact} from '../src/people.js'
import {padFrame} from '../src/drift-pad.js'
import {serie} from '../src/serie.js'

const {colliders}=roadFixtures()
function driver(d,id=0){
  const s=new Drive(()=>{})
  s.cityZone={}
  s.roadObjects=colliders
  s.trafficEnabled=false
  s.select(id)
  s.reset(d,'drive')
  return s
}
const coast={turn:0,throttle:0,brake:0,hand:0}
test('Free drive permits a low speed U-turn in both directions and travel back down the route',()=>{
  for(const d of [1100,2220])for(const id of [0,1,2])for(const turn of [-1,1]){
    const s=driver(d,id)
    s.l=-turn*2.9;s.vel=3
    for(let i=0;i<500&&Math.cos(s.yaw)>-.99;i++)
      s.tick({...coast,turn,throttle:s.vel<3?.3:0},TICK)
    assert.ok(Math.cos(s.yaw)<-.98)
    const at=s.d
    for(let i=0;i<90;i++)s.tick(coast,TICK)
    assert.ok(s.d<at-1&&!s.wrecked)
  }
})
test('Facing back, crossing the start returns to the drift pad in forward gear',()=>{
  const s=driver(.06)
  s.padZone={map:{},frame:padFrame,drift:true}
  s.vel=3;s.yaw=Math.PI
  s.tick(coast,TICK)
  assert.equal(s.frame,padFrame)
})
test('Promenades open on both sides, time trials, tunnels and bridges keep their limits',()=>{
  for(const side of [-1,1]){
    for(const [a,b] of towns){
      const d=(a+b)/2
      assert.ok(roadWidth(d,side,null,true)>10)
      assert.ok(roadWidth(d,side)<5)
    }
    for(const [a,b] of [...tunnels,...bridges]){
      const d=(a+b)/2
      assert.equal(roadWidth(d,side,null,true),roadWidth(d,side))
    }
  }
})
test('Tyres climb a village kerb and settle back at street height',()=>{
  const s=driver(2220)
  s.roadObjects=null
  s.l=5.6
  for(let i=0;i<80;i++)s.tick(coast,TICK)
  assert.ok(s.y>.12&&s.ride.wheels.every(w=>w.kerb>.1))
  s.l=0
  for(let i=0;i<80;i++)s.tick(coast,TICK)
  assert.ok(Math.abs(s.y)<.01)
})
test('A real village lamp stops the bumper, leaving the road centre clear',()=>{
  const post=[...colliders.values()].flat().find(o=>o.l===5.417)
  for(const l of [0,post.l]){
    const s=driver(post.d-2)
    s.vel=8;s.l=l
    barrierContact(s)
    if(l)assert.ok(s.vel<4)
    else assert.equal(s.vel,8)
  }
})
test('Swept pedestrian impacts work forward and backward, ignoring teleports and near misses',()=>{
  const car={x:0,z:-3,yaw:0,vel:60,sideVel:0}
  const prev={x:0,z:3}
  assert.equal(pedestrianImpact(car,prev,0,0,.1).dz,-1)
  assert.equal(pedestrianImpact(car,prev,1.5,0,.1),undefined)
  assert.equal(pedestrianImpact(car,{x:0,z:80},0,0,.1),undefined)
  car.vel=-60;car.z=3
  assert.equal(pedestrianImpact(car,{x:0,z:-3},0,0,.1).dz,1)
  car.vel=0
  assert.equal(pedestrianImpact(car,null,0,3,.1),undefined)
})
test('A struck walker falls, waits for the car to clear and gets up',()=>{
  const meta=JSON.parse(readFileSync('public/people/people.json'))
  const buf=readFileSync('public/people/people.bin')
  const lane={x0:0,x1:10,z0:0,z1:0,nx:0,nz:1,length:10,y:.15}
  const crowd=new Crowd({},{meta,buf:buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)},{},[lane],1)
  const a=crowd.agents[0],car={x:a.t*10,z:0,yaw:0,vel:9,sideVel:0}
  const attr=crowd.meshes[a.model].geometry.attributes.tumble
  crowd.update(.05,0,null,0,car)
  car.vel=0
  for(let i=0;i<90;i++)crowd.update(.05,0,null,0,car)
  assert.ok(a.fall&&attr.getX(a.slot)>.99)
  car.z=8
  for(let i=0;i<40;i++)crowd.update(.05,0,null,0,car)
  assert.ok(!a.fall)
  assert.equal(attr.getX(a.slot),0)
})
test('Garage variants clear a U-turn across six sectors and all ten villages',()=>{
  const stations=[1100,4700,9300,12300,17300,22000,...towns.map(([a,b])=>(a+b)/2)]
  for(const {chassis,id,name} of serie)for(const d of stations)for(const turn of [-1,1]){
    const s=driver(d,chassis)
    s.select(chassis,true,id)
    s.l=-turn*2.9;s.vel=3
    for(let i=0;i<650&&Math.cos(s.yaw)>-.99;i++)
      s.tick({...coast,turn,throttle:s.vel<3?.3:0},TICK)
    assert.ok(Math.cos(s.yaw)<-.98&&s.damage===0,name+' at '+d+' turning '+turn)
  }
})
