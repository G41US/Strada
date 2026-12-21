import * as T from 'three'
import {boreLength,halfWidth,portalSign} from './zone-tunnel.js'

// A single continuous barrel in Porto coordinates. Longitudinal UVs are
// metres, so the lane paint, panel joints and lamp pools agree at both ends.
export function expressway(gate,u){
  const root=new T.Group(),lights=[]
  root.name='Galleria Sera'
  root.position.set(gate.x,0,gate.wall)
  const xyz=[],kind=[],indices=[]
  function strip(a,b,k){
    const i=kind.length
    for(const [x,y,z] of [[...a,0],[...b,0],[...b,-boreLength],[...a,-boreLength]]){
      xyz.push(x,y,z);kind.push(k)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  strip([-halfWidth,0],[halfWidth,0],0)
  for(const side of [-1,1]){
    const x=side*halfWidth
    strip([side*7.45,0],[side*7.45,.14],1)
    strip([side*7.45,.14],[x,.14],1)
    strip([x,0],[x,3.8],2)
    let last=[x,3.8]
    for(let i=1;i<=16;i++){
      const a=i*Math.PI/32,p=[x*Math.cos(a),3.8+3.6*Math.sin(a)]
      strip(last,p,3);last=p
    }
    for(let d=8;d<boreLength;d+=16)lights.push({x:gate.x+4.8*side,z:gate.wall-d,kind:d<boreLength*.5?0:1})
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`
    attribute float kind;
    varying vec3 p,world;
    varying float type;
    void main(){
      type=kind;p=position;world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:`
    varying vec3 p,world;
    varying float type;
    uniform vec3 playerPos,playerDir;
    float band(float d,float w){return 1.-smoothstep(w,w+max(.003,fwidth(d)),abs(d));}
    void main(){
      float x=abs(p.x),d=-p.z,y=p.y;
      float end=min(d,${boreLength.toFixed(1)}-d);
      float bay=abs(mod(d,16.)-8.);
      float pool=exp(-.048*bay*bay);
      vec3 hue=mix(vec3(1.,.78,.52),vec3(.54,.84,1.),smoothstep(160.,480.,d));
      vec3 paint=mix(vec3(1.,.36,.045),vec3(.015,.67,.8),smoothstep(230.,410.,d));
      vec3 delta=world-playerPos;
      float front=dot(delta,playerDir);
      float side=length(delta-playerDir*front);
      float beam=smoothstep(1.,4.,front)*(1.-smoothstep(12.,46.,front))*(1.-smoothstep(1.,3.+max(front,0.)*.34,side));
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      vec3 light=hue*(.31+.54*pool)+vec3(.3*beam+.48*exp(-end*.083));
      vec3 col;
      if(type<.5){
        col=vec3(.092,.105,.122)*(.86+.28*grain);
        col*=1.-.18*band(abs(mod(x,3.5)-1.75)-.86,.19);
        float dashed=band(x-3.5,.066)*step(5.,mod(d,9.));
        col=mix(col,vec3(.84),max(dashed,band(x-7.,.08)));
        col=mix(col,vec3(1.,.64,.12),band(x-.12,.053));
        col=col*light+.046*pool*exp(-.38*(x-4.8)*(x-4.8))*hue;
        col*=1.-.57*(1.-smoothstep(.8,2.7,length(delta.xz)));
      }else if(type<1.5){
        col=vec3(.36,.37,.38)*light;
        if(x<7.46)col=mix(vec3(.07),vec3(.87,.6,.14),step(1.,mod(d,2.)))*light;
      }else if(type<2.5){
        float joint=max(band(mod(d,1.5)-.75,.009),band(mod(y,.45)-.225,.009));
        col=mix(vec3(.16,.18,.21),vec3(.54,.59,.6),step(.72,y));
        col=mix(col,paint,band(y-1.51,.18)+band(y-1.96,.035));
        col*=light*(1.-.28*joint)*(1.-.28*band(bay,.085));
        col+=vec3(1.,.43,.04)*band(y-.54,.065)*band(bay,.21);
        col+=vec3(.04,1.,.6)*band(y-2.7,.19)*band(mod(d,64.)-32.,.5);
      }else{
        col=vec3(.17,.19,.22)*light*(1.-.45*band(bay,.16));
        col*=1.-.44*band(x-4.8,.35);
        col+=hue*(3.2*band(x-4.8,.15)*band(bay,2.)+.33*exp(-2.*abs(x-4.8))*pool);
        col+=paint*.42*band(x-8.22,.032);
      }
      float fog=1.-exp(-.002*length(cameraPosition-world));
      gl_FragColor=vec4(mix(col,vec3(.092,.113,.14),fog),1.);
    }`})
  const tube=new T.Mesh(geometry,material)
  tube.name='Carriageway and vault';root.add(tube)
  if(typeof document!=='undefined')for(const f of [1,-1])for(const d of [128,320,512]){
    const m=portalSign({x:f*3.6,wall:-d,f},f>0?'Kabukichō-9':'Porto Sera',(f>0?boreLength-d:d)+' m')
    m.scale.setScalar(.53);m.position.y=5.45
    root.add(m)
  }
  return {root,lights}
}
