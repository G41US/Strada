import test from 'node:test'
import assert from 'node:assert/strict'
import {buildCity,BLOCK,ROAD,LANE_WIDTH,line} from '../src/city-map.js'
import {DENT,HOLE,PATCH,WORK} from '../src/city-repairs.js'
import {CityWorld} from '../src/city-world.js'
import {Drive,TICK} from '../src/drive.js'
import {setup} from '../src/chassis.js'
import {sampleRide} from '../src/ride.js'

test('street damage is repeatable, spaced apart and clear of crossings on both axes',()=>{
  const {repairs}=buildCity()
  assert.deepEqual(repairs.segments,buildCity().repairs.segments)
  assert.notDeepEqual(repairs.segments,buildCity(78).repairs.segments)
  const types=repairs.segments.flat().map(f=>f.type)
  for(const kind of [DENT,HOLE,PATCH,WORK])assert.ok(types.includes(kind))
  assert.ok(repairs.segments.some(row=>!row.length))
  for(const seed of [77,78,1,4321]){
    const {repairs}=buildCity(seed)
    for(const row of repairs.segments){
      let end=6
      for(const f of row){
        assert.ok(f.t-1.4*f.rz>end)
        end=f.t+1.4*f.rz
        assert.ok(end<BLOCK-6)
        assert.ok(Math.abs(repairs.height(f.x,f.z)-f.depth)<1e-6)
        assert.equal(f.depth>0,f.type===PATCH)
      }
    }
    assert.equal(repairs.height(line(4),line(3)),0)
    assert.equal(repairs.height(1e4,1e4),0)
  }
})

test('all cones sit inside reserved parking bays and leave the travel lanes open',()=>{
  const {parked,drains,repairs}=buildCity()
  assert.equal(repairs.sites.length,8)
  assert.equal(repairs.cones.length,8*repairs.sites.length)
  assert.ok(!parked.some(repairs.reserved)&&!drains.some(repairs.reserved))
  for(const s of repairs.sites){
    const cones=repairs.cones.filter(p=>Math.hypot(s.x-p.x,s.z-p.z)<4)
    assert.equal(cones.length,8)
    for(const p of cones){
      const d=Math.abs(s.axis?s.z-p.z:s.x-p.x)
      assert.ok(d+.224*Math.SQRT2<(ROAD/2-2*LANE_WIDTH)/2)
      assert.ok(Math.abs(repairs.height(p.x,p.z))<1e-6)
    }
  }
})

test('road triangles face up and both detail levels match the tyre profile at mesh vertices',()=>{
  const w=new CityWorld({},[],0)
  w.city=buildCity()
  let count=65536
  for(const touch of [false,true]){
    w.touch=touch
    const mesh=w.streets(),g=mesh.geometry
    const {position:p,normal,damage}=g.attributes
    assert.ok(p.count<count)
    count=p.count
    assert.equal(damage.count,count)
    for(let i=0;i<count;i++){
      assert.ok(normal.getY(i)>0)
      const h=w.city.repairs.height(p.getX(i),p.getZ(i))
      assert.ok(Math.abs(h-p.getY(i))<.0001)
    }
    for(let i=0;i<g.index.count;i+=3){
      const [a,b,c]=g.index.array.subarray(i,i+3)
      assert.ok((p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))>
        (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a)))
    }
    mesh.material.dispose()
    g.dispose()
  }
})

test('a single wheel crossing a hole feels the dip and collects water only in rain',()=>{
  const city=buildCity(),hole=city.repairs.at(0,4,3).find(f=>f.type===HOLE)
  for(const yaw of [0,Math.PI/2])for(const wetness of [0,1]){
    const s=new Drive(),cfg=setup[0],cy=Math.cos(yaw),sy=Math.sin(yaw)
    s.select(0)
    s.reset(98)
    Object.assign(s,{city,flat:true,yaw,wetness,lamps:0,sampleWater:()=>0})
    const [front,...others]=s.ride.wheels
    s.x=hole.x-front.x*cy+front.z*sy
    s.z=hole.z-front.z*cy-front.x*sy
    sampleRide(s,cfg,TICK,8,cy,sy,cfg.front,9.81)
    assert.ok(front.relief<-.035&&front.relief>-.06)
    assert.equal(front.puddle,wetness)
    assert.ok(others.every(w=>Math.abs(w.relief)<.01&&!w.puddle))
    assert.ok(s.ride.roll>0)
  }
})
