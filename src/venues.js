// Coordinates mark the centre of an open doorway. Local +Z faces the street.
import {town,quay} from './san-lupo.js'
import studio from './venue-grids/studio.json' with {type:'json'}
import cafe from './venue-grids/cafe.json' with {type:'json'}
import arcade from './venue-grids/arcade.json' with {type:'json'}
import fuel from './venue-grids/fuel.json' with {type:'json'}
import house from './venue-grids/house.json' with {type:'json'}
import flats from './venue-grids/flats.json' with {type:'json'}
const {cos,sin,abs,hypot,max,min,floor,round,ceil}=Math
// Real interiors (public/venues/*.glb) block the walker through a 10 cm grid
// baked from the same geometry by the venue build script.
const grids={studio,cafe,arcade,fuel,house,flats}
for(const g of Object.values(grids))g.bits=Uint8Array.from(atob(g.bits),c=>c.charCodeAt(0))
const blocked=(g,i,k)=>i>=0&&k>=0&&i<g.nx&&k<g.nz&&(g.bits[(k*g.nx+i)>>3]>>((k*g.nx+i)&7)&1)
// Shop door at the origin; the pump canopy stands 28 m toward the street.
const station={model:'fuel',room:[[-7,12],-8.3,4],shell:false,front:28,sign:[3.8,5.65,28.05,8],signColor:'#ffffff'}
export const venues=[
  {name:'Sera Motors',kind:'studio',area:'city',x:21,z:139,y:.15,yaw:0,accent:0xf8b541,model:'studio',room:[[-9.6,7.6],-19,6.6],shell:false,sign:[0,5.75,.52,9.6],inSign:[-3.1,2.6,-15.6,3.6]},
  {name:'Caffè Bernini',kind:'cafe',area:'city',...town(40,9),y:quay,yaw:Math.asin(.28),accent:0x64cbbc,model:'cafe',room:[[-2.6,5.2],-5.9],shell:false,
    outline:[[-.8,0],[-2.6,-4.9],[3.8,-7.2],[5.2,-4.4],[2.5,0]]},
  {name:'Pixel Pier',kind:'arcade',area:'neon',x:130,z:0,y:.15,yaw:Math.PI/2,accent:0xfa559c,model:'arcade'},
  {name:'Porto Fuel',kind:'fuel',area:'city',x:22,z:-198,y:.15,yaw:0,accent:0x67e0ce,...station},
  {name:'Costa Service',kind:'fuel',area:'city',x:214,z:420,y:.15,yaw:0,accent:0xff923b,...station},
  {name:'Casa Verde',kind:'house',area:'city',x:-184,z:-67,y:.15,yaw:0,accent:0x89c79b,price:18500,model:'house',room:[[-2.8,10.6],-6.3,5.4],shell:false,foot:[-3.6,13.2,-7,3]},
  {name:'Aurora Flats',kind:'flat',area:'city',x:398,z:36,y:.15,yaw:0,accent:0xf9b35e,price:9500,model:'flats',room:[[-4.4,4.4],-7.8,5.5],shell:false,foot:[-9.6,9,-11.6,1.5]}
]
for(const v of venues){
  v.c=cos(v.yaw);v.s=sin(v.yaw)
  v.parts=[]
  v.grid=grids[v.model]
  // Room interior in local metres: x span, rear wall z, wall height.
  const [W,D,H]=v.room??[12,8,4]
  v.span=Array.isArray(W)?W:[-W/2,W/2];v.depth=-abs(D)
  // Build render geometry and walkable footprints from a single floor plan.
  const box=(x,y,z,w,h,d,color,solid=false)=>v.parts.push({x,y,z,w,h,d,color,solid})
  // Entrance floor and a ceiling over the fitted duplex (its model is a cutaway).
  if(v.model==='flats'){box(0,.03,-.45,10,.05,1.4,0x8a8680);box(0,5.57,-4.3,9,.1,7.2,0xd8d4cc)}
  if(v.model==='house'||v.model==='flats')for(const side of [-1,1])box(side*.95,.45,.3,.16,.9,.16,0x3a3530,true)
  if(v.kind==='studio'){
    // Turntable plinths for the display cars (venue-art.js places them).
    v.cars=[[0,-6,.5],[-4.8,-10.4,-.42],[4.4,-10.4,.42]]
    for(const [x,z] of v.cars){
      box(x,.09,z,3,.15,3,0x222930,true)
      box(x,.17,z,2.6,.02,2.6,v.accent)
    }
    // Door bollards keep cars out of the glass entrance.
    for(const side of [-1,1]){
      box(side*.91,.4,.62,.14,.8,.14,0x2a3036,true)
      box(side*.91,.8,.62,.16,.09,.16,v.accent)
    }
  }
  // Forecourt asphalt under the pump canopy.
  if(v.model==='fuel')box(3.8,.005,13.5,24,.03,29,0x45474b)
  if(v.shell===false)continue
  const dark=0x202833,oak=0x955c39,ivory=0xf4dfb6,light=0xfff3c7
  const arcade=v.kind==='arcade',cafe=v.kind==='cafe',paint=arcade?0x322244:cafe?0xf1cc91:0x53606a
  box(0,-.06,-D/2,W,.13,D,dark)
  for(let i=0;i<D*2;i++)box(0,.012,-.25-i*.5,W-.2,.016,.487,cafe?(i%2?oak:0xac784e):arcade?0x251f37:v.model?(i%2?0xb9bcbf:0xbfc2c4):0x585e64)
  box(0,H/2,-D+.1,W,H,.2,paint,true)
  if(v.kind==='fuel'){
    for(const x of [-4,4]){
      box(x,1.95,-5,.38,3.9,.38,ivory,true)
      box(x,.9,-2,1.32,1.8,.88,dark,true)
      box(x,1.31,-1.53,1,.54,.1,v.accent)
      box(x,.49,-1.53,1,.58,.1,ivory)
      box(x,1.92,-2,1.48,.25,1,v.accent)
    }
    box(0,4,-4,13,.24,9,dark)
    box(0,3.48,.03,13,1,.32,dark)
    box(0,2.94,.03,13,.1,.38,v.accent)
    for(const x of [-3,3])box(x,3.84,-4,.31,.09,6,light)
    continue
  }
  // Sera Motors: silver cladding and a full-height glass front (venue-art.js draws v.glass).
  const studio=v.kind==='studio',clad=0xd6dadd,G=H-1.2
  if(studio)v.glass=[]
  for(const side of [-1,1]){
    box(side*(W/2-.1),H/2,-D/2,.2,H,D,studio?clad:paint,true)
    if(studio){
      box(side*.91,.4,.36,.12,.8,.12,0x2a3036,true)
      box(side*.91,.8,.36,.14,.09,.14,v.accent)
      box(side*(W/2+1.3)/2,G/2,-.1,W/2-1.3,G,.2,null,true)
      v.glass.push({x:side*(W/2+1.3)/2,y:G/2,z:-.1,w:W/2-1.3,h:G,d:.04})
      for(let k=0;k<5;k++)box(side*(1.3+k*(W/2-1.3)/4),G/2,-.1,.12,G,.16,0x2a3036)
      box(side*(W/2+1.3)/2,.06,-.1,W/2-1.3,.12,.18,0x2a3036)
      box(side*(W/2-2.3),H-.98,-D/2,.12,.07,D-1.1,light)
      box(side*(W/2+.02),G,-D/2,.04,.12,D,v.accent)
      continue
    }
    box(side*(W/2+1.3)/2,(H-.1)/2,-.1,W/2-1.3,H-.1,.2,dark,true)
    box(side*.91,.4,.36,.12,.8,.12,dark,true)
    box(side*.91,.8,.36,.14,.09,.14,v.accent)
    box(side*1.32,1.55,.04,.09,3.1,.1,v.accent)
    for(let i=0;i<round((W/2-1.7)/.33);i++)box(side*(1.7+i*.33),1.45,.04,.15,2.83,.16,cafe?oak:0x39404d)
    box(side*(W/2-2.3),H-.98,-D/2,.12,.07,D-1.1,light)
    box(side*(W/2-.32),1.34,-D/2,.08,.09,D-.6,v.accent)
  }
  if(studio)box(0,H-.6,-.05,W+.2,1.2,.4,0xe8ebed)
  else box(0,H-.54,-.05,W,1,.4,dark)
  box(0,H,-D/2,W+.4,.24,D+.6,studio?0x9aa1a7:dark)
  box(0,H-1.09,.45,W+.35,.11,1.38,v.accent)
  for(let j=0;j<ceil((D-1)/1.78);j++)box(0,H-.19,-1-j*1.78,W-3,.06,.11,light)
  box(0,1.58,-D+.26,W-2,.12,.08,v.accent)
  if(v.price){
    // Ground-floor living room and bedroom. The flats rise above the lobby.
    if(v.kind==='flat'){
      box(0,10,-4,12,12,8,0x71665f)
      for(let j=0;j<4;j++)for(const x of [-4,-1.35,1.35,4]){
        box(x,5.6+j*3,.04,1.79,1.6,.12,(j+x)%2?0x36546b:ivory)
        box(x,4.7+j*3,.22,2.03,.13,.6,dark)
      }
    }else{
      for(let i=0;i<9;i++)box(0,4.22+.2*i,-4,12.9-i*1.34,.23,8.9-i*.49,0xa14e39)
    }
    box(-3,.28,-5.8,3.3,.55,3.4,oak,true)
    box(-3,.65,-5.8,3.23,.22,3.3,ivory)
    box(-3,.8,-6.95,2.7,.18,.56,light)
    box(-3,.79,-5.1,3.28,.13,1.96,v.accent)
    box(3.6,.34,-5.7,3.55,.67,1.35,v.accent,true)
    box(3.6,.99,-6.32,3.55,.67,.23,v.accent)
    box(3.6,.31,-3.4,2.44,.61,1.1,oak,true)
    box(0,.035,-4,2.8,.02,5.9,0x803e3c)
  }else if(cafe){
    box(0,.53,-6,8,1.06,1.15,oak,true)
    box(0,1.11,-6,8.3,.12,1.32,ivory)
    for(const x of [-3,3]){
      box(x,.39,-2.8,1.45,.78,1.25,oak,true)
      box(x,.82,-2.8,1.54,.09,1.35,ivory)
      for(const s of [-1,1]){
        box(x+s*1.11,.26,-2.8,.55,.52,.6,0x29534a,true)
        box(x+s*1.36,.74,-2.8,.09,.65,.6,0x377668)
      }
      box(x,.95,-2.8,.18,.18,.18,light)
      box(x,3.42,-2.8,.035,.92,.035,dark)
      box(x,2.9,-2.8,.66,.29,.66,v.accent)
    }
    for(let i=0;i<6;i++)box(-2+i*.32,1.28,-6,.17,.21,.17,light)
    box(2,1.45,-6,1.1,.56,.64,dark)
  }else if(arcade){
    for(let i=0;i<8;i++)box(0,.028,-.4-i*.76,4.4,.01,.042,i%2?v.accent:0x6bccff)
  }else{
    // Turntable plinths for the display cars (venue-art.js places them).
    v.cars=[[0,-5.4,.5],[-4.9,-14.2,-.42],[4.9,-14.2,.42]]
    for(const [x,z,a] of v.cars){
      box(x,.09,z,3,.15,3,0x222930,true)
      box(x,.17,z,2.6,.02,2.6,v.accent)
    }
  }
}
export function localRoom(v,x,z){
  const dx=x-v.x,dz=z-v.z
  return {x:v.c*dx-v.s*dz,z:v.s*dx+v.c*dz}
}
export function nearRoom(v,p,m){
  const q=localRoom(v,p.x,p.z)
  if(v.foot)return q.x>v.foot[0]-m&&q.x<v.foot[1]+m&&q.z>v.foot[2]-m&&q.z<v.foot[3]+m
  return q.x>v.span[0]-m&&q.x<v.span[1]+m&&q.z<(v.front??0)+m&&q.z>v.depth-m
}
export function insideVenue(area,p){
  return venues.find(v=>{
    if(area!==v.area)return false
    const q=localRoom(v,p.x,p.z)
    if(v.outline)return v.outline.reduce((inside,[ax,az],i,o)=>{
      const [bx,bz]=o[(i+1)%o.length]
      return (az>q.z)!==(bz>q.z)&&q.x<ax+(q.z-az)*(bx-ax)/(bz-az)?!inside:inside
    },false)
    return q.x>v.span[0]&&q.x<v.span[1]&&q.z<0&&q.z>v.depth
  })
}
export function roomContacts(area,x,z,r,test){
  for(const v of venues){
    if(v.area!==area||hypot(v.x-x,v.z-z)>reach(v)+r)continue
    const p=localRoom(v,x,z)
    if(v.grid)gridContact(v,p,r,test)
    for(const b of v.parts){
      if(!b.solid)continue
      const u=p.x-b.x,w=p.z-b.z,a=b.w/2,h=b.d/2
      if(abs(u)>=a+r||abs(w)>=h+r)continue
      let dx=u-max(-a,min(a,u)),dz=w-max(-h,min(h,w)),len=hypot(dx,dz)
      if(len>=r)continue
      if(len>1e-6){dx/=len;dz/=len}
      else if(a-abs(u)<h-abs(w)){dx=u<0?-1:1;len=abs(u)-a}
      else{dz=w<0?-1:1;len=abs(w)-h}
      const nx=v.c*dx+v.s*dz,nz=-v.s*dx+v.c*dz
      test(x-nx*len,z-nz*len,nx,nz,r-len)
    }
  }
}
const reach=v=>v.outline?10:v.foot?hypot(max(-v.foot[0],v.foot[1]),min(v.foot[2],-v.foot[3]))+2:hypot(max(-v.span[0],v.span[1]),min(v.depth,-(v.front??0)))+2
// Deepest overlap of a circle with the blocked cells, pushed out along the
// line from the nearest blocked point to the centre.
function gridContact(v,p,r,test){
  const g=v.grid,c=g.cell
  let best=r,bx=0,bz=0
  const i0=floor((p.x-r-g.x0)/c),i1=floor((p.x+r-g.x0)/c),k0=floor((p.z-r-g.z0)/c),k1=floor((p.z+r-g.z0)/c)
  for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){
    if(!blocked(g,i,k))continue
    const qx=max(g.x0+i*c,min(g.x0+i*c+c,p.x)),qz=max(g.z0+k*c,min(g.z0+k*c+c,p.z)),d=hypot(p.x-qx,p.z-qz)
    if(d<best){best=d;bx=qx;bz=qz}
  }
  if(best>=r)return
  let dx=p.x-bx,dz=p.z-bz
  if(best<1e-6){dx=0;dz=1}else{dx/=best;dz/=best}
  const nx=v.c*dx+v.s*dz,nz=-v.s*dx+v.c*dz,x=v.x+v.c*bx+v.s*bz,z=v.z-v.s*bx+v.c*bz
  test(x,z,nx,nz,r-best)
}
export function roomCamera(area,w,distance){
  if(!venues.some(v=>v.area===area&&hypot(w.x-v.x,w.z-v.z)<reach(v)))return distance
  for(let d=.12;d<distance;d+=.12){
    let hit=false
    roomContacts(area,w.x-sin(w.view)*d,w.z+cos(w.view)*d,.16,()=>{hit=true})
    if(hit)return max(.05,d-.22)
  }
  return distance
}
