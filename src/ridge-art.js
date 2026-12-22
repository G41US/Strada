// Passo Alto. The survey in ridge.js fixes the route; this file dresses it:
// tarmac, guard rails and signs from the mountain road, rock cuts, and the
// forest, which is only planted around the car.
import * as T from 'three'
import {ridge,ridgeY} from './ridge.js'
import {noise,random} from './route.js'
import {common} from './light.js'
import {vertex,shade} from './city-world.js'
import {surfaceMaterials} from './surface.js'
import {beam,real,realMaterial} from './real.js'
import {beamProfile} from './road-hardware.js'
import {Batch} from './road.js'
import {read} from './placards.js'
import {atlasSize,faces} from './sign-layout.js'
import {growth} from './nature.js'

const {min,max,sin,cos,hypot,abs,floor}=Math
const clamp=x=>max(0,min(1,x)),ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
export const SECTION=40 // rows, ten metres apart
// Distance from the centre line of each line of ground vertices.
export const cuts=[7.1,7.7,9.3,10.6,11.6,13,15,18,22,27,34,43,56,74,100,136,185,258]
const TAR=7.45

// Survey rows: position, right-hand vector, height and distance driven.
export const rows=[]
for(let i=1,d=0;i<ridge.length;i++){
  const a=ridge[i],b=ridge[i+1]??a,c=ridge[i-1]
  const len=hypot(b.x-a.x,b.z-a.z),count=i===ridge.length-1?1:Math.ceil(len/10)
  for(let j=0;j<count;j++){
    const t=j/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
    rows.push({x,z,y:ridgeY(z),d:d+len*t,k:min(1,(z-420)/600,max(0,(ridge.length-i-2-t)/6))})
  }
  d+=len
}
rows.forEach((r,i)=>{
  const a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)],len=hypot(b.x-a.x,b.z-a.z)
  r.rx=-(b.z-a.z)/len;r.rz=(b.x-a.x)/len
  r.yaw=Math.atan2(b.x-a.x,a.z-b.z)
})
// Ground above the road at a distance r on one side (1 right, -1 left).
export function slope(row,side,r){
  const {x,y,z,k}=row
  if(r<10.6)return r<TAR?-.04:-.012*(r-TAR)
  const open=clamp(-side*sin(z*.0014)*2)
  const peak=-k*open*32+k*(1-open)*(40+34*sin(z*.003-side*3)+13*cos(x*.01-side*2)+6*sin(z*.045))
  const line=[[10.6,-.05],[13,-.15],[32,k*(peak*.13-2)],[60+max(0,peak)*.42,peak],[164,peak*.43-21],[258,-y-75]]
  let i=1;while(i<line.length-1&&r>line[i][0])i++
  const [a,p]=line[i-1],[b,q]=line[i]
  let h=lerp(p,q,ease(a,b,r)*.55+clamp((r-a)/(b-a))*.45)
  // Where the road is cut into the hill, blasted rock stands behind the rail.
  const px=x+row.rx*side*r,pz=z+row.rz*side*r
  const cut=k*ease(8,34,peak)*(2.2+5.2*clamp(.5+.8*noise(z*.021,side*7)))
  h+=cut*ease(11.2,14.6+1.8*noise(z*.11,side*3),r)*(1-ease(30,72,r))
  const rough=k*ease(11,40,r)*(1-ease(200,258,r))
  return h+rough*(3.4*noise(px*.031,pz*.031)+1.5*noise(px*.09,pz*.09))+k*ease(11.4,15,r)*(1-ease(60,90,r))*.75*noise(px*.31,pz*.31)
}
export function groundAt(i,side,r){
  const row=rows[i];let c=1;while(c<cuts.length-1&&r>cuts[c])c++
  const g=(row.ground??={})[side]??=cuts.map(q=>slope(row,side,q))
  return lerp(g[c-1],g[c],clamp((r-cuts[c-1])/(cuts[c]-cuts[c-1])))
}
const at=(row,side,r,h)=>[row.x+row.rx*side*r,row.y+h,row.z+row.rz*side*r]

