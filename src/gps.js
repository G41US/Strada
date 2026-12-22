import {inside} from './studio/quarter.js'
import {ridge} from './ridge.js'
import {roads} from './ponente.js'
import {insideVenue} from './venues.js'
// Each map has its own coordinate system. Only transition between them at
// the actual gates. Both directions use the same physical connections.
import {seam,boreLength} from './zone-tunnel.js'
import {roadPoint,heading,clamp,sections} from './route.js'
import {BLOCKS,line,HALF,districtAt} from './city-map.js'
import {GATE,fromRoad} from './city-link.js'
import {town,avenues,streets,stairBase,stairTop,approach,eastGate,eastPath} from './san-lupo.js'
import {ALLEY,CROSS,RING,NORTH,TUNNEL} from './neon-district.js'
import {W,E,L,PAD_D,CX,CZ,R,DONUT} from './drift-pad.js'

export const areaOf=s=>s.frame?.name??'road'
export const position=s=>s.city?s.walker??s:{...roadPoint(s.d,s.l),d:s.d,yaw:heading(s.d)+s.yaw}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pt=(x,z)=>({x,z})
const padExit=pt(0,-L+PAD_D),mouth=pt(-1,-L+6)
const coast=fromRoad(GATE,0,0)
const portals={city:pt(line(BLOCKS),-HALF-boreLength/2),neon:pt(TUNNEL.x,seam(TUNNEL))}
export const padPlan={bounds:[-W-2,E+2,-L-9,L+2],draw(g){
  g.fillStyle='#62676b';g.fillRect(-W,-L,W+E,2*L);g.fillRect(-5,-L+PAD_D,9,-PAD_D)
  g.strokeStyle='#b0b4b0';g.lineWidth=2
  for(const [x,z,r] of [[CX-R,CZ,R],[CX+R,CZ,R],[DONUT.x,DONUT.z,DONUT.r]]){
    g.beginPath();g.arc(x,z,r,0,2*Math.PI);g.stroke()
  }
}}

// Build centre lines from the same intersections as the driving physics.
// The bridge meets a rotated grid, with the stairs continuing on foot.
function network(area){
  const nodes=[],edges=[]
  function node(p){
    let n=nodes.find(n=>distance(n,p)<.001)
    if(!n){n={...p,id:nodes.length,links:[]};nodes.push(n)}
    return n
  }
  function join(a,b,walk=false){
    const u=node(a),v=node(b),len=distance(u,v)
    u.links.push([v,len]);v.links.push([u,len])
    edges.push({u,v,len,walk})
  }
  function grid(xs,zs,point){
    xs.forEach((x,i)=>zs.forEach((z,j)=>{
      if(i)join(point(xs[i-1],z),point(x,z))
      if(j)join(point(x,zs[j-1]),point(x,z))
    }))
  }
  if(area==='city'){
    const axes=Array.from({length:BLOCKS+1},(_,i)=>line(i))
    grid(axes,axes,pt)
    for(const {a,b} of roads)join(a,b)
    for(let i=1;i<ridge.length;i++)join(ridge[i-1],ridge[i])
    join(coast,pt(line(BLOCKS),line(BLOCKS)))
    join(pt(line(BLOCKS),line(0)),pt(line(BLOCKS),-HALF))
    join(pt(line(BLOCKS),-HALF),portals.city)
    join(pt(approach,line(0)),town(0,0))
    let previous=pt(eastGate,line(0))
    for(const q of eastPath){join(previous,q);previous=q}
    grid(avenues,streets,town)
    join(town(0,streets.at(-1)),town(0,stairBase-3))
    join(town(0,stairBase-3),town(0,stairTop+3),true)
  }else{
    join(pt(0,TUNNEL.wall),portals.neon)
    grid([0],[NORTH,...CROSS,ALLEY.z,TUNNEL.wall].sort((a,b)=>a-b),pt)
    for(const side of [-1,1]){
      const x=side*RING
      for(const z of [NORTH,...CROSS])join(pt(0,z),pt(x,z))
      join(pt(x,NORTH),pt(x,CROSS[0]))
      if(side<0){
        join(pt(x,CROSS[0]),pt(x,ALLEY.z))
        join(pt(x,ALLEY.z),pt(x,CROSS[1]))
      }else join(pt(x,CROSS[0]),pt(x,CROSS[1]))
    }
    join(pt(0,ALLEY.z),pt(-RING,ALLEY.z))
  }
  return {nodes,edges}
}
const nets={city:network('city'),neon:network('neon')}
let ribbon
export function roadLine(){
  return ribbon??=Array.from({length:GATE/8+1},(_,i)=>({...roadPoint(i*8),d:i*8}))
}
function project(p,u,v){
  const x=v.x-u.x,z=v.z-u.z,t=clamp(((p.x-u.x)*x+(p.z-u.z)*z)/(x*x+z*z),0,1)
  const q=pt(u.x+t*x,u.z+t*z)
  return {...q,gap:distance(q,p),t}
}
function snap(area,p){
  if(area==='pad'){
    const q=pt(clamp(p.x,-W+4,E-4),clamp(p.z,-L+4,L-4))
    return {...q,gap:distance(q,p)}
  }
  let best
  if(area==='road'){
    const a=roadLine()
    for(let i=1;i<a.length;i++){
      const q=project(p,a[i-1],a[i])
      if(!best||q.gap<best.gap)best={...q,d:a[i-1].d+q.t*8}
    }
  }else for(const edge of nets[area].edges){
    const q=project(p,edge.u,edge.v)
    if(!best||q.gap<best.gap)best={...q,edge}
  }
  return best
}
export function waypoint(area,p,tolerance=0){
  const q=snap(area,p)
  // A tap on a block selects the nearest street, never a distant shore.
  if(q.gap>Math.max({city:54,neon:42,road:30,pad:6}[area],tolerance))return null
  const bore=area==='city'&&q.z< -HALF&&q.x>0||area==='neon'&&q.z>TUNNEL.wall
  const name=bore?'Galleria Sera':area==='city'?districtAt(q.x,q.z):area==='road'?sections.filter(v=>v.start<=q.d).at(-1).name:area==='pad'?'Drift pad':'Kabukichō-9'
  return {...q,area,name}
}

