import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {join} from 'node:path'

// Street buildings in the same SER1 blocks as pack-hotel.mjs: 1/512 m
// positions, int8 normals, slot 68 opaque / 69 glass, baked colour. A level
// over one 16-bit mesh is split at triangle boundaries into Name0, Name1 ...
// (distance level: Name0.far ...). Usage: node pack-buildings.mjs STAGE OUT NAME...
const [dir,out,...names]=process.argv.slice(2)
if(!names.length)throw Error('Pass the stage folder, the output folder and building names')
for(const name of names){
  let buffers=[Buffer.from('SER1'),Buffer.alloc(4)],n=0
  const report=[]
  for(const far of [false,true]){
    const data=readFileSync(join(dir,name+(far?'-Far':'')+'.glb'))
    const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
    scene.updateMatrixWorld(true)
    let vertices=[],lookup=new Map(),idx=[],part=0,tris=0
    const flush=()=>{
      if(!idx.length)return
      const h=Buffer.alloc(40)
      h.write(name+part+++(far?'.far':''))
      h.writeUInt32LE(vertices.length,32);h.writeUInt32LE(idx.length,36)
      buffers.push(h,Buffer.concat(vertices),Buffer.from(new Uint16Array(idx).buffer))
      n++;vertices=[];lookup.clear();idx=[]
    }
    scene.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
      const {position:p,normal:v,color:c}=g.attributes
      const slot=o.material.name==='Glass'?69:68
      const array=[]
      for(let j=0;j<p.count;j++){
        const a=Buffer.alloc(18)
        ;[p.getX(j),-p.getZ(j),p.getY(j)].forEach((x,k)=>a.writeInt16LE(Math.round(x*512),2*k))
        ;[v.getX(j),-v.getZ(j),v.getY(j)].forEach((x,k)=>a.writeInt8(Math.round(x*127),10+k))
        a[13]=slot
        ;[c.getX(j),c.getY(j),c.getZ(j)].forEach((x,k)=>a[14+k]=Math.round(220*x))
        array.push(a)
      }
      for(let i=0;i<g.index.count;i+=3){
        const face=[0,1,2].map(k=>array[g.index.getX(i+k)])
        if(vertices.length>65532)flush()
        for(const a of face){
          const key=a.toString('latin1')
          if(!lookup.has(key)){lookup.set(key,vertices.length);vertices.push(a)}
          idx.push(lookup.get(key))
        }
        tris++
      }
    })
    report.push(`${far?'far':'near'} ${tris} triangles in ${part+(idx.length?1:0)} mesh${part+(idx.length?1:0)>1?'es':''}`)
    flush()
  }
  buffers[1].writeUInt32LE(n)
  const file=gzipSync(Buffer.concat(buffers),{level:9})
  writeFileSync(join(out,name+'.bin'),file)
  console.log(name.padEnd(20),report.join(', '),`${(file.length/1024).toFixed(0)} KB`)
}
