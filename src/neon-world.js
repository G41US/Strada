import {citySlot} from './serie.js'
// Kabukichō-9's scenery in Strada's own WebGL shaders, light enough for a
// phone: streets in the road's wet asphalt (so the mirror pass paints neon
// streaks on them), pavements, blocks with textured facades and lit windows,
// shop fronts, blade signs, neon words, posters, street lamps, cables and a
// skyline ring. Signs light their surroundings through one top-down light
// map instead of real lights, which keeps the cost flat however many there are.
import * as T from 'three'
import {common,vehicleShadow} from './light.js'
import {worldVertex,varying,glint,roadFrag} from './surface.js'
import {CityWorld,shade} from './city-world.js'
import {loadProps,propGeometry,propVertex,signalBatches} from './neon-props.js'
import {LANE_WIDTH} from './city-map.js'
import {repairedStrip} from './city-repairs.js'
import {WALK_CLEARANCE} from './neon-traffic.js'
import {neonFrame,HALF_X,HALF_Z,CURB,FIRST,STOREY,storeys,AVE,CROSS,TUNNEL} from './neon-district.js'
import {portal,portalSign} from './zone-tunnel.js'

const NEON=[[1,.18,.62],[.15,.9,1],[1,.82,.15],[.35,1,.35],[1,.25,.15],[.7,.35,1]]
const WORDS=['カラオケ','ホテル','ラーメン','パチンコ','居酒屋','BAR 24h','クラブ','焼肉']

