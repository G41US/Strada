import {approach,eastGate} from './san-lupo.js'
import {roads} from "./san-lupo-bridge.js"
import {citySlot} from './serie.js'
import {roadPoint} from './route.js'
import {GATE} from './city-link.js'
import {portal,portalSign} from './zone-tunnel.js'
// Porto Sera's scenery for any renderer that owns a LightRig: streets in
// the mountain road's asphalt, pavements, quay walls, signals, the village
// kit buildings, parked cars and moving traffic. Everything sits in root,
// a frame placed by the caller (beside Punta Stella in the full game).
import * as T from 'three'
import {common,vehicleShadow} from './light.js'
import {worldVertex,varying,glint,roadFrag} from './surface.js'
import {repairedStrip} from './city-repairs.js'
import {loadCityKit} from './city-kit.js'
import {carShadows,coneShadows} from './city-light.js'
import {Motor} from './motor.js'
import {loadProps,propVertex,signalBatches,signalDetail} from './neon-props.js'
import {BLOCKS,BLOCK,ROAD,LANE_WIDTH,WALK,CURB,PITCH,HALF,SPAN,line,blockMin} from './city-map.js'

const V=T.Vector3
export const grid=/*glsl*/`
const float PITCH=${PITCH.toFixed(3)},ROAD=${ROAD.toFixed(3)},BLOCK=${BLOCK.toFixed(3)},WALK=${WALK.toFixed(3)},HALF=${HALF.toFixed(3)};
`
export const vertex=/*glsl*/`
attribute vec4 tone;
varying vec3 P,N,L;
varying vec4 vTone;
void main(){
  L=position;
  #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
  #else
  mat4 m=modelMatrix;
  #endif
  vec4 w=m*vec4(position,1.);
  P=w.xyz;N=normalize(mat3(m)*normal);vTone=tone;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
// Signal lenses keep city-traffic.js timing: 44 s, the last 3 s of green amber.
const propFrag=/*glsl*/`
varying vec2 vUv;
void main(){
  vec3 n=normalize(N),c;
  if(vTone.w>6.5){
    float p=fract(signalPhase+vUv.x*.5),left=(1.-p)*44.;
    float red=1.-step(.5,p),amber=step(.5,p)*step(left,3.),green=step(.5,p)-amber;
    float on=vUv.y<.5?red:vUv.y<1.5?amber:green;
    c=vTone.rgb*(on*4.5+.035);
  }else if(vTone.w>3.5)c=vTone.rgb;
  else c=lit(vTone.rgb,n,P,.3);
  gl_FragColor=vec4(aerial(c,P),1.);
}`
const coneFrag=/*glsl*/`
uniform vec4 lampOutput[7];
void main(){
  vec3 n=normalize(N);
  vec3 c=lit(vTone.rgb,n,P,.16);
  #ifdef NEON_STREET
    c+=vTone.rgb*(.085+.65*neonGlow(P,0.));
  #endif
  // The two pale bands return headlight spill towards the driver.
  vec3 ray=P-playerPos;
  float beam=smoothstep(.89,.99,dot(normalize(ray),playerDir));
  float band=step(.7,vTone.g)*lampsOn*max(lampOutput[0].x,lampOutput[0].y);
  c+=vTone.rgb*band*beam*max(0.,dot(n,-normalize(ray)))*1.9/(1.+.006*dot(ray,ray));
  gl_FragColor=vec4(aerial(c,P),1.);
}`
export const shade=/*glsl*/`
uniform sampler2D chip,slate,groves;
uniform samplerCube probe;
uniform float lampsOn,signalPhase;
varying vec3 P,N,L;
varying vec4 vTone;
vec3 lit(vec3 albedo,vec3 n,vec3 p,float gloss){
  float sh=surfaceLight(p,n);
  vec3 c=albedo*(keyLight*max(0.,dot(n,sun))*sh+ambientLight(n,p));
  vec3 v=normalize(cameraPosition-p);
  vec3 h=normalize(v+sun);
  c+=keyLight*sh*gloss*pow(max(0.,dot(n,h)),48.)*.35;
  vec3 glint;
  c+=albedo*streetLight(p,n,v,gloss,glint)+glint*.25;
  return c;
}
`
const pavement=vehicleShadow+/*glsl*/`
void main(){
  vec2 q=mod(L.xz+HALF-ROAD,PITCH);
  float edge=min(min(q.x,BLOCK-q.x),min(q.y,BLOCK-q.y));
  float kind=vTone.w;
  vec3 albedo;
  if(N.y<.5){albedo=vec3(.66,.64,.6);}
  else if(edge<.32){albedo=vec3(.72,.7,.66)*(.9+.1*texture2D(slate,P.xz*.3).r);}
  else if(kind>.5&&kind<1.5&&edge>WALK){
    // Park lawn.
    vec4 g=texture2D(groves,P.xz*.06);
    albedo=vec3(.27,.36,.15)*(.8+.4*g.g);
  }else{
    float s=kind>1.5?1.6:.5;
    vec2 t=fract(P.xz/s);
    float joint=step(.06,t.x)*step(.06,t.y);
    float stone=texture2D(slate,floor(P.xz/s)*.13).r;
    albedo=mix(vec3(.4,.39,.37),vec3(.62,.6,.56)*(.88+.24*stone),joint);
  }
  vec3 c=lit(albedo,N,P,.04)*playerShadow(P);
  gl_FragColor=vec4(aerial(c,P),1.);
}`
export const plain=/*glsl*/`
void main(){
  vec3 n=normalize(N);
  vec3 c;
  // tone.w: 0 painted metal, 1 lamp lens, 2 foliage, 3 signal lens, 4 coursed stone.
  if(vTone.w>3.5){
    vec2 q=vec2(P.x+P.z,P.y)/vec2(1.15,.52);
    q.x+=.5*step(1.,mod(floor(q.y),2.));
    vec2 f=fract(q);
    float joint=smoothstep(.02,.06,f.x)*smoothstep(.03,.09,f.y)*smoothstep(.02,.06,1.-f.x);
    float g=texture2D(groves,floor(q)*.071).g,h=texture2D(groves,P.xz*.9+P.y*.7).g;
    vec3 a=mix(vec3(.24,.23,.21),vTone.rgb*(.72+.42*g)*(.9+.2*h),joint);
    c=lit(a,n,P,.04);
  }else if(vTone.w>2.5){
    float axis=vTone.r;
    float go=step(.5,fract(signalPhase+axis*.5));
    vec3 lens=vTone.g<.5?vec3(1.,.18,.1):vTone.g<1.5?vec3(1.,.72,.1):vec3(.2,1.,.45);
    float on=vTone.g<.5?1.-go:vTone.g>1.5?go:0.;
    c=lens*(.08+on*1.6);
  }else if(vTone.w>1.5){
    float g=texture2D(groves,P.xz*.4+P.y*.3).g;
    c=lit(vTone.rgb*(.7+.5*g),n,P,.0);
  }else if(vTone.w>.5)c=vec3(1.,.86,.6)*(.25+1.4*lampsOn);
  else c=lit(vTone.rgb,n,P,.3);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function boxes(list){
  // Five faces per box (no floor); attributes: position, normal, tone, top.
  const pos=[],nor=[],tone=[],top=[]
  const quad=(a,b,c,d,n,t,h)=>{
    for(const p of [a,b,c,a,c,d]){pos.push(...p);nor.push(...n);tone.push(...t);top.push(h)}
  }
  for(const {x0,y0=0,z0,x1,y1,z1,t,h=y1} of list){
    quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],t,h)
    quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],t,h)
    quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],t,h)
    quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],t,h)
    quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],t,h)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,4))
  g.setAttribute('top',new T.Float32BufferAttribute(top,1))
  return g
}
// Re-express a primitive with the tone attribute used by the shaders.
export function toned(g,t){
  g=g.index?g.toNonIndexed():g
  const n=g.attributes.position.count,a=new Float32Array(n*4)
  for(let i=0;i<n;i++)a.set(t,i*4)
  g.setAttribute('tone',new T.BufferAttribute(a,4))
  return g
}
export function merge(parts){
  const pos=[],nor=[],tone=[]
  for(const g of parts){
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);tone.push(...g.attributes.tone.array)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('tone',new T.Float32BufferAttribute(tone,4))
  return g
}

