import {ridgeContact,ridgeY,onRidge} from './ridge.js'
import {ponenteContact} from './ponente.js'
import {roomContacts,nearRoom,venues} from './venues.js'
import {roadGrade,roadHeading} from "./san-lupo.js"
import {eastGate,approach,harbourContacts,placeName} from './san-lupo.js'
// Porto Sera, an open grid city on the lake. Units are metres, +X east,
// -Z north (the physics forward axis at zero yaw). Everything here is
// deterministic, so the scene, collision and minimap always agree.
import {cityFleetSize} from './serie.js'
import {boreContact} from './zone-tunnel.js'
import {random} from './route.js'
import {streetRepairs} from './city-repairs.js'
import {widths} from './villages.js'

// Two through lanes per direction. Keep parking outside the moving lanes.
export const LANE_WIDTH=3.5, PARKING=2.5
export const BLOCKS=9, BLOCK=84, ROAD=2*(2*LANE_WIDTH+PARKING), WALK=4.5, CURB=.15
export const laneOffset=lane=>(lane+.5)*LANE_WIDTH
export const GATE_PIER=ROAD/2+.75
export const PITCH=BLOCK+ROAD
export const SPAN=BLOCKS*PITCH+ROAD
export const HALF=SPAN/2
export const districts=['Centro','Porto','Navigli','Castello','Collina']

// Road centre lines run at x = line(i) and z = line(j), i,j in 0..BLOCKS.
export const line=i=>-HALF+ROAD/2+i*PITCH
// Block (i,j) occupies the square between road i and road i+1.
export const blockMin=i=>-HALF+ROAD+i*PITCH

function kindAt(i,j,rnd){
  const c=(BLOCKS-1)/2,r=Math.max(Math.abs(i-c),Math.abs(j-c))
  if((i===2&&j===6)||(i===6&&j===2))return 'park'
  if(i===4&&j===5)return 'plaza'
  if(r<=1)return 'tower'
  if(r<=2)return rnd()<.12?'park':'mid'
  return rnd()<.07?'park':'low'
}

// A small palette of plaster, stone, brick and glass facades. The last
// value selects the window rhythm in the facade shader.
const facades={
  tower:[[.56,.6,.64,3],[.36,.42,.48,3],[.68,.66,.6,2],[.3,.34,.36,3],[.74,.72,.68,2]],
  mid:[[.78,.66,.5,1],[.7,.52,.4,1],[.84,.78,.66,2],[.58,.48,.42,0],[.76,.72,.64,2],[.62,.66,.68,2]],
  low:[[.88,.7,.48,0],[.82,.56,.4,0],[.9,.82,.66,1],[.7,.46,.36,0],[.86,.76,.58,1],[.78,.7,.6,0]]
}