// Run Dijkstra backwards once per pin. Keep both ends of the selected
// segment so a missed turn can be rerouted without searching every frame.
function directions(area,to){
  const {nodes}=nets[area],cost=nodes.map(()=>Infinity),next=[],pending=new Set(nodes)
  for(const n of [to.edge.u,to.edge.v])cost[n.id]=distance(n,to)
  while(pending.size){
    let u
    for(const v of pending)if(!u||cost[v.id]<cost[u.id])u=v
    pending.delete(u)
    for(const [v,len] of u.links)if(cost[u.id]+len<cost[v.id]){
      cost[v.id]=cost[u.id]+len;next[v.id]=u
    }
  }
  return {cost,next}
}
function streetsLeg(area,p,to){
  const from=snap(area,p),points=[from]
  if(from.edge!==to.edge){
    const {cost,next}=to.tree??=directions(area,to)
    const {u,v}=from.edge
    let n=distance(from,u)+cost[u.id]<=distance(from,v)+cost[v.id]?u:v
    while(n){points.push(n);n=next[n.id]}
  }
  points.push(to)
  const walk=!!(from.edge.walk||to.edge.walk)
  return {area,points,walk,meters:points.slice(1).reduce((m,n,i)=>m+distance(points[i],n),0)}
}
function leg(area,p,to){
  if(area==='road')return {area,start:p.d,end:to.d,meters:Math.abs(p.d-to.d)}
  if(area==='pad'){
    const points=[p]
    if(to===padExit||p===padExit)points.push(mouth)
    points.push(to)
    return {area,points,meters:points.slice(1).reduce((m,n,i)=>m+distance(points[i],n),0)}
  }
  return streetsLeg(area,p,to)
}
const passPin=waypoint('city',ridge.at(-1)),westPad=pt(-W,0)
const coastPin=waypoint('city',coast)
const tunnelTargets=Object.fromEntries(Object.entries(portals).map(([area,p])=>[area,waypoint(area,p)]))
export function routeTo(s,target){
  if(!target)return null
  let area=areaOf(s),p=position(s)
  const legs=[]
  // Use the western pass for island destinations, or when already on it.
  if(area==='pad'&&target.area==='city'&&(target.x< -610||target.z>500)){
    legs.push(leg('pad',p,westPad));p=passPin;area='city'
  }
  if(area==='city'&&target.area==='pad'&&(p.x< -610||p.z>500)){
    legs.push(leg('city',p,passPin));area='pad';p=westPad
  }
  if(nets[area]&&!nets[target.area]){
    if(area==='neon'){
      legs.push(leg(area,p,tunnelTargets.neon))
      p=portals.city
    }
    legs.push(leg('city',p,coastPin))
    area='road';p={d:GATE}
  }
  if(area==='pad'&&target.area!=='pad'){
    legs.push(leg(area,p,padExit));area='road';p={d:0}
  }
  if(area==='road'&&target.area!=='road'){
    const pad=target.area==='pad'
    legs.push(leg(area,p,{d:pad?0:GATE}))
    area=pad?'pad':'city';p=pad?padExit:coast
  }
  if(area!==target.area){
    legs.push(leg(area,p,tunnelTargets[area]))
    area=target.area;p=portals[area]
  }
  legs.push(leg(area,p,target))
  if(target.venue){
    const last=legs.at(-1),door=target.venue
    const direct=legs.length===1&&s.walker&&distance(p,door)<19
    if(direct){last.points=[p,door];last.meters=distance(p,door)}
    else{last.points.push(door);last.meters+=distance(target,door)}
    last.walk=door.kind!=='fuel';last.door=last.walk
  }
  const meters=legs.reduce((sum,l)=>sum+l.meters,0)
  const walk=legs.some(l=>l.walk)
  const arrived=target.venue?areaOf(s)===target.area&&(target.venue.kind==='fuel'?
    !s.walker&&distance(s,target.venue)<24&&Math.abs(s.vel)<.6:
    !!s.walker&&(target.venue.kind==='studio'?inside(s.walker)?.i===target.venue.i:insideVenue(areaOf(s),s.walker)===target.venue||!!target.venue.price&&distance(s.walker,target.venue)<4)):legs.length===1&&meters<=(s.walker?4:10)&&
    (area==='road'||distance(position(s),target)<=(s.walker?6:13))&&(!target.edge?.walk||!!s.walker)
  return {target,legs,meters,walk,arrived}
}

