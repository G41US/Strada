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
void main(){
  #ifdef USE_INSTANCING
  mat4 m=modelMatrix*instanceMatrix;
  #else
  mat4 m=modelMatrix;
  #endif
  vec4 w=m*vec4(position,1.);
  L=position;P=w.xyz;N=normalize(mat3(m)*normal);vTone=color;vUv=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=/*glsl*/`
uniform sampler2D map;
uniform float lamp,emit,opacity,cut;
varying vec2 vUv;
void main(){
  vec4 t=texture2D(map,vUv);
  if(t.a<cut)discard;
  vec3 n=normalize(N),v=normalize(cameraPosition-P),albedo=t.rgb*t.rgb*vTone.rgb*vTone.rgb;
  #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing)n=-n;
  #endif
  float metal=step(.495,vTone.a),gloss=mix(vTone.a*2.04,vTone.a*2.-1.,metal);
  vec3 r=reflect(-v,n),sky=ambientLight(normalize(r+n*.35*(1.-gloss)),P);
  float f=.04+.96*pow(1.-max(0.,dot(n,v)),5.);
  vec3 c=lit(albedo*(1.-.8*metal),n,P+n*.11,gloss*.6)+albedo*ambientLight(n,P)*.95+sky*mix(vec3(f*gloss*gloss),albedo*(.55+.45*gloss),metal);
  c+=albedo*(emit+lamp*lampsOn);
  gl_FragColor=vec4(aerial(c,P),mix(opacity,1.,min(1.,f*2.)));
}`
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
let shared={}
// The renderer's light uniforms; called once before any model is shown.
export function realUniforms(u){shared=u}
const cache={}
export function real(name){
  return cache[name]??=new GLTFLoader().loadAsync(asset('./real/'+name+'.glb')).then(({scene})=>{
    const parts={}
    scene.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material,glass=m.transparent
      if(m.map)m.map.anisotropy=4
      o.material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:common+shade+fragment,
        side:m.side,transparent:glass,depthWrite:!glass,uniforms:{...shared,map:{value:m.map??white},
          lamp:{value:m.userData.lamp??0},emit:{value:m.userData.emit??0},opacity:{value:glass?m.opacity:1},cut:{value:m.alphaTest||0}}})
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
// Drop a copy of a model into a parent as soon as it has loaded.
export function place(parent,name,{x=0,y=0,z=0,yaw=0,scale=1,part}={}){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.scale.setScalar(scale);parent.add(g)
  if(globalThis.document)real(name).then(m=>g.add((part?m.parts[part]:m.scene).clone())).catch(e=>console.warn('model',name,e))
  return g
}