export class CityWorld{
  // base: height of the streets above the lake, for the quay walls.
  constructor(u,lite,base){
    this.u=u;this.lite=lite;this.base=base
    this.root=new T.Group()
    this.root.name='Porto Sera'
    this.parkedCars=[];this.trafficCars=[];this.neighbours=[]
    this.frame=0
    u.signalPhase??={value:0}
    u.lift??={value:0}
  }
  async load(city,images,renderer,touch,top){
    this.touch=touch
    this.city=city
    this.build(city)
    this.kit=await loadCityKit(this.u,images,city,renderer,top,touch)
    this.root.add(this.kit.root)
    if(city.repairs?.cones.length)this.roadCones(city).catch(e=>console.warn('road cones',e))
    this.signalHeads(city).catch(e=>console.warn('signals',e))
  }
  async roadCones(city,neon=''){
    const parts=await loadProps(['road_cone'])
    const material=new T.ShaderMaterial({uniforms:neon?this.uniforms:this.u,defines:neon?{NEON_STREET:1}:{},
      vertexShader:propVertex,fragmentShader:common+grid+shade+neon+coneFrag})
    const cones=city.repairs.cones
    this.coneSlots=new Map()
    this.cones=cones
    this.coneGround=coneShadows(this.u,cones)
    this.root.add(this.coneGround)
    const bind=(p,mesh,index)=>this.coneSlots.set(p,{mesh,index,version:0})
    for(const mesh of signalBatches(parts,cones,material,2*PITCH,bind)){
      // Keep moving cones out of the baked building shadows.
      mesh.layers.set(5)
      this.root.add(mesh)
    }
    this.updateCones()
  }
  updateCones(){
    if(!this.coneSlots)return
    const cones=this.cones
    let matrix,tip,changed
    for(let i=0;i<cones.length;i++){
      const p=cones[i]
      if(!p.version)continue
      const slot=this.coneSlots.get(p)
      if(slot.version===p.version)continue
      slot.version=p.version
      matrix??=new T.Matrix4()
      tip??=new T.Matrix4()
      changed??=new Set()
      const {mesh,index}=slot
      matrix.makeRotationY(p.yaw).multiply(tip.makeRotationX(p.tilt)).setPosition(p.x,p.y,p.z)
      mesh.setMatrixAt(index,matrix)
      changed.add(mesh)
      // Move the contact shadow underneath the sleeve as it falls over.
      const span=Math.sin(p.tilt),fade=1-.8*Math.min(1,(p.motion?.hop??0)/.24)
      matrix.makeRotationY(p.yaw).setPosition(p.x,p.ground+.002,p.z)
      matrix.multiply(tip.makeTranslation(0,0,.25*span))
      matrix.multiply(tip.makeScale(fade,1,fade*(1+.96*span)))
      this.coneGround.setMatrixAt(i,matrix)
      changed.add(this.coneGround)
    }
    if(changed)for(const mesh of changed){
      mesh.instanceMatrix.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
  // The double mast is rooted at the collision post. Its arm projects along
  // +X and both heads face -Z, towards approaching right-hand traffic.
  async signalHeads(city){
    const parts=await loadProps(['porto_signal','porto_signal_far'])
    const place=[]
    // [corner x, corner z, signal group, driver's right x, z]; the arm reaches left over the lane.
    for(const s of city.signals)for(const [cx,cz,axis,rx,rz] of [[-1,1,0,-1,0],[1,-1,0,1,0],[1,1,1,0,1],[-1,-1,1,0,-1]])
      place.push({name:'porto_signal',x:s.x+cx*(ROAD/2+.8),y:CURB,z:s.z+cz*(ROAD/2+.8),yaw:Math.atan2(rz,-rx),group:axis})
    const material=new T.ShaderMaterial({uniforms:this.u,vertexShader:propVertex,fragmentShader:common+grid+shade+propFrag})
    this.signals=signalBatches(parts,place,material,2*PITCH)
    this.root.add(...this.signals)
  }
  material(body){
    return new T.ShaderMaterial({uniforms:this.u,vertexShader:vertex,fragmentShader:common+grid+shade+body})
  }
  build(city){
    const world=this.root
    // Streets drawn by the mountain road's own asphalt shader, then the
    // quay wall down to the lake.
    this.streetMesh=this.streets()
    this.streetMesh.add(this.gateApron())
    const e=HALF
    const quay=boxes([
      {x0:-e,x1:e,z0:-e-.6,z1:-e,y0:-this.base-2,y1:-.01,t:[.62,.58,.52,0]},{x0:-e,x1:e-ROAD,z0:e,z1:e+.6,y0:-this.base-2,y1:.02,t:[.62,.58,.52,0]},
      {x0:-e-.6,x1:-e,z0:-e-.6,z1:e+.6,y0:-this.base-2,y1:.02,t:[.62,.58,.52,0]},{x0:e,x1:e+.6,z0:-e-.6,z1:e+.6,y0:-this.base-2,y1:.02,t:[.62,.58,.52,0]}])
    world.add(new T.Mesh(quay,this.material(plain)))
    // Low parapets show the actual limits, leaving the bridge, bore and pass open.
    const edge=e-1,rails=[]
    function parapet(x0,z0,x1,z1){
      for(const [y0,y1] of [[0,.22],[.62,.76]]){
        rails.push({x0,z0,x1:x1+.14,z1:z1+.14,y0,y1,t:[.58,.59,.56,0]})
      }
      const count=Math.ceil(Math.hypot(x1-x0,z1-z0)/4)
      for(let i=0;i<=count;i++){
        const x=x0+(x1-x0)*i/count,z=z0+(z1-z0)*i/count
        rails.push({x0:x,z0:z,x1:x+.14,z1:z+.14,y0:.22,y1:.62,t:[.34,.36,.35,0]})
      }
    }
    parapet(edge,-edge,edge,edge)
    for(const [a,b] of [[-edge,-268.5],[-246.5,246.5],[268.5,edge]])parapet(-edge-.14,a,-edge-.14,b)
    parapet(-edge,-edge-.14,approach-6.14,-edge-.14)
    parapet(approach+6,-edge-.14,eastGate-6.14,-edge-.14)
    parapet(eastGate+6,-edge-.14,city.tunnel.x-ROAD/2,-edge-.14)
    parapet(-edge,edge,e-ROAD-1,edge)
    world.add(new T.Mesh(boxes(rails),this.material(plain)))
    // The expressway tunnel portal set into the north retaining wall.
    const tone={concrete:[.6,.58,.54,0],lining:[.09,.09,.095,0],bore:[.004,.004,.005,0],lamp:[1,.86,.6,1]}
    world.add(new T.Mesh(boxes(portal(city.tunnel).map(b=>({...b,t:tone[b.role]}))),this.material(plain)))
    if(typeof document!=='undefined')world.add(portalSign(city.tunnel,'Kabukichō-9','Galleria Sera   /   640 m'))
    const kinds={park:1,plaza:2}
    world.add(new T.Mesh(boxes(city.blocks.map(b=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y1:CURB,t:[0,0,0,kinds[b.kind]??0]}))),this.material(pavement)))
    // Pooled parked cars for the nearest kerbs.
    for(let i=0;i<(this.touch?18:36);i++){
      const id=i%this.lite.length,car=new Motor(this.lite[id],this.u,common,0)
      car.traverse(o=>o.layers.set(5))
      car.visible=false
      car.setParked(true)
      car.pose(0,0,0,0,0,0,0)
      this.parkedCars.push(car)
      world.add(car)
    }
  }
  // Asphalt under the join of the coast road and the eastern avenue. The
  // road meets the grid at a 14 degree angle; this sheet, just below both
  // surfaces, fills the wedges either side and the cut edge of the ground.
  gateApron(){
    const m=this.root.matrixWorld,v=new V(),pos=[],uv=[]
    const x0=line(BLOCKS)-ROAD/2-.5,x1=line(BLOCKS)+ROAD/2+.5,z0=HALF-3,z1=HALF+2
    for(const [x,z] of [[x0,z1],[x1,z1],[x1,z0],[x0,z1],[x1,z0],[x0,z0]]){v.set(x,-.02,z).applyMatrix4(m);pos.push(v.x,v.y,v.z);uv.push(x,z)}
    // Along the road's own line from 14 m before the gate to 3 m past it.
    for(const [d,l] of [[GATE-14,-6.5],[GATE-14,6.5],[GATE+3,6.5],[GATE-14,-6.5],[GATE+3,6.5],[GATE+3,-6.5]]){
      const p=roadPoint(d,l);pos.push(p.x,p.y-.03,p.z);uv.push(l,d)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(new Array(pos.length).fill(0).map((_,i)=>i%3===1?-1:0),3))
    const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:common+varying+glint+roadFrag,uniforms:this.u,
      defines:{CITY:1,CITY_BLOCK:BLOCK.toFixed(2)}}))
    mesh.name='Porto Sera gate apron';mesh.frustumCulled=false;mesh.layers.set(1)
    return mesh
  }
  streets(){
    // Road vertices are world positions. uv: (across, along) in metres as
    // on the mountain road; tone: (0, kind, -distance along the segment).
    const pos=[],uv=[],tone=[],damage=[],indices=[]
    const h=ROAD/2,o=HALF
    const strip=(axis,i,j)=>{
      const row=this.city?.repairs?.at(axis,i,j)
      const center=line(i),start=blockMin(j)
      function emit(u,t,y=0,x=0,z=0,kind=0,d=0){
        const id=pos.length/3,a=center+u,b=start+t
        pos.push(axis?b:a,y,axis?a:b)
        uv.push(u,b+o);tone.push(0,axis?-.25:0,-t)
        damage.push(x,z,kind,d)
        return id
      }
      function triangle(a,b,c){indices.push(a,axis?c:b,axis?b:c)}
      if(row?.length)repairedStrip(row,h,BLOCK,emit,triangle,this.touch)
      else for(const [u,t] of [[-h,BLOCK],[h,BLOCK],[h,0],[-h,BLOCK],[h,0],[-h,0]]){
        // Preserve the winding when swapping the longitudinal and lateral axes.
        indices.push(emit(axis?-u:u,t))
      }
    }
    for(let i=0;i<=BLOCKS;i++)for(let j=0;j<=BLOCKS;j++){
      const x=line(i),z=line(j)
      for(const [dx,dz] of [[-h,h],[h,h],[h,-h],[-h,h],[h,-h],[-h,-h]]){
        indices.push(pos.length/3)
        pos.push(x+dx,0,z+dz);uv.push(x+dx+o,z+dz+o)
        tone.push(0,-1,0);damage.push(0,0,0,0)
      }
      if(j<BLOCKS)strip(0,i,j)
      if(i<BLOCKS)strip(1,j,i)
    }
    if(this.city?.harbour)roads(pos,uv,tone,damage,indices)
    // The road shader reads world positions directly: bake the city frame in.
    this.root.updateMatrixWorld(true)
    const m=this.root.matrixWorld,v=new V()
    for(let k=0;k<pos.length;k+=3){v.set(pos[k],pos[k+1],pos[k+2]).applyMatrix4(m);pos[k]=v.x;pos[k+1]=v.y;pos[k+2]=v.z}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.setAttribute('damage',new T.Float32BufferAttribute(damage,4))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
    const asphalt=new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:common+varying+glint+roadFrag,uniforms:this.u,
      defines:{CITY:1,CITY_BLOCK:BLOCK.toFixed(2),CITY_LANE:LANE_WIDTH.toFixed(2),CITY_HALF_ROAD:(ROAD/2).toFixed(2)}})
    const mesh=new T.Mesh(g,asphalt)
    mesh.frustumCulled=false
    return mesh
  }
  parked(city,s){
    this.frame++
    if(this.frame%20!==1)return
    const near=city.parked.map(p=>[p,(p.x-s.x)**2+(p.z-s.z)**2]).filter(a=>a[1]<160*160).sort((a,b)=>a[1]-b[1])
    const pools=this.lite.map(()=>[])
    for(const [p] of near)pools[citySlot(p.id,this.lite)].push(p)
    this.parkedCars.forEach((car,i)=>{
      const p=pools[i%pools.length][Math.floor(i/pools.length)]
      car.visible=!!p
      if(!p)return
      if(car.userData.p!==p){car.userData.p=p;car.setPaint(p.tint)}
      car.position.set(p.x,0,p.z)
      car.rotation.y=-p.yaw
    })
  }
  traffic(city){
    const cars=city.traffic?.cars
    if(!cars)return
    while(this.trafficCars.length<cars.length){
      const t=cars[this.trafficCars.length]
      const car=new Motor(this.lite[citySlot(t.id,this.lite)],this.u,common,t.tint)
      car.traverse(o=>o.layers.set(5))
      this.trafficCars.push(car)
      this.root.add(car)
    }
    cars.forEach((t,i)=>{
      const car=this.trafficCars[i]
      car.position.set(t.x,0,t.z)
      car.rotation.y=-t.yaw
      car.pose(t.wheel,t.steer*.1,0,0,0,t.brake,this.u.lampsOn.value)
    })
  }
  // Reuse the same six road-light slots as the mountain route. The city
  // cars are children of a rotated root, while road vertices are world space.
  roadLights(localCars){
    const {cars,axes}=this.u,root=this.root.matrixWorld
    const lights=cars.value,near=this.neighbours
    near.length=0
    for(const car of this.trafficCars){
      if(!car.visible)continue
      const distance=car.userData.roadDistance
      if(distance<35*35)near.push(car)
    }
    near.sort((a,b)=>a.userData.roadDistance-b.userData.roadDistance)
    localCars.length=Math.min(lights.length,near.length)
    for(let i=0;i<lights.length;i++){
      const car=near[i],light=lights[i]
      if(!car){light.set(1e4,0,1e4,0);continue}
      localCars[i]=car
      const p=car.position
      light.set(p.x,p.y,p.z,1).applyMatrix4(root)
      light.w=car.params.brake.value
      axes.value[i].set(0,0,-1).applyQuaternion(car.quaternion).transformDirection(root)
    }
  }
  updateShadows(s){
    const count=this.parkedCars.length+this.trafficCars.length
    if(!count){if(this.shadows)this.shadows.count=0;return}
    if(!this.shadows||this.shadows.instanceMatrix.count<count){
      if(this.shadows){
        this.shadows.removeFromParent()
        this.shadows.geometry.dispose()
        this.shadows.material.dispose()
        this.shadows.dispose()
      }
      this.shadows=carShadows(this.u,count)
      this.root.add(this.shadows)
    }
    const shadows=this.shadows
    shadows.count=0
    for(const group of [this.parkedCars,this.trafficCars])for(const car of group){
      if(!car.visible)continue
      const dx=car.position.x-s.x,dz=car.position.z-s.z
      car.userData.roadDistance=dx*dx+dz*dz
      if(car.userData.roadDistance>105*105)continue
      car.updateMatrix()
      shadows.setMatrixAt(shadows.count++,car.matrix)
    }
    shadows.instanceMatrix.needsUpdate=true
  }
  // s: city-local position of the player.
  update(s,time){
    const city=this.city
    this.u.signalPhase.value=(time/44)%1
    this.updateCones()
    this.parked(city,s)
    this.kit.update(s.x,s.z)
    if(this.signals)signalDetail(this.signals,s.x,s.z)
    this.traffic(city)
    this.updateShadows(s)
  }
  // Car-pose helpers shared by both renderers (city-local to world).
  toWorld(x,y,z,target=new V()){return target.set(x,y,z).applyMatrix4(this.root.matrixWorld)}
  get heading(){return this.root.rotation.y}
}
