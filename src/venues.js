// Coordinates mark the centre of an open doorway. Local +Z faces the street.
import {town,quay} from './san-lupo.js'
const {cos,sin,abs,hypot,max,min}=Math
export const venues=[
  {name:'Sera Motors',kind:'studio',area:'city',x:21,z:139,y:.15,yaw:0,accent:0xf8b541},
  {name:'Caffè Molo',kind:'cafe',area:'city',...town(40,9),y:quay,yaw:Math.asin(.28),accent:0x64cbbc},
  {name:'Pixel Pier',kind:'arcade',area:'neon',x:130,z:0,y:.15,yaw:Math.PI/2,accent:0xfa559c},
  {name:'Porto Fuel',kind:'fuel',area:'city',x:22,z:-170,y:.15,yaw:0,accent:0x67e0ce},
  {name:'Costa Service',kind:'fuel',area:'city',x:214,z:448,y:.15,yaw:0,accent:0xff923b},
  {name:'Casa Verde',kind:'house',area:'city',x:-184,z:-67,y:.15,yaw:0,accent:0x89c79b,price:18500},
  {name:'Aurora Flats',kind:'flat',area:'city',x:398,z:36,y:.15,yaw:0,accent:0xf9b35e,price:9500}
]
for(const v of venues){
  v.c=cos(v.yaw);v.s=sin(v.yaw)
  v.parts=[]
  // Build render geometry and walkable footprints from a single floor plan.
  const box=(x,y,z,w,h,d,color,solid=false)=>v.parts.push({x,y,z,w,h,d,color,solid})
  const dark=0x202833,oak=0x955c39,ivory=0xf4dfb6,light=0xfff3c7
  const arcade=v.kind==='arcade',cafe=v.kind==='cafe',paint=arcade?0x322244:cafe?0xf1cc91:0x53606a
  box(0,-.06,-4,12,.13,8,dark)
  for(let i=0;i<16;i++)box(0,.012,-.25-i*.5,11.8,.016,.487,cafe?(i%2?oak:0xac784e):arcade?0x251f37:0x585e64)
  box(0,2,-7.9,12,4,.2,paint,true)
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
  for(const side of [-1,1]){
    box(side*5.9,2,-4,.2,4,8,paint,true)
    box(side*3.65,1.95,-.1,4.7,3.9,.2,dark,true)
    box(side*.91,.4,.36,.12,.8,.12,dark,true)
    box(side*.91,.8,.36,.14,.09,.14,v.accent)
    box(side*1.32,1.55,.04,.09,3.1,.1,v.accent)
    for(let i=0;i<13;i++)box(side*(1.7+i*.33),1.45,.04,.15,2.83,.16,cafe?oak:0x39404d)
    box(side*3.7,3.02,-4,.12,.07,6.9,light)
    box(side*5.68,1.34,-4,.08,.09,7.4,v.accent)
  }
  box(0,3.46,-.05,12,1,.4,dark)
  box(0,4,-4,12.4,.24,8.6,dark)
  box(0,2.91,.45,12.35,.11,1.38,v.accent)
  for(let j=0;j<4;j++)box(0,3.81,-1-j*1.78,9,.06,.11,light)
  box(0,1.58,-7.74,10,.12,.08,v.accent)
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
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const x=4.6*side,z=-1.4-1.54*i,glow=[v.accent,0x53fcdb,0xfcd254,0x8a83ff][i]
      box(x,1,z,1.3,2,1.25,0x100d22,true)
      box(x-.66*side,1.45,z,.06,.81,1,glow)
      box(x-.7*side,1.42,z,.06,.66,.88,0x161b42)
      for(let k=0;k<5;k++)box(x-.74*side,1.3+.19*Math.sin(k+i),z-.32+.15*k,.03,.09,.1,glow)
      box(x,2.09,z,1.37,.17,1.29,glow)
      box(x-.75*side,.94,z,.6,.14,1.2,0x534063,true)
      box(x-.85*side,1.09,z,.11,.22,.11,glow)
    }
    for(let i=0;i<10;i++)box(0,.028,-.4-i*.76,5,.01,.042,i%2?v.accent:0x6bccff)
  }else{
    // Showroom plinth and wheel display. A real garage body sits on the plinth.
    box(0,.09,-4.9,6,.15,3.2,0x222930,true)
    box(0,.11,-3.29,5.95,.045,.03,v.accent)
    for(const side of [-1,1])for(let i=0;i<5;i++)
      box(side*5.73,1.78,-1.1-i*1.32,.08,3.2,.09,light)
  }
}
export function localRoom(v,x,z){
  const dx=x-v.x,dz=z-v.z
  return {x:v.c*dx-v.s*dz,z:v.s*dx+v.c*dz}
}
export function insideVenue(area,p){
  return venues.find(v=>{
    if(area!==v.area)return false
    const q=localRoom(v,p.x,p.z)
    return abs(q.x)<6&&q.z<0&&q.z>-8
  })
}
export function roomContacts(area,x,z,r,test){
  for(const v of venues){
    if(v.area!==area||abs(v.x-x)>12||abs(v.z-z)>12)continue
    const p=localRoom(v,x,z)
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
export function roomCamera(area,w,distance){
  if(!venues.some(v=>v.area===area&&hypot(w.x-v.x,w.z-v.z)<14))return distance
  for(let d=.12;d<distance;d+=.12){
    let hit=false
    roomContacts(area,w.x-sin(w.view)*d,w.z+cos(w.view)*d,.16,()=>{hit=true})
    if(hit)return max(.05,d-.22)
  }
  return distance
}
