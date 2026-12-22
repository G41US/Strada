import {avenue} from './studio/quarter.js'
import * as T from 'three'
import {roads,crossings,homes,hangars,cargo,barns,decks,lampPosts} from './ponente.js'
import {common} from './light.js'
import {vertex,shade} from './city-world.js'
import {beam,real,realMaterial} from './real.js'
import {random} from './route.js'

// Ground kinds carried in tone.w.
const CONCRETE=0,GRASS=1,SAND=2,SEA=3,TAR=4,DIRT=5,CROP=6,LINE=7,PAVING=8
const ground=/*glsl*/`
uniform sampler2D schist,weather;
uniform float damp,rain;
${beam}
void main(){
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  float kind=floor(vTone.w+.5),dist=length(cameraPosition-P),near=1.-smoothstep(25.,90.,dist),wet=0.;
  vec2 q=abs(n.y)>.5?P.xz:vec2(P.x+P.z,P.y);
  vec4 big=texture2D(fields,q*.0067),mid=texture2D(fields,q*.037),turf=texture2D(groves,q*.21),grit=texture2D(chip,q*.47),clod=texture2D(schist,q*.23),top=texture2D(weather,q*.08);
  float fine=(grit.b-.475)*(.35+.65*near),detail=clod.b-.5,rough=1.;
  vec3 c;
  if(kind<.5||kind>7.5){
    c=vTone.rgb*(.82+.2*mid.g+.34*detail+.4*fine);
    vec2 t=fract(q/(kind>7.5?1.2:4.));
    float joint=step(.014,t.x)*step(.014,t.y);
    c*=mix(.72,1.,mix(1.,joint,near));
    c*=1.-.22*smoothstep(.5,.8,top.a);wet=.35;
  }else if(kind<1.5||kind>5.5&&kind<6.5){
    c=mix(vec3(.107,.126,.037),vec3(.275,.302,.1),sat(turf.g*.7+big.r*.8-.36));
    c=mix(c,vec3(.262,.205,.106),smoothstep(.5,.74,mid.g*.55+clod.a*.45)*.62);
    c*=.74+.68*turf.g;c+=.11*detail+.17*fine;
    if(kind>5.5)c=mix(c*vec3(.8,1.,.7),vec3(.21,.155,.1)+.2*detail,smoothstep(.35,.6,abs(fract(L.x*.33)-.5)*2.*.8+.3*(mid.r-.5)));
  }else if(kind<2.5){
    c=vec3(.63,.545,.4)*(.86+.24*mid.g)+.14*fine+.09*detail;
    // Damp sand along the water line.
    float shore=smoothstep(-356.,-361.5,L.z+1.6*(mid.r-.5)+.7*sin(L.x*.13+clock*.35));
    c*=1.-.42*shore;wet=shore;
  }else if(kind<3.5){
    vec2 a=P.xz*.043+vec2(clock*.021,clock*.012),b=P.xz*.017-vec2(clock*.009,clock*.016);
    vec3 w=texture2D(fields,a).rgb+texture2D(fields,b).rgb+.6*texture2D(fields,a*3.1).rgb-1.3;
    n=normalize(vec3(w.x*.34,1.,w.y*.34));
    float f=.03+.97*pow(1.-sat(dot(n,v)),5.),deep=smoothstep(-364.,-392.,L.z);
    vec3 r=reflect(-v,n);r.y=abs(r.y);
    c=mix(vec3(.17,.3,.27),vec3(.028,.092,.11),deep)*(ambientLight(vec3(0.,1.,0.),P)+keyLight*.35*surfaceLight(P,vec3(0.,1.,0.)));
    c=mix(c,ambientLight(normalize(r+vec3(0.,.15,0.)),P)*1.05,f);
    c+=keyLight*surfaceLight(P,vec3(0.,1.,0.))*pow(max(0.,dot(r,sun)),190.)*2.4;
    float foam=smoothstep(.72,1.02,texture2D(fields,P.xz*.11+clock*.017).r*.75+1.1*smoothstep(-366.,-361.,L.z+.9*sin(L.x*.2+clock*.6)));
    c=mix(c,vec3(.72)*(ambientLight(vec3(0.,1.,0.),P)+keyLight*.5),foam*.75);
    gl_FragColor=vec4(aerial(c,P),1.);
    return;
  }else if(kind<4.5){
    c=vec3(.318,.314,.312)+.15*(big.b-.5)+.13*detail+.27*fine;
    c*=1.-.16*smoothstep(.52,.8,top.a);
    // Tar seams and polished tracks.
    c*=1.-.24*near*(1.-smoothstep(.0,.035,abs(fract(q.x*.031+.18*(mid.r-.5))-.5)));
    wet=1.;
  }else if(kind<5.5){
    c=mix(vec3(.3,.225,.15),vec3(.42,.335,.235),mid.g)+.2*detail+.25*fine;
    c=mix(c,vec3(.2,.21,.08),smoothstep(.62,.8,turf.g*.5+clod.a*.5)*.7);wet=.5;
  }else{
    c=vTone.rgb*(.8+.35*grit.b);
    c=mix(c,vec3(.31),smoothstep(.46,.72,top.a+.35*fine+.2*detail));wet=.7;
  }
  float pool=smoothstep(.66,.8,top.g*.95+mid.y*.32+.1*fine)*damp*step(.9,wet)*(1.-step(1.5,kind)*step(kind,2.5));
  c*=1.-damp*wet*.27;
  vec3 b=(vec3(grit.r-.5,0.,grit.g-.5)*near*.5+vec3(clod.r-.5,0.,clod.g-.5)*.4)*(1.-pool);
  n=normalize(n+b-n*dot(n,b));
  float sh=surfaceLight(P,normalize(N));
  vec3 g,street=streetLight(P,n,v,.35+pool,g);
  vec3 o=c*(ambientLight(n,P)+keyLight*max(0.,dot(n,sun))*sh+street+headlight(P,n)*1.3);
  vec3 r=reflect(-v,n);r.y=abs(r.y);
  float f=pow(1.-sat(dot(normalize(N),v)),4.);
  o=mix(o,ambientLight(r,P),damp*wet*(.03+.2*f)+pool*(.22+.6*f));
  o+=keyLight*sh*damp*wet*pow(max(0.,dot(r,sun)),60.)*(.06+pool)+g*(.1+.4*damp*wet);
  gl_FragColor=vec4(aerial(o,P),1.);
}`

