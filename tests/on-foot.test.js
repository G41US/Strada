import test from 'node:test'
import assert from 'node:assert/strict'
import {Drive} from '../src/drive.js'
import {buildCity,line} from '../src/city-map.js'
import {cityFrame} from '../src/city-link.js'
import {neonMap,neonFrame,buildDistrict} from '../src/neon-district.js'
import {enterZone,toggleWalk} from '../src/city-drive.js'
import {atDoor,walkBlock} from '../src/on-foot.js'
import {TouchDeck} from '../src/touch.js'

const tick=(s,n,v)=>{for(let i=0;i<n;i++)s.tick(v)}
function town(neon=false,yaw=0){
  const s=new Drive(),p=neon?0:line(4)
  const zone=neon?{map:neonMap(buildDistrict()),frame:neonFrame}:{map:buildCity(),frame:cityFrame}
  enterZone(s,zone,{x:p,z:p,yaw})
  return s
}
for(const neon of [false,true])test('Exit and enter at the driver’s door in '+(neon?'Kabukichō-9':'Porto Sera'),()=>{
  const s=town(neon,1.2),events=[]
  const {x,z}=s
  s.event=(kind,data)=>{if(kind==='walk')events.push(data)}
  assert(toggleWalk(s))
  assert(s.walker.seated)
  tick(s,60,{moveZ:1,run:1})
  assert(s.walker.bend>0&&s.walker.bend<1)
  assert(!toggleWalk(s))
  tick(s,100)
  assert(atDoor(s))
  assert.equal(s.walker.bend,0)
  assert.deepEqual(events,[true])
  tick(s,48,{moveZ:1})
  assert(toggleWalk(s))
  tick(s,15)
  assert(s.walker.pace>0)
  tick(s,100)
  assert(s.walker.reach>0)
  tick(s,120)
  assert.equal(s.walker,null)
  assert.deepEqual(events,[true,false])
  assert(Math.hypot(s.x-x,s.z-z)<.01)
})
test('Movement is camera relative, diagonal speed is capped and the car stays solid',()=>{
  const s=town()
  toggleWalk(s);tick(s,155)
  const w=s.walker,{x,z}=w
  w.view=-Math.PI/2
  tick(s,120,{moveZ:1,moveX:1,run:1})
  assert(Math.abs(Math.hypot(w.x-x,w.z-z)-4.4)<1e-5)
  assert(w.x<x&&w.z<z)
  assert(!atDoor(s)&&!toggleWalk(s))
  tick(s,120,{moveZ:-1,moveX:-1,run:1})
  assert(atDoor(s))
  tick(s,80,{moveZ:-1,run:1})
  assert(s.x-w.x>=s.car.edge+.319)
  assert.equal(w.view,-Math.PI/2)
})
test('No exit while moving, wrecked or blocked. No entry across the roof.',()=>{
  const s=town()
  s.sideVel=2;assert(!toggleWalk(s))
  s.sideVel=0;s.wrecked=true;assert(!toggleWalk(s))
  s.wrecked=false
  const collide=s.city.collide
  s.city.collide=()=>({depth:1})
  assert.match(walkBlock(s),/blocked/)
  assert(!toggleWalk(s))
  s.city.collide=collide
  toggleWalk(s);tick(s,160)
  s.walker.x=s.x+1.55
  assert(!toggleWalk(s))
})
test('Independent fingers can move and run. Cancellation recentres the stick.',()=>{
  const node=hold=>({dataset:{hold},setPointerCapture(){},classList:{toggle(){}},
    style:{setProperty(){},removeProperty(){}},
    getBoundingClientRect:()=>({width:100,height:100,left:0,top:0})})
  const deck=new TouchDeck({})
  deck.begin({pointerId:1,clientX:50,clientY:50},node('move'))
  deck.begin({pointerId:2},node('run'))
  deck.move({pointerId:1,clientX:50,clientY:-50})
  const read=()=>{const v={turn:0,moveX:0,moveZ:0,run:0};deck.read(v);return v}
  assert.deepEqual(read(),{turn:0,moveX:0,moveZ:1,run:1})
  deck.end(1)
  assert.equal(read().moveZ,0)
  assert.equal(read().run,1)
  deck.clear()
  assert.equal(read().run,0)
})

test('Third-person camera follows the view while the player turns independently',async()=>{
  const [{Renderer},T]=await Promise.all([import('../src/renderer.js'),import('three')])
  const s=town(),r=Object.create(Renderer.prototype)
  let yaw
  Object.assign(r,{camera:new T.PerspectiveCamera(62,2),car:new T.Group(),
    camIndex:0,cityYaw:0,camZone:s.frame,look:{enabled:false,rear:false},
    avatar:{mesh:{},pose:(_,facing)=>{yaw=facing}},peopleTime:{value:0},
    u:{eyePos:{value:new T.Vector3()}},cockpit:{root:{},update(){}}})
  toggleWalk(s)
  for(let i=0;i<160;i++){
    s.tick()
    r.positionCamera(s,null)
    assert(r.camera.matrixWorld.elements.every(Number.isFinite))
  }
  const rot=r.camera.quaternion.clone(),start=yaw
  tick(s,30,{moveX:-1})
  r.positionCamera(s,null)
  assert(r.camera.quaternion.angleTo(rot)<1e-5)
  assert(Math.abs(yaw-start)>1.4)
  tick(s,20,{pan:1})
  r.positionCamera(s,null)
  assert(r.camera.quaternion.angleTo(rot)>.35)
  assert(atDoor(s))
  r.camIndex=4
  toggleWalk(s)
  for(let i=0;i<200;i++){
    s.tick()
    r.positionCamera(s,null)
    assert(r.camera.matrixWorld.elements.every(Number.isFinite))
  }
  assert.equal(s.walker,null)
  assert(r.cockpit.root.visible)
})

test('Controller B toggles once per press, sticks move and look, A runs',async t=>{
  const {Input}=await import('../src/input.js')
  const s=town()
  const pad={connected:true,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({value:0}))}
  const old=Object.getOwnPropertyDescriptor(globalThis,'addEventListener')
  const oldPads=Object.getOwnPropertyDescriptor(navigator,'getGamepads')
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'addEventListener',old)
    else delete globalThis.addEventListener
    if(oldPads)Object.defineProperty(navigator,'getGamepads',oldPads)
    else delete navigator.getGamepads
  })
  globalThis.addEventListener=()=>{}
  navigator.getGamepads=()=>[pad]
  const app={state:s,prefs:{},menu:{page:''},audio:{start(){}},action(name){
    assert.equal(name,'walk')
    toggleWalk(s)
  }}
  const input=new Input(app)
  pad.buttons[1].value=1
  for(let i=0;i<165;i++)s.tick(input.read())
  assert(atDoor(s))
  pad.buttons[1].value=0
  pad.axes=[0,-1,.65,0];pad.buttons[0].value=1
  for(let i=0;i<15;i++)s.tick(input.read())
  assert(s.walker.view>.1&&s.walker.pace>4.3)
  pad.buttons[1].value=1
  for(let i=0;i<220;i++)s.tick(input.read())
  assert.equal(s.walker,null)
})
