import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {join} from 'node:path'

// Encode both LODs as the same SER1 blocks that villages.js reads.
// Positions are in 1/512 m units. Surface slots 68 and 69 select opaque
// and glass shading. One 16-bit indexed mesh per LOD is consumed at runtime.
const dir=process.argv[2]
if(!dir)throw Error('Pass the folder containing the two exported GLBs')
let buffers=[Buffer.from('SER1'),Buffer.alloc(4)],n=0
for(const far of [false,true]){
 const data=readFileSync(join(dir,far?'Stella-Distance.glb':'Stella.glb'))
 const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 scene.updateMatrixWorld(true)
 let vertices=[],lookup=new Map(),idx=[],part=0
 function output(){
  if(!idx.length)return
  const name='HotelStella'+part+++(far?'.far':'')
  let h=Buffer.alloc(40)
  h.write(name);h.writeUInt32LE(vertices.length,32);h.writeUInt32LE(idx.length,36)
  buffers.push(h,Buffer.concat(vertices),Buffer.from(new Uint16Array(idx).buffer))
  console.log(name,vertices.length,idx.length/3)
  n++;vertices=[];lookup.clear();idx=[]
 }
 scene.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
   const {position:p,normal:v,color:c}=g.attributes
   const colors=o.material.name==='Glass'?69:68
   const array=[]
   for(let j=0;j<p.count;j++){
     const a=Buffer.alloc(18)
     ;[p.getX(j),-p.getZ(j),p.getY(j)].forEach((x,k)=>a.writeInt16LE(Math.round(x*512),2*k))
     ;[v.getX(j),-v.getZ(j),v.getY(j)].forEach((x,k)=>a.writeInt8(Math.round(x*127),10+k))
     a[13]=colors
     ;[c.getX(j),c.getY(j),c.getZ(j)].forEach((x,k)=>a[14+k]=Math.round(220*x))
     array.push(a)
   }
   for(let i=0;i<g.index.count;i+=3){
     const vv=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,g.index.getX(i+k)))
     const tri=new T.Triangle(...vv),center=tri.getMidpoint(new T.Vector3()),normal=tri.getNormal(new T.Vector3())
     // Keep signage and exterior details. Cull tiny concealed faces of the
     // fitted 25 x 24 m lot only in the high-resolution mesh.
     if(!far){
       const {x,y,z}=center
       const letters=y>3.05&&y<4.35&&(normal.z>.45||normal.x>.45)&&(z>12.18||x>12.68)
       const visible=x>12.1&&normal.x>.4||z>11.7&&normal.z>.4||z< -11.8&&normal.z<-.4||normal.y>.5&&y>27
       if(!letters&&!visible&&tri.getArea()<.105)continue
       if(!letters&&tri.getArea()<.0018)continue
     }
     if(vertices.length>65532)throw Error('Hotel exceeded the SER1 vertex budget. Reduce detail before export.')
     const face=[0,1,2].map(k=>array[g.index.getX(i+k)])
     for(let a of face){
      const key=a.toString('latin1')
      if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(a)}
      idx.push(lookup.get(key))
     }
   }
 })
 output()
 if(part!==1)throw Error('Expected exactly one nonempty mesh per LOD')
}
buffers[1].writeUInt32LE(n)
writeFileSync(join(dir,'hotel-stella.bin'),gzipSync(Buffer.concat(buffers),{level:9}))
