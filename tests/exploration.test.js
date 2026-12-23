import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildCity,line} from '../src/city-map.js'
import {cityFrame} from '../src/city-link.js'
import {eastGate,eastLand,eastX,gate,deck,height,town} from '../src/san-lupo.js'
import {buildDistrict,neonMap,CROSS,RING,NORTH} from '../src/neon-district.js'
import {readSurvey} from '../src/bridges.js'
import {viaduct} from '../src/san-lupo-bridge.js'
import {venues,insideVenue,roomCamera} from '../src/venues.js'
import {venueShell,addVenues,streamVenues} from '../src/venue-art.js'
import {moveWalker} from '../src/on-foot.js'
import {routeTo,waypoint} from '../src/gps.js'

const maps={city:buildCity(),neon:neonMap(buildDistrict())}
const state=(name,p)=>({frame:{name},city:maps[name],...p})
test('Levante reaches the quay with clear lanes, side rails and continuous height',()=>{
  assert.equal(line(2),eastGate)
  for(let z=gate;z>eastLand.z;z-=.5){
    for(const dx of [-2,2]){
      assert.equal(maps.city.collide(eastX(z)+dx,z,1.02),null)
      assert.equal(height(eastX(z)+dx,z),deck(z))
    }
    if(z<gate-2&&z>eastLand.z+3)assert.ok(maps.city.collide(eastX(z)+6,z,1.02))
  }
  const raw=readFileSync('public/models/bridges.bin')
  const original=readSurvey(Uint8Array.from(raw[0]===31?gunzipSync(raw):raw).buffer,null).root
  const spans=viaduct(original,cityFrame.base,true)
  assert.ok(spans.children.length>0)
  for(const m of spans.children)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
})
test('GPS chooses the shorter Levante crossing for the east quay in either direction',()=>{
  const a={x:line(3),z:line(3)},p=town(143,75)
  for(const [from,to] of [[a,p],[p,a]]){
    const route=routeTo(state('city',from),waypoint('city',to))
    assert.ok(Math.abs(route.meters-1079.893)<.01)
    assert.ok(route.legs[0].points.some(q=>q.x===eastLand.x&&q.z===eastLand.z))
  }
})
test('The five former dead ends and lantern alley connect to the waterfront loop',()=>{
  const clear=(x,z)=>assert.equal(maps.neon.collide(x,z,1.02),null,x+' / '+z)
  for(let x=-RING;x<RING;x+=.5){
    for(const z of [NORTH,...CROSS])clear(x,z)
    if(x<0)clear(x,0)
  }
  for(let z=NORTH;z<=CROSS[1];z+=.5)for(const x of [-RING,0,RING])clear(x,z)
  const route=routeTo(state('neon',{x:RING,z:67}),waypoint('neon',{x:RING,z:-67}))
  assert.equal(route.meters,134)
})
for(const v of venues.filter(v=>v.kind!=='fuel'))test(v.name+' has a physical door, a solid rear wall and an on-foot GPS arrival',()=>{
  const door=waypoint(v.area,v)
  door.venue=v
  const s=state(v.area,{x:v.x+10*v.s,z:v.z+10*v.c,yaw:-v.yaw})
  assert.ok(!routeTo(s,door).arrived)
  const w=s.walker={x:v.x+3*v.s,z:v.z+3*v.c,y:v.y,view:-v.yaw,yaw:-v.yaw,pitch:.1,step:0}
  const walk=(moveZ,n)=>{for(let i=0;i<n;i++)moveWalker(s,{moveZ},1/60,.15)}
  walk(1,180)
  assert.equal(insideVenue(v.area,w),v)
  assert.ok(routeTo(s,door).arrived)
  assert.ok(s.city.collide(v.x,v.z,1.02))
  assert.ok(s.city.collide(v.x+(v.depth+.2)*v.s,v.z+(v.depth+.2)*v.c,.32))
  assert.ok(roomCamera(v.area,{...w,view:w.view+Math.PI},7)<7)
  walk(-1,180)
  assert.ok(!insideVenue(v.area,w))
  assert.ok(venueShell(v).geometry.attributes.position.array.every(Number.isFinite))
})

for(const v of venues.filter(v=>v.price))test(v.name+' cannot be entered from any side while locked, and opens once owned',()=>{
  const enter=(dx,dz,view)=>{
    const s=state('city',{x:v.x+40,z:v.z+40,yaw:0}),w=s.walker={x:v.x+dx,z:v.z+dz,y:v.y,view,yaw:view,pitch:.1,step:0}
    for(let i=0;i<900;i++){moveWalker(s,{moveZ:1},1/60,.15);if(insideVenue('city',w))return true}
    return false
  }
  maps.city.locked=[v]
  try{
    for(let x=-12;x<=15;x+=.5){assert.ok(!enter(x,5,0),'front '+x);assert.ok(!enter(x,-15,Math.PI),'rear '+x)}
    for(let z=-12;z<=4;z+=.5){assert.ok(!enter(-14,z,Math.PI/2),'left '+z);assert.ok(!enter(17,z,-Math.PI/2),'right '+z)}
  }finally{delete maps.city.locked}
  assert.ok(enter(0,3,0))
})
test('Every home for sale registers a lockable door',()=>{
  const src=readFileSync(new URL('../src/venue-art.js',import.meta.url),'utf8')
  assert.ok(src.indexOf('userData.gates.push')<src.indexOf('v.shell===false&&!v.sign'))
})
test('Furnished buildings load within reach, unload behind the player and survive leaving mid-load',async t=>{
  const old=globalThis.document
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
  t.after(()=>{globalThis.document=old})
  const root=new T.Group(),v=venues.find(v=>v.model==='house'),asked=[]
  addVenues(root,'city',()=>Object.assign(new T.Group(),{setParked(){},pose(){}}))
  const load=name=>{asked.push(name);return Promise.resolve(Object.assign(new T.Group(),{name:'model'}))}
  const held=()=>root.children.find(g=>g.name===v.name).children.filter(o=>o.name==='model').length
  const near={x:v.x,z:v.z+20},far={x:v.x+5000,z:v.z}
  streamVenues('city',near,load);await 0;await 0
  assert.equal(held(),1);assert(asked.includes('house')&&asked.length<6)
  streamVenues('city',near,load);assert.equal(asked.filter(n=>n==='house').length,1)
  streamVenues('city',far,load);assert.equal(held(),0)
  streamVenues('city',near,load);streamVenues('city',null,load);await 0;await 0
  assert.equal(held(),0)
})
test('Only the junction itself lends a car the mountain road height',async()=>{
  const {roadBlend,cityFrame:f}=await import('../src/city-link.js')
  const at=f.fromRoad(f.edge,0,0),middle=roadBlend(f,at.x,at.z)
  assert(middle.w>.99&&Math.abs(middle.l)<.1)
  const near=f.fromRoad(f.edge,7,0);assert(roadBlend(f,near.x,near.z).w>.9)
  for(let x=-1700;x<420;x+=2)for(let z=-1300;z<300;z+=3){
    const {w,l}=roadBlend(f,x,z)
    if(w)assert(Math.abs(l)<=20&&Math.hypot(x-at.x,z-at.z)<40,'height jump at '+x+','+z)
  }
})
