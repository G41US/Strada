import {town,blocks as lupoBlocks,houses,quay,steps,terrace} from "./san-lupo.js"
import {widths} from "./villages.js"
// Porto Sera's buildings and street furniture in the village kit: the
// authored Lago houses, lamps, cypresses and drains from villages.bin, plus
// palazzi and towers assembled here from the same atlas tiles. Every block
// is one StreetBlock, merged on demand with near and far detail.
import * as T from 'three'
import {StreetBlock,unpack,villageSurface,MAP_W,MAP_H} from './villages.js'
import {binary} from './asset.js'
import {materialImage} from './surface-images.js'
import {random} from './route.js'
import {WALK,CURB,HALF,BLOCKS,ROAD,GATE_PIER,line} from './city-map.js'
import {TERRACE} from './city-link.js'

const V=T.Vector3
// Atlas tiles (villages.webp, 8 x 8): see the slot numbers in villages.js.
const PLASTER=0,STONE=1,LIGHT=2,COBBLES=3,SLATE=5,SHUTTER=8,WINDOW=9,CURTAIN=10,SHOP=11,DOOR=12,
  DIAMOND=17,BRICK=19,OCHRE=20,DARK=22,HEDGE=23,CONCRETE=61,PANEL=62,ASHLAR=57,PAVING=59
const signs=[24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,44,45]
const TILE=2.15, COPPI=4, IRON=7, ZINC=21
const white=[1,1,1],stoneTone=[.93,.93,.94],mortar=[.74,.736,.716]
// Faces that carry no baked occlusion read a white texel of the atlas.
const open=new Uint16Array([80,32688,80,32688,80,32688,80,32688])
const decor={Bottega:['market','menu'],Pane:['market','menu'],Fiori:['market','menu'],Luna:['cafe','menu'],
  DuePini:['cafe','menu'],Gelato:['cafe','menu'],Cicli:['bicycle','bicycle'],Albergo:['planter','planter'],Alba:['planter','planter']}

function cityBlock(b){
  const block=Object.create(StreetBlock.prototype)
  Object.assign(block,{flat:true,start:0,end:0,center:new V((b.x0+b.x1)/2,CURB,(b.z0+b.z1)/2),items:[],faces:[],mesh:null,near:false,staging:null})
  block.source=b
  return block
}
// Kit object at world (x,z), its local -y facing the outward normal (nx,nz).
function place(block,id,x,y,z,nx,nz,tone=white,sx=1,sy=1,sz=1){
  const c=block.center
  block.items.push({id,p:new V(x-c.x,y,z-c.z),si:-nx,co:nz,tone,sx,sy,sz,tx:0,ty:0})
}
// One textured quad: origin o, right r (unit, as seen from outside), up u.
function quad(block,o,r,u,w,h,slot,tone,detail=false){
  const a=o.clone(),b=o.clone().addScaledVector(r,w),c=b.clone().addScaledVector(u,h),d=a.clone().addScaledVector(u,h)
  block.faces.push({points:[a,b,c,d],n:new V().crossVectors(c.clone().sub(a),d.clone().sub(b)).normalize().multiplyScalar(127),
    slot,tone,w:w/TILE,h:h/TILE,off:0,detail,shelter:open})
}
// A tile stretched once over the quad (windows, doors, signs).
function panel(block,o,r,u,w,h,slot,tone=white,detail=false){
  quad(block,o,r,u,w,h,slot,tone,detail)
  const f=block.faces.at(-1);f.w=1;f.h=1
}
// Box from a front face: depth d toward -n, used for sills, cornices, slabs.
function box(block,o,r,n,w,h,d,slot,tone,detail){
  const up=new V(0,1,0),back=n.clone().multiplyScalar(-d)
  quad(block,o,r,up,w,h,slot,tone,detail)
  quad(block,o.clone().addScaledVector(up,h),r,back.clone().normalize(),w,d,slot,tone,detail)
  quad(block,o.clone().add(back),n,up,d,h,slot,tone,detail)
  quad(block,o.clone().addScaledVector(r,w),n.clone().negate(),up,d,h,slot,tone,detail)
  quad(block,o.clone().add(back),r,n,w,d,slot,tone,detail)
}
// A recessed opening: the panel set back by depth, four reveals around it.
function opening(block,o,r,n,w,h,depth,slot,reveal,tone){
  const up=new V(0,1,0),back=n.clone().multiplyScalar(-depth)
  const inward=n.clone().negate()
  panel(block,o.clone().add(back),r,up,w,h,slot)
  const glass=block.faces.at(-1)
  // When reveals drop out of the far mesh, bring the glass to the wall.
  closeAtDistance(block,n,depth)
  quad(block,o.clone(),r,inward,w,depth,reveal,tone,true)
  quad(block,o.clone().addScaledVector(up,h).add(back),r,n,w,depth,reveal,tone,true)
  quad(block,o.clone(),inward,up,depth,h,reveal,tone,true)
  quad(block,o.clone().addScaledVector(r,w).add(back),n,up,depth,h,reveal,tone,true)
  return glass
}