// Shared by every district shader: light-map lookup in district coordinates.
const neonGLSL=/*glsl*/`
uniform sampler2D neonLight;
uniform vec4 neonXform,neonRect;
vec3 neonLocal(vec3 w){vec2 q=w.xz-neonXform.xy;return vec3(q.x*neonXform.z-q.y*neonXform.w,w.y,q.x*neonXform.w+q.y*neonXform.z);}
vec3 neonGlow(vec3 w,float lift){
  vec3 l=neonLocal(w);
  vec2 q=(l.xz-neonRect.xy)/neonRect.zw;
  return texture2D(neonLight,q).rgb*(1.-smoothstep(1.,26.,lift));
}
float nhash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
`
// tone.w kinds: 0 lit colour, 1 facade (atlas tile, lit windows), 2 sign
// (atlas cell, emissive), 3 shop front, 4 emissive colour, 5 paving.
const districtFrag=/*glsl*/`
uniform sampler2D facades,signTex,posterTex,shopTex;
uniform float base,signalTime,streetPower;
varying vec2 vUv;
${neonGLSL}
void main(){
  vec3 n=normalize(N);
  float kind=vTone.w,lift=P.y-base;
  vec3 glow=neonGlow(P,lift)*(.55+.45*max(0.,n.y));
  vec3 c;
  if(kind>10.5){
    c=lit(vTone.rgb,n,P,.45)+vTone.rgb*(.34*streetPower+glow*.84);
  }else if(kind>9.5){
    c=mix(lit(vTone.rgb,n,P,.1),vTone.rgb*1.56,streetPower);
  }else if(kind<.5){
    c=lit(vTone.rgb,n,P,.3)+vTone.rgb*glow;
  }else if(kind<1.5){
    vec2 g=vUv/vec2(2.7,3.4),f=fract(g);
    bool win=vUv.y>4.2&&f.x>.18&&f.x<.82&&f.y>.28&&f.y<.86&&vTone.b<.5;
    float tile=floor(vTone.r+.5);
    vec2 t=fract(vUv/vec2(9.,9.));
    vec3 albedo=texture2D(facades,vec2(mod(tile,4.)+t.x,1.-floor(tile/4.)+t.y)*vec2(.25,.5)).rgb*.62;
    if(win){
      float h=nhash(floor(g)+floor(vTone.g*10.+.5));
      vec3 room=h>.62?mix(vec3(1.,.72,.42),vec3(.55,.78,1.),step(.86,h)):vec3(0.);
      c=vec3(.018,.02,.026)+room*(.55+.45*nhash(floor(g)*1.7))*night+glow*.25;
    }else c=lit(albedo,n,P,.1)+albedo*glow;
  }else if(kind<2.5){
    float signId=floor(vTone.g+.5);
    vec2 uv=vec2(mod(signId,4.)+vUv.x,1.-floor(signId/4.)+vUv.y)*vec2(.25,.5);
    vec3 e=vTone.r<.5?texture2D(signTex,uv).rgb:texture2D(posterTex,uv).rgb;
    float flick=vTone.r<.5?.85+.15*step(.02,fract(sin(signId*7.1+floor(clock*9.))*91.3)):1.;
    c=e*vTone.b*flick;
  }else if(kind<3.5){
    float shop=floor(vTone.r+.5);
    vec2 uv=vec2((mod(shop,2.)+vUv.x)*.5,(2.-floor(shop/2.)+vUv.y)/3.);
    c=texture2D(shopTex,uv).rgb*(.35+.9*night);
  }else if(kind<4.5){
    c=vTone.rgb;
  }else if(kind>8.5){
    // Glass: dark by day with a sky sheen, rooms lit at random after dark.
    vec3 v=normalize(cameraPosition-P);
    float fres=pow(1.-max(0.,dot(n,v)),3.);
    // Snap interpolated IDs before hashing so each room stays lit as a unit.
    vec2 cell=floor(vec2(vUv.x/2.3,vUv.y+.5));
    float h=nhash(cell+floor(vTone.g*10.+.5));
    vec3 room=h>.5?mix(vec3(1.,.74,.45),vec3(.6,.8,1.),step(.85,h))*(.4+.6*nhash(cell*1.3)):vec3(0.);
    c=vec3(.025,.03,.036)+mist*(.12+.5*fres)*(1.-night)+room*night+glow*.2;
  }else if(kind>7.5){
    // Lantern paper and andon: lit from inside after dark.
    c=lit(vTone.rgb,n,P,.1)+vTone.rgb*(glow+1.6*night);
  }else if(kind>6.5){
    // Signal lenses, same timing as city-traffic.js signal(): 44 s cycle,
    // amber lasts 3 s. The walk light flashes during clearance.
    float p=fract(signalTime/44.+vUv.x*.5),left=(1.-p)*44.;
    float red=1.-step(.5,p),amber=step(.5,p)*step(left,3.),green=step(.5,p)-amber;
    float steady=step(${WALK_CLEARANCE.toFixed(1)},left);
    float walk=green*mix(step(.5,fract(signalTime*1.6)),1.,steady);
    float t=vUv.y;
    float on=t<.5?red:t<1.5?amber:t<2.5?green:t<3.5?1.-green:walk;
    c=vTone.rgb*(on*4.5+.035);
  }else{
    vec2 q=fract(vUv/.6);
    float joint=smoothstep(.02,.06,min(q.x,q.y));
    vec3 albedo=mix(vec3(.16,.16,.17),vec3(.34,.33,.33)*(.85+.3*nhash(floor(vUv/.6))),joint);
    c=(lit(albedo,n,P,.6)+albedo*glow*1.4)*playerShadow(P);
  }
  gl_FragColor=vec4(aerial(c,P),1.);
}`
// Neon words and the holo billboards: additive, no depth write.
const glowFrag=/*glsl*/`
uniform sampler2D wordTex,holoTex;
varying vec3 P,N,L;
varying vec4 vTone;
varying vec2 vUv;
void main(){
  vec3 c;
  if(vTone.w<.5){
    float word=floor(vTone.g+.5),row=floor(word/2.),col=mod(word,2.);
    vec4 t=texture2D(wordTex,(vec2(col,3.-row)+vUv)*vec2(.5,.25));
    int k=int(vTone.r+.5);
    vec3 hue=k==0?vec3(1.,.18,.62):k==1?vec3(.15,.9,1.):k==2?vec3(1.,.82,.15):k==3?vec3(.35,1.,.35):k==4?vec3(1.,.25,.15):vec3(.7,.35,1.);
    c=hue*(t.r*2.2+t.g*.8)+vec3(t.r)*.6;
  }else{
    c=texture2D(holoTex,vUv).rgb*1.25;
  }
  float d=length(P-cameraPosition);
  c*=exp(-d*.0035);
  gl_FragColor=vec4(c,1.);
}`

