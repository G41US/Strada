// People from Neon Kaido, baked offline into vertex-animation textures so
// WebGL can draw a whole crowd with one instanced draw per outfit and no
// skeletons: every frame of every clip is a row of vertex positions and
// normals; the vertex shader picks two frames and blends them.
import {skinBoarding} from './boarding.js'
import * as T from 'three'
import {common} from './light.js'
import {shade} from './city-world.js'
import {walkGo} from './neon-traffic.js'

const vertex=/*glsl*/`
attribute float vid;
attribute vec4 color;
attribute vec4 anim;      // first frame row, frame count, period (s), phase
uniform sampler2D vatPos,vatNrm;
uniform vec4 vatSize;     // texture width, height, rows per frame, unused
uniform float peopleTime;
#ifndef PLAYER_POSE
attribute vec2 tumble;
#endif
#ifdef PLAYER_POSE
uniform vec2 boarding;
uniform vec3 jacket;
attribute vec3 posed,posedN;
uniform float inDoor;
mat2 swivel(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
#endif
varying vec3 P,N,L;
varying vec4 vTone;
vec2 vatUV(float frame){
  float row=frame*vatSize.z+floor(vid/vatSize.x);
  return vec2((mod(vid,vatSize.x)+.5)/vatSize.x,(row+.5)/vatSize.y);
}
void main(){
  float f=fract(peopleTime/anim.z+anim.w)*anim.y;
  #ifndef PLAYER_POSE
  f*=1.-tumble.x;
  #endif
  float f0=floor(f),f1=mod(f0+1.,anim.y),a=f-f0;
  vec3 p=mix(texture2D(vatPos,vatUV(anim.x+f0)).xyz,texture2D(vatPos,vatUV(anim.x+f1)).xyz,a);
  vec3 n=mix(texture2D(vatNrm,vatUV(anim.x+f0)).xyz,texture2D(vatNrm,vatUV(anim.x+f1)).xyz,a)*2.-1.;
  #ifdef PLAYER_POSE
  // The jacket model faces +Z. Bend the legs about knee and hip height,
  // lean the torso and lift the outside arm toward the handle. Keep both
  // soles planted. Only the player's material compiles this pose.
  if(inDoor>.5){p=posed;n=posedN;}
  else if(boarding.x+boarding.y>0.){
    float bend=boarding.x,reach=boarding.y;
    float y=p.y;
    float arm=smoothstep(.155,.255,p.x)*smoothstep(.65,.88,y)*(1.-smoothstep(1.28,1.49,y));
    float trunk=smoothstep(.81,1.03,y);
    mat2 hand=swivel(-1.05*reach*arm);
    p.yz=hand*(p.yz-vec2(1.38,0.))+vec2(1.38,0.);
    n.yz=hand*n.yz;
    float shin=.52*bend,thigh=-.85*bend;
    vec2 knee=swivel(shin)*vec2(.44,0.)+vec2(.06,0.);
    vec2 hip=knee+swivel(thigh)*vec2(.44,0.);
    vec2 leg=mix(swivel(shin)*vec2(y-.06,p.z)+vec2(.06,0.),
                 knee+swivel(thigh)*vec2(y-.50,p.z),smoothstep(.43,.57,y));
    mat2 lean=swivel(.68*bend+.12*reach);
    vec2 upper=hip+lean*(p.yz-vec2(.94,0.));
    float upperWeight=max(trunk,smoothstep(.17,.25,abs(p.x))*smoothstep(.65,.8,y));
    p.yz=mix(p.yz,mix(leg,upper,upperWeight),smoothstep(.06,.16,y));
    n.yz=mix(swivel(mix(shin,thigh,smoothstep(.43,.57,y)))*n.yz,lean*n.yz,upperWeight);
  }
  #else
  // Local +Z points upward as the body rolls onto its back. Flex the
  // knees and spread the arms independently of the root rotation.
  if(tumble.x>0.){
    float side=sign(p.x),y=p.y;
    float arm=smoothstep(.16,.26,abs(p.x))*smoothstep(.64,.91,y)*(1.-smoothstep(1.24,1.46,y));
    float knee=max(0.,1.-abs(y-.48)*2.25);
    float spread=tumble.x*(.38+side*tumble.y)*arm;
    p.x+=side*(spread+.13*tumble.x*(1.-smoothstep(.1,.86,y)));
    p.y+=.51*spread;
    p.z+=tumble.x*(knee*(.32+side*.11)+arm*.18+.1*smoothstep(1.36,1.68,y));
  }
  #endif
  #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
  #else
  mat4 m=modelMatrix;
  #endif
  vec4 w=m*vec4(p,1.);
  L=p;P=w.xyz;N=normalize(mat3(m)*n);vTone=color;
  #ifdef PLAYER_POSE
  if(jacket.r>0.&&position.y>.79&&position.y<1.48&&color.g>color.r&&color.g>color.b)
    vTone.rgb=clamp(jacket*color.g,0.,1.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=/*glsl*/`