function closeAtDistance(block,n,depth){
  const f=block.faces.at(-1)
  f.flush=f.points.map(p=>p.clone().addScaledVector(n,depth))
}

const canvas=[[.58,.11,.055],[.065,.27,.19],[.08,.18,.34],[.63,.32,.08]]
function canopy(block,o,r,n,w,accent){
  const up=new V(0,1,0),slope=n.clone().multiplyScalar(1.14).addScaledVector(up,-.43)
  const tip=o.clone().add(slope),len=slope.length()
  slope.normalize()
  // Alternating dyed and unbleached canvas, with a short vertical valance.
  for(let k=0;k<7;k++){
    const tint=k%2?[1,.93,.78]:accent,x=k*w/7
    quad(block,tip.clone().addScaledVector(r,x),r,slope.clone().negate(),w/7,len,PLASTER,tint,true)
    quad(block,o.clone().addScaledVector(r,x),r,slope,w/7,len,PLASTER,tint,true)
    quad(block,tip.clone().addScaledVector(r,x).addScaledVector(up,-.16),r,up,w/7,.16,PLASTER,tint,true)
  }
}
function balcony(block,at,r,n,a,len,y,flowers){
  const front=(x,v,d)=>at(x,y+v).addScaledVector(n,d)
  const up=new V(0,1,0),iron=[.22,.24,.23]
  box(block,front(a,-.06,1.06),r,n,len,.19,1.06,ASHLAR,stoneTone,true)
  // A low masonry curb, iron cap rail, verticals and two end returns.
  box(block,front(a,.13,1.06),r,n,len,.26,.12,ASHLAR,stoneTone,true)
  box(block,front(a,1.06,1.04),r,n,len,.07,.08,IRON,iron,true)
  const bars=Math.ceil(len/.36)
  for(let k=0;k<=bars;k++)quad(block,front(a+k*(len-.046)/bars,.39,1.01),r,up,.046,.67,IRON,iron,true)
  for(const side of [0,len-.09])box(block,front(a+side,.13,.94),r,n,.09,1,.94,ASHLAR,stoneTone,true)
  if(flowers){
    const x=a+len*.5-.6
    box(block,front(x,.61,1.24),r,n,1.2,.23,.23,OCHRE,[.7,.38,.23],true)
    box(block,front(x-.03,.84,1.27),r,n,1.26,.21,.27,flowers,white,true)
  }
}

