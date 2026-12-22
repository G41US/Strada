import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive} from '../src/drive.js'
import {RoadPair} from '../src/road-pair.js'
import {enterZone} from '../src/city-drive.js'
import {buildCity} from '../src/city-map.js'
import {cityFrame,GATE} from '../src/city-link.js'
import {roads,scenery} from '../src/ponente.js'
import {island} from '../src/ponente-art.js'
import {routeTo} from '../src/gps.js'
import {worldPoint,nearestPin} from '../src/world-map.js'
import {runs,currentPin,sites,sitePin,stepLife,accept} from '../src/life.js'
import {streetAction,useStreet,boutique} from '../src/street-life.js'
import {phonePanel,phoneAction} from '../src/phone.js'
import {Career} from '../src/career.js'
import {convoyFrame,receiveConvoy} from '../src/convoy.js'
const noop=()=>{}
function session(){
  const s=new Drive(),storage={getItem(){return this.value},setItem(k,v){this.value=v}}
  const c=new Career(storage)
  c.active=true;s.cityZone={frame:cityFrame,map:buildCity()}
  enterZone(s,s.cityZone,{x:51.5,z:51.5,yaw:0})
  const app={state:s,career:c,game:{},prefs:{weather:0},hud:{toast:noop,setWaypoint:p=>app.pin=p},menu:{close:noop,build:noop},select:(id,b)=>s.select(id,true,b)}
  return {s,c,d:c.data,a:c.data.life,app,act:name=>phoneAction(app,name)}
}
test('Every Ponente lane clears both probes and all landmarks snap to the correct world map',()=>{
  const {s}=session()
  for(const {a,b} of roads)for(const sign of [-1,1]){
    for(let i=0;i<=500;i++){
      const x=a.x+(b.x-a.x)*i/500+(a.x===b.x?sign*2:0),z=a.z+(b.z-a.z)*i/500+(a.z===b.z?sign*2:0)
      if(i%20===0)s.city.near(x,z)
      assert.ok(!s.city.collide(x,z,1.12,{}),[x,z].join(','))
    }
  }
  for(const q of scenery)assert.ok(s.city.collide(q.x,q.z,.4,{}))
  for(const [x,z] of [[-472,0],[-609,0],[-610,200],[-1610,0],[-1350,420],[-550,268.3]])assert.ok(s.city.collide(x,z,1.1,{}))
  for(const i of sites.keys()){
    const p=sitePin(i)
    assert.ok(routeTo(s,p).meters<(i===10?21000:6000))
    assert.equal(nearestPin(worldPoint(p.area,p),12).area,p.area)
  }
  const m=island()
  assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(m.geometry.attributes.position.count<100000)
})
test('Drive the two physical gates in both directions without crossing a barrier',()=>{
  for(const z of [-257.5,257.5])for(const sign of [-1,1]){
    const {s}=session()
    Object.assign(s,{x:sign===1?-650:-466,z:z+sign*2,yaw:sign*Math.PI/2,vel:16,started:true})
    for(let i=0;i<2200&&sign*s.x<(sign===1?-466:650);i++)s.tick({turn:0,throttle:.32,brake:0,hand:0})
    assert.ok(sign*s.x>=(sign===1?-466:650),[s.x,s.z].join(','))
    assert.equal(s.bodyWear,0)
  }
})
test('All nine contracts pay once, enforce progression and save the next checkpoint',()=>{
  const {s,c,a,d}=session()
  assert.equal(accept(c,5),false);assert.equal(accept(c,8),false)
  for(const [i,[,path,pay]] of runs.slice(0,9).entries()){
    const cash=d.cash
    assert.ok(accept(c,i))
    assert.equal(c.begin(0),false)
    for(const k of path){
      const p=sites[k]
      assert.equal(currentPin(a).name,p.name)
      Object.assign(s,{frame:{name:p.area??'city'},x:p.x,z:p.z})
      stepLife(c,s,.1,noop,noop)
      assert.deepEqual(new Career(c.storage).data.life.run,a.run)
    }
    stepLife(c,s,.1,noop,noop)
    assert.equal(d.cash,cash+pay);assert.equal(a.run,null)
  }
  assert.equal(a.race,3);assert.equal(a.story,2);assert.equal(d.done,9)
})
test('Phone pages render, money is conserved, upgrades and ownership persist',async()=>{
  const {c,d,app,act,a,s}=session()
  for(let i=-1;i<12;i++){
    app.menu.mobile=i
    assert.doesNotMatch(phonePanel(app,(...args)=>args.join(' ')),/undefined|NaN/)
  }
  await act('deposit');assert.equal(d.cash,5000);await act('withdraw');assert.equal(d.cash,6000)
  await act('company');assert.equal(a.business,false)
  d.cash=30000
  await act('company');await act('company');assert.equal(d.cash,18000)
  a.clock=119.98;stepLife(c,s,.1,noop,noop)
  await act('collect');await act('collect');assert.equal(d.cash,18450)
  await act('buy-2');await act('buy-2');assert.deepEqual(d.cars,[0,2])
  await act('sell-2');await act('sell-2');assert.equal(d.cash,17350)
  await act('upgrade');await act('upgrade');assert.equal(d.cash,15350)
  await act('kit');d.fuel=0;await act('use');assert.equal(d.fuel,15)
  await act('cover');await act('tow');assert.equal(d.cash,15030)
  assert.equal(new Career(c.storage).data.life.cover,false)
  await act('engine')
  for(let i=0;i<170;i++)s.tick({throttle:1,hand:0,brake:0,turn:0})
  assert.ok(Math.abs(s.vel)<.05)
  await act('engine')
  for(let i=0;i<170;i++)s.tick({throttle:1,hand:0,brake:0,turn:0})
  assert.ok(s.vel>1)
})
test('Jump lands, shoreline switches swimming, shop enforces proximity, passengers exit',async()=>{
  const {s,app,a,act}=session()
  const w=s.walker={x:-1100,z:-295,y:0,step:0,view:0,yaw:0,pitch:0,vertical:4.2}
  for(let i=0;i<30;i++)s.tick({})
  assert.ok(w.lift>.4)
  for(let i=0;i<180;i++)s.tick({})
  assert.equal(w.lift,0)
  w.z=-380;s.tick({});assert.ok(w.swim)
  await act('coat-2');assert.equal(a.jacket,0)
  Object.assign(w,boutique);s.tick({})
  await act('coat-2');assert.equal(a.jacket,2)
  Object.assign(w,{x:2,z:0})
  const car={x:0,z:0,speed:0,yaw:0}
  s.city.traffic={cars:[car]}
  assert.equal(streetAction(s).name,'Ride along');useStreet(app)
  car.x=51.5;car.z=51.5;s.tick({});assert.equal(w.x,51.5)
  useStreet(app);assert.equal(w.ride,null)
})
test('Convoy requires two requests and rejects invalid or stale positions before permitting the coast crossing',()=>{
  const {s}=session()
  s.pair=new RoadPair(0);s.reset(23999,'pair')
  const remote={...s,pair:{requested:true}}
  const car={position:{x:200,y:64,z:-23000},rotation:{x:0,y:0,z:0}}
  const packet=convoyFrame(remote,car,103)
  assert.ok(receiveConvoy(s,packet,104));assert.ok(!s.openRoad)
  s.pair.requested=true
  assert.ok(!receiveConvoy(s,packet,105))
  assert.ok(!receiveConvoy(s,'cv1[1]',105))
  assert.ok(receiveConvoy(s,convoyFrame(remote,car,107),108))
  assert.ok(s.openRoad)
  s.d=GATE-.01;s.vel=10;s.tick({throttle:.2,turn:0,brake:0,hand:0})
  assert.equal(s.frame,cityFrame)
})

