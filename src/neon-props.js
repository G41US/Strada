// Kaido's street furniture (signals, poles, lanterns, roof plant) merged into
// one mesh in the district's own shader. Every material is a flat colour, so
// each becomes a tone; lenses keep which signal group and lamp they are in uv.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// tone.w kinds as in neon-world.js: 0 lit, 4 emissive, 7 signal lens, 8 glows at night.
const LENS={M_lensR:0,M_lensY:1,M_lensG:2,M_pedR:3,M_pedG:4}
function kindOf(name){
  if(name in LENS)return 7
  if(name==='Lens')return 4
  if(name==='Paper')return 8
  return 0
}
export async function loadProps(names){
  const loader=new GLTFLoader(),parts={}
  await Promise.all(names.map(async n=>{
    const g=await loader.loadAsync('./neon/models/'+n+'.glb')
    g.scene.updateMatrixWorld(true)
    parts[n]=[]
    g.scene.traverse(o=>{
      if(!o.isMesh)return
      const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)
      if(!geo.attributes.normal)geo.computeVertexNormals()
      const m=o.material,name=m.name,kind=kindOf(name)
      const c=kind===7||kind===4?(m.emissive?.getHex()?m.emissive:m.color):m.color
      parts[n].push({geo,kind,name,rgb:[c.r,c.g,c.b],lens:LENS[name]??0})
    })
  }))
  return parts
}
export function propGeometry(parts,placements){
  let count=0
  for(const p of placements)for(const q of parts[p.name]??[])count+=q.geo.attributes.position.count
  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),uv=new Float32Array(count*2),tone=new Float32Array(count*4)
  const m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3()
  let i=0
  for(const p of placements){
    m.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z);nm.getNormalMatrix(m)
    for(const q of parts[p.name]??[]){
      const P=q.geo.attributes.position,N=q.geo.attributes.normal
      for(let k=0;k<P.count;k++,i++){
        v.fromBufferAttribute(P,k).applyMatrix4(m);pos.set([v.x,v.y,v.z],i*3)
        v.fromBufferAttribute(N,k).applyMatrix3(nm).normalize();nor.set([v.x,v.y,v.z],i*3)
        uv.set([p.group,q.lens],i*2)
        tone.set([...q.rgb,q.kind],i*4)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(nor,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('tone',new T.BufferAttribute(tone,4))
  g.computeBoundingSphere()
  return g
}
