import {fleetContact} from './transit.js'
import {roomContacts} from './venues.js'
// Kabukichō-9 lies beyond the northern expressway in Porto Sera.
import {ROAD,LANE_WIDTH,PARKING,CURB,laneOffset} from './city-map.js'
import {cityFleetSize} from './serie.js'
import {nightRepairs} from './city-repairs.js'
import {cityFrame} from './city-link.js'
import {boreLength,boreContact} from './zone-tunnel.js'
import {HALF,BLOCKS,line} from './city-map.js'

export const HALF_X=151,HALF_Z=231
export const END=212, TUNNEL={x:0,wall:END,f:-1}
export const offsetX=line(BLOCKS),offsetZ=-HALF-boreLength-END
const toWorld=(x,z)=>cityFrame.toWorld(x+offsetX,z+offsetZ)
const toLocal=(wx,wz)=>{const [x,z]=cityFrame.toLocal(wx,wz);return [x-offsetX,z-offsetZ]}
export const neonFrame={
  name:'neon',heading:cityFrame.heading,base:cityFrame.base,d:cityFrame.d,toWorld,toLocal,
  clip:[...toWorld(0,0),...cityFrame.clip.slice(2)],bounds:[-HALF_X,HALF_X,-HALF_Z,HALF_Z],
  fromRoad:(d,l,yaw)=>{const p=cityFrame.fromRoad(d,l,yaw);return {...p,x:p.x-offsetX,z:p.z-offsetZ}},
  toRoad:(x,z,yaw)=>cityFrame.toRoad(x+offsetX,z+offsetZ,yaw),
  terrainAbove:()=>-70,night:true
}

// Street plan (metres). Avenue along z, cross streets along x, one alley.
export {CURB}
export const AVE=ROAD/2,WALK=4.5,BAY=2*LANE_WIDTH+PARKING/2
export const STOP=AVE+5.1,TURN_CLEAR=12
// Upper storeys start above the shops.
export const FIRST=4.5,STOREY=3.3
export const storeys=h=>Math.max(1,Math.floor((h-FIRST-1)/STOREY))
export const CROSS=[-70,70],CROSS_HALF=AVE,CROSS_WALK=WALK
export const ALLEY={z:0,half:2.4,x0:-82,x1:-AVE-WALK}
export const FRONT=AVE+WALK,DEPTH=27,SIDE=132
export const RING=SIDE+AVE,NORTH=-END-AVE

