// Draws Porto Sera with the same light rig, sky, lake and cars as the
// mountain road. City surfaces are procedural: markings, pavers and
// facades come from world position, so the whole grid is a few draw calls.
import * as T from 'three'
import {LightRig,makeSky,common,surfaceFiles,fetchMaps} from './light.js'
import {worldVertex,varying,glint,roadFrag} from './surface.js'
import {SurfaceImages,handheld} from './surface-images.js'
import {ondaData} from './onda.js'
import {loadCockpit} from './cockpit.js'
import {Rainfall} from './weather.js'
import {Optics} from './optics.js'
import {CrashFX} from './crash-fx.js'
import {flatGround} from './crash-road.js'
import {loadCityKit} from './city-kit.js'
import {heading} from './route.js'
import {vehicleData,Motor,lineup} from './motor.js'
import {fetchFleet} from './fleet.js'
import {BLOCKS,BLOCK,ROAD,WALK,CURB,PITCH,HALF,SPAN,line,blockMin} from './city-map.js'

// The streets stand on a quay above the lake that the sky shader draws.
export const LIFT=1.6
const V=T.Vector3
const views=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:0,y:0,tilt:0,fov:64,cabin:true}
]
export const cameraNames=['Chase','Wide','Bumper','Cockpit']
const grid=/*glsl*/`
const float PITCH=${PITCH.toFixed(3)},ROAD=${ROAD.toFixed(3)},BLOCK=${BLOCK.toFixed(3)},WALK=${WALK.toFixed(3)},HALF=${HALF.toFixed(3)};
`
const vertex=/*glsl*/`
attribute vec4 tone;
varying vec3 P,N;
varying vec4 vTone;
void main(){
  #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
  #else
  mat4 m=modelMatrix;
  #endif
  vec4 w=m*vec4(position,1.);
  P=w.xyz;N=normalize(mat3(m)*normal);vTone=tone;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const shade=/*glsl*/`
