// Porto Sera asphalt survey. Axis 0 runs along Z, axis 1 along X.
// All distances are metres, measured from the low end of a block.
import {random,smooth} from './route.js'

export const DENT=1,HOLE=2,PATCH=3,WORK=4

// Only curbside bays are closed. Leave a full four-lane carriageway,
// the crossings and the two ends of each parking strip clear.
const works=[
  // axis, street, block, side and station
  [0,4,3,1,34],[0,4,5,1,39],[1,6,6,-1,54],[0,7,2,-1,27],
  [1,2,1,1,47],[1,4,5,1,32],[0,2,7,1,51],[1,7,3,-1,39]
]

function markSite(axis,point,bay,t,r,sites,cones){
  sites.push({axis,...point(bay,t)})
  for(const across of [-.88,.88])for(const station of [-3.25,-1.1,1.1,3.25]){
    cones.push({...point(bay+across,t+station),yaw:r()*1.57,group:0,name:'road_cone',y:0})
  }
}
function reservedBay(sites,p){
  return sites.some(s=>{
    const dx=Math.abs(p.x-s.x),dz=Math.abs(p.z-s.z)
    return (s.axis?dz:dx)<1.5&&(s.axis?dx:dz)<6.5
  })
}

export function streetRepairs(seed,{BLOCKS,BLOCK,ROAD,LANE_WIDTH,line,blockMin}){
  const pitch=BLOCK+ROAD,half=ROAD/2,origin=line(0)
  const key=(axis,i,j)=>(axis*(BLOCKS+1)+i)*BLOCKS+j
  const segments=[],cones=[],sites=[]
  const at=(axis,i,j)=>segments[key(axis,i,j)]
  for(let axis=0;axis<2;axis++)for(let i=0;i<=BLOCKS;i++)for(let j=0;j<BLOCKS;j++){
    const id=key(axis,i,j),r=random(seed^Math.imul(id+1,0x79a3f65b))
    const row=segments[id]=[]
    function point(offset,t){
      const u=line(i)+offset,v=blockMin(j)+t
      return axis?{x:v,z:u}:{x:u,z:v}
    }
    function add(type,offset,t,rx,rz,depth){
      row.push({type,offset,t,rx,rz,depth,age:r(),...point(offset,t)})
    }
    const site=works.find(([a,b,c])=>a===axis&&i===b&&j===c)
    if(site){
      const side=site[3],t=site[4],bay=side*(half+2*LANE_WIDTH)/2
      add(WORK,bay,t,.68,2.55,-.044)
      markSite(axis,point,bay,t,r,sites,cones)
    }
    // The approach past Hotel Stella and the route north from the spawn
    // each show a sunken wheel track, a cracked hole and a separate repair.
    if(!axis&&i===4&&(j===3||j===5)){
      add(DENT,-2.57,j===3?16:13,.85,1.73,-.028)
      add(HOLE,2.58,j===3?24:29,.56,.73,-.078)
      add(PATCH,4.92,j===3?44:52,1.21,2.64,.009)
    }else if(r()<.58){
      const n=r()<.36?2:1
      for(let k=0;k<n;k++){
        const t=(n===1?14+r()*56:15+k*38+r()*15)
        if(site&&Math.abs(site[4]-t)<10)continue
        const lane=(r()<.5?.5:1.5)*LANE_WIDTH*(r()<.5?-1:1)
        const wheel=lane+(r()<.5?-.8:.8)
        const choice=r()
        // Avoid the two iron service covers on the inner lane.
        if(lane>0&&lane<LANE_WIDTH&&Math.abs(Math.abs(t-BLOCK/2)-19)<5)continue
        if(choice<.24)add(HOLE,wheel,t,.28+r()*.31,.35+r()*.47,-.041-r()*.047)
        else if(choice<.53)add(DENT,wheel,t,.53+r()*.48,.96+r()*1.28,-.014-r()*.023)
        else add(PATCH,lane+(r()-.5)*.72,t,.65+r()*.78,.84+r()*2.46,.004+r()*.009)
      }
    }
    row.sort((a,b)=>a.t-b.t)
  }

  // Lookup is local to the current road segment, including for physics.
  function height(x,z){
    for(let axis=0;axis<2;axis++){
      const u=(axis?z:x)-origin,v=(axis?x:z)-origin
      const i=Math.round(u/pitch),j=Math.floor(v/pitch)
      if(i<0||i>BLOCKS||j<0||j>=BLOCKS||Math.abs(u-i*pitch)>=half)continue
      const along=v-j*pitch-half
      if(along<=0||along>=BLOCK)continue
      for(const f of at(axis,i,j)){
        const a=(u-i*pitch-f.offset)/f.rx,b=(along-f.t)/f.rz
        if(Math.abs(a)<1.4&&Math.abs(b)<1.4)return relief(f,profile(f,a,b))
      }
    }
    return 0
  }
  return {segments,at,height,cones,sites,reserved:p=>reservedBay(sites,p)}
}