// Street facade of a classic palazzo, w metres wide and h tall.
function palazzo(block,o,r,n,w,h,col,rnd){
  const up=new V(0,1,0),at=(x,y)=>o.clone().addScaledVector(r,x).addScaledVector(up,y)
  const wall=[PLASTER,LIGHT,OCHRE,BRICK][(rnd()*4)|0]
  const tone=wall===BRICK?white:col.slice(0,3)
  const base=4.2,storey=3.35,floors=Math.max(1,Math.floor((h-base-.9)/storey))
  const bays=Math.max(1,Math.round(w/3.4)),bay=w/bays
  const sign=signs[(rnd()*signs.length)|0],glass=rnd()<.5?WINDOW:CURTAIN,shutters=rnd()<.6
  const accent=canvas[sign%canvas.length]
  // Rusticated stone base with shopfronts, doors and painted signs.
  for(let k=0;k<bays;k++){
    const x=k*bay,ww=bay*.72,m=(bay-ww)/2
    quad(block,at(x,0),r,up,m,base,STONE,stoneTone)
    quad(block,at(x+m+ww,0),r,up,m,base,STONE,stoneTone)
    quad(block,at(x+m,2.95),r,up,ww,base-2.95,STONE,stoneTone)
    quad(block,at(x+m,0),r,up,ww,.3,STONE,stoneTone)
    opening(block,at(x+m,.3),r,n,ww,2.65,.32,k%3===1?DOOR:SHOP,STONE,stoneTone)
    if(k%3===1){
      box(block,at(x+m-.08,0).addScaledVector(n,.25),r,n,ww+.16,.15,.25,ASHLAR,stoneTone,true)
    }else if((k+sign)%2===0)canopy(block,at(x+m-.12,3.02),r,n,ww+.24,accent)
    if(k%3!==1)panel(block,at(x+m,3.08).addScaledVector(n,.05),r,up,ww,.82,k===0?sign:signs[(sign+k*7)%signs.length],white,true)
  }
  box(block,at(0,base-.05).addScaledVector(n,.22),r,n,w,.28,.22,ASHLAR,stoneTone,true)
  // Upper storeys: windows in bays, shutters, sills and the odd balcony.
  const ww=1.25,wh=1.95,sill=.85
  for(let f=0;f<floors;f++){
    const y=base+f*storey
    const terrace=(f%2===0&&f>0&&rnd()<.45)||f===0
    const middle=Math.floor((bays-1)/2),count=bays%2?1:2
    for(let k=0;k<bays;k++){
      const x=k*bay,m=(bay-ww)/2
      const door=terrace&&k>=middle&&k<middle+count
      const low=door ? .14 : sill,high=wh+sill-low
      quad(block,at(x,y),r,up,bay,low,wall,tone)
      quad(block,at(x,y+sill+wh),r,up,bay,storey-sill-wh,wall,tone)
      quad(block,at(x,y+low),r,up,m,high,wall,tone)
      quad(block,at(x+m+ww,y+low),r,up,m,high,wall,tone)
      opening(block,at(x+m,y+low),r,n,ww,high,.2,(k+f+sign)%4===0?CURTAIN:glass,ASHLAR,stoneTone)
      if(!door)box(block,at(x+m-.12,y+sill-.12).addScaledVector(n,.1),r,n,ww+.24,.12,.1,ASHLAR,stoneTone,true)
      if(shutters)for(const s of [-1,1])panel(block,at(s<0?x+m-.62:x+m+ww+.02,y+low).addScaledVector(n,.03),r,up,.6,high,SHUTTER,[.62,.86,.7],true)
    }
    if(terrace)balcony(block,at,r,n,middle*bay+.25,count*bay-.5,y,f===0?48+sign%6:0)
  }
  const top=base+floors*storey
  quad(block,at(0,top),r,up,w,h-top,wall,tone)
  box(block,at(-.2,h-.55).addScaledVector(n,.4),r,n,w+.4,.55,.4,ASHLAR,stoneTone)
}
// Office tower facade: pilasters, spandrels and continuous glazing.
function tower(block,o,r,n,w,h,col,rnd){
  const up=new V(0,1,0),at=(x,y)=>o.clone().addScaledVector(r,x).addScaledVector(up,y)
  const skin=col[3]===3?PANEL:rnd()<.5?CONCRETE:ASHLAR,tone=col.slice(0,3).map(v=>.75+v*.4)
  const lobby=5.4,storey=3.6,floors=Math.floor((h-lobby-1.5)/storey)
  const piers=Math.max(2,Math.round(w/7.2)),span=w/piers
  // Lobby glazing between stone piers.
  for(let k=0;k<piers;k++){
    quad(block,at(k*span,0),r,up,.7,lobby,STONE,stoneTone)
    const center=k===Math.floor(piers/2)
    const pane=opening(block,at(k*span+.7,0),r,n,span-.7,lobby-.4,.4,WINDOW,STONE,stoneTone)
    pane.w=3
    for(let j=1;j<=2;j++)
      box(block,at(k*span+.66+(span-.7)*j/3,.01).addScaledVector(n,-.365),r,n,.08,lobby-.41,.035,IRON,[.25,.26,.27],true)
    if(center){
      box(block,at(k*span,3.6).addScaledVector(n,1.65),r,n,span+.7,.24,1.65,PANEL,[.41,.48,.55],true)
      panel(block,at(k*span+span*.5-.75,0).addScaledVector(n,-.36),r,up,2.2,3.54,DOOR,white,true)
    }
    quad(block,at(k*span+.7,lobby-.4),r,up,span-.7,.4,STONE,stoneTone)
  }
  for(let f=0;f<floors;f++){
    const y=lobby+f*storey
    quad(block,at(0,y),r,up,w,1.05,skin,tone)
    // Glass ribbon set back behind the spandrel; one tile per 1.8 m pane.
    const back=n.clone().multiplyScalar(-.3)
    quad(block,at(0,y+1.05).add(back),r,up,w,storey-1.05,WINDOW,[.62,.8,.98])
    const g=block.faces.at(-1);g.w=Math.max(1,Math.round(w/1.8));g.h=1
    closeAtDistance(block,n,.3)
    for(const side of [0,w])quad(block,at(side,y+1.05).addScaledVector(n,side?-.3:0),
      n.clone().multiplyScalar(side?1:-1),up,.3,storey-1.05,skin,tone,true)
    quad(block,at(0,y+1.05),r,n.clone().negate(),w,.3,skin,tone,true)
    quad(block,at(0,y+storey).add(back),r,n,w,.3,skin,tone,true)
  }
  for(let k=0;k<=piers;k++)box(block,at(Math.min(k*span,w-.6),lobby).addScaledVector(n,.25),r,n,.6,h-lobby,.25,skin,tone,true)
  const top=lobby+floors*storey
  quad(block,at(0,top),r,up,w,h-top,skin,tone)
}
// Courtyard and party walls, kept plain.
function plainWall(block,o,r,w,h,col){
  // The packed UV attribute is a signed 16-bit value at 512 units per tile.
  const parts=Math.ceil(h/(63*TILE)),up=new V(0,1,0)
  for(let i=0;i<parts;i++)quad(block,o.clone().addScaledVector(up,i*h/parts),r,up,w,h/parts,PLASTER,col.slice(0,3))
}