// Flat ground, roads and kerbs in one batch.
export function island(u){
  const cube=new T.BoxGeometry().toNonIndexed(),p=cube.attributes.position,n=cube.attributes.normal
  let points=[],normals=[],tones=[]
  const material=u?new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:common+shade+ground}):new T.MeshBasicMaterial()
  const layer=m=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('tone',new T.Float32BufferAttribute(tones,4))
    points=[];normals=[];tones=[]
    return new T.Mesh(g,m)
  }
  function box(x,y,z,w,h,d,color,kind=CONCRETE){
    const c=new T.Color(color)
    for(let i=0;i<p.count;i++){
      points.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d)
      normals.push(n.getX(i),n.getY(i),n.getZ(i));tones.push(c.r,c.g,c.b,kind)
    }
  }
  box(-1110,-41,-0,1000,81.8,840,0x83915d,GRASS)
  box(-1100,-.05,-324,440,.07,76,0xdac08c,SAND)
  box(-1100,-.05,-391,440,.07,58,0x299499,SEA)
  // The land always yields to the roads laid on it, however far the view.
  const land=layer(Object.assign(material.clone(),{uniforms:material.uniforms,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:400}))
  const lines=0xe9e4d6
  for(const {a,b,width,dirt} of roads){
    const dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z)
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2
    const w=dx||width,d=dz||width
    box(x,dirt?-.52:-.5,z,w,1,d,0x50555a,dirt?DIRT:TAR)
    if(dirt)continue
    for(let i=14;i<(dx||dz)-11;i+=9)
      box(a.x+(dx?i:0),.004,a.z+(dz?i*Math.sign(b.z-a.z):0),dx?3.6:.15,.012,dz?3.6:.15,lines,LINE)
    if(width<30)for(const side of [-1,1]){
      const e=width/2-.55
      box(x+(dz?side*e:0),.003,z+(dx?side*e:0),dx?dx-width:.13,.01,dz?dz-width:.13,lines,LINE)
    }
  }
  for(const side of [-1,1]){
    box(-890,-.07,avenue+side*16,164,.164,14,0xb9b2a4,PAVING)
    box(-890,.0,avenue+side*9.05,164,.2,.3,0xc9c4b8)
    for(let i=0;i<12;i++)box(-980,.006,avenue+side*(.5+i*.72),3,.014,.35,lines,LINE)
  }
  box(-1540,-.2,70,39,.4,33,0x8c8e8d)
  // Aprons in front of the hangars, the container yard and the farmyard.
  box(-1431,-.215,0,28,.4,392,0x8c8e8d)
  box(-793.5,-.2,322,146,.4,46,0x86888a)
  for(const x of barns)box(x,-.51,74,46,1,30,0xffffff,DIRT)
  box(-809,-.21,-299,186,.4,13,0xb9b2a4,PAVING)
  // Four loading bays, facing the village road.
  box(-732,-.19,-282,26,.4,28,0x50555a,TAR)
  for(let i=0;i<5;i++)box(-744+6*i,.016,-284,.12,.012,11,0xe8b64c,LINE)
  box(-732,.016,-289.5,24,.012,.12,0xe8b64c,LINE)
  for(const z of crossings){
    for(const side of [-1,1])box(-541,.49,z+side*11,138,1,.28,0xb3b2ab)
    for(let x=-592;x<-480;x+=32)box(x,-39,z,3,78,18,0x9b9c94)
    for(let i=-5;i<=5;i++)box(-1500+i*3,.012,z-Math.sign(z)*30,1.8,.02,19,0xf3efe2,LINE)
  }
  box(-1110,.4,-420,1000,.9,.3,0xb5b1a4)
  box(-1350,.4,420,520,.9,.3,0xb5b1a4)
  box(-840,.4,420,460,.9,.3,0xb5b1a4)
  box(-1080,-.5,338.75,20,1,162.5,0x50555a,TAR)
  box(-1610,.4,0,.3,.9,840,0xb5b1a4)
  for(const [a,b] of [[-420,-268.5],[-246.5,246.5],[268.5,420]])box(-610,.4,(a+b)/2,.3,.9,b-a,0xb5b1a4)
  for(const k of [-1,1])box(-1080+k*131,-.44,168,197,1,121,0x596b35,CROP)
  cube.dispose()
  const mesh=layer(material)
  mesh.add(land)
  mesh.name='Ponente ground'
  return mesh
}

