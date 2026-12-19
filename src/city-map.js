// Porto Sera, an open grid city on the lake. Units are metres, +X east,
// -Z north (the physics forward axis at zero yaw). Everything here is
// deterministic, so the scene, collision and minimap always agree.
import {random} from './route.js'

// Streets use the mountain road's own cross-section: two 3.9 m lanes and
// a shoulder each side for kerbside parking.
export const BLOCKS=9, BLOCK=84, ROAD=12, WALK=4.5, CURB=.15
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
        // A low civic hall on the plaza's north edge.
        addBuilding(b,buildings,{x0:ix0+14,z0:iz0+2,x1:ix0+inner-14,z1:iz0+22,h:16,col:[.9,.86,.78,1],roof:1})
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
  // kerb; parked cars use the outer lane, never across an intersection.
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
        // Kerbside on the shoulder, 1.15 m off the kerb.
        parked.push({x:e.ax+tx*t+e.nx*1.15,z:e.az+tz*t+e.nz*1.15,yaw:Math.atan2(tx,-tz)+(rnd()<.5?0:Math.PI),id:fleetId(rnd),tint:(rnd()*8)|0})
      }
    }
  }
  for(let i=1;i<BLOCKS;i++)for(let j=1;j<BLOCKS;j++)signals.push({x:line(i),z:line(j)})
  return {blocks,buildings,trees,lamps,parked,signals}
}
function addBuilding(block,list,b){
  b.x0=Math.min(b.x0,b.x1-2);b.z0=Math.min(b.z0,b.z1-2)
  list.push(b);block.items.push(b)
}

// The mountain road's mix: Verona lites 0-2 about 30%, Viaggio 3-5 otherwise.
export const fleetId=rnd=>rnd()<.3?(rnd()*3)|0:3+((rnd()*3)|0)
export const blockIndex=v=>Math.floor((v+HALF-ROAD)/PITCH)
export function blockAt(city,x,z){
  const i=blockIndex(x),j=blockIndex(z)
  if(i<0||j<0||i>=BLOCKS||j>=BLOCKS)return null
  const b=city.blocks[j*BLOCKS+i]
  return x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1?b:null
}
export const onWalk=(city,x,z)=>!!blockAt(city,x,z)
export function districtAt(x,z){
  const r=Math.max(Math.abs(x),Math.abs(z))
  if(r<170)return districts[0]
  if(z<-HALF*.35)return districts[1]
  if(x>HALF*.35)return districts[2]
  if(z>HALF*.35)return districts[4]
  return districts[3]
}

// Circle against every solid within reach: buildings, parked cars and the
// harbour wall around the grid. Returns the deepest contact or null.
export function collide(city,x,z,r,out={}){
  let best=0
  const test=(px,pz,nx,nz,depth)=>{if(depth>best){best=depth;out.x=px;out.z=pz;out.nx=nx;out.nz=nz;out.depth=depth}}
  const edge=HALF-1
  if(x<-edge+r)test(-edge,z,1,0,-edge+r-x)
  if(x>edge-r)test(edge,z,-1,0,x-edge+r)
  if(z<-edge+r)test(x,-edge,0,1,-edge+r-z)
  if(z>edge-r)test(x,edge,0,-1,z-edge+r)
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
  // Parked cars near the player, then the moving traffic.
  for(const list of [city.parkedNear??[],city.movers??[]])for(const p of list){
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
export const spawn={x:line(4)+1.95,z:line(6)-20,yaw:0}