import {ridge,ridgeEnd,ridgeY} from '../src/ridge.js'
import {rows,cuts,groundAt,plant,kinds} from '../src/ridge-art.js'
import {padFrame,padMap,W} from '../src/drift-pad.js'
import {waypoint} from '../src/gps.js'
test('Passo Alto maintains lane clearance and joins the west pad in both directions',()=>{
  const {s}=session(),map=s.city
  const world=cityFrame.toWorld(ridgeEnd.x,ridgeEnd.z),pad=padFrame.toWorld(-W,0)
  assert.ok(Math.hypot(world[0]-pad[0],world[1]-pad[1])<.001)
  assert.ok(Math.abs(ridgeY(ridgeEnd.z)+cityFrame.base-padFrame.base)<.001)
  for(let i=0;i<rows.length;i+=7)for(const side of [-1,1]){
    for(const r of cuts)assert.ok(Number.isFinite(groundAt(i,side,r)))
    // Nothing rises above the tarmac inside the rails.
    for(const r of [0,5,9.9])assert.ok(groundAt(i,side,r)<=0)
  }
  // Trees and boulders keep off the road, the same ones on every visit.
  for(const section of [0,20,59]){
    const a=plant(section),b=plant(section)
    assert.deepEqual(a.trees,b.trees)
    for(const list of [a.trees,a.rocks])for(let k=0;k<list.length;k+=8){
      const d=Math.min(...rows.slice(Math.max(0,section*40-3),section*40+44).map(r=>Math.hypot(r.x-list[k],r.z-list[k+2])))
      assert.ok(d>11,[section,k,d].join())
      assert.ok(kinds[list[k+5]])
    }
  }
  for(let i=1;i<ridge.length;i++){
    const p=ridge[i-1],q=ridge[i],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz)
    assert.ok(Math.abs(ridgeY(q.z)-ridgeY(p.z))<len*.14)
    for(let j=0;j<=len;j+=2)for(const side of [-3,3]){
      const x=p.x+(j*dx+side*dz)/len,z=p.z+(j*dz-side*dx)/len
      assert.ok(!map.collide(x,z,1.1,{}),[i,x,z].join(','))
    }
  }
  s.padZone={frame:padFrame,map:padMap([]),drift:true}
  for(const dir of [-1,1]){
    enterZone(s,s.padZone,{x:-W+2,z:dir*3,yaw:-Math.PI/2})
    const route=routeTo(s,sitePin(0))
    assert.deepEqual(route.legs.map(l=>l.area),['pad','city'])
    s.vel=14
    for(let i=0;i<80;i++)s.tick({throttle:0,brake:0,turn:0,hand:0})
    assert.equal(s.frame,cityFrame);assert.ok(s.vel>8)
    assert.deepEqual(routeTo(s,waypoint('pad',{x:-40,z:80})).legs.map(l=>l.area),['city','pad'])
    s.yaw+=Math.PI
    for(let i=0;i<150;i++)s.tick({throttle:.2,brake:0,turn:0,hand:0})
    assert.equal(s.frame,padFrame);assert.equal(s.bodyWear,0)
  }
})