// Only the visible portion of the 24 km spline is needed on the small map.
export function pathPoints(leg,limit=Infinity){
  if(leg.points)return leg.points
  const {start,end}=leg,sign=end>=start?1:-1,stop=start+sign*Math.min(leg.meters,limit)
  const points=[roadPoint(start)],line=roadLine()
  for(let i=sign>0?Math.floor(start/8)+1:Math.ceil(start/8)-1;(stop-i*8)*sign>0;i+=sign)points.push(line[i])
  points.push(roadPoint(stop))
  return points
}
export function guidance(s,route,format){
  if(route.arrived)return 'Arrived'
  const first=route.legs[0],next=route.legs[1]?.area
  if(first.area==='road'){
    if(first.end<first.start)return 'Back toward start'
    return next?'To Porto Sera':route.target.name
  }
  if(!s.walker&&first.walk&&first.meters<(route.target.venue?34:152))return 'Continue on foot'
  const points=first.points
  let dist=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=distance(a,b)
    if(len<.1)continue
    const angle=Math.atan2(b.x-a.x,a.z-b.z)
    if(dist===0&&Math.cos(angle-(s.walker?.view??s.yaw))<-.65&&len>9)return 'Turn around'
    dist+=len
    if(i+1<points.length){
      const c=points[i+1],turn=Math.sin(Math.atan2(c.x-b.x,b.z-c.z)-angle)
      if(distance(b,c)>1&&Math.abs(turn)>.55)return (turn>0?'Right':'Left')+' · '+format(dist)
    }
  }
  if(next==='pad')return 'To Drift pad'
  if(next==='city'&&first.area==='pad')return 'Passo Alto'
  if(next)return next==='road'?(first.area==='pad'?'Pad exit':s.walker?'Return to car':'Coast road'):next==='city'?'To Porto Sera':'To Neon'
  return route.target.name
}
