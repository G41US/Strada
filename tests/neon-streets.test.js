import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {buildDistrict,neonMap,neonFrame,AVE,CURB,CROSS,END,SIDE} from '../src/neon-district.js'
import {NeonWorld} from '../src/neon-world.js'
import {NeonTraffic,walkGo} from '../src/neon-traffic.js'
import {signal} from '../src/city-traffic.js'
import {LANE_WIDTH,laneOffset} from '../src/city-map.js'
import {DENT,HOLE,PATCH,WORK} from '../src/city-repairs.js'
import {Drive} from '../src/drive.js'
import {enterZone} from '../src/city-drive.js'
import {restingAngle} from '../src/road-cones.js'

test('night streets cover both junctions once and match wheel heights on both detail levels',()=>{
  const D=buildDistrict(),root=new Group()
  const [x,z]=neonFrame.toWorld(0,0)
  root.position.set(x,neonFrame.base,z)
  root.rotation.y=-neonFrame.heading
  root.updateMatrixWorld()
  const features=D.repairs.segments.flatMap(s=>s.row)
  for(const type of [DENT,HOLE,PATCH,WORK])assert.ok(features.some(f=>f.type===type))
  for(const f of features)assert.ok(Math.abs(D.repairs.height(f.x,f.z)-f.depth)<1e-6)
  let limit=65536
  for(const touch of [false,true]){
    const mesh=NeonWorld.prototype.roads.call({root,D,touch,uniforms:{}})
    const g=mesh.geometry,{position:p,normal,section,damage}=g.attributes
    assert.ok(p.count<limit)
    limit=p.count
    assert.equal(section.count,p.count)
    assert.equal(damage.count,p.count)
    for(let i=0;i<p.count;i++){
      const [x,z]=neonFrame.toLocal(p.getX(i),p.getZ(i))
      assert.ok(normal.getY(i)>0)
      assert.ok(Math.abs(p.getY(i)-neonFrame.base-D.repairs.height(x,z))<.003)
    }
    let area=0
    for(let i=0;i<g.index.count;i+=3){
      const [a,b,c]=g.index.array.subarray(i,i+3)
      const twice=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-
        (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert.ok(twice>0)
      area+=twice/2
    }
    assert.ok(Math.abs(area-2*AVE*(2*END+CROSS.length*2*(SIDE-AVE)+2*(SIDE+2*AVE)+2*(END+CROSS[1]+AVE)))<.5)
    mesh.material.dispose()
    g.dispose()
  }
})

test('the night kerb lifts tyres progressively and breaks at each junction',()=>{
  const map=neonMap(buildDistrict())
  for(const side of [-1,1]){
    const x=side*AVE
    assert.equal(map.kerbHeight(x-side*.4,30,.35),0)
    const h=map.kerbHeight(x-side*.1,30,.35)
    assert.ok(h>0&&h<CURB)
    assert.ok(Math.abs(map.kerbHeight(x,30,.35)-CURB)<1e-6)
    for(const c of CROSS){
      assert.equal(map.kerbHeight(x,c,.35),0)
      assert.ok(map.kerbHeight(side*25,c+AVE,.35)>.14)
    }
  }
})

test('night work sites leave both lanes clear and a passing driver can knock the inside cones over',()=>{
  const D=buildDistrict(),map=neonMap(D),{cones,sites,reserved}=D.repairs
  map.movers=D.parked
  assert.equal(sites.length,3)
  assert.equal(cones.length,24)
  assert.ok(!D.parked.some(reserved))
  for(const p of cones){
    const d=Math.min(Math.abs(p.x),...CROSS.map(c=>Math.abs(p.z-c)))
    assert.ok(d-.32>2*LANE_WIDTH&&d+.32<AVE)
  }
  const s=new Drive()
  s.select(2)
  enterZone(s,{map,frame:neonFrame},{x:-6.54,z:126.7,yaw:0})
  s.vel=5.38
  s.wetness=0
  // Stop the sample just past the last cone, before the parked car beyond it.
  for(let i=0;i<256;i++)s.tick()
  assert.equal(cones.filter(c=>c.tilt===restingAngle).length,4)
  assert.ok(s.vel>2&&!s.damage)
  for(let i=0;i<44;i++)s.tick()
  assert.ok(s.vel<1&&s.damage>0)
})

test('traffic keeps right, impacts identify the moving car and pedestrians have time to clear',()=>{
  const D=buildDistrict(),map=neonMap(D)
  assert.equal(D.spawn.x,laneOffset(0))
  assert.equal(D.spawn.yaw,0)
  for(const p of D.parked)assert.ok(p.x*Math.cos(p.yaw)>0)
  for(const count of [12,18]){
    map.movers=new NeonTraffic(count).cars
    for(const car of map.movers){
      assert.ok(Math.hypot(car.x-D.spawn.x,car.z-D.spawn.z)>6)
      const d=car.street.axis?car.street.c-car.z:car.x
      assert.equal(d,-car.dir*laneOffset(car.lane))
      assert.equal(map.collide(car.x,car.z,.8)?.ref,car)
    }
  }
  for(const l of D.lanes.filter(l=>l.signal!=null)){
    for(let t=0;t<88;t+=.125)if(walkGo(l.signal,t)){
      assert.equal(signal(1-l.signal,t+l.length/1.45),'red')
    }
  }
})