export function buildCity(seed=77){
  const rnd=random(seed)
  const blocks=[],buildings=[],trees=[],lamps=[],parked=[],signals=[]
  for(let j=0;j<BLOCKS;j++)for(let i=0;i<BLOCKS;i++){
    const x0=blockMin(i),z0=blockMin(j),kind=kindAt(i,j,rnd)
    const b={i,j,x0,z0,x1:x0+BLOCK,z1:z0+BLOCK,kind,items:[]}
    blocks.push(b)
    const ix0=x0+WALK,iz0=z0+WALK,inner=BLOCK-2*WALK
    if(kind==='park'||kind==='plaza'){
      const count=kind==='park'?34:10
      for(let k=0;k<count;k++)trees.push({x:ix0+4+rnd()*(inner-8),z:iz0+4+rnd()*(inner-8),s:.8+rnd()*.6,park:true})
      if(kind==='plaza'){
        // Footprints of the village chapel and bell tower (city-kit.js).
        const cx=x0+BLOCK/2,cz=z0+BLOCK/2
        b.items.push({x0:cx-14,x1:cx-2,z0:cz-32,z1:cz-17.4,house:true},{x0:cx+7.8,x1:cx+12.2,z0:cz-22.6,z1:cz-17.4,house:true})
      }
      continue
    }
    // Perimeter lots facing the streets, leaving a courtyard.
    const n=kind==='tower'?2:kind==='mid'?3:4
    const step=inner/n,depth=kind==='tower'?inner/2:kind==='mid'?24:18
    const pal=facades[kind]
    const height=()=>kind==='tower'?48+rnd()*92:kind==='mid'?16+rnd()*20:8+rnd()*10
    if(kind==='tower'){
      for(let a=0;a<2;a++)for(let c=0;c<2;c++){
        const gap=3
        addBuilding(b,buildings,{x0:ix0+a*step+gap*(a?.5:0),z0:iz0+c*step+gap*(c?.5:0),
          x1:ix0+(a+1)*step-gap*(a?0:.5),z1:iz0+(c+1)*step-gap*(c?0:.5),h:height(),col:pal[(rnd()*pal.length)|0],roof:rnd()<.5?1:2})
      }
      continue
    }
    if(kind==='low'){villageRow(b,rnd);continue}
    for(let k=0;k<n;k++){
      const a=ix0+k*step,cut=rnd()<.2?2.5:0
      // North and south frontages.
      addBuilding(b,buildings,{x0:a+cut,z0:iz0,x1:a+step-cut,z1:iz0+depth,h:height(),col:pal[(rnd()*pal.length)|0],roof:0})
      addBuilding(b,buildings,{x0:a+cut,z0:iz0+inner-depth,x1:a+step-cut,z1:iz0+inner,h:height(),col:pal[(rnd()*pal.length)|0],roof:0})
    }
    for(const side of [0,1]){
      // East and west frontages fill between the north and south rows.
      const s0=iz0+depth,s1=iz0+inner-depth,m=Math.max(1,Math.round((s1-s0)/step))
      for(let k=0;k<m;k++){
        const za=s0+k*(s1-s0)/m,zb=s0+(k+1)*(s1-s0)/m
        addBuilding(b,buildings,{x0:side?ix0+inner-depth:ix0,z0:za,x1:side?ix0+inner:ix0+depth,z1:zb,h:height(),col:pal[(rnd()*pal.length)|0],roof:0})
      }
    }
    // Courtyard trees.
    for(let k=0;k<3;k++)trees.push({x:ix0+depth+4+rnd()*(inner-2*depth-8),z:iz0+depth+4+rnd()*(inner-2*depth-8),s:.7+rnd()*.4,park:true})
  }
  // Street furniture along every block edge. Lamps and trees stand at the
  // kerb; parked cars use the parking strip, never across an intersection.
  for(const b of blocks){
    const edges=[
      {ax:b.x0,az:b.z0,bx:b.x1,bz:b.z0,nx:0,nz:-1},{ax:b.x0,az:b.z1,bx:b.x1,bz:b.z1,nx:0,nz:1},
      {ax:b.x0,az:b.z0,bx:b.x0,bz:b.z1,nx:-1,nz:0},{ax:b.x1,az:b.z0,bx:b.x1,bz:b.z1,nx:1,nz:0}]
    for(const e of edges){
      const len=Math.hypot(e.bx-e.ax,e.bz-e.az),tx=(e.bx-e.ax)/len,tz=(e.bz-e.az)/len
      for(let t=10;t<len-6;t+=27){
        lamps.push({x:e.ax+tx*t-e.nx*.7,z:e.az+tz*t-e.nz*.7,nx:e.nx,nz:e.nz})
        if(b.kind!=='tower')trees.push({x:e.ax+tx*(t+13.5)-e.nx*1.6,z:e.az+tz*(t+13.5)-e.nz*1.6,s:.62+rnd()*.25})
      }
      for(let t=12;t<len-12;t+=6.4){
        if(rnd()<.62)continue
        // Centre parked vehicles between the edge line and kerb.
        parked.push({x:e.ax+tx*t+e.nx*PARKING/2,z:e.az+tz*t+e.nz*PARKING/2,yaw:Math.atan2(tx,-tz)+(rnd()<.5?0:Math.PI),id:fleetId(rnd),tint:(rnd()*8)|0})
      }
    }
  }
  for(let i=1;i<BLOCKS;i++)for(let j=1;j<BLOCKS;j++)signals.push({x:line(i),z:line(j)})
  // Street drains in the gutter beside every kerb.
  const drains=[]
  for(const b of blocks)for(const [ax,az,bx,bz,nx,nz] of [[b.x0,b.z0,b.x1,b.z0,0,-1],[b.x0,b.z1,b.x1,b.z1,0,1],[b.x0,b.z0,b.x0,b.z1,-1,0],[b.x1,b.z0,b.x1,b.z1,1,0]]){
    const len=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/len,tz=(bz-az)/len
    for(let t=9+rnd()*6;t<len-6;t+=19+rnd()*6)drains.push({x:ax+tx*t+nx*.42,z:az+tz*t+nz*.42,nx,nz})
  }
  // Solid street furniture: lamp posts, signal poles, tree trunks and the
  // gateway's piers, bucketed by grid cell for the contact test.
  const posts=new Map(),post=(x,z,r)=>{
    const k=cell(x)+','+cell(z)
    if(!posts.has(k))posts.set(k,[])
    posts.get(k).push({x,z,r})
  }
  // Keep the plaza trees out of the walk-in rooms.
  for(let i=trees.length;i--;)if(venues.some(v=>v.area==='city'&&nearRoom(v,trees[i],1.5)))trees.splice(i,1)
  for(const l of lamps)post(l.x,l.z,.17)
  for(const t of trees)post(t.x,t.z,.3*t.s*(t.park?1.15:1))
  for(const s of signals)for(const [cx,cz] of [[1,1],[-1,-1],[1,-1],[-1,1]])post(s.x+cx*(ROAD/2+.8),s.z+cz*(ROAD/2+.8),.12)
  for(const sx of [-1,1])post(line(BLOCKS)+sx*GATE_PIER,HALF-1.2,GATE_PIER*1.15/6.75)
  const repairs=streetRepairs(seed,{BLOCKS,BLOCK,ROAD,LANE_WIDTH,line,blockMin})
  const city={blocks,buildings,trees,lamps,parked:parked.filter(p=>!repairs.reserved(p)),signals,
    drains:drains.filter(p=>!repairs.reserved(p)),posts,repairs}
  // The interface every free-roam zone offers to city-drive.js.
  city.collide=(x,z,r,out,deck,ignore)=>collide(city,x,z,r,out,deck,ignore)
  // The expressway tunnel to Kabukichō-9, at the north end of the eastern avenue.
  city.tunnel={x:line(BLOCKS),wall:-HALF,f:1}
  // Back out through the gate onto the coast road, 1.5 m short of where
  // the road hands over to the city, so the car is not sent straight back.
  city.exit=(x,z)=>z<500&&z>HALF-.9&&Math.abs(x-line(BLOCKS))<ROAD/2+1
  city.onWalk=(x,z)=>onWalk(city,x,z)
  city.kerbHeight=kerbHeight
  city.roadGrade=(x,z)=>onRidge(x,z)?(ridgeY(z-1)-ridgeY(z+1))*.5:roadGrade(x,z)
  city.roadHeading=(x,z)=>x>0?0:roadHeading(x,z)
  city.near=(x,z)=>nearParked(city,x,z)
  return city
}
function addBuilding(block,list,b){
  b.x0=Math.min(b.x0,b.x1-2);b.z0=Math.min(b.z0,b.z1-2)
  b.kind=block.kind
  list.push(b);block.items.push(b)
}
// The mountain villages' own houses, facades on the pavement line and
// facing the street, in rows along all four sides of the block.
const villa=['Luna','Fiori','Stella','Belvedere','Cicli','Sole','Gelato','Pane','Castello','Libri','Alba','Rosa','Pineta','SanLuca','Bottega','DuePini','Albergo']
export const houseTones=[[1,1,1],[.923,.976,.998],[.998,.912,.832],[.846,.861,.875],[1.034,.976,.963],[.961,.914,.889]]
const DEPTH=9.2
function villageRow(b,rnd){
  b.houses=[]
  const ix0=b.x0+WALK,iz0=b.z0+WALK,ix1=b.x1-WALK,iz1=b.z1-WALK
  const sides=[
    // origin, along (right as seen from the street), outward normal, span
    {ox:ix0,oz:iz1,ax:1,az:0,nx:0,nz:1,len:ix1-ix0},
    {ox:ix1,oz:iz0,ax:-1,az:0,nx:0,nz:-1,len:ix1-ix0},
    {ox:ix0,oz:iz0+DEPTH,ax:0,az:1,nx:-1,nz:0,len:iz1-iz0-2*DEPTH},
    {ox:ix1,oz:iz1-DEPTH,ax:0,az:-1,nx:1,nz:0,len:iz1-iz0-2*DEPTH}]
  for(const e of sides){
    // Pick the row first, then share the leftover length out as alleys.
    const row=[]
    let used=.8
    while(true){
      const name=villa[(rnd()*villa.length)|0],sx=.95+rnd()*.08,w=widths[name]*sx
      if(used+w+.15*row.length>e.len)break
      row.push([name,sx,w]);used+=w
    }
    const gap=row.length>1?(e.len-used)/(row.length-1):0
    let t=.4
    // Break up identical neighbouring frontages without changing lot widths,
    // alley spacing or the random stream that lays out subsequent blocks.
    let previous
    for(const [original,scale,w] of row){
      let name=original
      if(name===previous){
        const matches=villa.filter(id=>id!==previous&&Math.abs(w/widths[id]-1)<.1)
        if(matches.length)name=matches[(b.i+3*b.j+b.houses.length)%matches.length]
      }
      previous=name
      const sx=name===original?scale:w/widths[name]
      const c=t+w/2,x=e.ox+e.ax*c,z=e.oz+e.az*c
      const h={id:name,x,z,nx:e.nx,nz:e.nz,sx,sy:.95+rnd()*.12,sz:.95+rnd()*.14,tone:houseTones[(rnd()*houseTones.length)|0]}
      b.houses.push(h)
      // Collision footprint from the facade (plus porch) back into the block.
      const fx=x+e.ax*w/2,fz=z+e.az*w/2,gx=x-e.ax*w/2,gz=z-e.az*w/2
      const bx=-e.nx*DEPTH,bz=-e.nz*DEPTH,px=e.nx*.6,pz=e.nz*.6
      const xs=[fx+px,gx+px,fx+bx,gx+bx],zs=[fz+pz,gz+pz,fz+bz,gz+bz]
      b.items.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),house:true})
      t+=w+gap
    }
  }
}