// Geometry with uv: quads and boxes whose uvs run in metres (or 0..1).
class Builder{
  constructor(){this.pos=[];this.nor=[];this.uv=[];this.tone=[]}
  quad(a,b,c,d,n,t,uv=[[0,0],[1,0],[1,1],[0,1]]){
    const P=[a,b,c,a,c,d],U=[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]]
    for(let i=0;i<6;i++){this.pos.push(...P[i]);this.nor.push(...n);this.uv.push(...U[i]);this.tone.push(...t)}
  }
  // Axis box; walls get metre uvs (u along the wall, v up) unless flat.
  box(x0,y0,z0,x1,y1,z1,t,top=t,metres=true){
    const m=(u0,u1,v0,v1)=>metres?[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]:undefined
    this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],top,m(x0,x1,z0,z1))
    this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],t,m(x0,x1,y0,y1))
    this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],t,m(-x1,-x0,y0,y1))
    this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],t,m(-z1,-z0,y0,y1))
    this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],t,m(z0,z1,y0,y1))
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.tone,4))
    g.computeBoundingSphere()
    return g
  }
}

function wordAtlas(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512
  const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,512)
  WORDS.forEach((w,i)=>{
    const x=(i%2)*512+256,y=Math.floor(i/2)*128+70
    g.font='bold 78px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle'
    // Glow in green, tube core in red: the shader mixes them.
    g.shadowColor='#0f0';g.shadowBlur=26;g.fillStyle='#0f0';g.fillText(w,x,y)
    g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#f00';g.strokeText(w,x,y)
  })
  return cv
}