uniform float peopleGlow;
uniform sampler2D neonLight;
uniform vec4 neonXform,neonRect;
void main(){
  if(vTone.a<.5)discard;
  vec3 n=normalize(N);
  vec3 albedo=vTone.rgb*vTone.rgb;
  vec2 q=P.xz-neonXform.xy;
  vec2 l=vec2(q.x*neonXform.z-q.y*neonXform.w,q.x*neonXform.w+q.y*neonXform.z);
  vec3 glow=texture2D(neonLight,(l-neonRect.xy)/neonRect.zw).rgb*peopleGlow;
  vec3 c=lit(albedo,n,P,.25)+albedo*(glow*1.6+.02);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// One baked model: geometry with vertex ids and colours, two data textures.
function model(info,buf,u,extra){
  const {verts,indices,offset}=info
  let p=offset
  const idx=new Uint32Array(buf.slice(p,p+indices*4));p+=indices*4
  const col=new Uint8Array(buf,p,verts*4);p+=verts*4
  const frames=Object.values(info.clips).reduce((n,c)=>n+c.frames,0)
  const P16=new Int16Array(buf.slice(p,p+frames*verts*6));p+=frames*verts*6
  const N8=new Int8Array(buf,p,frames*verts*3)
  const W=Math.min(2048,verts),rows=Math.ceil(verts/W),H=rows*frames
  const pos=new Float32Array(W*H*4),nrm=new Uint8Array(W*H*4)
  for(let f=0;f<frames;f++)for(let v=0;v<verts;v++){
    const t=(f*rows+Math.floor(v/W))*W+v%W,s=(f*verts+v)*3
    pos[t*4]=P16[s]/8000;pos[t*4+1]=P16[s+1]/8000;pos[t*4+2]=P16[s+2]/8000
    nrm[t*4]=N8[s]+128;nrm[t*4+1]=N8[s+1]+128;nrm[t*4+2]=N8[s+2]+128
  }
  const tex=(data,type)=>{const t=new T.DataTexture(data,W,H,T.RGBAFormat,type);t.magFilter=t.minFilter=T.NearestFilter;t.needsUpdate=true;return t}
  const g=new T.BufferGeometry()
  const rest=new Float32Array(verts*3);for(let v=0;v<verts;v++){rest[v*3]=P16[v*3]/8000;rest[v*3+1]=P16[v*3+1]/8000;rest[v*3+2]=P16[v*3+2]/8000}
  g.setAttribute('position',new T.BufferAttribute(rest,3))
  g.setAttribute('vid',new T.BufferAttribute(Float32Array.from({length:verts},(_,i)=>i),1))
  g.setAttribute('color',new T.BufferAttribute(col,4,true))
  g.setIndex(new T.BufferAttribute(idx,1))
  g.computeBoundingSphere()
  const material=new T.ShaderMaterial({uniforms:{...u,...extra,vatPos:{value:tex(pos,T.FloatType)},vatNrm:{value:tex(nrm,T.UnsignedByteType)},
    vatSize:{value:new T.Vector4(W,H,rows,0)}},vertexShader:vertex,fragmentShader:common+shade+fragment})
  return {geometry:g,material,clips:info.clips}
}

export async function loadPeople(){
  const [meta,buf]=await Promise.all([fetch('./people/people.json').then(r=>r.json()),fetch('./people/people.bin').then(r=>r.arrayBuffer())])
  return {meta,buf}
}

// Pedestrians walking pavement lanes in both directions, a few standing.
// Sweep the car through the last render interval. A change of zone or
// recovery teleport must never create a hit across the intervening streets.
export function pedestrianImpact(car,prev,x,z,dt){
  if(!car||car.walker||dt<=0)return
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw)
  const vx=car.vel*s+car.sideVel*c,vz=-car.vel*c+car.sideVel*s
  const speed=Math.hypot(vx,vz)
  if(speed<.8)return
  const dx=car.x-x,dz=car.z-z
  let mx=prev?car.x-prev.x:0,mz=prev?car.z-prev.z:0
  if(Math.hypot(mx,mz)>speed*dt*1.6+.65)mx=mz=0
  let lo=0,hi=1
  function sweep(offset,travel,min,max){
    if(Math.abs(travel)<1e-6)return offset>=min&&offset<=max
    const a=(offset-min)/travel,b=(offset-max)/travel
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    return lo<=hi
  }
  if(!sweep(dx*c+dz*s,mx*c+mz*s,-1.09,1.09)||
     !sweep(dx*s-dz*c,mx*s-mz*c,-(car.cfg?.nose??2.1)-.18,(car.cfg?.tail??2.1)+.18))return
  return {t:0,dx:vx/speed,dz:vz/speed,speed:Math.min(speed,22)}
}

