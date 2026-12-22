// The drift pad's scenery, drawn with the mountain road's light: original
// asphalt, painted figure of eight, red and white concrete barriers,
// floodlights, cones, quay walls to the lake, and the drift drivers' cars.
import * as T from 'three'
import {common} from './light.js'
import {worldVertex,varying,glint,roadFrag} from './surface.js'
import {Motor} from './motor.js'
import {vertex,shade,plain,grid,boxes,toned,merge} from './city-world.js'
import {padFrame,W,E,L,SLOPE,CX,CZ,R,DONUT,GAP,PAD_D} from './drift-pad.js'

const V=T.Vector3
const red=[.72,.09,.07,0],white=[.9,.89,.86,0],concrete=[.62,.6,.56,0],stone=[.6,.56,.5,4],paint=[.93,.92,.88,0]
export class PadWorld{
  constructor(u,lite,drifters,materials){
    this.u=u;this.lite=lite;this.drifters=drifters;this.materials=materials
    const root=this.root=new T.Group()
    root.name='Drift pad'
    const [x,z]=padFrame.toWorld(0,0)
    root.position.set(x,padFrame.base,z)
    root.rotation.y=-padFrame.heading
    root.updateMatrixWorld(true)
    const material=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:common+grid+shade+plain})
    this.material=material
    this.asphalt=this.surface()
    root.add(new T.Mesh(this.structures(),material))
    root.add(new T.Mesh(this.markings(),material))
    this.cars=drifters.cars.map(c=>{
      const car=new Motor(lite[c.id],u,common,c.tint)
      car.traverse(o=>o.layers.set(5))
      root.add(car)
      return car
    })
  }
  // One sheet of the road shader's bare junction asphalt, in world space.
  surface(){
    const x0=-W,x1=E,z0=-L,z1=L,m=this.root.matrixWorld,v=new V()
    // Plus an apron over the exit gap so the asphalt runs on into the road.
    const az=z0-9
    const local=[[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0],[-GAP-.6,z0],[x1,z0],[x1,az],[-GAP-.6,z0],[x1,az],[-GAP-.6,az]]
    const pos=[],uv=[],tone=[]
    for(const [x,z] of local){v.set(x,0,z).applyMatrix4(m);pos.push(v.x,v.y,v.z);uv.push(x,z);tone.push(0,-1,0)}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(local.flatMap(()=>[0,1,0]),3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
    const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:common+varying+glint+roadFrag,uniforms:this.u,
      defines:{CITY:1,CITY_BLOCK:'84.0'}}))
    mesh.frustumCulled=false
    mesh.layers.set(1)
    return mesh
  }
  rockFace(local,material){
    const m=this.root.matrixWorld,v=new V(),pos=[],uv=[]
    for(let i=0;i<local.length;i+=3){
      const x=local[i],y=local[i+1],z=local[i+2],r=padFrame.toRoad(x,z,0)
      v.set(x,y,z).applyMatrix4(m);pos.push(v.x,v.y,v.z);uv.push(r.l,r.d)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(new Float32Array(pos.length),3))
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    mesh.name='Drift pad cuttings';mesh.renderOrder=8;mesh.frustumCulled=false
    return mesh
  }
  structures(){
    const list=[],base=padFrame.base,b=1.2
    // Jersey barriers in 3 m red and white sections, open at the exit lane.
    const run=(ax,az,bx,bz,skip)=>{
      const len=Math.hypot(bx-ax,bz-az),n=Math.round(len/3)
      for(let k=0;k<n;k++){
        const t0=k/n,t1=(k+1)/n,x0=ax+(bx-ax)*t0,z0=az+(bz-az)*t0,x1=ax+(bx-ax)*t1,z1=az+(bz-az)*t1
        if(skip?.((x0+x1)/2,(z0+z1)/2))continue
        const w=.3
        list.push({x0:Math.min(x0,x1)-(az===bz?0:w),x1:Math.max(x0,x1)+(az===bz?0:w),z0:Math.min(z0,z1)-(az===bz?w:0),z1:Math.max(z0,z1)+(az===bz?w:0),y1:.9,t:k%2?white:red})
      }
    }
    const x0=-W+b,x1=E-b,z0=-L+b,z1=L-b
    run(x0,z1,x1,z1);run(x0,z0,x0,-10);run(x0,10,x0,z1);run(x1,-L+PAD_D-.4,x1,z1);run(x0,z0,x1,z0,x=>x>-GAP)
    // The exit lane's left barrier runs on to the start line; the east one already does.
    run(-GAP,z0,-GAP,-L+PAD_D-.4)
    // Quay walls down to the lake on three sides; a wall against the hill.
    const e=1.5
    list.push({x0:-W-e,x1:-W,z0:-L-e,z1:L+e,y0:-base-2,y1:.05,t:stone})
    list.push({x0:-W-e,x1:-8,z0:-L-e,z1:-L,y0:-base-2,y1:.05,t:stone})
    // Run a continuous rocky slope from the safety barriers to the
    // original hillside. Both fans share the diagonal at the corner.
    const pos=[]
    function slope(east,start,end){
      const point=(t,i)=>{
        const f=i/5,offset=f*SLOPE
        const corner=Math.max(0,1-(end-t)/36)
        const across=t+offset*corner
        const x=east?E+offset:across,z=east?across:L+offset
        const height=Math.max(.04,padFrame.terrainAbove(x,z)+.45)
        const rise=height*(f+.14*Math.sin(Math.PI*f)*Math.sin(x*.58+z*.24))
        return [x,rise,z]
      }
      for(let t=start;t<end;t+=3){
        const u=Math.min(t+3,end)
        for(let i=0;i<5;i++){
          const a=point(t,i),b=point(u,i),c=point(u,i+1),d=point(t,i+1)
          if(east)pos.push(...a,...b,...c,...a,...c,...d)
          else pos.push(...a,...c,...b,...a,...d,...c)
        }
      }
    }
    slope(true,-L-e,L)
    slope(false,-W-e,E)
    // Share light uniforms, but keep the replacement slope outside the
    // shader patch that clips the original terrain under the pad.
    const hill=this.materials.hill.clone()
    hill.uniforms=this.materials.hill.uniforms
    this.cut=this.rockFace(pos,hill)
    const parts=[boxes(list)]
    const mast=(x,z,face)=>{
      parts.push(toned(new T.CylinderGeometry(.16,.24,14,8).translate(x,7,z),concrete))
      parts.push(toned(new T.BoxGeometry(2.4,.7,.5).translate(x+face*.3,14,z),[.2,.21,.22,0]))
      parts.push(toned(new T.BoxGeometry(2.2,.5,.08).translate(x+face*.56,14,z),[0,0,0,1]))
    }
    for(let z=-L+20;z<L;z+=55){mast(-W+3.5,z,1);mast(E-.5,z,-1)}
    // Cones where the two circles touch and round the donut.
    for(let k=0;k<6;k++)parts.push(toned(new T.ConeGeometry(.22,.6,10).translate(CX+(k-2.5)*1.8,.3,CZ),[.95,.42,.08,0]))
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2;parts.push(toned(new T.ConeGeometry(.22,.6,10).translate(DONUT.x+Math.cos(a)*3.2,.3,DONUT.z+Math.sin(a)*3.2),[.95,.42,.08,0]))}
    return merge(parts)
  }
  // Painted lines: the figure of eight, the donut ring and an exit lane.
  markings(){
    const parts=[],y=.014
    const ring=(x,z,r,w=.18)=>parts.push(toned(new T.RingGeometry(r-w/2,r+w/2,128).rotateX(-Math.PI/2).translate(x,y,z),paint))
    ring(CX,CZ-R,R);ring(CX,CZ+R,R);ring(CX,CZ-R,R-6,.12);ring(CX,CZ+R,R-6,.12)
    ring(DONUT.x,DONUT.z,DONUT.r);ring(DONUT.x,DONUT.z,DONUT.r+4,.12)
    for(const x of [-4.2,4.2])parts.push(toned(new T.PlaneGeometry(.16,40).rotateX(-Math.PI/2).translate(x,y,-L+20),paint))
    return merge(parts)
  }
  update(){
    const lamps=this.u.lampsOn.value
    this.drifters.cars.forEach((c,i)=>{
      const car=this.cars[i]
      car.position.set(c.x,0,c.z)
      car.rotation.y=-c.yaw
      car.pose(c.wheel,c.steer,0,c.sideVel*.004,0,c.brake,lamps)
    })
  }
}
