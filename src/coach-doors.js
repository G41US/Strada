import * as T from 'three'
import {panels} from './coach-panels.js'

// Hinge X, hinge Z, tyre centre, outer handle Z and seating height.
// Coordinates in metres in the body frame. The wheel centres keep the
// original wheelbase, with an individual track for each body.
const mounts={
  Ferrari:[-.896,-.765,.825,.32,.32],
  Porsche:[-.807,-.661,.762,.51,.41],
  Challenger:[-.897,-.658,.813,.52,.43],
  GT3:[-.913,-.633,.857,.49,.395],
  GT3RS:[-.924,-.638,.867,.47,.395]
}
export async function fitCoach(data){
  const name=data.coach.file??data.coach.name
  const key=name+(data.lite?'-lite':'')
  const config=panels[key]
  if(!config)return data
  const [vertices,faces,kept,moving,encoded]=config
  const body=data.body,idx=body.index.array,{position,finish}=body.attributes
  // Unknown future exports stay intact instead of applying stale face IDs.
  if(vertices!==position.count||idx.length!==faces*3)return data
  const compressed=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  const size=Math.ceil(faces/8)
  if(bytes.length!==2*size+vertices)throw Error('Invalid panel data: '+name)
  const split=(kept-moving)*3
  let closed=0,open=split
  const index=new Uint32Array(kept*3)
  for(let i=0;i<faces;i++){
    const b=i>>3,bit=1<<(i&7)
    let k
    if(bytes[b]&bit){k=closed;closed+=3}
    else if(bytes[size+b]&bit){k=open;open+=3}
    else continue
    index[k]=idx[i*3];index[k+1]=idx[i*3+1];index[k+2]=idx[i*3+2]
  }
  if(closed!==split||open!==index.length)throw Error('Bad door assignment: '+name)
  body.setIndex(new T.BufferAttribute(index,1))
  const centre=name==='Porsche'?184/12000:name==='Ferrari'?55/12000:0
  for(let i=0;i<vertices;i++){
    let x=position.getX(i)-centre,y=position.getY(i),z=position.getZ(i)
    const material=bytes[2*size+i]
    finish.setX(i,material)
    // Lift the outer pane clear of the seals and inner glass.
    if(name!=='Ferrari'&&material===1&&y>.84&&z> -1.21&&z<1.91){
      x*=1.008;y+=.003;z*=1.005
    }
    position.setXYZ(i,x,y,z)
  }
  body.computeBoundingSphere()
  const [x,z,track,handle,seat]=mounts[name]
  data.door={x,z,split,handle,seat}
  if(data.calipers){
    const position=data.calipers.position.slice()
    for(let i=0;i<position.length;i+=3)position[i]+=Math.sign(position[i])*(track-data.offset)
    data.calipers={...data.calipers,position}
  }
  data.offset=track
  return data
}