import {fleet,updateFleet} from '../src/transit.js'
import {transport} from '../src/transit-art.js'
import {inspectPanel} from '../src/access-panels.js'
import {Motor,vehicleData} from '../src/motor.js'
import {readFile} from 'node:fs/promises'
import {common} from '../src/light.js'
test('Board shuttle, ride around Ponente, leave on clear ground and check all four fleet meshes',()=>{
  const {s,app}=session()
  const list=s.city.services=fleet(),bus=list[0]
  for(const v of list){
    const {root,wheels}=transport(v.kind)
    assert.equal(wheels.length,v.kind==='Courier'?2:4)
    assert.equal(root.children.length,wheels.length+1)
  }
  const w=s.walker={x:bus.x,z:bus.z+2.5,view:0,yaw:0,y:0,step:0}
  assert.equal(streetAction(s).name,'Board shuttle')
  useStreet(app)
  const stops=new Set()
  for(let i=0;i<3000;i++){
    updateFleet(list,s,.1);s.tick({})
    if(bus.hold>0)stops.add(bus.index)
  }
  assert.equal(stops.size,5)
  assert.equal(w.x,bus.x);useStreet(app);assert.equal(w.ride,null)
})
test('Climb the middle pier, find the cache once, then step off',()=>{
  const {s,c,app,d}=session()
  const w=s.walker={x:-1016,z:-357.8,step:0,view:0,yaw:0,y:0,pitch:.12}
  assert.equal(streetAction(s).name,'Climb')
  useStreet(app)
  for(let i=0;i<145;i++)s.tick({})
  assert.equal(w.deck.x,-1016)
  assert.ok(w.y>=1)
  for(let i=0;i<10;i++)stepLife(c,s,.1,noop,noop)
  assert.equal(d.cash,6750)
  w.view=Math.PI/2
  for(let i=0;i<240;i++)s.tick({moveZ:1})
  assert.equal(w.deck,null);assert.ok(w.y<.04)
})
test('Bonnet and boot hinges return all original shells to their unmodified geometry',async()=>{
  const old=globalThis.fetch
  try{
    globalThis.fetch=async p=>new Response(await readFile(new URL('../public/'+p,import.meta.url)))
    for(const id of [0,1,2]){
      const car=new Motor(await vehicleData(id),{},common,0)
      const original=car.shell.geometry
      for(const side of [-1,1]){
        for(let i=0;i<10;i++)inspectPanel(car,side,.1)
        assert.equal(car.shell.visible,false)
        assert.equal(Math.sign(car.inspection.hinge.rotation.x),-side)
        for(let i=0;i<10;i++)inspectPanel(car,0,.1)
        assert.ok(car.shell.visible)
        assert.equal(car.shell.geometry,original)
      }
    }
  }finally{globalThis.fetch=old}
})
test('Recovery crew reaches a stopped car, charges once, and cancels when the car moves',async()=>{
  const {s,d,c,act}=session()
  s.bodyWear=.7
  await act('dispatch')
  assert.ok(c.responder)
  for(let i=0;i<130;i++)stepLife(c,s,.1,noop,noop)
  assert.equal(d.cash,5650);assert.equal(s.bodyWear,0)
  await act('dispatch')
  s.z+=7;stepLife(c,s,.1,noop,noop)
  assert.equal(c.responder,null);assert.equal(d.cash,5650)
})

