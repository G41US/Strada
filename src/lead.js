// The player's own body: one skinned man with idle, walk, run, drive and
// phone clips, layered by weight. Limbs reach door handles and footwells by
// two-bone IK. Everything is solved in his own frame (metres, +Y up, +Z
// ahead, +X his left) before the root is placed in the world.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {common} from './light.js'
import {shade} from './city-world.js'
import {entryPose} from './boarding.js'
import {asset} from './asset.js'
import {Phone} from './handset.js'

const V=T.Vector3,Q=T.Quaternion,{sin,cos,min,max,hypot}=Math
const ease=(a,b,t)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const lerp=(a,b,t)=>a+(b-a)*t
const vertex=/*glsl*/`
#include <skinning_pars_vertex>
attribute float shirt;
varying vec3 P,N,L;
varying vec4 vTone;
varying vec2 vUv;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w=modelMatrix*vec4(transformed,1.);
  L=position;P=w.xyz;N=normalize(mat3(modelMatrix)*objectNormal);vTone=vec4(1.,1.,1.,shirt);vUv=uv;
  // Straight to the eye: town coordinates are too large for millimetres.
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
}`
const fragment=/*glsl*/`
uniform float peopleGlow,emit,gloss;
uniform sampler2D neonLight,map;
uniform vec4 neonXform,neonRect;
uniform vec3 jacket;
varying vec2 vUv;
void main(){
  vec3 n=normalize(N),t=texture2D(map,vUv).rgb;
  // Dye the pale cotton, never the skin (warm) or the denim (dark).
  float dye=step(.001,jacket.r)*step(.5,vTone.a)*smoothstep(.22,.36,min(t.r,min(t.g,t.b)))*smoothstep(-.05,.01,t.b-t.r);
  t=mix(t,jacket*dot(t,vec3(.4)),dye);
  vec3 albedo=t*t*1.25;
  vec2 q=P.xz-neonXform.xy;
  vec2 l=vec2(q.x*neonXform.z-q.y*neonXform.w,q.x*neonXform.w+q.y*neonXform.z);
  vec3 glow=texture2D(neonLight,(l-neonRect.xy)/neonRect.zw).rgb*peopleGlow;
  vec3 c=emit>0.?albedo*emit:lit(albedo,n,P,gloss)+albedo*(glow*2.4+.03);
  gl_FragColor=vec4(aerial(c,P),1.);
}`
export async function loadLead(){
  const [gltf,map]=await Promise.all([new GLTFLoader().loadAsync(asset('./people/lead.glb')),new T.TextureLoader().loadAsync(asset('./people/lead.webp'))])
  map.flipY=false;map.anisotropy=4
  return {gltf,map}
}
// When each foot leaves and lands on the way in. The last step of each
// clears the sill; planted feet stay fixed to the ground.
const steps={R:[[.04,.13],[.19,.28],[.36,.57]],L:[[.11,.20],[.27,.36],[.58,.80]]}
const ankle=.09,floor=.17
export function footAt(side,p,mount){
  const s=side==='L'?1:-1
  const plant=(t,seat)=>{
    const b=entryPose(min(1,t),mount),a=s*.1,f=seat?.70:0
    return {x:b.x-a*cos(b.yaw)+f*sin(b.yaw),y:seat?floor+ankle:ankle,z:b.z-a*sin(b.yaw)-f*cos(b.yaw),yaw:b.yaw,inside:seat?1:0}
  }
  let from=plant(0)
  for(let i=0;i<3;i++){
    const [a,b]=steps[side][i],to=plant(i===2?1:b+.03,i===2)
    if(p<b){
      const t=ease(a,b,p),turn=Math.atan2(sin(to.yaw-from.yaw),cos(to.yaw-from.yaw))
      return {x:lerp(from.x,to.x,t),z:lerp(from.z,to.z,t),y:lerp(from.y,to.y,t)+sin(Math.PI*t)*(i===2?.30:.07),yaw:from.yaw+turn*t,inside:to.inside*t}
    }
    from=to
  }
  return from
}
const phoneArm=/^(neck|head|(clav|arm|fore|hand|thumb\d|index\d|mid\d|ring\d|pinky\d)R)$/

