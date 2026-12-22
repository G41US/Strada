import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {FontLoader} from 'three/addons/loaders/FontLoader.js'
import {realMaterial} from '../real.js'
import data from 'three/examples/fonts/helvetiker_bold.typeface.json' with {type:'json'}
const font=new FontLoader().parse(data)
export const ink=0x162630,iron=0x354654,steel=0xa6b4b7,white=0xedece1,wood=0xad6639,brass=0xe8b15a,red=0xcb382d,blue=0x147386,cyan=0x80e7fa,green=0x3c7950,glass=0x75b1c2
export function group(parent,x=0,y=0,z=0,name=''){
 const o=new T.Group();o.position.set(x,y,z);o.name=name;parent?.add(o);return o
}
export function kit(root=group(),lite=false){
 const mats=new Map()
 function add(g,c,x,y,z,k=''){
  const key=c+':'+k
  if(!mats.has(key)){
   const m=new T.MeshStandardMaterial({color:c,roughness:k==='metal'?.26:k==='paint'?.21:.68,metalness:k==='metal'?.77:k==='paint'?.44:.05})
   if(k==='window')Object.assign(m,{transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide,roughness:.12})
   if(k==='light'){m.emissive.set(c);m.emissiveIntensity=1.3}
   m.name=k||'Satin';mats.set(key,m)
  }
  const obj=new T.Mesh(g,mats.get(key));obj.position.set(x,y,z);obj.castShadow=k!=='window';obj.receiveShadow=true;root.add(obj);return obj
 }
 const box=(x,y,z,w,h,d,c,k='',r=0)=>add(r&&!lite?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,k)
 const cyl=(x,y,z,r,h,c,k='',top=r,n=lite?10:32)=>add(new T.CylinderGeometry(top,r,h,n),c,x,y,z,k)
 function rod(a,b,r,c,k=''){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),p=start.lerp(end,.5)
  const o=cyl(p.x,p.y,p.z,r,v.length(),c,k,r,lite?6:12)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 const loop=(x,y,z,r,t,c,k='')=>add(new T.TorusGeometry(r,t,lite?5:10,lite?20:48),c,x,y,z,k)
 const ball=(x,y,z,a,b,d,c,k='')=>add(new T.SphereGeometry(1,lite?8:22,lite?5:14).scale(a,b,d),c,x,y,z,k)
 function label(str,x,y,z,w,c=white){
  const g=new T.ShapeGeometry(font.generateShapes(str,1),3)
  g.computeBoundingBox();const scale=w/(g.boundingBox.max.x-g.boundingBox.min.x)
  g.center().scale(scale,scale,scale)
  return add(g,c,x,y,z,'light')
 }
 return {root,add,box,cyl,rod,loop,ball,label,child:(...a)=>kit(group(root,...a),lite),lite}
}
// Convert each static section to opaque, lit and glass batches. Keep dynamic parts separate.
export function batch(root,lit=false){
 root.updateMatrixWorld(true)
 const inv=root.matrixWorld.clone().invert(),sets=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,k=m.transparent?'window':m.name==='light'?'light':'solid'
  if(!sets.has(k))sets.set(k,{pos:[],col:[],nor:[],idx:[]})
  const {pos,col,nor,idx}=sets.get(k),base=pos.length/3,p=o.geometry.attributes.position,n=o.geometry.attributes.normal
  const matrix=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),normal=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(matrix);pos.push(v.x,v.y,v.z)
   v.fromBufferAttribute(n,i).applyNormalMatrix(normal)
   nor.push(v.x,v.y,v.z)
   if(lit&&k==='solid'){col.push(...[m.color.r,m.color.g,m.color.b].map(Math.sqrt),.2);continue}
   const f=k==='light'?1.4:.67+.28*v.y+.095*v.x+.12*v.z
   col.push(m.color.r*f,m.color.g*f,m.color.b*f)
  }
  const index=o.geometry.index
  for(let i=0;i<(index?.count??p.count);i++)idx.push(base+(index?index.getX(i):i))
  o.geometry.dispose();m.dispose()
 })
 root.clear()
 for(const [k,{pos,col,nor,idx}] of sets){
  const solid=lit&&k==='solid'
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,solid?4:3));g.setIndex(idx)
  if(solid){g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2))}
  const m=solid?realMaterial({side:T.DoubleSide},{map:{value:null}}):new T.MeshBasicMaterial({vertexColors:true,transparent:k==='window',opacity:k==='window'?.36:1,depthWrite:k!=='window',side:T.DoubleSide})
  const obj=new T.Mesh(g,m);obj.layers.set(5);obj.name=k;root.add(obj)
 }
 return root
}