function dressBuilding(block,bd,rnd){
  const b=block.source,ix0=b.x0+WALK,iz0=b.z0+WALK,ix1=b.x1-WALK,iz1=b.z1-WALK
  const y=CURB,h=bd.h
  const faces=[
    {o:new V(bd.x0,y,bd.z1),r:new V(1,0,0),n:new V(0,0,1),w:bd.x1-bd.x0,street:Math.abs(bd.z1-iz1)<.6},
    {o:new V(bd.x1,y,bd.z0),r:new V(-1,0,0),n:new V(0,0,-1),w:bd.x1-bd.x0,street:Math.abs(bd.z0-iz0)<.6},
    {o:new V(bd.x0,y,bd.z0),r:new V(0,0,1),n:new V(-1,0,0),w:bd.z1-bd.z0,street:Math.abs(bd.x0-ix0)<.6},
    {o:new V(bd.x1,y,bd.z1),r:new V(0,0,-1),n:new V(1,0,0),w:bd.z1-bd.z0,street:Math.abs(bd.x1-ix1)<.6}]
  for(const f of faces){
    if(!f.street||f.w<4)plainWall(block,f.o,f.r,f.w,h-y,bd.col)
    else if(bd.kind==='tower')tower(block,f.o,f.r,f.n,f.w,h-y,bd.col,rnd)
    else palazzo(block,f.o,f.r,f.n,f.w,h-y,bd.col,rnd)
  }
  roofline(block,bd)
}

function roofline(block,{x0,x1,z0,z1,h,roof,kind}){
  const w=x1-x0,d=z1-z0,office=kind==='tower'
  const level=(inset,y)=>[new V(x0+inset,y,z1-inset),new V(x1-inset,y,z1-inset),
    new V(x1-inset,y,z0+inset),new V(x0+inset,y,z0+inset)]
  function band(a,b,slot,tone){
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(block,[a[i],a[j],b[j],b[i]],slot,tone,a[i].distanceTo(a[j])/TILE,a[i].distanceTo(b[i])/TILE)
    }
  }
  function lid(inset,y,slot){
    face(block,level(inset,y),slot,white,(w-2*inset)/TILE,(d-2*inset)/TILE)
  }
  if(office){
    const cap=h+(roof===1?2.1:3.7)
    lid(0,h,DARK)
    band(level(0,h),level(0,h+.72),PANEL,stoneTone)
    band(level(0,h+.72),level(.32,h+.72),PANEL,white)
    band(level(.32,h+.72),level(.32,h),DARK,white)
    const inset=roof===1?8:11
    band(level(inset,h),level(inset,cap-.45),PANEL,[.57,.63,.69])
    band(level(inset,cap-.45),level(inset,cap),ZINC,stoneTone)
    lid(inset,cap,ZINC)
  }else{
    const inset=Math.min(w,d)*(.26+.035*(Math.floor(h)%4)),top=h+inset*.36
    band(level(0,h),level(inset,top),COPPI,[.89,.72,.62])
    lid(inset,top,SLATE)
    if(Math.floor(h)%3===0)return
    const vent=Math.min(w,d)*.425
    band(level(vent,top),level(vent,top+1.1),BRICK,stoneTone)
    lid(vent,top+1.1,SLATE)
  }
}

