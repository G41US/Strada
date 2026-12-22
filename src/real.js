// Real-world models, converted to metres with the paint in the vertex colours:
// rgb tint, alpha finish (0-.49 gloss, .5-1 polished metal). They take the
// same sun, shadow, street light and haze as the cars and buildings.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {common} from './light.js'
import {shade} from './city-world.js'
import {asset} from './asset.js'

const vertex=/*glsl*/`
attribute vec4 color;
varying vec3 P,N,L;
varying vec4 vTone;
varying vec2 vUv;
#ifdef ROOM
varying vec3 Q,ray,local;
#endif
#ifdef REACH
uniform vec4 reach;
varying float keep;
#endif
void main(){
  #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
  #else
  mat4 m=modelMatrix;
  #endif
  vec4 w=m*vec4(position,1.);
  L=position;P=w.xyz;N=normalize(mat3(m)*normal);vTone=color;vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
  #ifdef USE_INSTANCING_COLOR
  vTone.rgb*=instanceColor;
  #endif
  #ifdef ROOM
  Q=w.xyz;ray=transpose(mat3(m))*(cameraPosition-w.xyz);local=normal;
  #endif
  #ifdef REACH
  float range=length(m[3].xz-cameraPosition.xz);
  keep=smoothstep(reach.x,reach.y,range)*(1.-smoothstep(reach.z,reach.w,range));
  if(keep<.002)gl_Position=vec4(3.,3.,3.,1.);
  #endif
}`
// Headlights on whatever stands beside the road.
export const beam=/*glsl*/`
vec3 headlight(vec3 p,vec3 n){
  vec3 d=p-playerPos;
  float along=dot(d,playerDir),across=dot(d.xz,vec2(-playerDir.z,playerDir.x)),w=2.2+.42*along;
  if(lampsOn<.01||along<1.)return vec3(0.);
  float a=smoothstep(1.,7.,along)*exp(-across*across/(w*w))*(1.-smoothstep(60.,150.,along))/(1.+.012*along);
  return vec3(1.,.93,.8)*a*lampsOn*2.6*(.45+.55*max(0.,-dot(n,normalize(d))))*exp(-max(0.,d.y-1.)*.16);
}`
// Two rows of three ceiling panels over a 20 x 14 m room, seen from l.
const ceiling=/*glsl*/`
varying vec3 Q,ray,local;
float panels(vec3 l,vec3 n){
  float e=0.;
  for(int i=0;i<6;i++){
    vec3 d=vec3(i<3?-5.:5.,3.6,float(i-(i<3?0:3))*4.-4.)-l;
    d.x-=clamp(d.x,-2.6,2.6);
    float r=dot(d,d);
    e+=(.3+.7*max(0.,dot(n,d*inversesqrt(r))))*(.35+.65*d.y*inversesqrt(r))/(1.1+r*.42);
  }
  return e;
}
float mirrored(vec3 l,vec3 r){
  if(r.y<.02)return 0.;
  vec3 h=l+r*(3.6-l.y)/r.y;
  float x=abs(abs(h.x)-5.),z=abs(h.z-clamp(floor(h.z/4.+.5),-1.,1.)*4.);
  return (1.-smoothstep(2.9,3.2,x))*(1.-smoothstep(.12,.34,z));
}`
const fragment=beam+/*glsl*/`
#ifdef ROOM
${ceiling}
#endif
uniform sampler2D map;
uniform float lamp,emit,opacity,cut;
varying vec2 vUv;
#ifdef REACH
varying float keep;
uniform float swap;
#endif
void main(){
  vec4 t=texture2D(map,vUv);
  #ifdef REACH
  // Keep the leaves from thinning out as the texture shrinks.
  t.a*=1.+.25*max(0.,length(fwidth(vUv*vec2(textureSize(map,0))))-1.);
  if(keep<.998){
    float q=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(mix(q,1.-q,swap)>=keep)discard;
  }
  #endif
  if(t.a<cut)discard;
  vec3 n=normalize(N),v=normalize(cameraPosition-P),albedo=t.rgb*t.rgb*vTone.rgb*vTone.rgb;
  #if defined(DOUBLE_SIDED)&&!defined(REACH)
  if(!gl_FrontFacing)n=-n;
  #endif
  float metal=step(.495,vTone.a),gloss=mix(vTone.a*2.04,vTone.a*2.-1.,metal);
  #ifdef PLAIN
  albedo=t.rgb*vTone.rgb*.92;
  #endif
  vec3 r=reflect(-v,n),sky=ambientLight(normalize(r+n*.35*(1.-gloss)),P);
  float f=.04+.96*pow(1.-max(0.,dot(n,v)),5.);
  vec3 c=lit(albedo*(1.-.8*metal),n,P+n*.11,gloss*.6)+albedo*ambientLight(n,P)*.95+sky*mix(vec3(f*gloss*gloss),albedo*(.55+.45*gloss),metal);
  c+=albedo*(emit+lamp*lampsOn);
  #ifdef ROOM
  // The panels are on day and night. Only the shell of the room knows where
  // it stands; furniture takes their average.
  vec3 warm=vec3(1.,.945,.86);
  #ifdef SHELL
  vec3 ln=normalize(local);
  float corner=smoothstep(0.,1.1,9.86-abs(L.x)+.25)*smoothstep(0.,1.1,6.9-abs(L.z)+.25);
  c=albedo*warm*(.62+1.5*panels(L,ln))*(.72+.28*corner)+albedo*(emit+lamp);
  float fr=.05+.6*pow(1.-max(0.,dot(ln,normalize(ray))),4.);
  c+=warm*mirrored(L,reflect(-normalize(ray),ln))*gloss*gloss*fr*3.*step(.5,ln.y);
  #else
  c=albedo*warm*(1.25+.8*n.y+.3*abs(n.x)+.12*n.z)*(1.-.8*metal)+warm*gloss*(.03+.22*f+.2*metal)*(.5+.5*r.y)+albedo*(emit+lamp);
  #endif
  #endif
  #ifdef REACH
  c+=albedo*headlight(P,n)*1.6;
  #endif
  gl_FragColor=vec4(aerial(c,P),mix(opacity,1.,min(1.,f*2.)));
}`
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
let shared={}
// The renderer's light uniforms; called once before any model is shown.
export function realUniforms(u){shared=u}
export function realMaterial(options,uniforms){
  uniforms.map??={value:white};uniforms.map.value??=white
  return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:common+shade+fragment,...options,uniforms:{...shared,
    lamp:{value:0},emit:{value:0},opacity:{value:1},cut:{value:0},...uniforms}})
}
const cache={}
// The road vehicles were matched to the game's darker car paint.
const dense=new Set(['Courier','Freight','Recovery','Shuttle'])
export function real(name){
  return cache[name]??=new GLTFLoader().loadAsync(asset('./real/'+name+'.glb')).then(({scene})=>{
    const parts={}
    scene.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material,glass=m.transparent
      if(m.map)m.map.anisotropy=4
      o.material=realMaterial({defines:dense.has(name)?{}:{PLAIN:1},side:m.side,transparent:glass,depthWrite:!glass},{map:{value:m.map??white},
        lamp:{value:m.userData.lamp??0},emit:{value:m.userData.emit??0},opacity:{value:glass?m.opacity:1},cut:{value:m.alphaTest||0}})
      // Leaves cast leaf shadows, not card shadows.
      if(m.alphaTest)o.material.map=m.map
      m.dispose()
      if(glass)o.renderOrder=2
      o.layers.set(5)
      let part=o;while(part.parent!==scene)part=part.parent
      parts[part.name]=part
    })
    return {scene,parts}
  })
}
// The same model under a room's own lights: 'ROOM' for furniture, 'SHELL' for the walls.
function indoors(scene,kind){
  const o=scene.clone(),done=new Map()
  o.traverse(c=>{
    if(!c.isMesh)return
    if(!done.has(c.material)){
      const m=c.material.clone();m.uniforms=c.material.uniforms
      m.defines={...m.defines,ROOM:1,...(kind==='SHELL'?{SHELL:1}:{})};done.set(c.material,m)
    }
    c.material=done.get(c.material)
  })
  return o
}
// Drop a copy of a model into a parent as soon as it has loaded.
export function place(parent,name,{x=0,y=0,z=0,yaw=0,scale=1,part,room}={}){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.scale.setScalar(scale);parent.add(g)
  if(globalThis.document)real(name).then(m=>g.add((part?m.parts[part]:room?m[room]??=indoors(m.scene,room):m.scene).clone())).catch(e=>console.warn('model',name,e))
  return g
}
