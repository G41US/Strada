import {avenue} from './studio/quarter.js'
import * as T from 'three'
import {roads,scenery,crossings} from './ponente.js'

// Static geometry in a single vertex-coloured batch.
export function island(material=new T.MeshBasicMaterial({vertexColors:true})){
  const cube=new T.BoxGeometry().toNonIndexed(),p=cube.attributes.position,n=cube.attributes.normal
  const points=[],colors=[]
  function box(x,y,z,w,h,d,color){
    const c=new T.Color(color)
    for(let i=0;i<p.count;i++){
      points.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d)
      const shade=.68+.32*n.getY(i)+.16*n.getZ(i)-.09*n.getX(i)
      colors.push(c.r*shade,c.g*shade,c.b*shade)
    }
  }
  box(-1110,-41,-0,1000,81.9,840,0x83915d)
  box(-1100,-.026,-324,440,.045,76,0xdac08c)
  box(-1100,-.026,-391,440,.045,58,0x299499)
  for(const {a,b,width,dirt} of roads){
    const dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z)
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2
    const w=dx||width,d=dz||width
    box(x,dirt?-.52:-.5,z,w,1,d,dirt?0xae8755:0x484e54)
    if(!dirt)for(let i=14;i<(dx||dz)-11;i+=13)
      box(a.x+(dx?i:0),.012,a.z+(dz?i*Math.sign(b.z):0),dx?6:.32,.02,dz?6:.32,0xe9e4c9)
  }
  for(const side of [-1,1]){
    box(-890,-.07,avenue+side*16,164,.164,14,0xaaa598)
    box(-890,.018,avenue+side*9,164,.04,.28,0xeee2c9)
    for(let i=0;i<12;i++)box(-980,.018,avenue+side*(.5+i*.72),3,.025,.35,0xeee2c9)
  }
  box(-1540,-.2,70,39,.4,33,0x606266)
  // Four loading bays, facing the village road.
  box(-732,-.19,-282,26,.4,28,0x555e63)
  for(let i=0;i<5;i++)box(-744+6*i,.025,-284,.14,.025,11,0xffca55)
  box(-732,.025,-289.5,24,.025,.14,0xffca55)
  for(const z of crossings){
    for(const side of [-1,1])box(-541,.49,z+side*11,138,1,.28,0xa7b0a8)
    for(let x=-592;x<-480;x+=32)box(x,-39,z,3,78,18,0x8a8d83)
    for(let i=-5;i<=5;i++)box(-1500+i*3,.016,z-Math.sign(z)*30,1.8,.02,19,0xf3efe2)
  }
  box(-1110,.4,-420,1000,.9,.3,0xa6a392)
  box(-1350,.4,420,520,.9,.3,0xa6a392)
  box(-840,.4,420,460,.9,.3,0xa6a392)
  box(-1080,-.5,338.75,20,1,162.5,0x50555a)
  box(-1610,.4,0,.3,.9,840,0xa6a392)
  for(const [a,b] of [[-420,-268.5],[-246.5,246.5],[268.5,420]])box(-610,.4,(a+b)/2,.3,.9,b-a,0xa6a392)
  for(const {x,z,w,d,h,tint,deck} of scenery){
    if(deck){
      box(x,h/2,z,w,h,d,tint)
      for(let i=-5;i<=5;i++)box(x+i,h,z,.97,.035,d,0xd2a770)
      continue
    }
    box(x,h/2,z,w,h,d,tint)
    box(x,h,z,w+.7,.44,d+.7,z< -300?0xa24f37:0x606664)
    if(z<300)for(const side of [-1,1]){
      box(x,h*.63,z+side*d*.5,w*.89,h*.2,.15,0x345262)
      for(let i=-w*.4;i<w*.42;i+=4)box(x+i,h*.63,z+side*d*.5,.2,h*.2,.2,tint)
    }
  }
  for(let i=0;i<17;i++)for(const k of [-1,1])
    box(-1080+k*131,.036,112+i*7,197,.12,3,0x596b35)
  cube.dispose()
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  g.setAttribute('tone',g.attributes.color)
  return new T.Mesh(g,material)
}