uniform sampler2D chip,slate,groves;
uniform samplerCube probe;
uniform float lampsOn,signalPhase;
varying vec3 P,N;
varying vec4 vTone;
vec3 lit(vec3 albedo,vec3 n,vec3 p,float gloss){
  float sh=surfaceLight(p,n);
  vec3 c=albedo*(keyLight*max(0.,dot(n,sun))*sh+ambientLight(n,p));
  vec3 v=normalize(cameraPosition-p);
  vec3 h=normalize(v+sun);
  c+=keyLight*sh*gloss*pow(max(0.,dot(n,h)),48.)*.35;
  return c;
}
`
const pavement=/*glsl*/`
void main(){
  vec2 q=mod(P.xz+HALF-ROAD,PITCH);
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
  vec3 c=lit(albedo,N,P,.04);
  gl_FragColor=vec4(aerial(c,P),1.);
}`
const plain=/*glsl*/`
void main(){
  vec3 n=normalize(N);
  vec3 c;
  // tone.w: 0 painted metal, 1 lamp lens, 2 foliage, 3 signal lens.
  if(vTone.w>2.5){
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

function boxes(list){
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
function toned(g,t){
  g=g.index?g.toNonIndexed():g
  const n=g.attributes.position.count,a=new Float32Array(n*4)
  for(let i=0;i<n;i++)a.set(t,i*4)
  g.setAttribute('tone',new T.BufferAttribute(a,4))
  return g
}
function merge(parts){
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
function shadowTarget(size){
  const depth=new T.DepthTexture(size,size,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.magFilter=depth.minFilter=T.LinearFilter
  return new T.WebGLRenderTarget(size,size,{depthTexture:depth,depthBuffer:true,format:T.RedFormat,
    generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
}

export class CityView{
  constructor(canvas){
    this.canvas=canvas
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(51,1.77,.2,4200)
    for(let i=1;i<10;i++)this.camera.layers.enable(i)
    this.trafficCars=[]
    this.camIndex=0
    this.scale=1
    this.data={}
    this.parkedCars=[]
    this.camYaw=0
    this.frame=0
  }
  async prepare(city,report){
    const touch=handheld(matchMedia('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    this.touch=touch
    const images=new SurfaceImages(touch,touch?1:2,this.r.capabilities.maxTextureSize)
    let count=0
    const notify=()=>report?.(++count/(surfaceFiles.length+6))
    const [maps,wind,...cars]=await Promise.all([
      fetchMaps(surfaceFiles,notify,images),
      ondaData().then(t=>{notify();return t}),
      vehicleData(0).then(v=>{notify();return v}),
      fetchFleet(vehicleData).then(v=>{notify();return v})
    ])
    maps.onda={value:wind}
    this.data[0]=cars[0]
    this.lite=cars[1]
    const rig=this.rig=new LightRig(maps)
    const u=this.u=rig.u
    u.sight.value=1700
    u.lift={value:LIFT}
    u.signalPhase={value:0}
    this.sky=makeSky(u)
    this.scene.add(this.sky)
    this.cubeTarget=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.5,1600,this.cubeTarget)
    u.probe.value=this.cubeTarget.texture
    // Puddle mirror and cabin, as on the mountain road.
    this.mirror=new T.WebGLRenderTarget(touch?480:720,touch?270:405,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    u.mirrorMap.value=this.mirror.texture
    this.mirrorCam=new T.PerspectiveCamera()
    for(let i=1;i<9;i++)this.mirrorCam.layers.enable(i)
    this.cockpit=await loadCockpit(u)
    this.cockpit.root.visible=false
    this.scene.add(this.cockpit.root)
    this.rain=new Rainfall(this.scene,u)
    // Dents, sparks, shards, smoke and fire from the mountain road.
    flatGround(LIFT)
    this.crashes=new CrashFX(this.scene,u)
    u.crashLight={value:this.crashes.heat}
    this.shadowSize=touch?1536:2048
    this.shadowTex=shadowTarget(this.shadowSize)
    this.shadowCam=new T.OrthographicCamera(-95,95,95,-95,1,520)
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    u.shadeDepth.value=u.shadeLast.value=this.shadowTex.depthTexture
    u.shadePixel.value=1/this.shadowSize
    this.build(city)
    // Houses, palazzi, towers, lamps, cypresses and drains from the village kit.
    this.kit=await loadCityKit(u,images,city,this.r)
    this.world.add(this.kit.root)
    // The mountain road's film pass: exposure, glare, haze and TAA.
    const depth=new T.DepthTexture(2,2,T.UnsignedIntType)
    this.mainTarget=new T.WebGLRenderTarget(2,2,{depthTexture:depth,depthBuffer:true,generateMipmaps:false,minFilter:T.LinearFilter})
    this.optics=new Optics(this.mainTarget,u)
    this.resize(this.scale)
    notify()
  }
  material(body,extra=''){
    return new T.ShaderMaterial({uniforms:this.u,vertexShader:extra?vertex.replace('varying vec4 vTone;','varying vec4 vTone;'+extra[0]).replace('vTone=tone;','vTone=tone;'+extra[1]):vertex,
      fragmentShader:common+grid+shade+body})
  }
  build(city){
    const world=this.world=new T.Group()
    world.position.y=LIFT
    this.scene.add(world)
    // Streets drawn by the mountain road's own asphalt shader, then the
    // quay wall down to the lake.
    this.scene.add(this.streetMesh=this.streets())
    const e=HALF
    const quay=boxes([
      {x0:-e,x1:e,z0:-e-.6,z1:-e,y0:-LIFT-1,y1:.02,t:[.62,.58,.52,0]},{x0:-e,x1:e,z0:e,z1:e+.6,y0:-LIFT-1,y1:.02,t:[.62,.58,.52,0]},
      {x0:-e-.6,x1:-e,z0:-e-.6,z1:e+.6,y0:-LIFT-1,y1:.02,t:[.62,.58,.52,0]},{x0:e,x1:e+.6,z0:-e-.6,z1:e+.6,y0:-LIFT-1,y1:.02,t:[.62,.58,.52,0]}])
    world.add(new T.Mesh(quay,this.material(plain)))
    const kinds={park:1,plaza:2}
    world.add(new T.Mesh(boxes(city.blocks.map(b=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y1:CURB,t:[0,0,0,kinds[b.kind]??0]}))),this.material(pavement)))
    const m=new T.Matrix4(),q=new T.Quaternion(),sc=new V(),p=new V(),up=new V(0,1,0)
    const parts=[]
    for(const s of city.signals)for(const [cx,cz,axis] of [[1,1,0],[-1,-1,0],[1,-1,1],[-1,1,1]]){
      const x=s.x+cx*(ROAD/2+.8),z=s.z+cz*(ROAD/2+.8)
      const face=axis?[cx>0?-1:1,0]:[0,cz>0?-1:1]
      parts.push(toned(new T.CylinderGeometry(.08,.08,3.6,6).translate(x,CURB+1.8,z),[.16,.17,.17,0]))
      parts.push(toned(new T.BoxGeometry(.36,1.06,.36).translate(x,CURB+3.95,z),[.12,.13,.13,0]))
      for(let k=0;k<3;k++)parts.push(toned(new T.BoxGeometry(.22,.22,.22).translate(x+face[0]*.1,CURB+4.27-k*.32,z+face[1]*.1),[axis,k,0,3]))
    }
    world.add(new T.Mesh(merge(parts),this.material(plain)))
    // Pooled parked cars for the nearest kerbs.
    for(let i=0;i<(this.touch?18:36);i++){
      const id=i%6,car=new Motor(this.lite[id],this.u,common,0)
      car.visible=false
      car.pose(0,0,0,0,0,0,0)
      this.parkedCars.push(car)
      world.add(car)
    }
  }
  streets(){
    // Road vertices are world positions. uv: (across, along) in metres as
    // on the mountain road; tone: (0, kind, -distance along the segment).
    const pos=[],uv=[],tone=[],y=LIFT
    const quad=(p,c,t)=>{for(const i of [0,1,2,0,2,3]){pos.push(...p[i]);uv.push(...c[i]);tone.push(...t[i])}}
    const h=ROAD/2,o=HALF
    for(let i=0;i<=BLOCKS;i++)for(let j=0;j<=BLOCKS;j++){
      const x=line(i),z=line(j)
      quad([[x-h,y,z+h],[x+h,y,z+h],[x+h,y,z-h],[x-h,y,z-h]],[[x-h+o,z+h+o],[x+h+o,z+h+o],[x+h+o,z-h+o],[x-h+o,z-h+o]],[[0,-1,0],[0,-1,0],[0,-1,0],[0,-1,0]])
      if(j<BLOCKS){
        // North-south segment: across = x offset, along = z.
        const a=blockMin(j),b=a+BLOCK
        quad([[x-h,y,b],[x+h,y,b],[x+h,y,a],[x-h,y,a]],[[-h,b+o],[h,b+o],[h,a+o],[-h,a+o]],[[0,0,-BLOCK],[0,0,-BLOCK],[0,0,0],[0,0,0]])
      }
      if(i<BLOCKS){
        // East-west segment: across = z offset, along = x.
        const a=blockMin(i),b=a+BLOCK
        quad([[a,y,z+h],[b,y,z+h],[b,y,z-h],[a,y,z-h]],[[h,a+o],[h,b+o],[-h,b+o],[-h,a+o]],[[0,-.25,0],[0,-.25,-BLOCK],[0,-.25,-BLOCK],[0,-.25,0]])
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(new Array(pos.length).fill(0).map((_,k)=>k%3===1?1:0),3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
    const m=new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:common+varying+glint+roadFrag,uniforms:this.u,
      defines:{CITY:1,CITY_BLOCK:BLOCK.toFixed(2)}})
    const mesh=new T.Mesh(g,m)
    mesh.frustumCulled=false
    return mesh
  }
  async setCar(id,tint,design){
    if(!this.data[id])this.data[id]=await vehicleData(id)
    if(this.car)this.car.removeFromParent()
    this.crashes.prepareBodies([this.data[id]])
    this.crashes.reset()
    const car=this.car=new Motor(this.data[id],this.u,common,tint,this.data[0])
    if(design)car.setDesign(design)
    this.scene.add(car)
    this.cubeDirty=true
  }
  resize(scale=1){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    this.scale=scale
    const ratio=Math.min(devicePixelRatio||1,this.touch?1.5:2)*scale
    const pw=Math.max(2,Math.round(w*ratio)),ph=Math.max(2,Math.round(h*ratio))
    this.r.setPixelRatio(1)
    this.r.setSize(pw,ph,false)
    if(this.optics){this.mainTarget.setSize(pw,ph);this.optics.resize(pw,ph,1,pw,ph)}
    this.camera.aspect=w/Math.max(1,h)
    this.camera.updateProjectionMatrix()
  }
  setWeather(level){
    // Dry, after rain, raining: the mountain road's own weather modes.
    this.rig.weather=[3,1,2][level]??3
    this.cubeDirty=true
  }
  setStyle(index){
    this.rig.style=index===1?'sunset':'afternoon'
    this.u.lampsOn.value=index===1?1:0
    this.shadowMark=null
    this.cubeDirty=true
  }
  parked(city,s){
    if(this.frame%20)return
    const near=city.parked.map(p=>[p,(p.x-s.x)**2+(p.z-s.z)**2]).filter(a=>a[1]<160*160).sort((a,b)=>a[1]-b[1])
    const pools=[[],[],[],[],[],[]]
    for(const [p] of near)pools[p.id].push(p)
    this.parkedCars.forEach((car,i)=>{
      const p=pools[i%6][Math.floor(i/6)]
      car.visible=!!p
      if(!p)return
      if(car.userData.p!==p){car.userData.p=p;car.setPaint(p.tint)}
      car.position.set(p.x,0,p.z)
      car.rotation.y=-p.yaw
    })
  }
  shadow(s){
    const u=this.u,c=this.shadowCam
    const center=new V(s.x+Math.sin(s.yaw)*30,LIFT,s.z-Math.cos(s.yaw)*30)
    if(this.shadowMark&&this.shadowMark.distanceTo(center)<14&&this.frame%30)return
    this.shadowMark=center
    const dir=u.sun.value.clone()
    dir.y=Math.max(dir.y,.42)
    c.position.copy(center).addScaledVector(dir.normalize(),260)
    c.lookAt(center);c.updateMatrixWorld()
    u.shadeVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    const old=this.scene.overrideMaterial
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    this.r.setRenderTarget(this.shadowTex)
    this.r.clear()
    this.r.render(this.scene,c)
    this.scene.overrideMaterial=old
    this.sky.visible=true
    this.r.setRenderTarget(null)
  }
  reflections(){
    const u=this.u,cube=this.cubeCam
    cube.position.copy(this.car.position);cube.position.y+=1.2
    u.passId.value=2
    this.car.visible=false
    // Never sample the probe while drawing into it.
    const probe=u.probe.value
    u.probe.value=null
    if(this.cubeDirty){cube.update(this.r,this.scene);this.cubeDirty=false;this.face=0}
    else{
      cube.updateMatrixWorld()
      const k=this.face=(this.face+1)%6
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.r.setRenderTarget(null)
    }
    u.probe.value=probe
    this.car.visible=true
    u.passId.value=0
  }
  render(s,input,city,time,dt){
    if(!this.car)return
    this.frame++
    const u=this.u
    this.rig.update(3000,time)
    u.signalPhase.value=(time/44)%1
    u.brakePower.value=s.brakeLight??0
    const car=this.car
    car.position.set(s.x,LIFT+s.y,s.z)
    car.rotation.y=-s.yaw
    car.pose(s.rearWheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,s.brakeLight??s.brake??0,u.lampsOn.value,s.reverseLight,s.frontWheel,s.ride)
    this.parked(city,s)
    this.kit?.update(s.x,s.z)
    car.updateMatrixWorld()
    this.crashes.update(s,car,t=>this.trafficCars[city.traffic?.cars.indexOf(t)])
    this.traffic(city)
    // Chase camera trailing the body's direction of travel.
    const view=views[this.camIndex]
    const look=(input?.look||0)*1.35+(input?.back?Math.PI:0)
    const travel=s.yaw+(Math.abs(s.vel)>2?(s.slide||0)*.6:0)
    let dy=travel-this.camYaw
    dy=Math.atan2(Math.sin(dy),Math.cos(dy))
    this.camYaw+=dy*Math.min(1,dt*(this.camIndex===2?30:5.5))
    const yaw=this.camYaw+look
    const fx=Math.sin(yaw),fz=-Math.cos(yaw)
    const cam=this.camera
    cam.fov=view.fov;cam.updateProjectionMatrix()
    const base=new V(s.x,s.y+LIFT,s.z)
    cam.position.set(base.x-fx*view.z,base.y+view.y+(s.heave||0),base.z-fz*view.z)
    const aim=new V(base.x+fx*20,base.y+view.y-20*Math.tan(view.tilt),base.z+fz*20)
    cam.lookAt(aim)
    cam.near=view.cabin?.077:.2
    cam.updateMatrixWorld()
    car.visible=!view.cabin
    this.cockpit.root.visible=!!view.cabin
    this.scene.updateMatrixWorld()
    if(view.cabin)this.cockpit.update(s,cam,car,null,(input?.look||0)*.9+(input?.back?Math.PI:0))
    u.eyePos.value.copy(cam.position)
    u.playerPos.value.copy(base)
    u.playerDir.value.set(Math.sin(s.yaw),0,-Math.cos(s.yaw))
    this.scene.updateMatrixWorld()
    this.shadow(s)
    if(this.frame%2===0||this.cubeDirty)this.reflections()
    if(u.damp.value>.05&&this.frame%2===0)this.puddles()
    if(view.cabin){
      this.cockpit.reflect(this.r,this.scene,s,car)
      this.cockpit.sunMap.update(this.r,this.shadowSize,false,false,Math.abs(s.vel)>1)
    }
    // Rain streaks are oriented in road terms; city yaw is absolute.
    this.rain.update(Object.create(s,{yaw:{value:s.yaw-heading(s.d)}}),cam,this.canvas.height)
    this.optics.expose(cam,car,time,false,false,true)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,cam)
    this.optics.finish(this.r)
  }
  cycleCamera(){this.camIndex=(this.camIndex+1)%views.length;return this.camIndex}
  // The street plane is mirrored about y = LIFT for wet asphalt.
  puddles(){
    const u=this.u,cam=this.camera,c=this.mirrorCam
    c.position.copy(cam.position);c.position.y=2*LIFT-cam.position.y
    const dir=cam.getWorldDirection(new V());dir.y=-dir.y
    c.up.set(0,1,0).applyQuaternion(cam.quaternion);c.up.y=-c.up.y
    c.lookAt(dir.add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=.2;c.far=cam.far
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    // The streets sample this texture, so they sit out their own reflection.
    this.streetMesh.visible=false
    this.r.setRenderTarget(this.mirror)
    this.r.render(this.scene,c)
    this.r.setRenderTarget(null)
    this.streetMesh.visible=true
    u.passId.value=0
  }
  traffic(city){
    const cars=city.traffic?.cars
    if(!cars)return
    while(this.trafficCars.length<cars.length){
      const t=cars[this.trafficCars.length]
      const car=new Motor(this.lite[t.id],this.u,common,t.tint)
      this.trafficCars.push(car)
      this.world.add(car)
    }
    cars.forEach((t,i)=>{
      const car=this.trafficCars[i]
      car.position.set(t.x,0,t.z)
      car.rotation.y=-t.yaw
      car.pose(t.wheel,t.steer*.1,0,0,0,t.brake,this.u.lampsOn.value)
    })
  }
}
export {lineup}
