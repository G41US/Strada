// Merge small props, instance repeated signal models. Material colours become
// tones, with the signal group and lamp number passed to both shaders in vUv.
import * as T from 'three'
import {asset} from './asset.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

// tone.w kinds as in neon-world.js: 0 lit, 4 emissive, 7 signal lens, 8 glows at night.
const LENS={M_lensR:0,M_lensY:1,M_lensG:2,M_pedR:3,M_pedG:4}
const STREET_OPTICS=new Set(['Arco LED','Linea LED','Amber opal'])
function kindOf(name){
  if(name in LENS)return 7
  if(name==='Lens')return 4
  if(name==='Paper')return 8
  return 0
}
export async function loadProps(names,streetlights=false){
  const loader=new GLTFLoader(),parts={}
  await Promise.all(names.map(async n=>{
    const g=await loader.loadAsync(asset('./neon/models/'+n+'.glb'))
    g.scene.updateMatrixWorld(true)
    parts[n]=[]
    g.scene.traverse(o=>{
      if(!o.isMesh)return
      const geo=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld)
      if(!geo.attributes.normal)geo.computeVertexNormals()
      const m=o.material,name=m.name,kind=streetlights?(STREET_OPTICS.has(name)?10:11):kindOf(name)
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

export const propVertex=/*glsl*/`
attribute vec4 tone;
varying vec3 P,N,L;
varying vec4 vTone;
varying vec2 vUv;
void main(){
  L=position;vUv=uv;
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vUv.x=instanceColor.r;
  #endif
  vec4 w=m*vec4(position,1.);
  P=w.xyz;N=normalize(mat3(m)*normal);vTone=tone;
  gl_Position=projectionMatrix*viewMatrix*w;
}`

// One copy of each model, split into spatial batches for frustum culling.
// Each instance carries its traffic axis in the red channel (0 or 1).
// Swap whole batches to the light model once their nearest signal is small on screen.
export function signalDetail(batches,x,z,reach=30){
  for(const mesh of batches){
    const {near,far}=mesh.userData
    if(far)mesh.geometry=mesh.userData.at.some(p=>(p.x-x)**2+(p.z-z)**2<reach*reach)?near:far
  }
}
export function signalBatches(parts,placements,material,cellSize=Infinity,bind){
  const cells=new Map(),models=new Map()
  for(const p of placements){
    const key=[p.name,Math.floor(p.x/cellSize),Math.floor(p.z/cellSize)].join(':')
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(p)
  }
  const meshes=[],m=new T.Matrix4(),axis=new T.Color()
  for(const cell of cells.values()){
    const name=cell[0].name
    if(!models.has(name))models.set(name,propGeometry(parts,[{name,x:0,y:0,z:0,yaw:0,group:0}]))
    const mesh=new T.InstancedMesh(models.get(name),material,cell.length)
    mesh.name=name
    const light=name+'_far'
    if(parts[light]){
      if(!models.has(light))models.set(light,propGeometry(parts,[{name:light,x:0,y:0,z:0,yaw:0,group:0}]))
      mesh.userData={near:mesh.geometry,far:models.get(light),at:cell}
      mesh.geometry=mesh.userData.far
    }
    cell.forEach((p,i)=>{
      mesh.setMatrixAt(i,m.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z))
      mesh.setColorAt(i,axis.setRGB(p.group,0,0))
      bind?.(p,mesh,i)
    })
    mesh.computeBoundingSphere()
    meshes.push(mesh)
  }
  return meshes
}