import {loans,driveLoan} from '../src/transit.js'
import {CityTraffic} from '../src/city-traffic.js'
test('Loan vehicles can park, reverse, steer and leave the original car behind',()=>{
  for(const car of loans()){
    const {s,app}=session()
    s.city.services=loans().map(v=>v.kind===car.kind?car:v)
    const w=s.walker={x:car.x+1.8,z:car.z,y:0,yaw:0,view:0,step:0,pitch:.12}
    assert.equal(streetAction(s).name,'Drive '+car.label)
    useStreet(app)
    assert.equal(w.ride,car)
    for(let i=0;i<160;i++)s.tick({moveZ:1})
    assert.ok(car.speed>1&&car.z> -283,car.label)
    useStreet(app);assert.equal(w.ride,car)
    for(let i=0;i<30;i++)s.tick({moveX:.4,moveZ:1})
    assert.ok(car.yaw>Math.PI)
    for(let i=0;i<180;i++)s.tick({moveZ:-1})
    assert.ok(car.speed<0)
    for(let i=0;i<210;i++)s.tick({})
    assert.equal(car.speed,0)
    useStreet(app);assert.equal(w.ride,null)
    const old=car.z
    updateFleet(s.city.services,s,.1)
    assert.equal(car.z,old)
    assert.equal(s.x,51.5)
  }
})
test('Loan crosses the causeway and cannot drive through a parked vehicle',()=>{
  const {s}=session(),v=loans()[0]
  Object.assign(v,{x:-675,z:257.5,yaw:Math.PI/2})
  for(let i=0;i<960;i++)driveLoan(s,v,{moveZ:1},1/120)
  assert.ok(v.x> -500)
  for(let i=0;i<600;i++)driveLoan(s,v,{moveZ:-1},1/120)
  assert.ok(v.speed<0)
  Object.assign(s,{x:-700,z:257.5})
  for(let i=0;i<6600;i++)driveLoan(s,v,{moveZ:-1},1/120)
  assert.ok(v.x> -700&&v.x< -697)
})
test('Porto traffic yields to a pedestrian but does not brake for its own passenger',()=>{
  const ai=new CityTraffic(0),car={x:0,z:0,yaw:0,vmax:12}
  const p={x:90,z:90,walker:{x:0,z:-6}}
  assert.equal(ai.gap(car,p),0)
  p.walker.ride=car
  assert.equal(ai.gap(car,p),12)
})
test('Marina routes require the matching vehicle at rest and never advance the story',()=>{
  const {s,c,a,d}=session()
  for(let i=9;i<runs.length;i++){
    const [,path,pay,,,kind]=runs[i],before=d.cash
    assert.ok(accept(c,i))
    const v=loans().find(v=>v.kind===kind)
    for(const index of path){
      const {x,z}=sites[index],stage=a.run.stage
      if(index!==11)Object.assign(v,{x,z})
      s.walker={x,z,ride:{...v,kind:'other'}}
      stepLife(c,s,.1,noop,noop)
      assert.equal(a.run.stage,stage)
      s.walker.ride=v;v.speed=4
      stepLife(c,s,.1,noop,noop)
      assert.equal(a.run.stage,stage)
      v.speed=0
      stepLife(c,s,.1,noop,noop)
      assert.deepEqual(new Career(c.storage).data.life.run,a.run)
    }
    assert.equal(d.cash,before+pay);assert.equal(a.story,0);assert.equal(a.run,null)
  }
})
test('Return parked loans respects a blocked bay and the active driver',async()=>{
  const {s,act}=session()
  const [bike,bus]=s.city.services=loans()
  const {x,z}=bike
  bike.x=-1000
  s.walker={x,z}
  await act('returnLoans')
  assert.equal(bike.x,-1000)
  s.walker={x:bus.x,z:bus.z,ride:bus}
  await act('returnLoans')
  assert.equal(bike.x,-1000)
  s.walker=null
  await act('returnLoans')
  assert.equal(bike.x,x)
})
test('Cars yield on a zebra crossing and move again after it clears',()=>{
  const traffic=new CityTraffic(0),actor={x:0,z:-6,lane:{signal:0},wait:false}
  const s={x:80,z:70,city:{crowd:[actor]}},car={x:0,z:0,yaw:0,vmax:12}
  traffic.update(.01,0,s)
  assert.equal(traffic.gap(car,s),0)
  actor.wait=true
  traffic.update(.01,1,s)
  assert.equal(traffic.gap(car,s),12)
})

