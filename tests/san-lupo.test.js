import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildCity,line,HALF} from '../src/city-map.js'
import {cityFrame} from '../src/city-link.js'
import {Drive} from '../src/drive.js'
import {enterZone,toggleWalk} from '../src/city-drive.js'
import {readSurvey} from '../src/bridges.js'
import {viaduct} from '../src/san-lupo-bridge.js'
import {town,local,approach,gate,quay,height,terrace,avenues,streets} from '../src/san-lupo.js'
const city=buildCity()
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' != '+b)
test('Bridge begins on the second avenue and both lanes reach San Lupo',()=>{
  near(line(1),approach);near(gate,-HALF)
  for(const x of [approach-2,approach+2]){
    let last=0
    for(let z=gate+5;z>=-970;z-=.5){
      assert.equal(city.collide(x,z,1.02),null)
      const y=height(x,z)
      assert.ok(y<=last+.001&&y>=last-.062)
      last=y
    }
    near(last,quay)
  }
  for(const x of [approach-6,approach+6])assert.ok(city.collide(x,-747,1.02))
  assert.ok(city.collide(approach+30,gate,1.02))
})
test('Harbour roads connect around the ferry and protect the quays',()=>{
  const hit=(u,v,r=1.02)=>{const {x,z}=town(u,v);return city.collide(x,z,r)}
  for(const u of avenues)for(let v=0;v<=75;v++)assert.ok(!hit(u,v))
  for(const v of streets)for(let u=-143;u<=143;u++){
    assert.ok(!hit(u,v));const {x,z}=town(u,v)
    near(height(x,z),quay);near(local(x,z).u,u)
  }
  for(const [u,v] of [[40,19],[14,40],[68,45],[-155,43],[155,43],[35,89],[-34,14],[0,89]])assert.ok(hit(u,v))
  let last=quay
  for(let v=75;v<228;v+=.2){
    assert.ok(!hit(0,v,.32))
    const p=town(0,v),y=height(p.x,p.z)
    assert.ok(y>=last-.001&&y-last<.13);last=y
  }
  near(last,terrace)
})
test('Player can drive across the lake, walk and drive back',()=>{
  const s=new Drive()
  enterZone(s,{map:city,frame:cityFrame},{x:approach+2,z:-465,yaw:0})
  for(const dir of [-1,1]){
    s.yaw=dir===-1?0:Math.PI
    const goal=dir===-1?-968:-460
    for(let i=0;i<6000&&dir*(s.z-goal)<0;i++){s.vel=18;s.tick()}
    assert.ok(Math.abs(s.z-goal)<.5)
    near(s.x,approach+2)
    s.vel=0
    assert.ok(toggleWalk(s));for(let i=0;i<180;i++)s.tick()
    assert.ok(s.walker&&!s.walker.transfer)
    assert.ok(toggleWalk(s));for(let i=0;i<180;i++)s.tick()
    assert.equal(s.walker,null)
  }
})
test('Bridge uses the actual PNT5 stone viaduct without altering the original',()=>{
  const raw=readFileSync(new URL('../public/models/bridges.bin',import.meta.url))
  const original=readSurvey(Uint8Array.from(raw[0]===31?gunzipSync(raw):raw).buffer,null).root
  const first=original.getObjectByName('Viaduct 2896').children[0].geometry
  const before=first.attributes.position.array.slice()
  const clone=viaduct(original,cityFrame.base)
  assert.deepEqual(first.attributes.position.array,before)
  assert.equal(clone.children.length,original.children[1].children.length*2)
  for(const obj of clone.children){
    const g=obj.geometry
    assert.ok(g.index.count>0&&g.attributes.position.array.every(Number.isFinite))
  }
})
test('Tour assistance follows the quay and gravity acts along the deck',()=>{
  const run=yaw=>{
    const s=new Drive()
    enterZone(s,{map:city,frame:cityFrame},{x:approach,z:-660,yaw})
    s.vel=12
    for(let i=0;i<90;i++)s.tick()
    return s.vel
  }
  assert.ok(run(0)>run(Math.PI)+1)
  near(city.roadHeading(approach,-800),0)
  near(city.roadHeading(approach,-970),-Math.asin(.28))
})

test('The eastern tunnel and the San Lupo crossing are distinct routes',()=>{
  assert.equal(city.link(line(9),gate+3),'neon')
  for(const z of [gate+2,gate-2,-710,-970])assert.equal(city.link(approach,z),null)
})
