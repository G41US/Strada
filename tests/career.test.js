import test from 'node:test'
import assert from 'node:assert/strict'
import {Career,jobs,destination} from '../src/career.js'
import {careerAction,careerPanel,nearbyCar,careerDisplay} from '../src/career-menu.js'
import {Drive} from '../src/drive.js'
import {enterZone} from '../src/city-drive.js'
import {cityFrame} from '../src/city-link.js'
import {buildCity} from '../src/city-map.js'
import {buildDistrict,neonMap,neonFrame} from '../src/neon-district.js'
import {routeTo} from '../src/gps.js'
import {venues} from '../src/venues.js'
function game(){
  const storage={getItem(){return this.s},setItem(k,v){this.s=v}}
  const c=new Career(storage),s=new Drive()
  s.cityZone={map:buildCity(),frame:cityFrame}
  s.neonZone={map:neonMap(buildDistrict()),frame:neonFrame}
  const app={career:c,state:s,storage,game:{cityMap:s.cityZone.map,neonZone:s.neonZone,city:{parkedCars:[],root:{userData:{gates:[]}}},crashes:{reset(){}},cockpit:{}},
    menu:{close(){},build(){}},input:{clear(){}},wallet:{classList:{toggle(){}}},
    hud:{toast(m){app.message=m},setWaypoint(t){app.target=t}},
    select(id,b){s.select(id,true,b)},save(){},restart(){s.reset();enterZone(s,s.cityZone,{x:0,z:0,yaw:0})}}
  app.act=a=>careerAction(app,a)
  app.arrive=i=>{
    const v=venues[i]
    enterZone(s,v.area==='city'?s.cityZone:s.neonZone,{x:v.x+v.s*14,z:v.z+v.c*14,yaw:0})
    if(v.kind!=='fuel')s.walker={x:v.x-v.s,z:v.z-v.c}
  }
  app.tick=()=>c.step(s,.1,()=>{},()=>{})
  return app
}
test('Career starter, locked properties, home purchase, garage and separate free-drive selection',async()=>{
  const a=game(),d=a.career.data
  a.state.select(1,true,10)
  await a.act('start')
  assert.equal(a.state.body,0)
  assert.equal(a.target.name,'Sera Motors')
  a.game.city.root.userData.gates=[{id:5,door:{}}]
  careerDisplay(a)
  const v=venues[5]
  assert.ok(a.state.city.collide(v.x,v.z,.32))
  a.arrive(5)
  await a.act('home');assert.equal(d.cash,6000)
  d.cash=30000
  await a.act('home');await a.act('home')
  careerDisplay(a)
  assert.equal(d.cash,11500)
  assert.equal(a.state.city.collide(v.x,v.z,.32),null)
  assert.equal(d.home,5)
  assert.ok(!a.career.switchCar(a.state,2))
  a.arrive(0);await a.act('car-2')
  assert.equal(d.cash,6000);assert.ok(d.cars.includes(2))
  a.arrive(5);await a.act('car-0');await a.act('car-2')
  assert.equal(d.cash,6000)
  await a.act('leave');assert.equal(a.state.body,10)
  await a.act('start');assert.equal(a.state.body,2);assert.equal(a.state.x,v.x)
  assert.match(careerPanel(a,(id,l)=>l),/Contracts/)
})
test('All job legs have GPS routes, handoffs and exactly one payout',async()=>{
  for(const [id,job] of jobs.entries()){
    const a=game(),d=a.career.data
    await a.act('start');await a.act('job-'+id)
    assert.ok(!a.career.begin(0))
    for(const stop of job.stops){
      assert.equal(a.career.stop,stop)
      assert.ok(Number.isFinite(routeTo(a.state,destination(stop)).meters))
      a.arrive(stop)
      assert.ok(routeTo(a.state,destination(stop)).arrived)
      a.tick()
    }
    a.tick()
    const saved=new Career(a.storage).data
    assert.equal(saved.cash,6000+job.pay)
    assert.equal(saved.job,null);assert.equal(saved.done,1)
  }
})
test('Timers start at pickup, persist and expire without payment',async()=>{
  const a=game()
  await a.act('start');await a.act('job-1');a.tick()
  assert.equal(a.career.data.job.left,210)
  a.arrive(1);a.tick();a.tick();a.career.save()
  assert.ok(new Career(a.storage).data.job.left<210)
  a.career.data.job.left=.05;a.tick()
  assert.equal(a.career.data.job,null);assert.equal(a.career.data.cash,6000)
})
test('Empty tank disables propulsion, emergency fuel works and stations charge for repairs',async()=>{
  const a=game(),s=a.state,d=a.career.data
  await a.act('start');d.fuel=0;a.tick()
  for(let i=0;i<140;i++)s.tick({throttle:1,turn:0,brake:0,hand:0})
  assert.ok(Math.abs(s.vel)<.1)
  await a.act('reserve');assert.equal(d.fuel,15)
  assert.ok(!s.emptyTank)
  a.arrive(3);await a.act('fill')
  assert.equal(d.fuel,100);assert.equal(d.cash,6000-80-153)
  a.arrive(4);s.bodyWear=.6
  await a.act('fix');assert.equal(s.bodyWear,0);assert.equal(d.cash,5257)
})
test('Taking a displayed car removes it from traffic and triggers a pursuit without granting ownership',async()=>{
  const a=game(),s=a.state,d=a.career.data
  await a.act('start')
  const p=s.city.parked.find(o=>o.id===8)
  s.walker={x:p.x+1.6,z:p.z}
  a.game.city.parkedCars=[{visible:true,userData:{p}}]
  assert.equal(nearbyCar(a),p)
  await a.act('take')
  assert.equal(s.body,10);assert.ok(!s.city.parked.includes(p))
  assert.equal(d.heat,2);assert.deepEqual(d.cars,[0]);assert.equal(d.selected,0)
  assert.equal(new Career(a.storage).data.fuel,100)
  a.tick();assert.ok(s.patrol.siren)
  a.arrive(0);assert.ok(!a.career.canSwitch(s))
  await a.act('leave');assert.equal(s.patrol,null)
})
test('Patrol drives streets, collects a single fine at close range and can be escaped',async()=>{
  const a=game(),s=a.state,c=a.career
  await a.act('start');a.tick()
  const first=s.patrol.x
  for(let i=0;i<10;i++)a.tick()
  assert.notEqual(s.patrol.x,first)
  c.report(2);s.x=s.patrol.x;s.z=s.patrol.z+3
  for(let i=0;i<40;i++)a.tick()
  assert.equal(c.data.cash,5100);assert.equal(c.data.heat,0)
  c.report(2);s.frame=null;s.city=null
  for(let i=0;i<250;i++)a.tick()
  assert.equal(c.data.heat,0);assert.equal(c.data.cash,5100)
})
test('Neon street car disappears from view and collisions until returning to free drive',async()=>{
  const a=game(),s=a.state
  await a.act('start');a.arrive(2)
  const p=buildDistrict().parked.find(o=>o.id<=2)
  const mesh={visible:true,userData:{p}}
  a.game.neon={parkedCars:[mesh]}
  const list=s.city.movers=[p]
  s.walker={x:p.x+1.7,z:p.z}
  await a.act('take')
  assert.equal(s.walker,null);assert.equal(s.body,p.id)
  assert.equal(mesh.visible,false);assert.equal(list.length,0)
  a.tick();assert.ok(s.patrol.siren)
  await a.act('leave')
  assert.equal(mesh.visible,true);assert.deepEqual(list,[p])
})
