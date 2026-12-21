import test from 'node:test'
import assert from 'node:assert/strict'
import {BLOCK,BLOCKS,HALF,LANE_WIDTH,PARKING,PITCH,ROAD,SPAN,blockMin,buildCity,laneOffset,line,spawn} from '../src/city-map.js'
import {CityTraffic} from '../src/city-traffic.js'
import {CityWorld} from '../src/city-world.js'
import {GATE,fromRoad} from '../src/city-link.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} differs from ${b}`)
const city=buildCity()
test('Porto Sera keeps all blocks and separates moving lanes, parking and paving',()=>{
  assert.equal(city.blocks.length,81)
  assert.equal(SPAN,946)
  assert.equal(ROAD,4*LANE_WIDTH+2*PARKING)
  assert.equal(blockMin(0),-HALF+ROAD)
  assert.equal(blockMin(BLOCKS-1)+BLOCK,HALF-ROAD)
  assert.equal(line(1)-line(0),PITCH)
  const approach=fromRoad(GATE,0,0)
  close(approach.x,line(BLOCKS))
  close(spawn.x,line(4)+laneOffset(0))
  for(const b of city.blocks){
    assert.equal(b.x1-b.x0,BLOCK)
    assert.equal(b.z1-b.z0,BLOCK)
    for(const item of b.items)assert.ok(item.x0>b.x0&&item.x1<b.x1&&item.z0>b.z0&&item.z1<b.z1)
  }
  for(const p of city.parked){
    const v=Math.abs(Math.sin(p.yaw))>.5?p.z:p.x
    close(Math.abs(v-line(Math.round((v-line(0))/PITCH))),ROAD/2-PARKING/2)
  }
  const mesh=new CityWorld({},[],0).streets()
  const {CITY_LANE,CITY_HALF_ROAD}=mesh.material.defines
  assert.equal(+CITY_LANE,LANE_WIDTH)
  assert.equal(+CITY_HALF_ROAD,ROAD/2)
  assert.equal(mesh.geometry.attributes.position.count,6*(100+180))
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('both lanes on each approach stop clear of the bar and start on green',()=>{
  for(const axis of [0,1])for(const dir of [-1,1]){
    const fleet=new CityTraffic(2)
    const edge=line(4)-dir*ROAD/2
    for(const [lane,c] of fleet.cars.entries()){
      Object.assign(c,{li:3,axis,dir,lane,s:edge-dir*38,speed:11})
      fleet.place(c)
      close(axis?c.z:c.x,line(3)+(axis?dir:-dir)*laneOffset(lane))
    }
    const start=axis?22:0
    for(let i=0;i<400;i++)fleet.update(.05,start+i*.05)
    for(const c of fleet.cars){
      assert.ok(c.speed<.001)
      close((edge-c.s)*dir,7.8)
    }
    for(let i=0;i<60;i++)fleet.update(.05,start+22+i*.05)
    for(const c of fleet.cars)assert.ok(c.turn&&c.speed>0)
  }
})

test('turns retain their lane, including forced bends at the four corners',()=>{
  const fleet=new CityTraffic(0)
  for(const axis of [0,1])for(const dir of [-1,1])for(const lane of [0,1])
    for(const li of [0,4,BLOCKS])for(const j of [4,dir>0?BLOCKS:0])for(const roll of [.01,.99]){
      const c={li,axis,dir,lane,s:line(j)-dir*ROAD/2}
      fleet.place(c)
      fleet.rnd=()=>roll
      fleet.enter(c,j)
      const {p,next,straight}=c.turn
      close(p[0],c.x);close(p[1],c.z)
      const k=next.axis===axis?j:li
      assert.ok(k+next.dir>=0&&k+next.dir<=BLOCKS)
      if(j===4&&li===4&&roll>.5){
        assert.ok(!straight)
        const [x,z]=fleet.forward(c),[a,b]=fleet.forward(next)
        assert.equal(x*b-z*a,lane===1?1:-1)
      }
      Object.assign(c,next)
      fleet.place(c)
      close(p[4],c.x);close(p[5],c.z)
    }
})

test('a moving player recycles traffic onto both lanes without leaving the road',()=>{
  const fleet=new CityTraffic(48),lanes=new Set()
  for(let i=0;i<2400;i++){
    fleet.update(.05,i*.05,{x:line(4)+1.75,z:310-i*.25})
    if(i%6)continue
    for(const c of fleet.cars){
      assert.ok(Math.abs(c.x)<HALF&&Math.abs(c.z)<HALF)
      assert.ok(!city.onWalk(c.x,c.z))
      if(c.repairs&&!c.turn)lanes.add(c.axis+':'+c.dir+':'+c.lane)
    }
  }
  assert.equal(lanes.size,8)
})

test('left turns yield to committed traffic and keep a blocked exit clear',()=>{
  const fleet=new CityTraffic(2)
  const [a,b]=fleet.cars
  const edge=line(4)-ROAD/2
  for(const [i,c] of fleet.cars.entries()){
    const dir=i===0?1:-1
    Object.assign(c,{li:4,axis:0,dir,lane:0,s:line(4)-dir*(ROAD/2+8),speed:5})
    fleet.place(c)
  }
  fleet.rnd=()=>.99
  fleet.update(.1,23)
  assert.ok(a.committed&&!b.committed)
  for(let k=0;k<160;k++)fleet.update(.1,23+k*.1)
  assert.equal(a.axis,1)
  assert.equal(b.axis,1)
  assert.ok(!a.turn&&!b.turn)
  const queued=new CityTraffic(1)
  const c=queued.cars[0]
  Object.assign(c,{li:4,axis:0,dir:1,lane:0,s:edge-15,speed:6})
  queued.place(c)
  queued.rnd=()=>0
  for(let k=0;k<100;k++)queued.update(.1,23+k*.1,{x:c.x,z:line(4)+ROAD/2+4})
  assert.ok(!c.committed&&c.s<=edge-7.8)
})
