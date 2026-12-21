import * as T from 'three'
import {common} from './light.js'

// Keep the visible sun and the shadow camera on the same ray. Raise the
// daylight elevation above the rooftops, preserving the original azimuth.
export function citySun(u){
  const sun=u.sun.value
  sun.y=(.92-.61*u.dusk.value)*Math.hypot(sun.x,sun.z)
  sun.normalize()
}

// A scalar road distance cannot see a turn in place or travel parallel to
// its contours. Advance the existing cache clock by actual motion instead.
export class CityLightTravel{
  update(x,z,yaw,day){
    if(this.x!==undefined){
      const turn=Math.abs(Math.sin((yaw-this.yaw)*.5))*2
      this.mark+=Math.hypot(x-this.x,z-this.z)+18*turn+600*Math.abs(day-this.day)
    }else this.mark=0
    this.x=x;this.z=z;this.yaw=yaw;this.day=day
    return this.mark
  }
}

// One instanced pass for moving and parked cars. The cached sun atlas holds
// static buildings and trees only, so these shadows follow the wheels every
// frame. The player has a separate contact term in the asphalt shader.
export function carShadows(uniforms,capacity){
  const ground=new T.PlaneGeometry(13,15).rotateX(-Math.PI/2)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:/*glsl*/`
      uniform vec3 sun;
      varying vec2 q,light;
      varying vec3 P;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        P=(m*vec4(position,1.)).xyz;
        q=position.xz;
        light=vec2(dot(sun,m[0].xyz),dot(sun,m[2].xyz))/max(.3,sun.y);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
      }`,
    fragmentShader:common+/*glsl*/`
      varying vec2 q,light;
      varying vec3 P;
      float rounded(vec2 p,vec2 extent,float blur){
        vec2 r=max(abs(p)-extent,vec2(0.));
        return 1.-smoothstep(.02,blur,length(r));
      }
      void main(){
        float body=rounded(q,vec2(.60,1.55),.68);
        vec2 tyre=abs(q)-vec2(.765,1.34);
        float tyreContact=1.-smoothstep(.05,.295,length(tyre));
        float belt=rounded(q+.65*light,vec2(.72,1.64),.48);
        float roof=rounded(q+1.23*light,vec2(.53,.86),.64);
        float projected=max(belt,roof);
        if(body+tyreContact+projected<.005)discard;
        // A building blocking the sun removes the directional component.
        float lit=staticShadow(P+vec3(0.,.055,0.));
        float direct=projected*lit*(1.-rainCloud)*(1.-night)*.51;
        float contact=max(.68*body,.96*tyreContact);
        float fade=1.-smoothstep(55.,92.,distance(cameraPosition,P));
        gl_FragColor=vec4(.008,.011,.018,fade*mix(contact,1.,direct));
      }`
  })
  const mesh=new T.InstancedMesh(ground,material,capacity)
  mesh.name='Porto Sera vehicle shadows'
  mesh.layers.set(1)
  mesh.frustumCulled=false
  mesh.count=0
  return mesh
}

// A cone's small foot falls between texels of the city shadow map. Give
// the rubber base a soft contact shadow even on the shaded side of a street.
export function coneShadows(uniforms,cones){
  const ground=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:/*glsl*/`
      varying vec2 q;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
        q=position.xz;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(p.xyz-cameraPosition),1.);
      }`,
    fragmentShader:/*glsl*/`
      varying vec2 q;
      void main(){
        float r=length(max(abs(q)-.16,vec2(0.)));
        gl_FragColor=vec4(.008,.011,.018,.62*(1.-smoothstep(.01,.23,r)));
      }`
  })
  const mesh=new T.InstancedMesh(ground,material,cones.length)
  const m=new T.Matrix4()
  cones.forEach((p,i)=>mesh.setMatrixAt(i,m.makeRotationY(p.yaw).setPosition(p.x,.002,p.z)))
  mesh.name='Road cone contact shadows'
  mesh.layers.set(1)
  return mesh
}
