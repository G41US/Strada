import {ridge} from './ridge.js'
import {drawWest} from './ponente.js'
import {venues as originalVenues} from './venues.js'
import {addresses} from './studio/quarter.js'
const venues=[...originalVenues,...addresses]
// The atlas and both HUD views project the same physical frames. Nothing
// in the drawing code moves a district to make it fit on the screen.
import {cityFrame,GATE} from './city-link.js'
import {padFrame} from './drift-pad.js'
import {neonFrame,RING} from './neon-district.js'
import {line,HALF,BLOCKS} from './city-map.js'
import {approach,eastPath,town,avenues,streets} from './san-lupo.js'
import {boreLength} from './zone-tunnel.js'
import {roadPoint,bridges,tunnels,CHUNK} from './route.js'
import {cartography,chartPaths} from './chart.js'
import {areaOf,position,waypoint,roadLine} from './gps.js'
import {drawLeg,pin,stroke} from './gps-ink.js'

const frames={pad:padFrame,city:cityFrame,neon:neonFrame}
const pt=(x,z)=>({x,z})
export function worldPoint(area,p){
  const f=frames[area]
  return f?pt(...f.toWorld(p.x,p.z)):p
}
export function playerMark(s){
  const area=areaOf(s),p=position(s)
  return {...worldPoint(area,p),yaw:(p.view??p.yaw)+(frames[area]?.heading??0)}
}
export function nearestPin(p,tolerance){
  let best
  for(const area of ['city','neon','pad','road']){
    const f=frames[area],local=f?pt(...f.toLocal(p.x,p.z)):p
    const q=waypoint(area,local,tolerance)
    if(q&&(!best||q.gap<best.gap))best=q
  }
  return best
}
function local(c,area){
  const f=frames[area]
  if(f){c.translate(...f.toWorld(0,0));c.rotate(f.heading)}
}
export const tunnelPoint=pt(line(BLOCKS),-HALF-boreLength/2)
const cityCenter=worldPoint('city',pt(0,0))
const roadEnd=roadPoint(GATE)
const land=new Map()
function relief(c,s,z,r,chart){
  // Use the original shoreline and contours near the current viewport.
  // At overview scale the survey detail is smaller than one pixel.
  if(s<.13||z+r<roadEnd.z||z-r>0)return
  const lo=Math.max(0,Math.floor((-z-r-480)/CHUNK))
  const hi=Math.min(GATE/CHUNK-1,Math.ceil((-z+r+1650)/CHUNK))
  c.save()
  const water=new Path2D()
  let first,last
  c.lineWidth=.65/s
  for(let i=lo;i<=hi;i++){
    if(Math.abs(roadPoint(i*CHUNK).z-z)>r+380)continue
    if(!land.has(i))land.set(i,chartPaths(cartography(i)))
    const tile=land.get(i),a=tile.shore
    c.strokeStyle='#f6ecc83d';c.stroke(tile.contour)
    c.strokeStyle='#6eb6c5a6';c.stroke(tile.creek)
    first??=a[1];last=a.at(-1)
    for(let j=0;j<a.length;j+=2)water.lineTo(a[j],a[j+1])
  }
  if(first!=null){
    c.strokeStyle='#a6dde781';c.stroke(water)
    water.lineTo(-9000,last);water.lineTo(-9000,first);water.closePath()
    c.fillStyle='#245562';c.fill(water)
  }
  while(land.size>160)land.delete(land.keys().next().value)
  if(s>.26)for(const b of chart?.structures??[]){
    if(Math.abs(b.a.z-z)<r+30)stroke(c,[b.a,b.b],'#efe4cc77',b.width)
  }
  c.restore()
}
function street(c,points,s,width,colour='#bec4c5'){
  stroke(c,points,'#101a21',Math.max(width+3,4.6/s))
  stroke(c,points,colour,Math.max(width,2.8/s))
}
function districts(c,game,s,center,r){
  if(Math.abs(center.z-cityCenter.z)<r+1700){
    c.save();local(c,'city')
    const a=line(BLOCKS),b=line(0)
    c.beginPath();c.moveTo(-9000,HALF+20);c.lineTo(-HALF,HALF+20)
    c.lineTo(-HALF,-HALF);c.lineTo(110,-HALF)
    c.bezierCurveTo(-70,-630,80,-1050,-265,-1010)
    c.bezierCurveTo(-675,-900,-550,-1600,-1220,-1350)
    c.lineTo(-9000,-1350);c.closePath();c.fillStyle='#245562';c.fill()
    c.fillStyle='#37444b';c.fillRect(-HALF,-HALF,2*HALF,2*HALF)
    const close=s>=.14
    if(!close)drawWest(c)
    if(close){
      game.cityZone.map.plan.draw(c)
      if(s>.32){
        c.fillStyle='#e8e3d34b'
        for(const block of game.cityZone.map.blocks)for(const q of block.items)
          c.fillRect(q.x0,q.z0,q.x1-q.x0,q.z1-q.z0)
      }
    }
    for(let i=0;i<=BLOCKS;i++){
      if(s<.09&&i!==2&&i!==1&&i!==BLOCKS&&i!==0)continue
      const n=line(i)
      stroke(c,[pt(n,b),pt(n,a)],'#c7cccb',Math.max(12,1.8/s))
      stroke(c,[pt(b,n),pt(a,n)],'#c7cccb',Math.max(12,1.8/s))
    }
    stroke(c,[pt(a,a),pt(a,HALF-2.4)],'#c7cccb',14)
    street(c,[pt(approach,b),town(0,0)],s,11,'#ffcf75')
    street(c,eastPath,s,11,'#ffcf75')
    for(const u of avenues)stroke(c,[town(u,0),town(u,75)],'#d9dcda',11)
    for(const v of streets)stroke(c,[town(-143,v),town(143,v)],'#d9dcda',12)
    c.save();c.setLineDash([3/s,3/s]);stroke(c,[town(0,75),town(0,225)],'#ffd16e',3/s);c.restore()
    c.restore()
    c.save();local(c,'neon')
    if(close)game.neonZone.map.plan.draw(c)
    stroke(c,[pt(-RING,0),pt(0,0)],'#b8adb9',Math.max(4.8,1.5/s))
    for(const q of game.neonDistrict.roads){
      const x=(q.x0+q.x1)/2,z=(q.z0+q.z1)/2
      stroke(c,q.x1-q.x0>q.z1-q.z0?[pt(q.x0,z),pt(q.x1,z)]:[pt(x,q.z0),pt(x,q.z1)],'#ded1e4',Math.max(13,2.6/s))
    }
    c.restore()
    c.save();local(c,'city')
    const tube=[pt(a,b),pt(a,-HALF-boreLength)]
    street(c,tube,s,17,'#b5c1c9')
    c.setLineDash([7/s,5/s]);stroke(c,tube,'#4f5965',Math.max(10,1.6/s))
    c.setLineDash([])
    for(const z of [-HALF,-HALF-boreLength]){
      const l=Math.max(12,5/s)
      stroke(c,[pt(a-l,z),pt(a+l,z)],'#ffc456',Math.max(4,2.6/s))
    }
    c.restore()
  }
  if(Math.abs(center.z)<r+300){
    c.save();local(c,'pad')
    game.padZone.map.plan.draw(c)
    stroke(c,[pt(0,-90),pt(0,-116)],'#c7cccb',10)
    c.restore()
  }
}
export function drawWorld(c,game,s,center,r,chart,road=true){
  c.save()
  if(road&&center.z+r>roadEnd.z-100&&center.z-r<100){
    relief(c,s,center.z,r,chart)
    const line=roadLine().filter(p=>Math.abs(p.z-center.z)<r+20)
    street(c,line,s,8.5,'#ecede4')
    if(s>.08){
      for(const [a,b] of bridges)stroke(c,roadLine().slice(a/8,b/8+1),'#ffca68',Math.max(7,3/s))
      c.setLineDash([7/s,5/s])
      for(const [a,b] of tunnels)stroke(c,roadLine().slice(a/8,b/8+1),'#5e7381',Math.max(7,3/s))
      c.setLineDash([])
    }
  }
  districts(c,game,s,center,r)
  c.save();local(c,'city')
  street(c,ridge,s,18,'#e4c189')
  c.restore()
  if(s>.14)for(const v of venues){
    const p=worldPoint(v.area,v),k=4/s
    c.fillStyle='#122531';c.fillRect(p.x-k*1.4,p.z-k*1.4,2.8*k,2.8*k)
    c.fillStyle='#74f1c2';c.fillRect(p.x-k,p.z-k,2*k,2*k)
    c.fillStyle='#163b3b';c.fillRect(p.x-.35*k,p.z,.7*k,k)
  }
  c.restore()
}
export function drawRoute(c,route,scale,mini){
  if(!route)return
  for(const leg of route.legs){
    c.save();local(c,leg.area)
    drawLeg(c,leg,scale,mini)
    c.restore()
  }
  const q=worldPoint(route.target.area,route.target.venue??route.target)
  c.save()
  if(mini){
    const {pos,angle,offset}=mini,x=q.x-pos.x,z=q.z-pos.z
    const dx=(x*Math.cos(angle)+z*Math.sin(angle))*scale
    const dy=(z*Math.cos(angle)-x*Math.sin(angle))*scale+offset
    const k=Math.min(1,82/Math.hypot(dx,dy))
    c.translate(pos.x,pos.z);c.rotate(angle);c.scale(1/scale,1/scale)
    pin(c,dx*k,dy*k-offset)
  }else{
    c.translate(q.x,q.z);c.scale(1/scale,1/scale);pin(c,0,0)
  }
  c.restore()
}