export class NeonWorld extends CityWorld{
  roadCones(city){return super.roadCones(city,neonGLSL)}
  constructor(u,district,lite,Motor,touch=false){
    super(u,lite,neonFrame.base)
    this.D=district;this.touch=touch
    const root=this.root
    root.name='Kabukicho-9'
    const [x,z]=neonFrame.toWorld(0,0)
    root.position.set(x,neonFrame.base,z)
    root.rotation.y=-neonFrame.heading
    root.updateMatrixWorld(true)
    const load=f=>{const t=new T.TextureLoader().load('./neon/'+f);t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t}
    const [ox,oz,c,s]=neonFrame.clip
    this.lightCanvas=this.lightMap()
    const light=new T.CanvasTexture(this.lightCanvas)
    const extra={facades:{value:load('facades.jpg')},signTex:{value:load('signs.jpg')},posterTex:{value:load('posters.jpg')},
      shopTex:{value:load('shops.jpg')},holoTex:{value:load('holo.jpg')},wordTex:{value:new T.CanvasTexture(wordAtlas())},
      neonLight:{value:light},neonXform:{value:new T.Vector4(ox,oz,c,s)},
      neonRect:{value:new T.Vector4(-HALF_X,-HALF_Z,2*HALF_X,2*HALF_Z)},base:{value:neonFrame.base},signalTime:{value:0},streetPower:{value:1}}
    for(const k of ['facades','signTex','posterTex','shopTex','holoTex'])extra[k].value.wrapS=extra[k].value.wrapT=T.RepeatWrapping
    this.uniforms={...u,...extra}
    const material=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:propVertex,fragmentShader:common+vehicleShadow+shade+districtFrag})
    this.material=material
    const scene=this.scenery(),mesh=new T.Mesh(scene,material)
    mesh.frustumCulled=false
    root.add(mesh)
    if(typeof document!=='undefined')root.add(portalSign(TUNNEL,'Porto Sera','Galleria Sera   /   640 m'))
    const glow=new T.Mesh(this.glows(),new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:propVertex,fragmentShader:common+glowFrag,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
    glow.frustumCulled=false;glow.renderOrder=5
    root.add(glow)
    this.cables=this.wires();root.add(this.cables)
    this.asphalt=this.roads()
    // Parked cars along the kerbs from the lite traffic models.
    if(lite&&Motor)for(const p of district.parked){
      const car=new Motor(lite[citySlot(p.id,lite)],u,common,p.tint)
      car.position.set(p.x,0,p.z);car.rotation.y=-p.yaw
      car.setParked(true)
      car.pose(0,0,0,0,0,0,0)
      car.traverse(o=>o.layers.set(5))
      car.userData.p=p
      root.add(car);this.parkedCars.push(car)
    }
  }
  traffic(cars,player){
    super.traffic({traffic:{cars}})
    this.switchLights(this.u.night.value>.1||this.u.dusk.value>.85)
    this.updateCones()
    this.updateShadows(player)
  }
  // Update the shared light map only at sunset and dawn. The same texture
  // feeds the road, pedestrians and walls, including the reflected pass.
  switchLights(on){
    const {streetPower,neonLight}=this.uniforms
    if(streetPower.value===Number(on))return
    streetPower.value=Number(on)
    this.lightCanvas=this.lightMap(on)
    neonLight.value.image=this.lightCanvas
    neonLight.value.needsUpdate=true
  }
  async streetlights(){
    const parts=await loadProps([...new Set(this.D.lamps.map(l=>l.name))],true)
    for(const mesh of signalBatches(parts,this.D.lamps,this.material,96))this.root.add(mesh)
  }
  // Kaido's street furniture, loaded on the first visit.
  async dress(){
    const names=[...new Set(this.D.props.map(p=>p.name)),'traffic_signal_far','ped_signal_far']
    const parts=await loadProps(names)
    const signals=[],other=[]
    for(const p of this.D.props){
      if(p.name==='traffic_signal'||p.name==='ped_signal')signals.push(p)
      else other.push(p)
    }
    this.signals=signalBatches(parts,signals,this.material,96)
    this.root.add(...this.signals)
    const mesh=new T.Mesh(propGeometry(parts,other),this.material)
    mesh.frustumCulled=false
    this.root.add(mesh)
  }
  // Real depth on the street face: floor ledges and recessed glass (ribbon
  // offices), sills and heads round punched windows, or flats with
  // balconies. A plain wall skin covers the procedural windows behind.
  facade(B,b){
    const z=b.axis==='z',n=z?[b.face>0?-1:1,0,0]:[0,0,b.face>0?-1:1]
    const wall=z?(b.face>0?b.x0:b.x1):(b.face>0?b.z0:b.z1)
    const a0=z?b.z0:b.x0,len=(z?b.z1:b.x1)-a0
    // World point at distance s along the face, height y, out metres in front.
    const at=(s,y,out)=>z?[wall+n[0]*out,y,a0+s]:[a0+s,y,wall+n[2]*out]
    const slab=(s0,s1,y0,y1,o0,o1,t)=>{const p=at(s0,y0,o0),q=at(s1,y1,o1);B.box(Math.min(p[0],q[0]),y0,Math.min(p[2],q[2]),Math.max(p[0],q[0]),y1,Math.max(p[2],q[2]),t)}
    // A quad on the face plane, offset out, counter-clockwise seen from outside.
    const flip=z?b.face>0:b.face<0
    const pane=(s0,s1,y0,y1,out,t,u0=0,v=0)=>{
      const A=at(flip?s0:s1,y0,out),Bq=at(flip?s1:s0,y0,out),C=at(flip?s1:s0,y1,out),D=at(flip?s0:s1,y1,out)
      const uA=flip?u0:u0+s1-s0,uB=flip?u0+s1-s0:u0
      const top=t[3]===1?v+y1-y0:v
      B.quad(A,Bq,C,D,n,t,[[uA,v],[uB,v],[uB,top],[uA,top]])
    }
    const skin=[b.tile,b.seed,1,1],ledge=[.2,.2,.21,0],glass=[0,b.seed,0,9],dark=[.11,.115,.12,0]
    // Lower faces are visible when walking below a balcony or sign.
    const underside=(a,c,y,depth,t)=>{
      const p=at(a,y,0),q=at(c,y,depth)
      const x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0])
      const z0=Math.min(p[2],q[2]),z1=Math.max(p[2],q[2])
      B.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],t)
    }
    pane(0,len,FIRST,b.h,.01,skin)
    underside(.6,len-.6,3.9,.54,[.52,.38,.23,4])
    if(!this.touch)for(const x of [.5,len-.6])pane(x,x+.1,CURB,3.9,.045,dark)
    const floors=storeys(b.h)
    for(let f=0;f<floors;f++){
      const y=FIRST+f*STOREY
      if(b.style==='ribbon'){
        slab(0,len,y,y+1,0,.35,skin)
        pane(.5,len-.5,y+1,y+STOREY,.02,glass,0,f)
      }else if(b.style==='balcony'){
        pane(.4,len-.4,y+.2,y+2.6,.02,glass,0,f)
        slab(.3,len-.3,y,y+.2,0,1.2,ledge)
        slab(.3,len-.3,y+.2,y+1.15,1.12,1.2,dark)
        underside(.3,len-.3,y,1.2,ledge)
        // A thin end panel at each end, visible from both directions.
        for(const x of [.31,len-.31]){
          const a=at(x,y+.2,.01),c=at(x,y+.2,1.12)
          const d=at(x,y+1.15,1.12),e=at(x,y+1.15,.01)
          const normal=z?[0,0,n[0]]:[-n[2],0,0]
          B.quad(a,c,d,e,normal,dark)
          B.quad(e,d,c,a,normal.map(v=>-v),dark)
        }
      }else{
        const bays=Math.max(1,Math.round(len/2.8)),bay=len/bays
        for(let k=0;k<bays;k++){
          const s0=k*bay+(bay-1.3)/2
          pane(s0,s0+1.3,y+.9,y+2.5,.02,glass,k*2.3,f)
          slab(s0-.1,s0+1.4,y+.78,y+.9,0,.14,ledge)
          slab(s0-.05,s0+1.35,y+2.5,y+2.62,0,.08,ledge)
        }
      }
    }
    slab(-.2,len+.2,b.h-.5,b.h,0,.35,ledge)
  }
  // Top-down light map: each sign, shop and lamp paints a soft pool.
  lightMap(on=true){
    const W=512,H=Math.round(512*HALF_Z/HALF_X),cv=document.createElement('canvas');cv.width=W;cv.height=H
    const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter'
    const px=x=>(x+HALF_X)/(2*HALF_X)*W,pz=z=>(z+HALF_Z)/(2*HALF_Z)*H,pr=m=>m/(2*HALF_X)*W
    const pool=(x,z,rad,[r,gg,b],k)=>{
      const grd=g.createRadialGradient(px(x),pz(z),0,px(x),pz(z),pr(rad))
      grd.addColorStop(0,`rgba(${r*255|0},${gg*255|0},${b*255|0},${k})`);grd.addColorStop(1,'rgba(0,0,0,0)')
      g.fillStyle=grd;g.beginPath();g.arc(px(x),pz(z),pr(rad),0,7);g.fill()
    }
    for(const s of this.D.signs){const col=NEON[Math.floor(s.hue*6)];const off=s.axis==='z'?[-s.face*1.2,0]:[0,-s.face*1.2];pool(s.p[0]+off[0],s.p[2]+off[1],9,col,.55)}
    for(const n of this.D.neon){const off=n.axis==='z'?[-n.face*3,0]:[0,-n.face*3];pool(n.p[0]+off[0],n.p[2]+off[1],12,NEON[n.color],.35)}
    for(const p of this.D.props)if(p.name.startsWith('chochin'))pool(p.x,p.z,4,[1,.35,.18],.45)
    if(on)for(const l of this.D.lamps){
      if(l.name==='Linea'){
        pool(l.x,l.z+2.35,9,[1,.81,.535],.93)
        pool(l.x,l.z-.55,4,[1,.43,.11],.6)
      }else if(l.name==='Corte')pool(l.x,l.z,6,[1,.47,.16],.85)
      else pool(l.x+Math.cos(l.yaw)*3.4,l.z,10,[.81,.918,1],.96)
    }
    for(const b of this.D.buildings){
      if(b.end)continue
      const t=.5,p=b.axis==='z'?[b.face>0?b.x0-2:b.x1+2,b.z0+(b.z1-b.z0)*t]:[b.x0+(b.x1-b.x0)*t,b.face>0?b.z0-2:b.z1+2]
      pool(p[0],p[1],6,[1,.9,.75],.28)
    }
    return cv
  }
  scenery(){
    const B=new Builder(),D=this.D
    // Continuous foundation under the piers and rear service courts.
    B.box(-HALF_X,-6,-HALF_Z,HALF_X,-.18,HALF_Z,[.1,.12,.15,0],[.13,.15,.18,0])
    // Pavements and kerbs, alley paving.
    for(const w of [...D.walks,D.alley])B.box(w.x0,-.6,w.z0,w.x1,CURB,w.z1,[0,0,0,5],[0,0,0,5])
    // Low sea rails leave a clear view of the skyline. Luminous bands
    // and spaced reflectors carry the line around the two blind corners.
    for(const {x0,x1,z0,z1} of D.quays){
      const dark=[.08,.12,.16,0],light=[.24,.77,.96,4]
      B.box(x0,-3,z0,x1,.62,z1,dark,dark)
      B.box(x0,.62,z0,x1,.71,z1,light,light)
      const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/9)
      for(let i=0;i<n;i++){
        const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n
        B.box(x-.1,.7,z-.1,x+.1,1.04,z+.1,dark,light)
      }
    }
    // The expressway tunnel portal under the south end building.
    const tone={concrete:[.32,.31,.3,0],lining:[.05,.05,.055,0],bore:[.003,.003,.004,0],lamp:[1,.82,.52,4]}
    for(const b of portal(TUNNEL))B.box(b.x0,b.y0,b.z0,b.x1,b.y1,b.z1,tone[b.role],tone[b.role])
    // Buildings: facade walls, a shop front on the street face, roof parapet.
    for(const b of D.buildings){
      const tone=[b.tile,b.seed,0,1],roof=[.05,.05,.06,0]
      if(b.arch){
        B.box(b.x0,-.6,b.z0,-8.5,b.h,b.z1,tone,roof)
        B.box(8.5,-.6,b.z0,b.x1,b.h,b.z1,tone,roof)
        B.box(-8.5,7.7,b.z0,8.5,b.h,b.z1,tone,roof)
      }else B.box(b.x0,-.6,b.z0,b.x1,b.h,b.z1,tone,roof)
      if(b.end)continue
      this.facade(B,b)
      if(!this.touch&&b.h>29){
        const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2
        const rx=Math.min(3,(b.x1-b.x0)*.3),rz=Math.min(3,(b.z1-b.z0)*.3)
        B.box(cx-rx,b.h,cz-rz,cx+rx,b.h+1.6+b.tile*.16,cz+rz,[.1,.12,.15,0],roof)
      }
      // Shop front: 3.8 m tall panel just proud of the street face.
      const shop=[b.shop,0,0,3]
      const len=b.axis==='z'?b.z1-b.z0:b.x1-b.x0,inset=.6
      if(b.axis==='z'){
        const x=b.face>0?b.x0-.04:b.x1+.04,n=[b.face>0?-1:1,0,0]
        const z0=b.z0+inset,z1=b.z1-inset
        if(b.face<0)B.quad([x,.15,z1],[x,.15,z0],[x,3.9,z0],[x,3.9,z1],n,shop)
        else B.quad([x,.15,z0],[x,.15,z1],[x,3.9,z1],[x,3.9,z0],n,shop)
        // Awning strip of light above the shop.
        B.box(b.face>0?x-.5:x,3.9,z0,b.face>0?x:x+.5,4.1,z1,[1,.86,.62,4],[.05,.05,.05,0],false)
      }else{
        const z=b.face>0?b.z0-.04:b.z1+.04,n=[0,0,b.face>0?-1:1]
        const x0=b.x0+inset,x1=b.x1-inset
        if(b.face<0)B.quad([x0,.15,z],[x1,.15,z],[x1,3.9,z],[x0,3.9,z],n,shop)
        else B.quad([x1,.15,z],[x0,.15,z],[x0,3.9,z],[x1,3.9,z],n,shop)
        B.box(x0,3.9,b.face>0?z-.5:z,x1,4.1,b.face>0?z:z+.5,[1,.86,.62,4],[.05,.05,.05,0],false)
      }
      B.box(b.x0,b.h,b.z0,b.x1,b.h+.9,b.z0+.3,[.06,.06,.07,0]);B.box(b.x0,b.h,b.z1-.3,b.x1,b.h+.9,b.z1,[.06,.06,.07,0])
    }
    // Blade signs: a thin lit box sticking out of the wall, the same cell both sides.
    for(const s of D.signs){
      const [x,y,z]=s.p,d=.32,out=1.6
      const t=[0,s.cell,1.6,2]
      if(s.axis==='z'){
        const xa=s.face>0?x-out-s.w:x+out,xb=xa+s.w
        B.quad([xa,y,z+d],[xb,y,z+d],[xb,y+s.h,z+d],[xa,y+s.h,z+d],[0,0,1],t)
        B.quad([xb,y,z-d],[xa,y,z-d],[xa,y+s.h,z-d],[xb,y+s.h,z-d],[0,0,-1],t)
        B.box(Math.min(xa,x),y+s.h-.1,z-.05,Math.max(xb,x),y+s.h+.05,z+.05,[.08,.08,.09,0])
      }else{
        const za=s.face>0?z-out-s.w:z+out,zb=za+s.w
        B.quad([x+d,y,zb],[x+d,y,za],[x+d,y+s.h,za],[x+d,y+s.h,zb],[1,0,0],t)
        B.quad([x-d,y,za],[x-d,y,zb],[x-d,y+s.h,zb],[x-d,y+s.h,za],[-1,0,0],t)
        B.box(x-.05,y+s.h-.1,Math.min(za,z),x+.05,y+s.h+.05,Math.max(zb,z),[.08,.08,.09,0])
      }
    }
    // Posters at street level, lit by the shops.
    for(const p of D.posters){
      const [x,y,z]=p.p,t=[1,p.cell,.55,2]
      if(p.axis==='z'){const n=[p.face>0?-1:1,0,0];if(p.face<0)B.quad([x,y-p.h/2,z+p.w/2],[x,y-p.h/2,z-p.w/2],[x,y+p.h/2,z-p.w/2],[x,y+p.h/2,z+p.w/2],n,t);else B.quad([x,y-p.h/2,z-p.w/2],[x,y-p.h/2,z+p.w/2],[x,y+p.h/2,z+p.w/2],[x,y+p.h/2,z-p.w/2],n,t)}
      else{const n=[0,0,p.face>0?-1:1];if(p.face<0)B.quad([x-p.w/2,y-p.h/2,z],[x+p.w/2,y-p.h/2,z],[x+p.w/2,y+p.h/2,z],[x-p.w/2,y+p.h/2,z],n,t);else B.quad([x+p.w/2,y-p.h/2,z],[x-p.w/2,y-p.h/2,z],[x-p.w/2,y+p.h/2,z],[x+p.w/2,y+p.h/2,z],n,t)}
    }
    // Vending machines by some shops.
    let k=0
    for(const b of D.buildings){
      if(b.end||(k++%3))continue
      const at=b.axis==='z'?[b.face>0?b.x0-.5:b.x1+.5,b.z0+1]:[b.x0+1,b.face>0?b.z0-.5:b.z1+.5]
      B.box(at[0]-.45,0,at[1]-.45,at[0]+.45,1.85,at[1]+.45,[.7,.76,.82,8],[.2,.2,.22,0],false)
    }
    // Skyline ring: dark towers with lit windows and red beacons.
    const r=(i=>()=>(i=(i*48271)%2147483647)/2147483647)(5)
    for(let a=0;a<Math.PI*2;a+=Math.PI/40){
      const rad=HALF_X+60+r()*240,w=18+r()*30,h=60+r()*170
      const cx=Math.cos(a)*rad*1.3,cz=Math.sin(a)*rad*1.6
      if(cz>0&&Math.abs(cx)<w/2+12)continue
      if(Math.abs(cx)<HALF_X+20&&Math.abs(cz)<HALF_Z+20)continue
      B.box(cx-w/2,-40,cz-w/2,cx+w/2,h,cz+w/2,[Math.floor(r()*8),r()*90,0,1],[.03,.03,.04,0])
      B.box(cx-.6,h,cz-.6,cx+.6,h+1.2,cz+.6,[1,.1,.08,4])
    }
    return B.geometry()
  }
  glows(){
    const B=new Builder(),D=this.D
    for(const n of D.neon){
      const [x,y,z]=n.p,h=n.w/4,t=[n.color,n.word,0,0]
      if(n.axis==='z'){
        const xx=n.face>0?x-.12:x+.12
        if(n.face>0)B.quad([xx,y,z+n.w/2],[xx,y,z-n.w/2],[xx,y+h,z-n.w/2],[xx,y+h,z+n.w/2],[-1,0,0],t)
        else B.quad([xx,y,z-n.w/2],[xx,y,z+n.w/2],[xx,y+h,z+n.w/2],[xx,y+h,z-n.w/2],[1,0,0],t)
      }else{
        const zz=n.face>0?z-.12:z+.12
        if(n.face>0)B.quad([x-n.w/2,y,zz],[x+n.w/2,y,zz],[x+n.w/2,y+h,zz],[x-n.w/2,y+h,zz],[0,0,-1],t)
        else B.quad([x+n.w/2,y,zz],[x-n.w/2,y,zz],[x-n.w/2,y+h,zz],[x+n.w/2,y+h,zz],[0,0,1],t)
      }
    }
    // The south portal carries the remaining avenue billboard.
    for(const [z,f] of [[this.D.END-.2,-1]]){
      B.quad([-14,22,z],[14,22,z],[14,36,z],[-14,36,z],[0,0,f],[0,0,0,1])
    }
    return B.geometry()
  }
  wires(){
    const pts=[],D=this.D
    for(let z=-D.END+6;z<D.END;z+=7){
      const sag=.7+Math.random()*.8,y0=8+Math.random()*6
      for(let i=0;i<8;i++){
        const a=i/8,b=(i+1)/8,x=t=>-D.FRONT+t*2*D.FRONT,y=t=>y0-sag*4*t*(1-t)
        pts.push(x(a),y(a),z+(Math.random()-.5),x(b),y(b),z+(Math.random()-.5))
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0x0a0a0c}));l.frustumCulled=false
    return l
  }
  // Share the asphalt, damage and markings with Porto. The second
  // section component flags a dead end at the start (-1) or end (+1).
  roads(){
    const pos=[],uv=[],tone=[],damage=[],section=[],indices=[]
    const v=new T.Vector3(),m=this.root.matrixWorld
    for(const {axis,centre,start,length,half,row,terminal} of this.D.repairs.segments){
      function emit(u,t,y=0,x=0,z=0,kind=0,d=0){
        const a=centre+u,b=start+t,id=pos.length/3
        v.set(axis?b:a,y,axis?a:b).applyMatrix4(m)
        pos.push(v.x,v.y,v.z);uv.push(u,b)
        tone.push(0,axis?-.25:0,-t);damage.push(x,z,kind,d)
        section.push(length,terminal)
        return id
      }
      repairedStrip(row,half,length,emit,(a,b,c)=>indices.push(a,axis?c:b,axis?b:c),this.touch)
    }
    for(const centre of CROSS){
      const i=pos.length/3
      for(const [x,z] of [[-AVE,AVE],[AVE,AVE],[AVE,-AVE],[-AVE,-AVE]]){
        v.set(x,0,centre+z).applyMatrix4(m)
        pos.push(v.x,v.y,v.z);uv.push(x,centre+z);tone.push(0,-1,0)
        damage.push(0,0,0,0);section.push(2*AVE,0)
      }
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
    g.setAttribute('damage',new T.Float32BufferAttribute(damage,4))
    g.setAttribute('section',new T.Float32BufferAttribute(section,2))
    g.setIndex(indices);g.computeVertexNormals()
    const mesh=new T.Mesh(g,new T.ShaderMaterial({vertexShader:worldVertex,fragmentShader:common+varying+glint+neonGLSL+roadFrag,uniforms:this.uniforms,
      defines:{CITY:1,NEON_STREET:1,CITY_LANE:LANE_WIDTH.toFixed(2),CITY_HALF_ROAD:AVE.toFixed(2)}}))
    mesh.frustumCulled=false
    mesh.layers.set(1)
    return mesh
  }
}