// Cobbled or limestone pavement ring with a dressed kerb.
function pavement(block){
  const b=block.source,y=CURB+.012,slot=b.kind==='low'?COBBLES:PAVING
  const ring=[[b.x0,b.z1-WALK,b.x1,b.z1],[b.x0,b.z0,b.x1,b.z0+WALK],[b.x0,b.z0+WALK,b.x0+WALK,b.z1-WALK],[b.x1-WALK,b.z0+WALK,b.x1,b.z1-WALK]]
  for(const [x0,z0,x1,z1] of ring)quad(block,new V(x0,y,z1),new V(1,0,0),new V(0,0,-1),x1-x0,z1-z0,slot,mortar)
  // Kerb: a light stone band on top and its face down to the gutter.
  const k=.32,up=new V(0,1,0)
  const edges=[[b.x0,b.z1,1,0,0,1,b.x1-b.x0],[b.x1,b.z0,-1,0,0,-1,b.x1-b.x0],[b.x0,b.z0,0,1,-1,0,b.z1-b.z0],[b.x1,b.z1,0,-1,1,0,b.z1-b.z0]]
  for(const [x,z,rx,rz,nx,nz,len] of edges){
    const r=new V(rx,0,rz),n=new V(nx,0,nz)
    quad(block,new V(x,y+.002,z),r,n.clone().negate(),len,k,STONE,stoneTone)
    quad(block,new V(x,0,z),r,up,len,y,STONE,stoneTone)
  }
}

function dress(b,city,hotel){
  const block=cityBlock(b),rnd=random(9001+b.i*31+b.j*977)
  pavement(block)
  for(const h of b.houses??[]){
    place(block,h.id,h.x,0,h.z,h.nx,h.nz,h.tone,h.sx,h.sy,h.sz)
    const shop=decor[h.id]
    if(shop)shop.forEach((id,k)=>{
      const along=(k?1:-1)*2.6,ax=-h.nz,az=h.nx
      place(block,id,h.x+ax*along+h.nx*1.6,0,h.z+az*along+h.nz*1.6,h.nx,h.nz)
    })
  }
  for(const bd of b.items)if(!bd.house){
    if(bd===hotel)place(block,'HotelStella0',(bd.x0+bd.x1)/2,0,(bd.z0+bd.z1)/2,0,1)
    else dressBuilding(block,bd,rnd)
  }
  if(b.kind==='plaza'){
    // The village chapel, bell tower and fountain on the civic square.
    const cx=block.center.x,cz=block.center.z
    place(block,'Cappella',cx-8,0,cz-18,0,1)
    place(block,'Torre',cx+10,0,cz-18,0,1)
    place(block,'basin',cx,0,cz+6,0,1)
    for(const s of [-1,1])place(block,'bench',cx+s*9,0,cz+6,0,s)
  }
  if(b.kind==='park'){
    const cx=block.center.x,cz=block.center.z
    place(block,'basin',cx,0,cz,0,1)
    for(const [dx,dz,nx,nz] of [[0,6,0,1],[0,-6,0,-1],[6,0,1,0],[-6,0,-1,0]])place(block,'bench',cx+dx,0,cz+dz,nx,nz)
  }
  return block
}
// Lamps, trees and drains are kit objects too, filed under their block.
function furnish(blocks,city,blockAt){
  const lantern=new Set(['low'])
  for(const l of city.lamps){
    const block=blockAt(l.x,l.z);if(!block)continue
    place(block,lantern.has(block.source.kind)&&((l.x+l.z)|0)%2?'lanterna':'lamp',l.x,0,l.z,l.nx,l.nz)
  }
  for(const t of city.trees){
    const block=blockAt(t.x,t.z);if(!block)continue
    const a=t.x*3.7+t.z,s=t.s*(t.park?1.15:1)
    place(block,'cypress',t.x,0,t.z,Math.sin(a),Math.cos(a),[.86+.25*Math.abs(Math.sin(a*3)),.95,.9],s,s,s)
  }
  // The village gateway arch over the avenue where the coast road arrives.
  const gate=blockAt(line(BLOCKS)-10,HALF-20)
  if(gate)place(gate,'Porta',line(BLOCKS),-CURB+.12,HALF-1.2,0,1,white,GATE_PIER/6.75)
  for(const d of city.drains){
    const block=blockAt(d.x-d.nx*1,d.z-d.nz*1);if(!block)continue
    place(block,'drain',d.x,-CURB+.004,d.z,d.nx,d.nz)
  }
}