function rng(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

export function buildDistrict(){
  const r=rng(9)
  const roads=[{x0:-AVE,x1:AVE,z0:-END,z1:END}]
  for(const z of CROSS)roads.push({x0:-SIDE,x1:SIDE,z0:z-CROSS_HALF,z1:z+CROSS_HALF})
  // Break the road at the junction edges. Only one plane covers each
  // intersection, with no overlapping paint or mismatched contact heights.
  const segments=[]
  function street(axis,centre,start,end,terminal,work){
    segments.push({axis,centre,start,length:end-start,half:AVE,terminal,work})
  }
  const [north,south]=CROSS
  street(0,0,-END,north-AVE,0)
  street(0,0,north+AVE,south-AVE,0,[1,87])
  street(0,0,south+AVE,END,1,[-1,41])
  for(const z of CROSS){
    street(1,z,-SIDE,-AVE,0,z===north?[-1,61]:null)
    street(1,z,AVE,SIDE,0)
  }
  const quays=[],promenades=[]
  const rail=(x0,z0,x1,z1)=>quays.push({x0,z0,x1,z1})
  roads.push({x0:-HALF_X,x1:HALF_X,z0:NORTH-AVE,z1:-END})
  street(1,NORTH,-HALF_X,HALF_X,0)
  rail(-HALF_X,-HALF_Z-.35,HALF_X,-HALF_Z)
  for(const side of [-1,1]){
    const x=side*RING
    roads.push({x0:x-AVE,x1:x+AVE,z0:-END,z1:south+AVE})
    street(0,x,-END,south+AVE,0)
    rail(x-AVE,south+AVE,x+AVE,south+AVE+.35)
    rail(side*HALF_X-.16,NORTH-AVE,side*HALF_X+.16,south+AVE)
    // Paved promenades behind the shops. The arcade faces the east loop.
    for(const [a,b] of [[-END,north-FRONT-24],[north+FRONT+24,south-FRONT-24]]){
      const x0=side<0?-SIDE:FRONT+DEPTH,x1=side<0?-FRONT-DEPTH:SIDE
      // The lantern alley opens onto the west promenade.
      const inner=side<0&&a>-END?-82:side*(FRONT+DEPTH)
      promenades.push({x0:side<0?x0:inner,x1:side<0?inner:x1,z0:a,z1:b})
    }
  }
  // Enclose the rear service yards on the south side of the district.
  for(const side of [-1,1]){
    const edge=side*SIDE
    rail(edge-.15,south+AVE,edge+.15,south+FRONT+24)
    rail(Math.min(edge,side*41),south+FRONT+24,Math.max(edge,side*41),south+FRONT+24.3)
  }
  const repairs=nightRepairs(segments,BAY)
  const parked=[],pick=rng(77)
  for(let z=-END+18;z<END-16;z+=11)for(const side of [-1,1]){
    const p={x:side*BAY,z:z+(pick()-.5)*2,yaw:side<0?Math.PI:0}
    if(pick()<.45||CROSS.some(c=>Math.abs(p.z-c)<STOP+4)||Math.abs(p.z)<7||repairs.reserved(p))continue
    parked.push({...p,id:Math.floor(pick()*cityFleetSize),tint:Math.floor(pick()*8)})
  }
  // Avenue pavements stop at the cross streets, so cross traffic meets no kerb.
  const walks=[...promenades]
  for(const [z0,z1] of [[-END,CROSS[0]-CROSS_HALF],[CROSS[0]+CROSS_HALF,CROSS[1]-CROSS_HALF],[CROSS[1]+CROSS_HALF,END]])
    walks.push({x0:-FRONT,x1:-AVE,z0,z1,dir:'z'},{x0:AVE,x1:FRONT,z0,z1,dir:'z'})
  for(const z of CROSS)for(const sx of [-1,1]){
    const a=sx<0?-SIDE:FRONT,b=sx<0?-FRONT:SIDE
    walks.push({x0:a,x1:b,z0:z-CROSS_HALF-CROSS_WALK,z1:z-CROSS_HALF,dir:'x'},{x0:a,x1:b,z0:z+CROSS_HALF,z1:z+CROSS_HALF+CROSS_WALK,dir:'x'})
  }
  // The alley is paved, at pavement height, walk and drive.
  const alley={x0:ALLEY.x0,x1:ALLEY.x1,z0:ALLEY.z-ALLEY.half,z1:ALLEY.z+ALLEY.half}
  const buildings=[]
  // A row of lots along one frontage: facing is the outward normal to the street.
  const row=(axis,from,to,front,depth,face)=>{
    let p=from
    while(p<to-3){
      const w=Math.min(to-p,7+r()*13)
      const h=r()<.12?44+r()*34:10+r()*30
      const lot=axis==='z'?
        {x0:face<0?front-depth:front,x1:face<0?front:front+depth,z0:p,z1:p+w}:
        {x0:p,x1:p+w,z0:face<0?front-depth:front,z1:face<0?front:front+depth}
      // Facade style: office ribbons, a punched grid, or flats with balconies.
      const style=r()<.4?'ribbon':r()<.55?'balcony':'punched'
      buildings.push({...lot,h,axis,face,tile:Math.floor(r()*8),shop:Math.floor(r()*6),seed:r()*100,style})
      p+=w
    }
  }
  const zSpans=[[-END,CROSS[0]-CROSS_HALF-CROSS_WALK],[CROSS[0]+CROSS_HALF+CROSS_WALK,CROSS[1]-CROSS_HALF-CROSS_WALK],[CROSS[1]+CROSS_HALF+CROSS_WALK,END]]
  for(const [a,b] of zSpans){
    // East side of the avenue faces west (-x), west side faces east (+x).
    row('z',a,b,FRONT,DEPTH,1)
    if(a<ALLEY.z&&b>ALLEY.z){row('z',a,ALLEY.z-ALLEY.half,-FRONT,DEPTH,-1);row('z',ALLEY.z+ALLEY.half,b,-FRONT,DEPTH,-1)}
    else row('z',a,b,-FRONT,DEPTH,-1)
  }
  for(const z of CROSS)for(const sx of [-1,1]){
    const a=sx<0?-SIDE:FRONT+DEPTH,b=sx<0?-FRONT-DEPTH:SIDE
    row('x',a,b,z-CROSS_HALF-CROSS_WALK,24,-1)
    row('x',a,b,z+CROSS_HALF+CROSS_WALK,24,1)
  }
  // Alley walls: low buildings with lanterns on both sides, beyond the avenue blocks.
  row('x',ALLEY.x0,-FRONT-DEPTH,ALLEY.z-ALLEY.half,14,-1)
  row('x',ALLEY.x0,-FRONT-DEPTH,ALLEY.z+ALLEY.half,14,1)
  // Break up the waterfront with outward-facing storefronts, leaving
  // cross passages behind the lots and pedestrian access to the arcade.
  for(const side of [-1,1]){
    for(const [a,b] of [[-201,-170],[-159,-121],[-25,-9],[10,25]])
      row('z',a,b,side*123,side<0?21:27,-side)
    row('x',side<0?-90:50,side<0?-50:90,-202,24,1)
  }
  // The five former end walls open onto a continuous waterfront circuit.
  buildings.push({x0:-FRONT-DEPTH,x1:FRONT+DEPTH,z0:END,z1:END+20,arch:true,h:58,axis:'x',face:-1,tile:1,shop:2,seed:2,end:true})
  // Signs on the street faces of every building.
  const signs=[],neon=[],lamps=[],posters=[]
  const words=8
  for(const b of buildings){
    if(b.end)continue
    // Point on the street face at along-street position t and height y.
    const facePoint=(t,y,out=.05)=>b.axis==='z'?
      [b.face>0?b.x0-out:b.x1+out,y,b.z0+(b.z1-b.z0)*t]:
      [b.x0+(b.x1-b.x0)*t,y,b.face>0?b.z0-out:b.z1+out]
    const width=b.axis==='z'?b.z1-b.z0:b.x1-b.x0
    // Blade signs stick straight out from the facade, lit both sides.
    const blades=width>9&&r()<.85?1+(r()<.4):1*(r()<.6)
    for(let i=0;i<blades;i++){
      const t=(i+.5)/blades+(r()-.5)*.15,h=4+r()*4,y=4.6+r()*Math.max(1,Math.min(b.h-h-2,14))
      signs.push({p:facePoint(t,y,0),h,w:1.3+r()*.4,axis:b.axis,face:b.face,cell:Math.floor(r()*8),hue:r()})
    }
    // Flat neon words high on the wall.
    if(r()<.8){
      const y=6+r()*Math.max(2,b.h-10)
      neon.push({p:facePoint(.2+r()*.6,y,.12),w:Math.min(width*.8,5+r()*5),axis:b.axis,face:b.face,word:Math.floor(r()*words),color:Math.floor(r()*6)})
    }
    // Posters at street level.
    if(r()<.55)posters.push({p:facePoint(.15+r()*.7,2.4,.04),w:1.6,h:2.3,axis:b.axis,face:b.face,cell:Math.floor(r()*8)})
  }
  // The arm on each GLB points along +X. Origins sit on the pavement.
  const lamp=(name,x,z,yaw)=>lamps.push({name,x,y:CURB,z,yaw,group:0})
  const clear=z=>CROSS.every(c=>Math.abs(z-c)>CROSS_HALF+CROSS_WALK+3)
  for(let z=-END+10;z<END-6;z+=18){
    if(clear(z))lamp('Arco',-AVE-.6,z,0)
    if(clear(z+9))lamp('Arco',AVE+.6,z+9,Math.PI)
  }
  for(const z of CROSS)for(let x=-SIDE+10;x<SIDE-6;x+=22){
    if(Math.abs(x)>FRONT+4)lamp('Linea',x,z-CROSS_HALF-.6,-Math.PI/2)
  }
  for(const side of [-1,1]){
    for(const z of [-206,-182,-158,-134,-112,-22,22])lamp('Arco',side*(SIDE-1),z,side>0?0:Math.PI)
    for(const x of [51,81,111])lamp('Linea',side*x,-END+1,Math.PI/2)
  }
  // Use the gaps between the wall lanterns. Keep the walking path open.
  const gaps=[-18.75,-27.75,-41.25,-50.25,-63.75]
  gaps.forEach((x,i)=>lamp('Corte',x,ALLEY.z+(i%2?-1.65:1.65),0))
  // Pedestrian lanes: two per avenue pavement, one per cross-street pavement, the alley.
  const lanes=[]
  const lane=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0);lanes.push({x0,z0,x1,z1,length:len,nx:(z1-z0)/len,nz:-(x1-x0)/len,y:CURB})}
  for(const w of walks){
    if(!w.dir){lane(w.x0+2,w.z0+3,w.x1-2,w.z0+3);continue}
    if(w.dir==='z'){lane(w.x0+1.65,w.z0+2,w.x0+1.65,w.z1-2);lane(w.x1-1.65,w.z0+2,w.x1-1.65,w.z1-2)}
    else{const z=(w.z0+w.z1)/2;lane(w.x0+1,z,w.x1-1,z)}
  }
  lane(alley.x0+2,ALLEY.z,alley.x1-1,ALLEY.z)

  // Junctions: car signals on the far right corner of each approach,
  // pedestrian signals at both ends of every zebra.
  // group 0 runs with avenue traffic, group 1 with cross-street traffic.
  const props=[],crosswalks=[]
  const put=(name,x,y,z,yaw=0,group=0)=>props.push({name,x,y,z,yaw,group})
  for(const c of CROSS){
    for(const dir of [-1,1]){
      put('traffic_signal',-dir*(AVE+.6),CURB,c+dir*(CROSS_HALF+CROSS_WALK+1),dir<0?0:Math.PI,0)
      put('traffic_signal',dir*(AVE+WALK+1),CURB,c+dir*(CROSS_HALF+.6),-dir*Math.PI/2,1)
    }
    for(const sz of [-1,1]){
      // Zebra across the avenue, walkers go with the cross street.
      const z=c+sz*(CROSS_HALF+2.6)
      crosswalks.push({x0:-AVE,x1:AVE,z0:z-1.8,z1:z+1.8,along:'x'})
      for(const sx of [-1,1])put('ped_signal',sx*(AVE+.35),CURB,z+sz*1.9,sx<0?Math.PI/2:-Math.PI/2,1)
      const l=lanes.length;lane(-AVE-.6,z,AVE+.6,z);Object.assign(lanes[l],{signal:1,y:0,kerb:CURB})
      // Zebra across the cross street, walkers go with the avenue.
      const x=sz*(AVE+2.6)
      crosswalks.push({x0:x-1.8,x1:x+1.8,z0:c-CROSS_HALF,z1:c+CROSS_HALF,along:'z'})
      for(const s2 of [-1,1])put('ped_signal',x+sz*1.9,CURB,c+s2*(CROSS_HALF+.35),s2<0?0:Math.PI,0)
      const k=lanes.length;lane(x,c-CROSS_HALF-.6,x,c+CROSS_HALF+.6);Object.assign(lanes[k],{signal:0,y:0,kerb:CURB})
    }
  }
  // Street furniture: concrete utility poles, lanterns down the alley, andon
  // boxes by some shop doors, plant on the roofs.
  for(let z=-END+20;z<END-10;z+=26)if(clear(z))for(const sx of [-1,1])put('utility_pole',sx*(FRONT-.5),CURB,z+sx*6,sx<0?0:Math.PI)
  for(let x=ALLEY.x0+4;x<ALLEY.x1-2;x+=4.5)for(const sz of [-1,1])put(r()<.3?'chochin_tall':'chochin',x,3.7,ALLEY.z+sz*(ALLEY.half-.3),0)
  for(const b of buildings){
    if(b.end)continue
    if(r()<.3){
      const t=.2+r()*.6,a=b.axis==='z'?[b.face>0?b.x0-.7:b.x1+.7,b.z0+(b.z1-b.z0)*t]:[b.x0+(b.x1-b.x0)*t,b.face>0?b.z0-.7:b.z1+.7]
      put('andon',a[0],CURB,a[1],r()*6.28)
    }
    // Outdoor AC units: on balconies, or bracketed under punched windows.
    if(b.style!=='ribbon'){
      const len=b.axis==='z'?b.z1-b.z0:b.x1-b.x0,floors=storeys(b.h),nx=b.axis==='z'?(b.face>0?-1:1):0,nz=b.axis==='z'?0:(b.face>0?-1:1)
      const wx=b.axis==='z'?(b.face>0?b.x0:b.x1):0,wz=b.axis==='z'?0:(b.face>0?b.z0:b.z1)
      const out=b.style==='balcony'?.75:.2,y0=b.style==='balcony'?.2:.25
      for(let f=0;f<floors;f++)if(r()<.55){
        const t=.15+r()*.7,along=(b.axis==='z'?b.z0:b.x0)+len*t
        put('ac_unit',b.axis==='z'?wx+nx*out:along,FIRST+f*STOREY+y0,b.axis==='z'?along:wz+nz*out,Math.atan2(nx,nz))
      }
    }
    const roof=['ac_unit','ac_unit','water_tank','panel_tank']
    for(let k=0,n=1+Math.floor(r()*2.6);k<n;k++)
      put(roof[Math.floor(r()*4)],b.x0+2+r()*(b.x1-b.x0-4),b.h,b.z0+2+r()*(b.z1-b.z0-4),Math.floor(r()*4)*Math.PI/2)
  }
  return {roads,quays,repairs,parked,walks,alley,buildings,signs,neon,lamps,posters,lanes,props,crosswalks,spawn:{x:laneOffset(0),z:146,yaw:0},END,FRONT,SIDE}
}