export class Crowd{
  constructor(u,data,extra,lanes,count=120){
    this.root=new T.Group();this.root.name='Crowd'
    this.models=data.meta.models.map(info=>model(info,data.buf,u,extra))
    this.agents=[]
    this.lanes=lanes.filter(l=>l.signal==null)
    // A few walkers for every zebra, waiting on the kerb for the walk man.
    const zebras=lanes.filter(l=>l.signal!=null)
    lanes=lanes.filter(l=>l.signal==null)
    const r=(i=>()=>(i=(i*48271)%2147483647)/2147483647)(31)
    for(let i=0;i<count;i++){
      const lane=i<zebras.length*3?zebras[i%zebras.length]:lanes[Math.floor(r()*lanes.length)],k=Math.floor(r()*this.models.length)
      const idle=lane.signal==null&&r()<.18,dir=r()<.5?1:-1
      this.agents.push({lane,t:lane.signal==null?r():dir>0?0:1,dir,model:k,idle,speed:idle?0:1.05+r()*.5,off:(r()-.5)*.8,phase:r()})
    }
    this.meshes=this.models.map((m,k)=>{
      const n=this.agents.filter(a=>a.model===k).length
      const mesh=new T.InstancedMesh(m.geometry,m.material,Math.max(1,n))
      const anim=new Float32Array(Math.max(1,n)*4)
      let j=0
      for(const a of this.agents)if(a.model===k){
        const c=a.idle?m.clips.idle:m.clips.walk
        // Walk cadence follows speed (clip authored for ~1.36 m/s).
        anim.set([c.start,c.frames,a.idle?c.period:c.period*1.36/a.speed,a.phase],j*4);a.slot=j++
      }
      mesh.geometry=m.geometry.clone()
      mesh.geometry.setAttribute('anim',new T.InstancedBufferAttribute(anim,4))
      mesh.geometry.setAttribute('tumble',new T.InstancedBufferAttribute(new Float32Array(Math.max(1,n)*2),2))
      mesh.frustumCulled=false
      mesh.count=n
      this.root.add(mesh)
      return mesh
    })
    this.m=new T.Matrix4();this.q=new T.Quaternion();this.v=new T.Vector3();this.one=new T.Vector3(1,1,1);this.up=new T.Vector3(0,1,0)
    this.tip=new T.Quaternion();this.axis=new T.Vector3(1,0,0)
    this.update(0)
  }
  inReach(a,p,reach){
    const L=a.lane,x=L.x0+(L.x1-L.x0)*a.t,z=L.z0+(L.z1-L.z0)*a.t
    return (x-p.x)**2+(z-p.z)**2<reach*reach
  }
  move(a,p,reach){
    for(let k=0;k<8;k++){
      const L=this.lanes[Math.floor(Math.random()*this.lanes.length)]
      const t=Math.random(),x=L.x0+(L.x1-L.x0)*t,z=L.z0+(L.z1-L.z0)*t,d=Math.hypot(x-p.x,z-p.z)
      // Out of sight distance first, so nobody pops in under the camera.
      if(d<reach*.7&&d>reach*.12){a.lane=L;a.t=t;return}
    }
  }
  // Switch one walker between the walk and idle loops.
  clip(a,idle){
    const mesh=this.meshes[a.model],c=this.models[a.model].clips[idle?'idle':'walk'],attr=mesh.geometry.attributes.anim
    attr.array.set([c.start,c.frames,idle?c.period:c.period*1.36/a.speed,a.phase],a.slot*4);attr.needsUpdate=true
  }
  update(dt,time=0,player=null,reach=0,car=null){
    const {m,q,v,one,up}=this
    for(const a of this.agents){
      // A big town keeps its walkers around the player: one that falls out
      // of reach steps onto a pavement near them instead.
      if(!a.fall&&reach&&player&&a.lane.signal==null&&!this.inReach(a,player,reach))this.move(a,player,reach)
      const L=a.lane
      const danger=car&&!a.fall&&L.signal==null&&Math.abs(car.vel)>6&&
        Math.hypot(L.x0+(L.x1-L.x0)*a.t-car.x,L.z0+(L.z1-L.z0)*a.t-car.z)<12
      if(L.signal==null&&!a.fall){
        const resting=this.day!=null&&(this.day+a.phase)%1<.14
        if(!!danger!==!!a.flee||!!resting!==!!a.rest){
          a.cruise??=a.speed||1.26
          a.flee=!!danger;a.rest=!!resting
          a.idle=resting&&!danger;a.speed=danger?3.9:a.cruise
          this.clip(a,a.idle)
        }
      }
      if(danger){
        const dot=(car.x-L.x0)*(L.x1-L.x0)+(car.z-L.z0)*(L.z1-L.z0)
        a.dir=dot<a.t*L.length*L.length?1:-1
      }
      if(!a.fall&&L.signal!=null){
        // Zebra walkers: wait at the kerb, cross on the walk man, turn round.
        if(a.wait==null){a.wait=true;a.speed=1.45;this.clip(a,true)}
        if(a.wait&&walkGo(L.signal,time)&&walkGo(L.signal,time-a.phase*1.5)){a.wait=false;this.clip(a,false)}
        if(!a.wait){
          a.t+=a.dir*a.speed*dt/L.length
          if(a.t>=1||a.t<=0){a.t=a.t>=1?1:0;a.dir=-a.dir;a.wait=true;this.clip(a,true)}
        }
      }else if(!a.fall&&(!a.idle||danger)){
        a.t+=a.dir*(danger?3.9:a.speed)*dt/L.length
        if(a.t>1){a.t=1;a.dir=-1}else if(a.t<0){a.t=0;a.dir=1}
      }
      const x=L.x0+(L.x1-L.x0)*a.t+L.nx*a.off,z=L.z0+(L.z1-L.z0)*a.t+L.nz*a.off
      a.x=x;a.z=z
      // Model faces +z; turn to the direction of travel.
      // Waiting walkers face across the street they are about to cross.
      const yaw=Math.atan2(L.x1-L.x0,L.z1-L.z0)+(a.dir>0?0:Math.PI)+(a.idle?a.phase*6.28:0)
      // The zebra paths start and finish 60 cm onto the pavement.
      const edge=Math.min(a.t,1-a.t)*L.length
      const y=L.kerb?L.kerb*Math.max(0,Math.min(1,(.8-edge)/.4)):L.y
      q.setFromAxisAngle(up,yaw);v.set(x,y,z)
      if(!a.fall&&car){
        a.fall=pedestrianImpact(car,this.previous,x,z,dt)
        if(a.fall)this.clip(a,true)
      }
      if(a.fall){
        const f=a.fall
        f.t+=dt
        const blocked=car&&Math.hypot(car.x-x,car.z-z)<2.8
        if(blocked)f.t=Math.min(f.t,2)
        const t=f.t,span=.52-.009*f.speed
        const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
        const upAgain=ease((t-2)/1.36),down=ease(t/span)*(1-upAgain)
        const flight=Math.min(1,t/span),bounce=Math.max(0,t-span)
        const lift=(.12+.018*f.speed)*4*flight*(1-flight)+.1*Math.abs(Math.sin(18*bounce))*Math.exp(-7*bounce)
        const travel=(.65+.1*f.speed)*(1-Math.exp(-5*t))*(1-upAgain)
        v.set(x+travel*f.dx,y+lift+.21*down,z+travel*f.dz)
        const turn=Math.atan2(-f.dx,-f.dz)-yaw
        q.setFromAxisAngle(up,yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*ease(t/.18)*(1-upAgain))
        q.multiply(this.tip.setFromAxisAngle(this.axis,-1.54*down))
        const attr=this.meshes[a.model].geometry.attributes.tumble
        attr.setXY(a.slot,down,.26*Math.sin(13*t+a.phase)*Math.exp(-2*t));attr.needsUpdate=true
        if(upAgain===1){a.fall=null;this.clip(a,a.idle||a.wait)}
      }
      m.compose(v,q,one)
      this.meshes[a.model].setMatrixAt(a.slot,m)
    }
    this.previous=car?{x:car.x,z:car.z}:null
    for(const mesh of this.meshes)mesh.instanceMatrix.needsUpdate=true
  }
}