// Where he sits in each vehicle: hips, then feet and hands beside them.
export const posts={
  Courier:{hips:[0,.94,-.24],lean:.37,neck:-.3,foot:[.2,.42,-.04],hand:[.33,1.09,.27]},
  Freight:{hips:[.54,1.05,1.5],lean:-.05,neck:.08,foot:[.13,.66,2.05,1],hand:[.17,1.5,1.93]},
  Recovery:{hips:[.38,.72,.42],lean:-.08,neck:.12,foot:[.12,.42,1.05,1],hand:[.15,1.15,.82]},
  Shuttle:{hips:[.72,1.32,4.75],lean:-.04,neck:.06,foot:[.13,.92,5.25,1],hand:[.19,1.72,5.16]}
}
export class Avatar{
  constructor(u,{gltf,map},extra){
    const mesh=this.mesh=new T.Group();mesh.name='Lead';mesh.visible=false
    this.jacket={value:new V()}
    this.material=(map,emit=0,gloss=.12)=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:common+shade+fragment,
      uniforms:{...u,...extra,map:{value:map},emit:{value:emit},gloss:{value:gloss},jacket:this.jacket}})
    this.bone={}
    gltf.scene.traverse(o=>{
      if(o.isMesh){o.material=this.material(map);o.frustumCulled=false;this.skin=o}
      else this.bone[o.name]=o
    })
    // The bones stay at the origin, outside the scene; only the skin and the
    // phone are placed in the town, so nothing jitters far from its centre.
    const rig=this.rig=gltf.scene
    this.skin.bindMode=T.DetachedBindMode;this.skin.bindMatrix.identity();this.skin.bindMatrixInverse.identity()
    mesh.add(this.skin)
    const {skinIndex:si,skinWeight:sw}=this.skin.geometry.attributes,top=this.skin.skeleton.bones.map(b=>/^(spine|hips|clav|arm|fore|neck)|upperarm|shoulder/.test(b.name))
    this.skin.geometry.setAttribute('shirt',new T.BufferAttribute(Float32Array.from({length:si.count},(_,i)=>{
      let sum=0;for(let j=0;j<4;j++)if(top[si.getComponent(i,j)])sum+=sw.getComponent(i,j)
      return sum}),1))
    this.clips=Object.fromEntries(gltf.animations.map(a=>[a.name,{duration:a.duration,stride:a.duration*(a.userData.speed??1),
      tracks:a.tracks.map(t=>{const [name,prop]=t.name.split('.');return {name,bone:this.bone[name],prop,at:t.createInterpolant()}})}]))
    this.q=new Q();this.v=new V();this.phase=this.go=this.fast=this.call=this.low=this.air=this.wet=0
    this.sample('idle',0,1);rig.updateMatrixWorld(true)
    this.stand={hip:this.at('hips').y,foot:{L:this.bone.footL.getWorldQuaternion(new Q()),R:this.bone.footR.getWorldQuaternion(new Q())}}
    this.phone=globalThis.document?new Phone(this.material):null
    if(this.phone){mesh.add(this.phone.root);this.phone.root.matrixAutoUpdate=false}
  }
  at(name){return new V().setFromMatrixPosition(this.bone[name].matrixWorld)}
  sample(clip,time,weight,only){
    if(weight<.001)return
    const c=this.clips[clip]
    for(const t of c.tracks){
      if(only&&!only.test(t.name))continue
      const r=t.at.evaluate(((time%c.duration)+c.duration)%c.duration)
      if(t.prop==='position')t.bone.position.lerp(this.v.fromArray(r),weight)
      else t.bone.quaternion.slerp(this.q.fromArray(r).normalize(),weight)
    }
  }
  // Rotate a bone, given a turn in his own frame.
  turn(bone,q){
    const parent=bone.parent.getWorldQuaternion(new Q()),now=bone.getWorldQuaternion(new Q())
    bone.quaternion.copy(parent.invert().multiply(q).multiply(now));bone.updateMatrixWorld(true)
  }
  tilt(name,angle){this.turn(this.bone[name],new Q().setFromAxisAngle(this.v.set(1,0,0),angle))}
  limb(a,b,c,target,pole){
    const A=this.at(a),B=this.at(b),C=this.at(c),m=A.distanceTo(B),n=B.distanceTo(C),to=target.clone().sub(A)
    const d=min(max(to.length(),Math.abs(m-n)+.02),(m+n)*.995);to.normalize()
    const x=(m*m-n*n+d*d)/(2*d),h=Math.sqrt(max(0,m*m-x*x))
    const out=pole.clone().addScaledVector(to,-pole.dot(to)).normalize()
    const mid=A.clone().addScaledVector(to,x).addScaledVector(out,h)
    this.turn(this.bone[a],new Q().setFromUnitVectors(B.sub(A).normalize(),mid.clone().sub(A).normalize()))
    const b2=this.at(b)
    this.turn(this.bone[b],new Q().setFromUnitVectors(this.at(c).sub(b2).normalize(),A.addScaledVector(to,d).sub(b2).normalize()))
  }
  // Duck, sit and reach. `pose` follows the fitted door; without one the
  // walker only crouches (bend) and lifts his hand (reach).
  board(bend,reach,pose){
    const sit=pose?.sit??0,lean=pose?.lean??bend*.75
    this.sample('drive',0,sit)
    const hips=this.bone.hips,y=lerp(this.stand.hip,(pose?.seat??0)+.02,sit)-(pose?.15*lean*(1-sit):.26*bend)
    this.rig.updateMatrixWorld(true)
    const now={L:this.at('footL'),R:this.at('footR')},sole={L:this.bone.footL.getWorldQuaternion(new Q()),R:this.bone.footR.getWorldQuaternion(new Q())}
    const p=this.at('hips');p.y=y;p.z+=.07*sit-.16*lean
    hips.position.copy(hips.parent.worldToLocal(p));this.rig.updateMatrixWorld(true)
    for(const s of ['spine1','spine2','spine3'])this.tilt(s,.29*lean+.05*reach-.165*sit)
    this.tilt('neck',-.1*lean+.36*sit)
    for(const s of ['L','R']){
      const side=s==='L'?1:-1,f=pose&&footAt(s,pose.p,pose.mount),to=now[s]
      let turn=0
      if(f){
        const dx=f.x-pose.x,dz=f.z-pose.z,c=cos(pose.yaw),d=sin(pose.yaw)
        to.set(-dx*c-dz*d,f.y,dx*d-dz*c);turn=pose.yaw-f.yaw
      }
      this.limb('thigh'+s,'calf'+s,'foot'+s,to,new V(side*.14,sit,1))
      const foot=this.bone['foot'+s],want=new Q().setFromAxisAngle(new V(0,1,0),turn).multiply(new Q().setFromAxisAngle(new V(1,0,0),-.55*(f?.inside??0))).multiply(f?this.stand.foot[s]:sole[s])
      foot.quaternion.copy(foot.parent.getWorldQuaternion(new Q()).invert().multiply(want));foot.updateMatrixWorld(true)
    }
    const pull=pose?.pull??0
    if(reach+pull>.001){
      const grip=pose?new V(...pose.grip):new V(.3,.95,.52)
      // Close the door by its inside pull, halfway along the panel.
      if(pull>reach)grip.lerp(new V(.42,grip.y+.02,.32),.6)
      const wrist=this.at('handL'),dir=grip.clone().sub(this.at('armL')).normalize()
      wrist.lerp(grip.addScaledVector(dir,-.12),max(reach,pull))
      this.limb('armL','foreL','handL',wrist,new V(.5,-1,-.3))
    }
  }
  // Hips, feet and hands on fixed points of a vehicle, in his own frame.
  astride({hips,lean,neck,foot,hand,steer=0}){
    this.sample('drive',0,1)
    this.rig.updateMatrixWorld(true)
    this.bone.hips.position.copy(this.bone.hips.parent.worldToLocal(new V(...hips)))
    this.rig.updateMatrixWorld(true)
    for(const name of ['spine1','spine2','spine3'])this.tilt(name,lean)
    this.tilt('neck',neck)
    const x=hips[0]
    for(const side of ['L','R']){
      const k=side==='L'?1:-1
      this.limb('thigh'+side,'calf'+side,'foot'+side,new V(x+k*foot[0],foot[1],foot[2]),new V(k*.4,foot[3]??0,1))
      this.limb('arm'+side,'fore'+side,'hand'+side,new V(x+k*hand[0],hand[1]+(hips[0]?k*.12*steer:0),hand[2]+(hips[0]?0:k*.16*steer)),new V(k*.6,-1,-.3))
    }
  }
  pose(world,yaw,pace,time,bend=0,reach=0,pose=null,{phone,crouch,lift,swim,dive,ride,seat}={}){
    const dt=min(.1,max(0,time-(this.time??time))),k=1-Math.exp(-10*dt);this.time=time
    this.go+=(ease(.1,1.1,pace)-this.go)*k
    this.fast+=(ease(1.9,3.7,pace)-this.fast)*k
    this.call=min(1,max(0,this.call+(phone?dt:-dt)/.45))
    this.low+=((crouch?1:0)-this.low)*k
    this.air+=((lift>.02?1:0)-this.air)*k
    this.wet+=((swim?1:0)-this.wet)*k
    const {walk,run,sneak}=this.clips
    this.phase=(this.phase+pace*dt/lerp(lerp(walk.stride,run.stride,this.fast),sneak.stride,this.low))%1
    const {mesh}=this
    this.sample('idle',time,1)
    this.sample('walk',this.phase*walk.duration,this.go)
    this.sample('run',this.phase*run.duration,this.fast)
    this.sample('crouch',time,this.low);this.sample('sneak',this.phase*sneak.duration,this.low*this.go)
    this.sample('jump',time,this.air)
    this.sample('float',time,this.wet);this.sample('swim',time,this.wet*(dive>0?1:this.go))
    const call=ease(0,1,this.call)
    this.sample('phone',0,call,phoneArm)
    if(this.phone){this.phone.root.visible=call>.12;if(call>.12)this.phone.draw(time)}
    const post=ride?.loan&&posts[ride.kind],bike=ride?.loan&&ride.kind==='Courier'
    if(seat){
      this.sample('drive',0,1)
      this.rig.updateMatrixWorld(true)
      this.bone.hips.position.copy(this.bone.hips.parent.worldToLocal(new V(0,.59,0)))
      this.rig.updateMatrixWorld(true)
      for(const side of ['L','R']){
        const k=side==='L'?1:-1
        this.limb('thigh'+side,'calf'+side,'foot'+side,new V(k*.18,.11,.44),new V(k*.25,0,1))
        this.limb('arm'+side,'fore'+side,'hand'+side,new V(k*.19,.71,.34),new V(k*.6,-1,-.3))
      }
      this.sample('phone',0,call,phoneArm)
    }else if(post)this.astride({...post,steer:ride.steer})
    else if(pose||bend+reach>0)this.board(bend,reach,pose)
    this.rig.updateMatrixWorld(true)
    this.phone?.root.matrix.copy(this.bone.phone.matrixWorld)
    mesh.position.copy(world)
    // Chin at the surface when treading water, back awash when he swims.
    if(this.wet>.001)mesh.position.y+=this.wet*(lerp(.86,1.27,dive>0?1:this.go)-this.bone.hips.matrixWorld.elements[13])
    mesh.rotation.set(0,yaw,bike?-ride.lean:0,'YXZ')
  }
  // Bring the camera round to his eyes and onto the screen.
  phoneView(cam){
    const t=ease(0,1,this.call)
    if(!t||!this.phone)return
    this.mesh.updateMatrixWorld(true)
    const m=this.phone.root.matrixWorld,x=new V(),y=new V(),z=new V();m.extractBasis(x,y,z)
    const eye=new V().setFromMatrixPosition(m).addScaledVector(z.normalize(),.30)
    const look=new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x.normalize(),y.normalize(),z))
    // Swing past his right shoulder rather than through his head.
    cam.position.lerp(eye,t).addScaledVector(x,.5*sin(Math.PI*t))
    cam.quaternion.slerp(look,t)
    cam.fov=lerp(cam.fov,36,t);cam.near=.05
  }
}