// Collision and pavements for the free-roam driver and the walker.
export function neonMap(D){
  const {buildings,walks,alley}=D
  const map={buildings,repairs:D.repairs}
  const slabs=[...walks,alley],solids=[...buildings,...D.quays]
  map.kerbHeight=(x,z,radius)=>{
    let gap=CURB*(2*radius-CURB)
    for(const w of slabs){
      const dx=Math.max(0,w.x0-x,x-w.x1),dz=Math.max(0,w.z0-z,z-w.z1)
      gap=Math.min(gap,dx*dx+dz*dz)
    }
    return Math.max(0,CURB+Math.sqrt(radius*radius-gap)-radius)
  }
  map.collide=(x,z,r,out={},deck=false,ignore=null)=>{
    let best=0
    const test=(px,pz,nx,nz,depth,ref=null)=>{if(depth>best){best=depth;Object.assign(out,{x:px,z:pz,nx,nz,depth,ref})}}
    roomContacts('neon',x,z,r,test)
    if(x<-HALF_X+r)test(-HALF_X,z,1,0,-HALF_X+r-x)
    if(x>HALF_X-r)test(HALF_X,z,-1,0,x-HALF_X+r)
    if(z<-HALF_Z+r)test(x,-HALF_Z,0,1,-HALF_Z+r-z)
    const tunnel=boreContact(TUNNEL,x,z,r,test)
    if(!tunnel&&z>HALF_Z-r)test(x,HALF_Z,0,-1,z-HALF_Z+r)
    for(const b of solids){
      if(b.arch&&tunnel)continue
      if(x<b.x0-r||x>b.x1+r||z<b.z0-r||z>b.z1+r)continue
      const cx=Math.max(b.x0,Math.min(x,b.x1)),cz=Math.max(b.z0,Math.min(z,b.z1))
      let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz)
      if(d<1e-4){
        const f=[[x-b.x0,-1,0],[b.x1-x,1,0],[z-b.z0,0,-1],[b.z1-z,0,1]].sort((p,q)=>p[0]-q[0])[0]
        test(x,z,f[1],f[2],f[0]+r)
      }else if(d<r)test(cx,cz,dx/d,dz/d,r-d)
    }
    // Both vehicle probes and the on-foot avatar collide with the plinth.
    for(const p of D.lamps){
      const dx=x-p.x,dz=z-p.z,reach=r+.2
      if(Math.abs(dx)>=reach||Math.abs(dz)>=reach)continue
      const d=Math.hypot(dx,dz)
      if(d>=reach)continue
      const nx=d?dx/d:1,nz=d?dz/d:0
      test(p.x+.2*nx,p.z+.2*nz,nx,nz,reach-d)
    }
    for(const group of [map.movers??[],map.units??[]])for(const p of group)for(const o of [-1.3,1.3]){
      const px=p.x+Math.sin(p.yaw)*o,pz=p.z-Math.cos(p.yaw)*o,dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)
      if(d<r+1&&d>1e-4)test(px+dx/d,pz+dz/d,dx/d,dz/d,r+1-d,p.vmax?p:null)
    }
    fleetContact(map.services,'neon',x,z,r,test,ignore)
    return best>0?out:null
  }
  map.onWalk=(x,z)=>walks.some(w=>x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1)||x>alley.x0&&x<alley.x1&&z>alley.z0&&z<alley.z1
  map.near=()=>{}
  // The expressway tunnel to Porto Sera, under the south end building.
  map.tunnel=TUNNEL
  return map
}
