import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guidance,pathPoints,routeTo,waypoint} from '../src/gps.js'
import {town,approach,shore} from '../src/san-lupo.js'
import {line,BLOCKS} from '../src/city-map.js'
import {roadPoint} from '../src/route.js'
import {GATE} from '../src/city-link.js'
import {TUNNEL} from '../src/neon-district.js'

const at=(x,z,name='city')=>({city:{},frame:{name},x,z,yaw:0})
const areas=r=>r.legs.map(l=>l.area)
const near=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' versus '+b)
const pin=(x,z)=>waypoint('city',{x,z})
test('San Lupo uses the bridge and a waterfront street, in both directions',()=>{
  const p=town(-143,75),a=at(line(3),line(3)),target=pin(p.x,p.z)
  const to=routeTo(a,target),back=routeTo(at(p.x,p.z),pin(a.x,a.z))
  near(to.meters,back.meters)
  near(to.meters,5*103+line(0)-shore+143+75)
  for(const r of [to,back]){
    const pts=pathPoints(r.legs[0])
    assert.ok(pts.some(q=>q.x===approach&&q.z===shore))
    assert.ok(pts.some(q=>q.x===approach&&q.z===line(0)))
    assert.equal(r.walk,false)
  }
})
test('recalculates a missed right turn without moving the waypoint',()=>{
  const t=pin(line(5),line(4))
  const before=at(line(4),line(4)+39),after=at(line(4),line(4)-12)
  const r=routeTo(before,t)
  assert.equal(guidance(before,r,String),'Right · 39')
  near(r.meters,142)
  const missed=routeTo(after,t)
  near(missed.meters,115)
  assert.equal(missed.target,t)
  assert.equal(guidance(after,missed,String),'Turn around')
  assert.equal(routeTo(at(t.x,t.z),t).arrived,true)
})
test('projects taps on a city block, refuses open water and follows the same street directly',()=>{
  const t=pin(line(2)+16,0)
  near(t.x,line(2))
  near(routeTo(at(line(2)+3,22),t).meters,22)
  assert.equal(pin(0,-706),null)
  assert.equal(waypoint('neon',{x:-57,z:1}).z,0)
})
test('guides the last leg to the piazza on foot, never declaring arrival below the stairs',()=>{
  const t=waypoint('city',town(0,225)),p=town(0,84),s=at(p.x,p.z)
  const r=routeTo(s,t)
  assert.equal(r.walk,true)
  assert.equal(guidance(s,r,String),'Continue on foot')
  assert.equal(r.arrived,false)
  s.walker=town(0,224)
  assert.equal(routeTo(s,t).arrived,true)
})
test('the tunnel joins separate plans and drops the completed leg after crossing',()=>{
  const t=waypoint('neon',{x:105,z:70}),s=at(line(BLOCKS),0)
  const r=routeTo(s,t)
  assert.deepEqual(areas(r),['city','neon'])
  assert.equal(r.legs[0].points.at(-1).x,line(BLOCKS))
  near(r.legs[1].points[0].z,TUNNEL.wall+320)
  near(r.meters,473+640+TUNNEL.wall-70+105)
  assert.deepEqual(areas(routeTo(at(0,205,'neon'),t)),['neon'])
  assert.deepEqual(areas(routeTo(at(0,205,'neon'),pin(approach,shore))),['neon','city'])
})
test('pad, mountain spline, two-way coast gate and reversed road sections',()=>{
  const pad=at(-40,80,'pad'),r=routeTo(pad,pin(approach,shore))
  assert.deepEqual(areas(r),['pad','road','city'])
  near(r.legs[1].meters,GATE)
  const t=waypoint('road',roadPoint(7256))
  near(t.d,7256)
  assert.deepEqual(areas(routeTo(at(0,0),t)),['city','road'])
  const back=routeTo({d:8192,l:1,yaw:0},t)
  near(back.meters,936)
  const pts=pathPoints(back.legs[0])
  near(pts.at(-1).x,t.x)
  near(pts.at(-1).z,t.z)
  assert.ok(pts.length>110)
  assert.deepEqual(areas(routeTo({d:55,l:0,yaw:0},waypoint('pad',pad))),['road','pad'])
})