import {neonFrame,buildDistrict,neonMap} from '../src/neon-district.js'
import {seam} from '../src/zone-tunnel.js'
function driving(kind,x,z,yaw,area='city'){
  const {s,app}=session()
  s.trafficEnabled=false
  s.padZone={frame:padFrame,map:padMap([]),drift:true}
  s.neonZone={frame:neonFrame,map:neonMap(buildDistrict())}
  const v=loans().find(o=>o.kind===kind)
  s.city.services=[v]
  const zone=s[area+'Zone']
  if(area!=='city')enterZone(s,zone,{x:-50,z:70,yaw:0})
  Object.assign(v,{x,z,yaw,area,speed:10})
  s.walker={ride:v,x,z,yaw,view:yaw,pitch:.25,pace:0,y:0,step:0}
  const run=n=>{for(let i=0;i<n;i++)s.tick({moveZ:1})}
  return {s,app,v,run}
}
test('All four loans change frames both ways at the tunnel, west pad and road gates',()=>{
  const gate=buildCity().tunnel
  for(const {kind} of loans()){
    for(const [x,z,yaw,from,to] of [
      [gate.x,seam(gate)+2,0,'city','neon'],
      [ridgeEnd.x-2,ridgeEnd.z,Math.PI/2,'city','pad'],
      [-1.5,-114,0,'pad','road'],
      [gate.x,gate.wall*-1-3,Math.PI,'city','road']
    ]){
      const {s,v,run}=driving(kind,x,z,yaw,from)
      const before=s.frame.toWorld(s.x,s.z)
      run(75)
      assert.equal(s.frame?.name??'road',to,kind+' '+from+' '+to+' '+v.x+' '+v.z)
      assert.equal(s.walker.ride,v)
      assert.equal(v.area,to)
      v.speed=0
      for(let i=0;i<410;i++)s.tick({moveZ:-1})
      assert.equal(s.frame?.name,from,kind+' returning from '+to)
      const after=s.frame.toWorld(s.x,s.z)
      assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])<.001)
    }
  }
})