const soil=/*glsl*/`
uniform sampler2D schist;
uniform float damp;
${beam}
void main(){
  vec3 n=normalize(N);
  float r=vTone.x,dist=length(cameraPosition-P),near=1.-smoothstep(30.,110.,dist);
  vec2 q=P.xz,w=vec2(vTone.y+L.x*.13,L.y+r*.26);
  vec4 big=texture2D(fields,q*.0061),mid=texture2D(fields,q*.031),turf=texture2D(groves,q*.23);
  vec4 grit=texture2D(chip,q*.61),clod=texture2D(schist,q*.27);
  vec4 bed=texture2D(slate,w*.105),face=texture2D(schist,w*vec2(.31,.24)),far=texture2D(slate,w*.021);
  float detail=clod.b-.5,fine=(grit.b-.475)*near;
  float steep=smoothstep(.9,.7,n.y+.16*(bed.r-.5)+.14*(mid.r-.5));
  // Thin soil keeps to the ledges; the face between them is bare.
  steep*=.55+.45*smoothstep(.36,.62,bed.g*.6+far.r*.4);
  vec3 grass=mix(vec3(.105,.122,.036),vec3(.262,.292,.098),sat(turf.g*.75+big.r*.75-.36));
  grass=mix(grass,vec3(.247,.187,.092),smoothstep(.5,.74,mid.g*.55+clod.a*.45)*.6);
  grass*=.78+.62*turf.g;grass+=.12*detail+.17*fine;
  vec3 stone=mix(vec3(.175,.186,.196),vec3(.5,.45,.385),sat(.55*bed.a+.45*far.b+.4*(face.b-.5)));
  stone*=.55+.62*face.b+.3*bed.b;stone+=.26*fine;
  stone=mix(stone,vec3(.13,.15,.05)*(.7+.9*face.r),smoothstep(.54,.72,mid.b*.5+face.a*.5+.35*(n.y-.6))*.7);
  vec3 c=mix(grass,stone,steep);
  // Loose gravel along the tarmac, thinning into the grass.
  float edge=r+1.9*(mid.r-.5)+1.4*(clod.r-.5);
  vec3 gravel=vec3(.262,.243,.214)*(.72+.56*grit.b)+.2*detail;
  c=mix(c,gravel,(1.-smoothstep(8.5,10.4,edge))*.93);
  // The forest closes up beyond the planted trees.
  float wood=smoothstep(280.,620.,dist)*(1.-steep*.8)*smoothstep(12.,26.,r);
  c=mix(c,mix(vec3(.052,.074,.034),vec3(.118,.139,.055),turf.g*.6+mid.g*.4),wood*.85);
  c*=1.-damp*(.2+.1*steep);
  vec3 bump=vec3(grit.r-.5,0.,grit.g-.5)*near*.5+vec3(clod.r-.5,0.,clod.g-.5)*.55;
  bump=mix(bump,vec3(face.r-.5,bed.g-.5,face.g-.5)*1.7+vec3(far.g-.5)*.5,steep);
  n=normalize(n+bump-n*dot(bump,n));
  float sh=surfaceLight(P,normalize(N));
  vec3 light=ambientLight(n,P)+keyLight*(max(0.,dot(n,sun))+.13)*sh+headlight(P,n)*1.5;
  c*=light*(.82+.3*mid.b);
  c+=keyLight*sh*damp*steep*.05*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),30.);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Speed limits along the pass, and arrows round its tightest bends.
export const signs=[]
for(let i=130;i<rows.length-60;i+=260)signs.push({i,side:1,cell:5},{i:i+18,side:-1,cell:5,back:true})
const bend=i=>{
  const a=rows[max(0,i-6)],b=rows[min(rows.length-1,i+6)]
  return Math.atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))/(b.d-a.d)
}
for(let i=8;i<rows.length-8;i+=4){
  const turn=[i-5,i,i+5].map(bend).sort((a,b)=>abs(b)-abs(a))[0]
  if(abs(turn)<1/690)continue
  const side=turn>0?-1:1
  signs.push({i,side,cell:1,mirror:side<0},{i:i+1,side,cell:1,mirror:side>0,back:true})
}
function sign(b,world,{i,side,cell,back,mirror}){
  const row=rows[i];if(!row)return
  const face=faces[cell],kind=face.kind,yaw=row.yaw+(back?Math.PI:0)
  const p=at(row,side,10.75,groundAt(i,side,10.75)),co=cos(yaw),si=sin(yaw)
  const h=kind==='chevron'?1.35:2.15,{x,y,width,height,pad}=face
  const add=(name,dy,print,length)=>{
    const {vertices,main,detail}=read(name),first=b.pos.length/3
    let u=(x+pad)/atlasSize,du=(width-2*pad)/atlasSize
    const v=1-(y+height-pad)/atlasSize,dv=(height-2*pad)/atlasSize
    if(mirror){u+=du;du=-du}
    for(const a of vertices){
      const vy=length&&a.y<-.95?-length:a.y
      b.vertex(world([p[0]+co*a.x+si*a.z,p[1]+dy+vy,p[2]+si*a.x-co*a.z]),print?u+a.u*du:0,print?v+a.t*dv:0,a.tone)
    }
    for(const k of [...main,...detail])b.idx.push(first+k)
  }
  add(kind,h,true);add('post',h+.26,false,h+.7);add('base',0,false)
}
const zinc=[.302,.314,.322]
function rail(b,world,i,side){
  const A=rows[i],B=rows[i+1];if(!B)return
  const put=(row,r,h)=>world(at(row,side,r,h))
  for(let j=1;j<beamProfile.length;j++){
    const [l,h]=beamProfile[j-1],[k,z]=beamProfile[j],tone=j===6?[.178,.177,.167]:j===11?[.436,.438,.433]:zinc,r=9.86
    const v=b.vertex(put(A,r+l,h),2048+A.d,h,tone)
    b.vertex(put(A,r+k,z),2048+A.d,z,tone);b.vertex(put(B,r+k,z),2048+B.d,z,tone);b.vertex(put(B,r+l,h),2048+B.d,h,tone)
    b.quad(v,v+1,v+2,v+3)
  }
  for(let j=0;j<2;j++){
    const t=j/2,row={};for(const q of ['x','y','z','rx','rz'])row[q]=lerp(A[q],B[q],t)
    const a=A.yaw-.03
    b.box(put(row,9.99,.344),.128,.971,.096,a,zinc,.31)
    b.box(put(row,9.97,.79),.192,.042,.125,a,zinc,.74)
    if(!j&&i%2===0){
      b.box(put(row,9.95,.86),.03,.12,.11,a,[.033,.032,.03],.2)
      // Amber towards each driver's own side, white across the road.
      b.box(put(row,9.93,.86),.02,.075,.07,a,side>0?[.932,.874,.718]:[.93,.5,.12],2.09,.436)
    }
  }
}

// What grows where. Each site: x,y,z,scale,yaw,kind,shade,tint.
const SITE=8
const pines=['near0','near2','near1'],card={near0:'far3',near1:'far2',near2:'far7',near3:'far4'}
const heights={near0:25.4,near1:10.3,near2:18.5,near3:11.9,far0:26,far1:29.3,far2:18.2,far3:26,far4:24.5,far5:33.3,far6:25.8,far7:26}
export const kinds=[
  {near:'near0',far:'far3'},{near:'near2',far:'far7'},{near:'near1',far:'far2'},{near:'near3',far:'far4'},
  {far:'far0'},{far:'far5'},{far:'far6'},{far:'far1'}]
export function plant(section){
  const first=section*SECTION,last=min(rows.length-2,first+SECTION),rng=random(section*811+97),u=(a,b)=>a+(b-a)*rng()
  const trees=[],low=[],rocks=[]
  const put=(list,i,t,side,r,scale,kind,sink)=>{
    const A=rows[i],B=rows[i+1],h=lerp(groundAt(i,side,r),groundAt(i+1,side,r),t)
    const p=at({x:lerp(A.x,B.x,t),y:lerp(A.y,B.y,t),z:lerp(A.z,B.z,t),rx:A.rx,rz:A.rz},side,r,h-sink)
    list.push(...p,scale,u(0,6.283),kind,u(.74,1.12),u(.9,1.12))
  }
  for(const side of [-1,1]){
    const mid=rows[min(rows.length-1,first+SECTION/2)]
    for(let n=0;n<330;n++){
      const i=floor(u(first,last)),t=rng(),r=13.5+196*Math.pow(rng(),1.55),row=rows[i]
      if(row.k<.12)continue
      const open=clamp(-side*sin(row.z*.0014)*2),px=row.x+side*r*row.rx,pz=row.z+side*r*row.rz
      // Clearings, and a view across the valley on the open side.
      if(noise(px*.014,pz*.014)+.5*noise(px*.05,pz*.05)<-.34+.42*open*(r<70?1:.3))continue
      if(open>.4&&r<20)continue
      const wild=rng(),autumn=noise(px*.006+9,pz*.006)>.18&&wild<.33
      const kind=autumn?(r<60?3:rng()<.5?3:7):wild<.62?0:r>42&&wild<.86?4+floor(rng()*3):wild<.84?1:2
      const tall=kind===2?u(4.5,9.5):kind===3?u(8,14):kind===7?u(12,18):u(12,23)
      put(trees,i,t,side,r,tall,kind,.35)
    }
    // Boulders along the foot of the cut and scattered up the slope.
    for(let n=0;n<74;n++){
      const i=floor(u(first,last)),t=rng(),foot=rng()<.6,r=foot?u(11.5,14.5):u(15,64),row=rows[i]
      if(row.k<.08)continue
      const steep=groundAt(i,side,16)-groundAt(i,side,11.6)
      const s=(foot?u(.35,1.1):u(.5,1.9))*(steep>2.5&&rng()<.5?1.9:1)
      if(noise(row.z*.02,side*r*.1)<-.3)continue
      // Stones come to rest on ledges, not halfway up a face.
      const lies=r+s*.5,lean=(groundAt(i,side,lies+s)-groundAt(i,side,lies-s*.8))/(1.8*s)
      if(abs(lean)>.75)continue
      put(rocks,i,t,side,lies,s,0,s*(.2+.5*abs(lean)))
    }
    for(let n=0;n<2100;n++){
      const i=floor(u(first,last)),t=rng(),r=8.6+13*Math.pow(rng(),1.5),row=rows[i],px=row.x+side*r*row.rx,pz=row.z+side*r*row.rz
      const patch=noise(px*.11,pz*.11),pick=rng()
      if(r<9.9&&(patch<.05||pick>.7))continue
      const kind=pick<.62?12:pick<.68?15:pick<.86?11:pick<.9?14:pick<.92?13:pick<.96?'bush1':'bush2'
      if((kind===14||kind[0])&&r<11)continue
      put(low,i,t,side,r,kind==='bush1'?u(.25,.75):kind==='bush2'?u(.35,.9):kind===14?u(.6,1.4):kind===12?u(.3,.75):u(.35,.9),kind==='bush1'?21:kind==='bush2'?22:kind,.05)
    }
  }
  return {trees:Float32Array.from(trees),low:Float32Array.from(low),rocks:Float32Array.from(rocks)}
}

const Y=new T.Vector3(0,1,0)
class Crowd{
  constructor(root,geometry,material,count,{layer=5,depth}={}){
    this.mesh=new T.InstancedMesh(geometry,material,count)
    this.mesh.frustumCulled=false;this.mesh.count=0
    this.mesh.setColorAt(0,new T.Color(1,1,1))
    this.mesh.layers.set(layer)
    root.add(this.mesh)
    if(depth){
      // A leaf-shaped shadow, drawn only for the sun.
      this.shadow=new T.InstancedMesh(geometry,depth,1)
      this.shadow.instanceMatrix=this.mesh.instanceMatrix
      this.shadow.frustumCulled=false;this.shadow.count=0
      this.shadow.layers.set(20)
      root.add(this.shadow)
    }
  }
}

export class Ridge{
  constructor(u,handheld=false){
    this.root=new T.Group();this.root.name='Passo Alto'
    this.u=u;this.lite=handheld;this.tiles=[];this.built=new Map();this.plants=new Map();this.crowds={}
    this.last=new T.Vector3(1e9,0,0)
    this.reach=handheld?430:640
  }
  build(){
    const {u,root}=this,fresh=surfaceMaterials(u)
    root.updateMatrixWorld(true)
    const v=new T.Vector3()
    this.world=p=>v.fromArray(p).applyMatrix4(root.matrixWorld)
    this.hard=fresh.hard;this.sign=fresh.sign
    // The mountain road's tarmac, its lanes widened to this road.
    const tar=fresh.road
    tar.fragmentShader=tar.fragmentShader.replace('boundary=3.937','boundary=6.35').replace('curbDistance=lane-4.588','curbDistance=lane-7.2')
      .replace('smoothstep(8.,48.,q.y)','smoothstep(16.,95.,q.y)').replace('lane*3.59','lane*2.02').replace('abs(coord.x)-4.21','abs(coord.x)-7.')
    // Beams catch the rail as well as the road.
    this.hard.fragmentShader=this.hard.fragmentShader.replace('void main(){','uniform float lampsOn;'+beam+'void main(){')
      .replace(/gl_FragColor=(?=[^;]*;\s*}\s*$)/,'c+=(paint*.7+.12)*headlight(P,n)*.8;gl_FragColor=')
    const earth=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:common+shade+soil})
    const n=cuts.length
    for(let s=0;s*SECTION<rows.length-1;s++){
      const a=s*SECTION,b=min(rows.length-1,a+SECTION),pos=[],tone=[],idx=[]
      for(const side of [-1,1]){
        for(let i=a;i<=b;i++)for(let c=0;c<n;c++){
          pos.push(...at(rows[i],side,cuts[c],groundAt(i,side,cuts[c])));tone.push(cuts[c],rows[i].d,0,0)
        }
      }
      const rowsHere=b-a+1
      for(let half=0;half<2;half++)for(let i=0;i<rowsHere-1;i++)for(let c=0;c<n-1;c++){
        const p=half*rowsHere*n+i*n+c,q=[p,p+n,p+1,p+1,p+n,p+n+1]
        idx.push(...(half?q.reverse():q))
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('tone',new T.Float32BufferAttribute(tone,4))
      g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
      const land=new T.Mesh(g,earth);root.add(land)
      const p=[],uv=[],nor=[],face=[],across=[-TAR,-2.5,2.5,TAR],up=new T.Vector3()
      for(let i=a;i<=b;i++){
        const r=rows[i],f=rows[min(rows.length-1,i+1)],e=rows[max(0,i-1)],grade=(f.y-e.y)/max(1,f.d-e.d)
        for(const l of across){
          p.push(...this.world(at(r,1,l,0)).toArray());uv.push(l,r.d)
          up.set(-grade*sin(r.yaw),1,grade*cos(r.yaw)).normalize().transformDirection(root.matrixWorld);nor.push(...up.toArray())
        }
        if(i<b)for(let c=0;c<3;c++){const k=(i-a)*4+c;face.push(k,k+1,k+4,k+1,k+5,k+4)}
      }
      const road=new T.BufferGeometry()
      road.setAttribute('position',new T.Float32BufferAttribute(p,3));road.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      road.setAttribute('normal',new T.Float32BufferAttribute(nor,3));road.setAttribute('tone',new T.Float32BufferAttribute(new Float32Array(p.length),3))
      road.setIndex(face)
      const lane=new T.Mesh(road,tar);lane.layers.set(1);lane.frustumCulled=false;root.add(lane)
      this.tiles.push({land,lane,center:g.boundingSphere.center.clone(),x:rows[floor((a+b)/2)].x,z:rows[floor((a+b)/2)].z})
    }
    this.root.userData.sections=this.tiles.length
    this.forest().catch(e=>console.warn('forest',e))
  }
  // The lake survey has hills of its own; keep them out of the pass.
  carve(lake){
    const w=new T.Vector3(),first=rows[0].z
    for(const m of lake.children){
      if(!m.name.startsWith('Lago /'))continue
      const p=m.geometry.attributes.position,full=p.array.slice();let cut=false
      for(let k=0;k<p.count;k++){
        if(p.getY(k)<4)continue
        this.root.worldToLocal(w.fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld))
        if(w.z>rows.at(-1).z+900||w.z< -900)continue
        // Rows run north; the last kilometre swings east, so try all of it.
        let near=0,far=rows.length-1
        while(near<far){const mid=(near+far)>>1;rows[mid].z<w.z?near=mid+1:far=mid}
        let gap=Infinity,y=0
        const test=j=>{const r=rows[j];if(!r)return;const d=hypot(r.x-w.x,r.z-w.z);if(d<gap){gap=d;y=r.y}}
        for(let j=-60;j<=60;j+=6)test(near+j)
        for(let j=rows.length-160;j<rows.length;j+=5)test(j)
        // Ponente island keeps the same clear view.
        const isle=hypot(max(0,abs(w.x+1110)-500),max(0,abs(w.z)-420))
        if(isle<gap){gap=isle;y=0}
        const top=y-160+max(0,gap-330)*.42
        if(w.y>top){p.setY(k,p.getY(k)-(w.y-top));cut=true}
      }
      if(cut)(this.hills??=[]).push({p,full,low:p.array.slice()}),p.array.set(full)
    }
  }
  // They stand at full height again when seen from the coast road.
  lower(on){
    if(on===this.lowered||!this.hills)return
    this.lowered=on
    for(const {p,full,low} of this.hills){p.array.set(on?low:full);p.needsUpdate=true}
  }
  async forest(){
    const {u,root}=this,many=this.lite?.55:1
    const [wood,stone]=await Promise.all([real('Forest'),real('Rock')])
    const reach=this.reach
    const crowd=(name,o,range,swap,count,shadow)=>{
      const list=[];o.traverse(m=>{if(m.isMesh)list.push(m)})
      this.crowds[name]=list.map(m=>{
        const cut=m.material.uniforms.cut.value,map=m.material.uniforms.map
        const mat=realMaterial({side:cut?T.DoubleSide:T.FrontSide,defines:{REACH:1,PLAIN:1}},{map,cut:{value:cut},reach:{value:new T.Vector4(...range)},swap:{value:swap}})
        return new Crowd(root,m.geometry,mat,Math.ceil(count*many),{depth:shadow&&new T.MeshDepthMaterial({map:cut?map.value:null,alphaTest:cut,side:T.DoubleSide})})
      })
    }
    this.split=this.lite?60:95
    const s=this.split
    for(const k of ['near0','near1','near2','near3'])crowd(k,wood.parts[k],[-2,-1,s-16,s],0,170,true)
    for(const k of ['far0','far1','far2','far3','far4','far5','far6','far7'])
      crowd(k,wood.parts[k],['far2','far3','far4','far7'].includes(k)?[s-16,s,reach-90,reach]:[-2,-1,reach-90,reach],1,900,false)
    crowd('rock',stone.scene,[-2,-1,250,300],0,900,true)
    crowd('bush1',wood.parts.bush1,[-2,-1,62,82],0,220,false);crowd('bush2',wood.parts.bush2,[-2,-1,62,82],0,220,false)
    this.crowds[21]=this.crowds.bush1;this.crowds[22]=this.crowds.bush2;delete this.crowds.bush1;delete this.crowds.bush2
    for(const id of [11,12,13,14,15]){
      const g=growth(id),info=g.attributes.info,color=new Float32Array(info.count*4)
      for(let i=0;i<info.count;i++)color.set([.95,.95,.95].map(c=>c*(.3+.45*min(1,info.getY(i)))).concat(.02),i*4)
      g.setAttribute('color',new T.BufferAttribute(color,4))
      const far=this.lite?44:70
      const mat=realMaterial({side:T.DoubleSide,defines:{REACH:1,PLAIN:1}},{map:u.botany,cut:{value:.42},reach:{value:new T.Vector4(-2,-1,far-18,far)},swap:{value:0}})
      this.crowds[id]=[new Crowd(root,g,mat,Math.ceil(1500*many))]
    }
    this.last.x=1e9
    this.ready=true
  }
  near(x,z,range){
    const list=[]
    this.tiles.forEach((t,i)=>{if(hypot(t.x-x,t.z-z)<range+230)list.push(i)})
    return list
  }
  detail(i){
    const hard=new Batch(),sign_=new Batch(),a=i*SECTION
    for(let j=a;j<min(rows.length-1,a+SECTION);j++)for(const side of [-1,1])rail(hard,this.world,j,side)
    for(const q of signs)if(q.i>=a&&q.i<a+SECTION)sign(sign_,this.world,q)
    const meshes=[]
    for(const [b,m] of [[hard,this.hard],[sign_,this.sign]]){
      const p=b.packet();if(!p)continue
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(p.position,3));g.setAttribute('normal',new T.BufferAttribute(p.normal,3))
      g.setAttribute('uv',new T.BufferAttribute(p.uv,2));g.setAttribute('tone',new T.BufferAttribute(p.tone,3))
      g.setAttribute('enamel',new T.BufferAttribute(new Float32Array(p.position.length/3*4),4))
      g.setIndex(new T.BufferAttribute(p.index,1))
      const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;this.root.add(mesh);meshes.push(mesh)
    }
    return meshes
  }
  // x, z: the car in city coordinates.
  update(x,z){
    if(!this.root.visible)return
    for(const t of this.tiles)t.lane.visible=t.land.visible=hypot(t.x-x,t.z-z)<4200
    if(hypot(this.last.x-x,this.last.z-z)<7)return
    this.last.set(x,0,z)
    const close=this.near(x,z,this.lite?420:620)
    for(const i of close)if(!this.built.has(i))this.built.set(i,this.detail(i))
    for(const [i,list] of this.built)if(!close.includes(i)){for(const m of list){m.removeFromParent();m.geometry.dispose()}this.built.delete(i)}
    if(!this.ready)return
    const local=this.near(x,z,this.reach)
    for(const i of this.plants.keys())if(!local.includes(i))this.plants.delete(i)
    for(const list of Object.values(this.crowds))for(const c of list)c.mesh.count=0
    const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),col=new T.Color()
    const add=(name,a,k,scale,flat=1,light=1.45)=>{
      m.compose(p.set(a[k],a[k+1],a[k+2]),q.setFromAxisAngle(Y,a[k+4]),s.set(scale,scale*flat,scale))
      const b=a[k+6],t=a[k+7]
      for(const {mesh} of this.crowds[name]){
        if(mesh.count>=mesh.instanceMatrix.count)continue
        mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,col.setRGB(b*t,b,b*(2-t)).multiplyScalar(light))
      }
    }
    const far=(this.lite?44:70)+8
    for(const i of local){
      let g=this.plants.get(i);if(!g)this.plants.set(i,g=plant(i))
      const {trees,rocks,low}=g,step=this.lite?2:1
      for(let k=0;k<trees.length;k+=SITE*step){
        const d=hypot(trees[k]-x,trees[k+2]-z);if(d>this.reach+8)continue
        const kind=kinds[trees[k+5]],tall=trees[k+3]
        if(kind.near&&d<this.split+16)add(kind.near,trees,k,tall/heights[kind.near])
        if(!kind.near||d>this.split-34)add(kind.far,trees,k,tall/heights[kind.far])
      }
      for(let k=0;k<rocks.length;k+=SITE)if(hypot(rocks[k]-x,rocks[k+2]-z)<310)add('rock',rocks,k,rocks[k+3],.8+.5*rocks[k+6])
      for(let k=0;k<low.length;k+=SITE*step)if(hypot(low[k]-x,low[k+2]-z)<far)add(low[k+5],low,k,low[k+3],1,low[k+5]>20?1.5:low[k+5]===14||low[k+5]===15?.6:1)
    }
    for(const list of Object.values(this.crowds))for(const {mesh,shadow} of list){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
      if(shadow)shadow.count=mesh.count
    }
  }
}