// The player on foot: the baked jacket outfit, idle / walk / run by pace.
export class Avatar{
  constructor(u,data,extra){
    const m=model(data.meta.player,data.buf,u,extra)
    this.clips=m.clips
    m.material.defines.PLAYER_POSE=1
    this.jacket=m.material.uniforms.jacket={value:new T.Vector3()}
    this.boarding=new T.Vector2()
    m.material.uniforms.boarding={value:this.boarding}
    const mesh=this.mesh=new T.InstancedMesh(m.geometry.clone(),m.material,1)
    this.doorPose=m.material.uniforms.inDoor={value:0}
    this.rest=m.geometry.attributes.position.array
    this.norm=new Float32Array(this.rest.length)
    const source=m.material.uniforms.vatNrm.value.image.data
    for(let i=0;i<this.norm.length;i++)this.norm[i]=(source[4*Math.floor(i/3)+i%3]-128)/127
    for(const key of ['posed','posedN'])mesh.geometry.setAttribute(key,
      new T.BufferAttribute(new Float32Array(this.rest.length),3).setUsage(T.DynamicDrawUsage))
    this.anim=new T.InstancedBufferAttribute(new Float32Array(4),4)
    mesh.geometry.setAttribute('anim',this.anim)
    mesh.frustumCulled=false
    mesh.visible=false
    this.state=''
    this.m=new T.Matrix4();this.q=new T.Quaternion();this.up=new T.Vector3(0,1,0);this.one=new T.Vector3(1,1,1)
  }
  pose(world,yaw,pace,time,bend=0,reach=0,pose=null,swim=false){
    this.doorPose.value=pose?1:0
    if(pose&&this.lastBoarding!==pose){
      const {posed,posedN}=this.mesh.geometry.attributes
      skinBoarding(this.rest,this.norm,posed.array,posedN.array,pose)
      posed.needsUpdate=posedN.needsUpdate=true
    }
    this.lastBoarding=pose
    this.boarding.set(bend,reach)
    const clip=Math.abs(pace)>3?'walk_fast':Math.abs(pace)>.2?'walk':'idle'
    if(clip!==this.state){
      const c=this.clips[clip]
      // Restart the cycle at the current time so the switch doesn't jump mid-stride.
      this.anim.array.set([c.start,c.frames,c.period,-(time/c.period)%1]);this.anim.needsUpdate=true
      this.state=clip
    }
    this.q.setFromAxisAngle(this.up,yaw)
    if(swim){
      this.q.multiply((this.stroke??=new T.Quaternion()).setFromAxisAngle(this.strokeAxis??=new T.Vector3(1,0,0),1.23))
      world.y+=.87+.04*Math.sin(time*5)
    }
    this.m.compose(world,this.q,this.one)
    this.mesh.setMatrixAt(0,this.m);this.mesh.instanceMatrix.needsUpdate=true
  }
}