// Preserve the original shell and the damage solver's vertex IDs. During
// a swing two views share all buffers but draw disjoint triangle ranges.
function section(g,start,count){
  const part=new T.BufferGeometry()
  for(const [name,a] of Object.entries(g.attributes))part.setAttribute(name,a)
  part.setIndex(g.index)
  part.setDrawRange(start,count)
  part.boundingSphere=g.boundingSphere?.clone()??null
  return part
}
// The Carrera export contains an exterior skin with no seating geometry.
// The Challenger omits its inner trim. Merge the new parts into one draw
// per rigid section, and display them only while the aperture is open.
function trim(car,door){
  const positions=[],normals=[],finish=[]
  function add(g,x,y,z,material,tilt=0,yaw=0){
    if(g.index)g=g.toNonIndexed()
    g.rotateX(tilt).rotateY(yaw).translate(x,y,z)
    const {position,normal}=g.attributes
    for(let i=0;i<position.count;i++){
      positions.push(position.getX(i),position.getY(i),position.getZ(i))
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
      finish.push(material,175)
    }
  }
  const pad=(w,h,d,x,y,z,m=18,r=0)=>{
    const g=new T.SphereGeometry(1,16,10)
    const a=g.attributes.position
    const shape=k=>Math.sign(k)*Math.pow(Math.abs(k),.46)
    for(let i=0;i<a.count;i++)a.setXYZ(i,shape(a.getX(i)),shape(a.getY(i)),shape(a.getZ(i)))
    g.scale(w/2,h/2,d/2);g.computeVertexNormals()
    add(g,x,y,z,m,r)
  }
  if(door){
    const x=car.data.coach.name==='Porsche'?-.728:-.803
    pad(.092,.44,.96,x,.604,-.074,3)
    pad(.088,.12,.62,x+.041,.615,-.048)
    pad(.042,.042,.23,x+.076,.72,-.171,4)
    pad(.05,.068,.73,x+.05,.462,-.074,2)
  }else{
    pad(1.50,.12,1.68,0,.205,.085,19)
    pad(1.47,.55,.104,0,.54,.725,19)
    pad(.096,.56,1.24,.695,.56,.018,3)
    pad(.265,.278,1.07,0,.385,.005,3)
    pad(.177,.06,.40,0,.537,.168)
    for(const x of [-.345,.345]){
      pad(.5,.15,.57,x,.338,.108,3)
      pad(.49,.57,.143,x,.649,.381,18,.206)
      pad(.31,.49,.145,x,.659,.36,3,.206)
      pad(.257,.193,.124,x,1.015,.457,18,.196)
      for(const side of [-1,1]){
        pad(.106,.49,.18,x+side*.20,.656,.329,3,.214)
        pad(.092,.133,.49,x+side*.202,.405,.096,18)
      }
    }
    if(car.data.coach.name==='Porsche'){
      pad(1.406,.24,.43,0,.71,-.615,3)
      pad(.41,.18,.21,-.34,.789,-.52,18)
      add(new T.TorusGeometry(.161,.018,8,36),-.345,.716,-.29,3,.21)
      pad(.128,.114,.09,-.345,.716,-.29,18)
      pad(.309,.037,.035,-.345,.716,-.29,14)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('finish',new T.Uint8BufferAttribute(finish,2))
  g.setIndex(Array.from({length:positions.length/3},(_,i)=>i))
  return new T.Mesh(g,car.material)
}

function buildRig(car){
  const {shell,data}=car,g=shell.geometry,{x,z,split}=data.door
  const root=new T.Group(),hinge=new T.Group()
  const body=new T.Mesh(section(g,0,split),shell.material)
  const moving=new T.Mesh(section(g,split,g.index.count-split),shell.material)
  // The open glass moves away from the cabin. Use its reflection without
  // drawing the instrument panel or virtual driver on the detached pane.
  if(!data.lite){
    const base=shell.material
    moving.material=new T.ShaderMaterial({vertexShader:base.vertexShader,fragmentShader:base.fragmentShader,
      defines:base.defines,side:base.side,uniforms:{...base.uniforms,movingPane:{value:1}}})
  }
  root.name='Open coach';moving.name='Driver door'
  root.add(body,hinge);hinge.add(moving)
  moving.position.set(-x,0,-z)
  hinge.position.set(x,0,z)
  if(!data.lite&&['Porsche','Challenger'].includes(data.coach.name)){
    const inner=trim(car,true)
    inner.position.copy(moving.position)
    hinge.add(inner)
    root.add(trim(car,false))
  }
  root.traverse(o=>{o.layers.mask=shell.layers.mask})
  car.add(root)
  return {root,hinge,body,moving,g}
}
export function swingDoor(car,angle){
  if(!car.data.door)return
  const shell=car.shell
  let rig=car.doorRig
  if(!angle){
    if(rig){rig.root.visible=false;shell.visible=true;rig.hinge.rotation.y=0}
    return
  }
  if(!rig||rig.g!==shell.geometry){
    if(rig){
      rig.root.removeFromParent()
      if(!car.data.lite)rig.moving.material.dispose()
      rig.root.traverse(o=>o.geometry?.dispose())
    }
    rig=car.doorRig=buildRig(car)
  }
  rig.root.visible=true;shell.visible=false
  rig.root.position.copy(shell.position)
  rig.root.quaternion.copy(shell.quaternion)
  rig.body.material=shell.material
  rig.hinge.rotation.y=-angle
}