// The night district has seven unequal sections. Each ends at a junction
// or a turnaround. Stations and lateral offsets are in local metres.
export function nightRepairs(segments,bay){
  const cones=[],sites=[],r=random(902)
  for(const section of segments){
    const {axis,centre,start,length,work}=section
    const point=(offset,t)=>axis?{x:start+t,z:centre+offset}:{x:centre+offset,z:start+t}
    const row=section.row=[]
    function add(type,offset,t,rx,rz,depth){
      row.push({type,offset,t,rx,rz,depth,age:r(),...point(offset,t)})
    }
    if(work){
      const [side,t]=work
      add(WORK,side*bay,t,.68,2.55,-.044)
      markSite(axis,point,side*bay,t,r,sites,cones)
    }
    for(let k=0;k<4;k++){
      const t=length*(.15+k*.23)+(r()-.5)*7
      if(work&&Math.abs(work[1]-t)<10)continue
      const lane=(r()<.5?1.75:5.25)*(r()<.5?-1:1)
      const wheel=lane+(r()<.5?-.8:.8)
      if(k===1)add(HOLE,wheel,t,.35+r()*.24,.48+r()*.31,-.045-r()*.04)
      else if(k===2)add(DENT,wheel,t,.76,1.2+r()*.9,-.018-r()*.018)
      else add(PATCH,lane,t,.84+r()*.49,1.25+r()*1.74,.005+r()*.006)
    }
    row.sort((a,b)=>a.t-b.t)
  }
  function height(x,z){
    for(const section of segments){
      const {axis,centre,start,length,row,half}=section
      const u=(axis?z:x)-centre,t=(axis?x:z)-start
      if(Math.abs(u)>half||t<0||t>length)continue
      for(const f of row){
        const a=(u-f.offset)/f.rx,b=(t-f.t)/f.rz
        if(Math.abs(a)<1.4&&Math.abs(b)<1.4)return relief(f,profile(f,a,b))
      }
    }
    return 0
  }
  return {segments,cones,sites,height,reserved:p=>reservedBay(sites,p)}
}

// Negative relief is cut into the actual road mesh. The tyre sampler uses
// the same outline as the two shader coordinates and signed edge distance.
function profile(f,x,y){
  if(f.type>=PATCH){
    const a=Math.abs(x+.07*y*(2*f.age-1)),b=Math.abs(y-.025*x)
    return Math.max(a,b)+.17*Math.max(0,a+b-1.61)
  }
  const theta=Math.atan2(y,x),phase=f.age*6.28
  const wobble=.104*Math.sin(3*theta+phase)+.081*Math.cos(5*theta-phase)+.063*Math.sin(9*theta+phase)
  return Math.hypot(x,y)*(1+(f.type===HOLE?1:.32)*wobble)
}
function relief(f,d){
  if(d>=1.15)return 0
  if(f.type===DENT)return f.depth*(1-smooth(.08,1.15,d))
  if(f.type===HOLE)return f.depth*(1-smooth(.47,1.03,d))+.007*(1-smooth(0,.11,Math.abs(d-.94)))
  return f.depth*(1-smooth(.86,1.06,d))
}

// Subdivide only the small rectangles containing defects. The falloff
// reaches zero before their edges, which join the original flat road.
export function repairedStrip(row,half,length,emit,triangle,touch=false){
  let cursor=0
  function flat(a,b,x0=-half,x1=half){
    if(b<=a||x1<=x0)return
    const l=emit(x0,a),r=emit(x1,a),u=emit(x0,b),v=emit(x1,b)
    triangle(l,u,r);triangle(r,u,v)
  }
  for(const f of row){
    const n=f.type===HOLE?(touch?14:22):f.type===DENT?(touch?6:8):(touch?8:12)
    const a=f.t-1.4*f.rz,b=f.t+1.4*f.rz
    const l=Math.max(-half,f.offset-1.4*f.rx),r=Math.min(half,f.offset+1.4*f.rx)
    flat(cursor,a);flat(a,b,-half,l);flat(a,b,r,half)
    const previous=[]
    for(let j=0;j<=n;j++){
      let left,diagonal
      for(let i=0;i<=n;i++){
        const u=l+(r-l)*i/n,v=a+(b-a)*j/n
        const x=(u-f.offset)/f.rx,y=(v-f.t)/f.rz,d=profile(f,x,y)
        const vertex=emit(u,v,relief(f,d),x,y,f.type+.5*f.age,d)
        if(i&&j){
          triangle(diagonal,left,previous[i])
          triangle(previous[i],left,vertex)
        }
        diagonal=previous[i];previous[i]=vertex;left=vertex
      }
    }
    cursor=b
  }
  flat(cursor,length)
}