// Instanced copies of one model. Each site: [x,y,z,yaw,scale].
export function repeat(root,name,sites,{part,foliage=0}={}){
  if(!globalThis.document)return
  real(name).then(({scene,parts})=>{
    const o=part?parts[part]:scene,m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0)
    o.updateMatrixWorld(true)
    o.traverse(c=>{
      if(!c.isMesh)return
      const old=c.material.uniforms,mat=foliage?realMaterial({side:old.cut.value?T.DoubleSide:T.FrontSide,defines:{REACH:1,PLAIN:1}},{map:old.map,cut:old.cut,reach:{value:new T.Vector4(-2,-1,foliage*.86,foliage)},swap:{value:1}}):c.material
      const mesh=new T.InstancedMesh(c.geometry,mat,sites.length)
      sites.forEach(([x,y,z,yaw=0,s=1],i)=>{
        m.compose(new T.Vector3(x,y,z),q.setFromAxisAngle(up,yaw),Array.isArray(s)?new T.Vector3(...s):new T.Vector3(s,s,s))
        mesh.setMatrixAt(i,m)
      })
      mesh.layers.set(5);mesh.computeBoundingSphere();root.add(mesh)
      if(!foliage||foliage>1000){
        // Solid shadow in the building pass.
        const cast=new T.InstancedMesh(c.geometry,new T.MeshDepthMaterial({map:old.cut.value?old.map.value:null,alphaTest:old.cut.value,side:T.DoubleSide}),1)
        cast.count=sites.length;cast.instanceMatrix=mesh.instanceMatrix;cast.frustumCulled=false;cast.layers.set(20);root.add(cast)
      }
    })
  }).catch(e=>console.warn('model',name,e))
}
// Buildings, containers, piers, lamps and trees.
export function dressIsland(root){
  const g=new T.Group();g.name='Ponente';root.add(g)
  repeat(g,'House',homes.flatMap(([x,z],i)=>[-1,1].map(s=>[x+s*5.12,0,z,0,[1,i%2?1:.94,1]])))
  repeat(g,'Hangar',hangars.map(([x,z])=>[x,-.05,z,-Math.PI/2,.853]))
  repeat(g,'Barn',barns.map((x,i)=>[x,-.02,74,i?Math.PI/2:-Math.PI/2]))
  repeat(g,'Tower',[[-1428,0,196]])
  const colours={red:[],blue:[],green:[],sand:[]},names=Object.keys(colours)
  for(const {x,z,levels,k} of cargo)for(let n=0;n<levels;n++)for(const s of [-1,1])
    colours[names[(k*5+n*3+(s>0?1:0)*(1+k%3))%4]].push([x+.12*Math.sin(k*7+n*3+s),n*2.93,z+s*1.5,(k+n)%2?Math.PI:0,1.2])
  for(const n of names)repeat(g,'Container-'+n,colours[n])
  // The planks stand 1.9 m above the piles' feet; the walking height is 1.15.
  repeat(g,'Pier',decks.map(d=>[d.x,d.h-1.9,d.z,0,[1.04,1,.95]]))
  repeat(g,'Streetlight',lampPosts.map(l=>[l.x,0,l.z,Math.atan2(-l.nz,l.nx)]))
  const rng=random(4177),u=(a,b)=>a+(b-a)*rng()
  for(let k=0;k<3;k++){
    const list=[]
    for(let x=-1305+k*17;x<-890;x+=51)list.push([x+u(-5,5),-.05,u(-300,-291),u(0,6),u(.85,1.15)])
    for(let i=k;i<14;i+=3)list.push([-976+i*13.3,.012,avenue+(i%2?-1:1)*10.4,u(0,6),u(.72,.86)])
    repeat(g,'Palms',list.filter(([x])=>Math.abs(x+1080)>14),{part:'palm'+k,foliage:1100})
  }
  // A belt of trees along the walls and round the fields.
  const trees=[[],[],[],[]],wood=['far3','far7','far4','far2'],size=[.62,.55,.42,.6]
  const tree=(x,z)=>{const k=Math.floor(rng()*4);trees[k].push([x,-.2,z,u(0,6),size[k]*u(.8,1.15)])}
  for(let x=-1595;x<-625;x+=u(5,13)){if(Math.abs(x+1080)>16&&Math.abs(x+1500)>28)tree(x,u(408,417))}
  for(let z=-405;z<405;z+=u(5,12)){tree(u(-1606,-1597),z);if(Math.abs(Math.abs(z)-257)>16)tree(u(-619,-613),z)}
  for(const k of [-1,1])for(let x=-1080+k*30;Math.abs(x+1080)<232;x+=k*u(7,15)){tree(x,u(30,42));tree(x,u(234,240))}
  for(let i=0;i<60;i++){const x=u(-1050,-730),z=u(-60,-24);if(Math.abs(x+1080)>20)tree(x,z)}
  trees.forEach((t,k)=>repeat(g,'Forest',t,{part:wood[k],foliage:900}))
  const crop=[]
  for(const k of [-1,1])for(let r=0;r<17;r++)for(let x=-95;x<96;x+=6)crop.push([-1080+k*131+x+u(-1,1),-.02,112+r*7+u(-.4,.4),u(0,6),u(.35,.62)])
  repeat(g,'Forest',crop,{part:'bush1',foliage:190})
  return g
}
