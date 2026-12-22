import {avenue,quarterHit,lots} from './studio/quarter.js'
// West of Porto. The map, routing graph, causeways and collision openings
// use the same two cross streets, at grid rows 2 and 7.
export const crossings=[-257.5,257.5]
export const west=[-1500,-1080,-700]
export const stops=[
  {name:'Ponente Airfield',x:-1500,z:0},
  {name:'Porto Cargo',x:-700,z:257.5},
  {name:'Olive Farm',x:-1080,z:0},
  {name:'Lido Beach',x:-1080,z:-257.5},
  {name:'Marina village',x:-700,z:-257.5}
]
export const roads=[]
const link=(x,z,X,Z,width=18,dirt=false)=>roads.push({a:{x,z},b:{x:X,z:Z},width,dirt})
for(const z of crossings){
  for(let i=0;i<3;i++)link(west[i],z,west[i+1]??-463.5,z,22)
}
for(const x of west)for(const z of crossings){
  if(x!==-1500&&z<0){
    link(x,0,x,avenue,18,x===-1080)
    link(x,avenue,x,z,18,x===-1080)
  }else link(x,0,x,z,x===-1500?42:18,x===-1080)
}
link(-1080,avenue,-700,avenue)
for(let i=0;i<2;i++)link(west[i],0,west[i+1],0,12,true)
export const beach=(x,z)=>x>-1320&&x<-880&&z< -362&&z> -422
export const scenery=[]
export const decks=[-852,-814,-776].map(x=>({x,z:288,w:11,d:7,h:1.15,tint:0xb38954,deck:true}))
scenery.push(...decks)
const solid=(x,z,w,d,h,tint)=>scenery.push({x,z,w,d,h,tint})
for(let i=0;i<6;i++){
  solid(-729-i*32,-313,22,17,6+i%3*3,[0xe4ba86,0xd0dbba,0xd78263][i%3])
  solid(-1385,i*63-157.5,65,50,14,0x919ca1)
  for(let k=0;k<4;k++)solid(-736-i*23,307+k*10,19,6,3.5*(1+(k+i)%3),[0x217887,0xc66439,0xd2a74e][(k+i)%3])
}
for(const x of [-1140,-1010])solid(x,74,44,28,9,0x9b5838)
solid(-1428,196,16,16,34,0xbfc6c3)
export function ponenteContact(x,z,r,test,climbing=false){
  if(x> -472+r||Math.abs(z)>473)return
  const dz=Math.abs(z)-257.5,side=Math.sign(z)||1
  if(x>=-610&&x< -472+r&&Math.abs(dz)>11-r){
    if(x>=-472-r&&Math.abs(dz)>=11)test(-472,z,1,0,-472+r-x)
    else test(x,side*(257.5+Math.sign(dz)*11),0,-side*Math.sign(dz),Math.abs(dz)-11+r)
  }
  if(x<=-610&&x> -610-r&&Math.abs(dz)>=11)test(-610,z,-1,0,x+610+r)
  if(x< -1610+r)test(-1610,z,1,0,-1610+r-x)
  if(x< -610&&Math.abs(z)>420-r&&(z<0||Math.abs(x+1080)>10-r))test(x,side*420,0,-side,Math.abs(z)-420+r)
  if(x> -610)return
  quarterHit(x,z,r,test)
  for(const o of scenery){
    if(o.deck&&r===.32&&climbing)continue
    const dx=x-o.x,dz=z-o.z,u=o.w/2+r-Math.abs(dx),v=o.d/2+r-Math.abs(dz)
    if(u<=0||v<=0)continue
    if(u<v)test(o.x+Math.sign(dx)*o.w/2,z,Math.sign(dx)||1,0,u)
    else test(x,o.z+Math.sign(dz)*o.d/2,0,Math.sign(dz)||1,v)
  }
}
export function drawWest(c){
  c.fillStyle='#576d51';c.fillRect(-1610,-420,1000,840)
  c.fillStyle='#d1bc87';c.fillRect(-1320,-362,440,76)
  c.fillStyle='#36798d';c.fillRect(-1320,-420,440,58)
  for(const {a,b,width,dirt} of roads){
    c.strokeStyle=dirt?'#be996e':'#c7cccb';c.lineWidth=width
    c.beginPath();c.moveTo(a.x,a.z);c.lineTo(b.x,b.z);c.stroke()
  }
  c.fillStyle='#343e46'
  for(const l of lots)c.fillRect(l.x-10,l.z-7,20,14)
  for(const o of scenery)c.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d)
}