// Where the original hillside meets the city it is clipped back TERRACE
// metres on the east side and rebuilt as dry-stone terraces: walls up to
// 4.5 m, each level planted with hedge and cypress, the top level meeting
// the real terrain. The other edges get a plain retaining wall if needed.
const face=(b,points,slot,tone,w,h)=>b.faces.push({points,n:new V().crossVectors(points[2].clone().sub(points[0]),points[3].clone().sub(points[1])).normalize().multiplyScalar(127),slot,tone,w,h,off:0,detail:false,shelter:open})
function retaining(city,top){
  const e=HALF+1.5,b=cityBlock({x0:-e,x1:e,z0:-e,z1:e,i:99,j:99,kind:'edge'})
  b.center.set(0,0,0)
  const up=new V(0,1,0)
  // East: terraces along z, outward +x.
  const step=4,levels=z=>{const h=top(e+TERRACE,z)+.6;return h<1.2?0:Math.ceil(h/4.5)}
  for(let z=-e;z<e;z+=step){
    const z1=Math.min(e,z+step)
    const h0=Math.max(0,top(e+TERRACE,z)+.6),h1=Math.max(0,top(e+TERRACE,z1)+.6)
    if(h0<1.2&&h1<1.2)continue
    const n=Math.max(levels(z),levels(z1),1),depth=TERRACE/n
    for(let i=0;i<n;i++){
      const x=e+i*depth,a0=h0*i/n,a1=h1*i/n,b0=h0*(i+1)/n,b1=h1*(i+1)/n
      // Wall face looking back at the city (-x).
      face(b,[new V(x,a0,z),new V(x,a1,z1),new V(x,b1,z1),new V(x,b0,z)],STONE,stoneTone,step/TILE,Math.max(b0-a0,b1-a1)/TILE)
      // Coping lip and the planted terrace behind it.
      face(b,[new V(x,b0+.02,z),new V(x,b1+.02,z1),new V(x+.7,b1+.02,z1),new V(x+.7,b0+.02,z)],ASHLAR,stoneTone,step/TILE,.7/TILE)
      face(b,[new V(x+.7,b0+.03,z),new V(x+.7,b1+.03,z1),new V(x+depth,b1+.03,z1),new V(x+depth,b0+.03,z)],HEDGE,[.8,.92,.74],step/TILE,depth/TILE)
      if(Math.round(z/step)%(3+i)===0)place(b,'cypress',x+depth*.55,(b0+b1)/2,z+2,1,0,[.95,.95,.9],1+.15*i,1+.15*i,1+.15*i)
    }
    if(Math.round(z/step)%3===0)place(b,'planter',e-.7,0,z+2,-1,0)
  }
  // North, west and south: a plain wall up to the terrain where it rises.
  const edges=[[-e,-e,0,1,-1,0],[-e,e,1,0,0,1],[e,-e,-1,0,0,-1]]
  for(const [ox,oz,rx,rz,nx,nz] of edges){
    for(let t=0;t<2*e;t+=4){
      const x=ox+rx*t,z=oz+rz*t
      if(nz!==0&&x>HALF-ROAD-3)continue
      const h=Math.max(0,top(x+nx*2,z+nz*2),top(x+rx*4+nx*2,z+rz*4+nz*2))+.8
      if(h<1.1)continue
      const r=new V(-rx,0,-rz)
      quad(b,new V(x+rx*4,0,z+rz*4),r,up,4,h,STONE,stoneTone)
      quad(b,new V(x+rx*4,h,z+rz*4),r,new V(nx,0,nz),4,2,HEDGE,[.8,.92,.74])
    }
  }
  return b
}
// Gzipped pair of SER1 meshes. Share the block draw call and LOD switch.
async function loadHotel(){
  const response=await binary('./models/hotel-stella.bin')
  if(!response.ok)throw new Error('Hotel model unavailable')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  const {kit}=await unpack(await new Response(stream).arrayBuffer(),false)
  if(!kit.has('HotelStella0')||!kit.has('HotelStella0.far'))throw new Error('Incomplete hotel')
  return kit
}
export async function loadCityKit(u,images,city,renderer,top=null){
  // Stella faces south and east. Only substitute its matching corner lot.
  const block=city.blocks.find(b=>b.i===3&&b.j===2&&b.kind==='mid')
  const lot=block?.items.find(o=>o.x1===block.x1-WALK&&o.z1===block.z1-WALK&&
    o.x1-o.x0===25&&o.z1-o.z0===24&&Math.abs(o.h-31.858)<.01)
  const [buffer,atlas,hotel]=await Promise.all([
    binary('./models/villages.bin').then(r=>{if(!r.ok)throw new Error('Village models unavailable');return r.arrayBuffer()}),
    materialImage('villages.webp',images),
    lot&&typeof DecompressionStream!=='undefined'?loadHotel().catch(e=>{
      console.warn('Using the standard palazzo at Hotel Stella',e)
      return null
    }):null
  ])
  const {kit,ao}=await unpack(buffer)
  if(hotel)for(const [name,model] of hotel)kit.set(name,model)
  const shelter=new T.DataTexture(ao,MAP_W,MAP_H,T.RedFormat)
  shelter.minFilter=shelter.magFilter=T.LinearFilter;shelter.needsUpdate=true
  const material=villageSurface(u,atlas,shelter)
  material.defines.CITY_PAVING=1
  renderer?.initTexture(atlas)
  const blocks=city.blocks.map(b=>dress(b,city,hotel?lot:null))
  if(top)blocks.push(retaining(city,top))
  const lookup=(x,z)=>blocks.find(k=>{const s=k.source;return x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1})
  furnish(blocks,city,lookup)
  if(city.harbour)blocks.push(...waterfront(city))
  const root=new T.Group()
  root.name='Porto Sera'
  for(const b of blocks)b.activate(kit,material,b.source.kind==='edge',root)
  // Upgrade the blocks around the car to full detail, one at a time.
  function update(x,z){
    let next=null,best=Infinity
    for(const b of blocks){
      if(b.source.kind==='edge')continue
      const dist=Math.hypot(b.center.x-x,b.center.z-z)
      const near=dist<130||(b.near&&dist<170)
      if(b.near!==near){
        if(!near){b.activate(kit,material,false,root);continue}
        if(dist<best){best=dist;next=b}
      }
    }
    if(next&&next.prepare(kit,true,performance.now()+4))next.activate(kit,material,true,root)
  }
  return {root,update,material}
}