// The mountain road's mix: Verona lites 0-2 about 30%, Viaggio 3-5 otherwise.
export const fleetId=rnd=>rnd()<.3?(rnd()*3)|0:3+((rnd()*(cityFleetSize-3))|0)
const cell=v=>Math.floor((v+HALF)/PITCH)
export const blockIndex=v=>Math.floor((v+HALF-ROAD)/PITCH)
export function blockAt(city,x,z){
  const i=blockIndex(x),j=blockIndex(z)
  if(i<0||j<0||i>=BLOCKS||j>=BLOCKS)return null
  const b=city.blocks[j*BLOCKS+i]
  return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1?b:null
}
// A round tyre rolls up the outside corner before its centre crosses
// the vertical face. The closest block also covers diagonal approaches.
export function kerbHeight(x,z,radius){
  const i=Math.floor((x+HALF-ROAD/2)/PITCH),j=Math.floor((z+HALF-ROAD/2)/PITCH)
  if(i<0||j<0||i>=BLOCKS||j>=BLOCKS)return 0
  const u=x-blockMin(i),v=z-blockMin(j)
  const dx=Math.max(0,-u,u-BLOCK),dz=Math.max(0,-v,v-BLOCK)
  const gap=dx*dx+dz*dz
  if(!gap)return CURB
  if(gap>=CURB*(2*radius-CURB))return 0
  return CURB+Math.sqrt(radius*radius-gap)-radius
}
export const onWalk=(city,x,z)=>!!blockAt(city,x,z)
export function districtAt(x,z){
  if(onRidge(x,z))return 'Passo Alto'
  if(x< -473&&z>=-473)return 'Ponente'
  if(z< -HALF)return placeName(x,z)
  const r=Math.max(Math.abs(x),Math.abs(z))
  if(r<170)return districts[0]
  if(z<-HALF*.35)return districts[1]
  if(x>HALF*.35)return districts[2]
  if(z>HALF*.35)return districts[4]
  return districts[3]
}

