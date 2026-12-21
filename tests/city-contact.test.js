import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Drive,TICK} from '../src/drive.js'
import {enterZone,leaveZone} from '../src/city-drive.js'
import {buildCity,kerbHeight,line,ROAD,CURB} from '../src/city-map.js'
import {cityFrame} from '../src/city-link.js'
import {Motor,vehicleData} from '../src/motor.js'
import {restingAngle} from '../src/road-cones.js'

const X=line(4),Z=line(3),edge=X+ROAD/2
const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)
function drive(x,z,yaw,vel,id=0){
  const s=new Drive()
  s.select(id)
  enterZone(s,{map:buildCity(),frame:cityFrame},{x:X+x,z:Z+z,yaw})
  s.vel=vel
  s.wetness=0
  return s
}
function run(s,n){
  for(let i=0;i<n;i++)s.tick()
}

test('round tyre contact starts outside a kerb and follows the corner',()=>{
  const z=Z+ROAD/2,r=.35
  assert.equal(kerbHeight(edge-.4,z,r),0)
  assert.equal(kerbHeight(edge,z,r),CURB)
  const h=kerbHeight(edge-.1,z,r)
  assert.ok(h>0&&h<CURB)
  near(kerbHeight(edge-.06,z-.08,r),h)
  assert.equal(kerbHeight(X,Z,r),0)
})

test('each chassis climbs axle by axle, settles at grade, then backs down',async t=>{
  t.mock.method(globalThis,'fetch',async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url))))
  for(let id=0;id<3;id++){
    const s=drive(5.32,27.8,Math.PI/2,3.5,id)
    const car=new Motor(await vehicleData(id),{},'',0)
    let pitch=0
    for(let i=0;i<400&&s.x<X+11.25;i++){
      s.tick()
      pitch=Math.max(pitch,s.pitch)
      car.pose(0,0,s.pitch,s.roll,s.heave,0,0,0,0,s.ride)
      // The rendered motor orders its axles rear first.
      for(let k=0;k<4;k++){
        const hub=car.rims[k],wheel=s.ride.wheels[(k+2)%4]
        near(s.y+hub.position.y-hub.userData.radius,wheel.kerb+wheel.travel)
      }
    }
    assert.ok(pitch>.045)
    s.vel=0
    run(s,120)
    near(s.y,CURB)
    near(s.pitch,0)
    s.vel=-3.8
    s.reverseHold=.5
    s.brake=.22
    let drop=false
    for(let i=0;i<280;i++){
      s.tick({throttle:0,brake:.22,turn:0,hand:0})
      if(s.ride.wheels[2].kerb===0&&s.ride.wheels[0].kerb===CURB&&s.pitch>.04)drop=true
    }
    assert.ok(drop)
    near(s.y,0)
    near(s.pitch,0,.004)
    assert.equal(s.bodyWear,0)
  }
})

test('a parked car keeps the two wheels on the pavement higher until leaving town',()=>{
  const s=drive(9.4,27,0,0)
  run(s,180)
  near(s.y,CURB/2)
  assert.ok(s.roll>.07&&s.roll<.105)
  assert.deepEqual(s.ride.wheels.map(w=>w.kerb),[0,CURB,0,CURB])
  near(s.curb,0)
  leaveZone(s)
  assert.ok(s.ride.wheels.every(w=>!w.lift&&!w.kerb))
  near(s.ride.groundRoll,0)
})

test('cones tip, slide, settle and stay down without damaging or stopping the car',()=>{
  const s=drive(6.54,49.7,0,5.38,2)
  const cones=s.city.repairs.cones
  const p=cones.find(c=>Math.abs(c.x-X-7.37)<.01&&Math.abs(c.z-Z-46.75)<.01)
  const start=p.z
  run(s,22)
  assert.ok(p.tilt>0&&p.tilt<restingAngle&&p.z<start)
  run(s,414)
  assert.equal(cones.filter(c=>c.tilt).length,4)
  assert.ok(cones.every(c=>!c.motion))
  near(p.tilt,restingAngle)
  const end=[p.x,p.y,p.z,p.yaw,p.version]
  run(s,45)
  assert.deepEqual([p.x,p.y,p.z,p.yaw,p.version],end)
  assert.ok(s.vel>2&&!s.damage&&!s.bodyWear&&!s.wrecked)
})

test('near misses leave cones upright and the rear bumper can knock one down',()=>{
  const clear=drive(5.25,49.7,0,9)
  run(clear,200)
  assert.ok(clear.city.repairs.cones.every(c=>!c.tilt))
  const back=drive(7.37,37.5,0,-3)
  run(back,60)
  assert.ok(back.city.repairs.cones.some(c=>c.tilt&&c.motion?.vz>0))
})

test('grouping city ticks preserves kerb and cone motion',()=>{
  for(const args of [[6.54,49.7,0,5.38],[5.32,27.8,Math.PI/2,3.27]]){
    const a=drive(...args),b=drive(...args)
    run(a,128)
    for(let i=0;i<32;i++)b.tick(undefined,TICK*4)
    for(const key of ['x','z','y','roll','pitch','vel'])near(a[key],b[key],1e-7)
    assert.deepEqual(a.city.repairs.cones,b.city.repairs.cones)
  }
})