// The harbour faces the actual hillside and boat in the lake survey. Use
// the village atlas and the same near/far batching as the blocks in Porto.
function waterfront(city){
  city.harbourLamps=[]
  const blocks=[]
  function batch(u,v){
    const {x,z}=town(u,v)
    const b=cityBlock({x0:x-1,x1:x+1,z0:z-1,z1:z+1,i:90,j:90,kind:'lupo'})
    blocks.push(b)
    return b
  }
  let b=batch(0,42)
  function point(u,v,h){
    const {x,z}=town(u,v)
    return new V(x,h,z)
  }
  function prop(id,u,v,y=quay,side=1,sx=1,sy=1,sz=1,tone=white){
    const p=town(u,v)
    if(id==='lamp'||id==='lanterna')city.harbourLamps.push({...p,y,nx:.28*side,nz:.96*side,bulb:id==='lamp'?5.2:4})
    place(b,id,p.x,y-CURB,p.z,.28*side,.96*side,tone,sx,sy,sz)
  }
  function slab(a,c,d,e,lo,hi,slot=PAVING,tint=stoneTone){
    const p=point(a,d,hi),q=point(c,d,hi),r=point(c,e,hi),s=point(a,e,hi)
    const width=(c-a)/TILE,depth=(e-d)/TILE
    face(b,[p,q,r,s],slot,tint,width,depth)
    for(const [x,y] of [[p,q],[q,r],[r,s],[s,p]]){
      face(b,[x.clone().setY(lo),y.clone().setY(lo),y,x],ASHLAR,tint,x.distanceTo(y)/TILE,(hi-lo)/TILE)
    }
  }
  const edge=(a,c,d,e)=>slab(a,c,d,e,quay-.06,quay+.87,STONE)
  // Short repeating bands keep masonry UVs inside the signed 16-bit atlas.
  for(const [a,c,d,e] of [[-156,14,-12,90],[14,68,-12,19],[14,68,65,90],[68,156,-12,90]]){
    for(let i=a;i<c;i+=32)for(let j=d;j<e;j+=32)
      slab(i,Math.min(i+32,c),j,Math.min(j+32,e),-65,quay-.035,COBBLES)
  }
  edge(-155,-9.75,-12,-11.35);edge(2.75,155,-12,-11.35)
  for(const s of [-1,1]){
    edge(s*154-.3,s*154+.3,-12,89)
    edge(s<0?-155:7,s<0?-7:155,89,89.6)
  }
  edge(14,68,18.5,19);edge(14,68,65,65.5)
  edge(13.5,14,19,65);edge(68,68.5,19,65)
  for(let u=-147;u<155;u+=22){
    if(Math.abs(u)>10)prop('lanterna',u,-10)
    if(Math.abs(u)>9)prop('lamp',u,86,quay,-1)
    if(u%3&&Math.abs(u)>11)prop('bench',u+2,-9)
  }
  for(const x of [-6,-4,-2,2,4,6])prop('planter',x,89,quay,1,.47,.47,.56)
  for(const [left,right] of lupoBlocks){
    b=batch((left+right)/2,38)
    slab(left,right,13.8,61.2,quay-.065,quay+.55,STONE)
    for(const h of houses){
      if(h.u<=left||h.u>=right)continue
      const names=['Luna','Sole','Gelato','Bottega','Cicli','Rosa','Fiori','Alba','DuePini','Pineta','Pane']
      const id=names[h.id%names.length],side=h.side
      prop(id,h.u,h.v,quay,side,h.width/widths[id],1.1,.87+.12*(h.id%4))
      if(h.id%3===0)prop(h.id%2?'market':'cafe',h.u,h.v-2*side,quay,side)
    }
    for(const u of [left+1,right-1]){
      prop('cypress',u,10);prop('lanterna',u,64,quay,-1)
      for(let j=0;j<2;j++){
        const side=u<right-1?-1:1,v=26+j*14
        const p=town(u,v)
        place(b,j?'Albergo':'Belvedere',p.x,quay-CURB,p.z,side*.96,-side*.28,white,j?.81:.93,1,.95)
      }
    }
  }
  b=batch(0,161)
  // Broad limestone flights with a flat landing every twelve metres.
  slab(-7,7,89.9,222,quay-1,quay-.025)
  for(let i=0;i<11;i++){
    const v=90+i*12,h=steps(v)
    for(let j=0;j<30;j++){
      const end=v+(j+1)*.35
      slab(-7,7,end-.35,end,h-.28,steps(end),ASHLAR)
    }
    slab(-7,7,v+10.5,v+12,h-.28,steps(v+12))
    for(const side of [-1,1]){
      const u=side*6.85
      for(let j=0;j<6;j++){
        const start=v+j*2
        slab(u-.37,u+.37,start,start+2,steps(start)-9,steps(start+1)+1.35,STONE)
      }
      prop('lanterna',side*6.05,v+11,steps(v+11))
      if(i%2===0)prop('cypress',side*5.2,v+11,steps(v+11),1,.86,.86,.8)
    }
  }
  slab(-20,20,220.8,230,terrace-9,terrace)
  for(const side of [-1,1]){
    const x=side*19
    slab(x-.4,x+.4,221,229,terrace,terrace+1.1,STONE)
    prop('bench',side*13,226,terrace)
    prop('lanterna',side*17.9,222,terrace)
  }
  return blocks
}