import {convoyInfo,receiveInfo} from '../src/convoy.js'
import {Duo} from '../src/duo.js'
import {approaching} from '../src/people.js'
import {NeonTraffic} from '../src/neon-traffic.js'
import {displayFleet} from '../src/transit-art.js'
test('A second driver can follow across zones or copy an explicitly shared GPS pin',async()=>{
  const a=session(),b=session(),p=a.s.pair=new RoadPair(0),q=b.s.pair=new RoadPair(1)
  p.requested=q.requested=true
  const car={position:{x:20,y:3,z:-200},rotation:{x:0,y:0,z:0}}
  const send=(from,to,t)=>receiveConvoy(to,convoyFrame(from,car,t),t)
  assert.ok(send(a.s,b.s,100)&&send(b.s,a.s,100))
  const pin=sitePin(0)
  const hidden=convoyInfo(a.s,pin,101)
  assert.ok(receiveInfo(b.s,hidden,101));assert.equal(q.info.pin,null)
  assert.ok(!receiveInfo(b.s,hidden,102))
  assert.ok(!receiveInfo(b.s,'cv2[102,0,0,0,0,500,1,1,0]',102))
  p.share=true;p.suspended=true
  a.s.walker={x:-728,z:-257,ride:{loan:true,kind:'Freight'}}
  assert.ok(receiveInfo(b.s,convoyInfo(a.s,pin,102),102))
  assert.equal(q.info.kind,'Freight');assert.equal(q.info.paused,1)
  const duo=new Duo(b.app,true)
  b.app.hud.setWaypoint=p=>b.app.hud.target=p
  await duo.act('meet')
  assert.equal(b.app.hud.target.x,pin.x)
  await duo.act('follow')
  assert.equal(b.app.hud.target.name,'Convoy driver')
  assert.ok(routeTo(b.s,q.tracking).meters>500)
  a.s.frame=neonFrame;a.s.walker={x:0,z:70}
  assert.ok(receiveInfo(b.s,convoyInfo(a.s,null,103),103))
  assert.ok(duo.trackFriend())
  assert.equal(b.app.hud.target.area,'neon')
  assert.equal(q.info.pin,null)
  await duo.act('follow');assert.equal(b.app.hud.target,null)
})
test('Pedestrians identify approaching and reversing cars, and Neon drivers wait for crossings',()=>{
  const car={x:0,z:0,yaw:0,vel:12,vmax:16}
  assert.ok(approaching(car,0,-14))
  assert.ok(!approaching(car,4,-10))
  assert.ok(!approaching(car,0,6))
  car.vel=-6
  assert.ok(approaching(car,1,7))
  const ai=new NeonTraffic(0),p={x:60,z:0,crowd:[{x:0,z:-6,lane:{signal:1},wait:false}]}
  assert.equal(ai.gap(car,p),0)
  p.crowd[0].wait=true
  assert.equal(ai.gap(car,p),16)
})
test('Loan meshes use world coordinates and stay accessible when parked in Neon',()=>{
  const {s,v,app,run}=driving('Freight',0,70,0,'neon')
  v.speed=0
  const model=transport(v.kind,true)
  displayFleet([model],[v],v,s)
  const [x,z]=neonFrame.toWorld(v.x,v.z)
  assert.equal(model.root.position.x,x);assert.equal(model.root.position.z,z)
  useStreet(app);assert.equal(s.walker.ride,null)
  assert.equal(streetAction(s).car,v)
  useStreet(app);run(2);assert.equal(s.walker.ride,v)
})

import {loanEngine} from '../src/transit.js'
test('Loan engines idle, climb through the gears and stay finite',()=>{
  for(const v of loans()){
    const at=(speed,gas)=>{const p=new Float32Array(40);loanEngine({...v,speed,gas},p);assert.ok(p.every(Number.isFinite));return p[0]}
    assert.ok(at(v.limit*.19,1)>at(0,0)*1.5);assert.ok(at(v.limit,1)<6000)
  }
})