// Circle against every solid within reach: buildings, parked cars and the
// harbour wall around the grid. Returns the deepest contact or null.
export function collide(city,x,z,r,out={},deck=false,ignore=null){
  let best=0
  let ref=null
  const test=(px,pz,nx,nz,depth)=>{if(depth>best){best=depth;out.x=px;out.z=pz;out.nx=nx;out.nz=nz;out.depth=depth;out.ref=ref}}
  if(onRidge(x,z)){
    ridgeContact(x,z,r,test)
    return best>0?out:null
  }
  roomContacts('city',x,z,r,test)
  for(const door of city.locked??[]){
    // Homes have glass walls and side openings, so a locked one is solid all round.
    if(door.foot){
      const [x0,x1,z0]=door.foot,sides=[[1,0,door.x+x1+r-x],[-1,0,x-door.x-x0+r],[0,1,door.z+r+.2-z],[0,-1,z-door.z-z0+r]]
      const [nx,nz,depth]=sides.reduce((a,b)=>b[2]<a[2]?b:a)
      if(depth>0)test(x,z,nx,nz,depth)
    }else if(Math.abs(x-door.x)<1.4+r&&Math.abs(z-door.z)<r+.2)
      test(x,door.z,0,1,r+.2+door.z-z)
  }
  const edge=HALF-1
  if(z>=-edge)ponenteContact(x,z,r,test,deck)
  if(z>=-edge&&x>edge-r)test(edge,z,-1,0,x-edge+r)
  if(z<-edge+1+r){
    const tunnel=boreContact(city.tunnel,x,z,r,test)
    if(!tunnel&&z> -HALF-10&&Math.abs(x-approach)>=6&&Math.abs(x-eastGate)>=6)test(x,-edge,0,1,-edge+r-z)
    harbourContacts(x,z,r,test)
  }
  // The south edge stays open where the coast road arrives through the gate.
  if(z>edge-r&&x<HALF-ROAD-1)test(x,edge,0,-1,z-edge+r)
  const bi=blockIndex(x),bj=blockIndex(z)
  for(let j=bj-1;j<=bj+1;j++)for(let i=bi-1;i<=bi+1;i++){
    if(i<0||j<0||i>=BLOCKS||j>=BLOCKS)continue
    for(const b of city.blocks[j*BLOCKS+i].items){
      const cx=Math.max(b.x0,Math.min(x,b.x1)),cz=Math.max(b.z0,Math.min(z,b.z1))
      let dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz)
      if(d>=r)continue
      if(d<1e-4){
        // Centre inside the footprint: leave through the nearest face.
        const faces=[[x-b.x0,-1,0],[b.x1-x,1,0],[z-b.z0,0,-1],[b.z1-z,0,1]].sort((p,q)=>p[0]-q[0])
        const [gap,fx,fz]=faces[0]
        test(x,z,fx,fz,gap+r)
        continue
      }
      test(cx,cz,dx/d,dz/d,r-d)
    }
  }
  for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(z)-1;j<=cell(z)+1;j++){
    for(const p of city.posts?.get(i+','+j)??[]){
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<r+p.r&&d>1e-4)test(p.x+dx/d*p.r,p.z+dz/d*p.r,dx/d,dz/d,r+p.r-d)
    }
  }
  for(const p of city.services??[])if(p!==ignore)for(const o of p.probes){
    const px=p.x+Math.sin(p.yaw)*o,pz=p.z-Math.cos(p.yaw)*o
    const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)
    if(d<r+p.radius&&d>.0001)test(px+dx/d, pz+dz/d,dx/d,dz/d,r+p.radius-d)
  }
  // Parked cars near the player, then the moving traffic.
  for(const list of [city.parkedNear??[],city.movers??[],city.units??[]])for(const p of list){
    ref=p
    for(const o of [-1.3,1.3]){
      const px=p.x+Math.sin(p.yaw)*o,pz=p.z-Math.cos(p.yaw)*o
      const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)
      if(d<r+1&&d>1e-4)test(px+dx/d,pz+dz/d,dx/d,dz/d,r+1-d)
    }
  }
  return best>0?out:null
}
// Keep only parked cars near the player in the contact list.
export function nearParked(city,x,z,reach=40){
  city.parkedNear=city.parked.filter(p=>Math.abs(p.x-x)<reach&&Math.abs(p.z-z)<reach)
}
export const ENTRY={x:HALF-ROAD/2+laneOffset(0),z:HALF}
export const spawn={x:line(4)+laneOffset(0),z:line(6)-20,yaw:0}
