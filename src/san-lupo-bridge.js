import * as T from 'three'
import {roadPoint,heading,bank} from './route.js'
import {eastGate,eastLand,eastX,approach,deck,gate,shore,quay,town,avenues,streets} from './san-lupo.js'

// Unbend the eight-arch viaduct at km 2.896 in survey space, before
// applying the new grade. Leave the original road and LOD buffers intact.
function spanPoint(t,dx,east){
  const end=east?eastLand.z:gate-484.5
  const z=gate+(end-gate)*t-.28/.96*dx*Math.max(0,(t-.92)/.08)
  return [east?eastX(gate+(end-gate)*t)+dx:approach+dx,deck(z),z]
}
export function viaduct(root,base,east=false){
  const source=root.getObjectByName('Viaduct 2896')
  const bridge=new T.Group(),p=new T.Vector3(),a=2896,b=3128
  bridge.name=east?'Ponte Levante':'Ponte San Lupo'
  const first=roadPoint(a),last=roadPoint(b)
  for(const mesh of source.children){
    const original=mesh.geometry,{position,packedNormal}=original.attributes
    const n=position.count,station=new Float32Array(n),offset=new Float32Array(n)
    const relY=new Float32Array(n),norm=packedNormal.clone()
    for(let i=0;i<n;i++){
      const x=position.getX(i)+mesh.position.x,y=position.getY(i)+mesh.position.y,z=position.getZ(i)+mesh.position.z
      let d=a+(z-first.z)*(b-a)/(last.z-first.z)
      for(let j=0;j<4;j++){
        roadPoint(d,0,0,p)
        d+=(x-p.x)*Math.sin(heading(d))-(z-p.z)*Math.cos(heading(d))
      }
      roadPoint(d,0,0,p)
      const c=Math.cos(heading(d)),s=Math.sin(heading(d))
      const u=c*(x-p.x)+s*(z-p.z)
      station[i]=(d-a)/(b-a)
      offset[i]=u
      relY[i]=y-p.y-bank(d)*u
      const nx=packedNormal.getX(i),nz=packedNormal.getZ(i)
      norm.setX(i,Math.round(c*nx+s*nz));norm.setZ(i,Math.round(-s*nx+c*nz))
    }
    for(let half=0;half<2;half++){
      const geo=new T.BufferGeometry(),points=new Float32Array(n*3)
      for(let i=0;i<n;i++){
        const t=(half+Math.max(0,Math.min(1,station[i])))*.5
        const [x,y,z]=spanPoint(t,offset[i],east)
        // Continue deep pier footings below the waterline.
        const h=relY[i]
        points.set([x,y+(h< -7?h*Math.max(1,(base+y+3)/26):h),z],3*i)
      }
      const idx=original.index.array,keep=[]
      for(let i=0;i<idx.length;i+=3){
        const j=idx[i],k=idx[i+1],l=idx[i+2]
        if(Math.max(station[j],station[k],station[l])<=0||Math.min(station[j],station[k],station[l])>=1)continue
        keep.push(j,k,l)
      }
      geo.setAttribute('position',new T.BufferAttribute(points,3))
      geo.setAttribute('packedNormal',norm)
      geo.setAttribute('finish',original.attributes.finish)
      geo.setIndex(keep)
      const span=new T.Mesh(geo,mesh.material)
      span.renderOrder=1
      bridge.add(span)
    }
  }
  return bridge
}

// Bake the carriageway into the existing wet asphalt pass. The centre
// dashes use the city shader's lane coordinate, the junctions stay bare.
export function roads(pos,uv,tone,damage,indices){
  function strip(point,len,segments,junction=false){
    for(let i=0;i<=segments;i++){
      const t=i/segments
      for(const side of [-1,1]){
        const [x,y,z]=point(side,t)
        pos.push(x,y,z);uv.push(side*7,len*t)
        tone.push(0,junction?-1:0,-42);damage.push(0,0,0,0)
      }
      if(i){
        const a=pos.length/3-4
        indices.push(a,a+1,a+2,a+1,a+3,a+2)
      }
    }
  }
  for(const east of [false,true])strip((side,t)=>spanPoint(t,side*4.44,east),east?gate-eastLand.z:484.5,244)
  const pt=(u,v)=>{const {x,z}=town(u,v);return [x,quay,z]}
  for(const v of streets){
    for(let i=0;i<avenues.length;i++){
      const u=avenues[i],next=avenues[i+1]
      strip((s,t)=>pt(u-5+t*10,v-s*5),10,1,true)
      if(next!==undefined)strip((s,t)=>pt(u+5+t*(next-u-10),v-s*5),next-u-10,1)
    }
  }
  for(const u of avenues)strip((s,t)=>pt(u+s*5,5+t*65),65,1)
  for(const u of [0,80])strip((s,t)=>pt(u+s*5,-12+t*7),7,1,true)
}

// Roadside direction plates use the same destinations as the pause menu.
export function directionSigns(){
  const group=new T.Group()
  const metal=new T.MeshBasicMaterial({color:0x777e80})
  const post=new T.CylinderGeometry(.064,.075,3.1,8)
  function sign(x,y,z,angle,label,sub){
    const cv=document.createElement('canvas')
    cv.width=768;cv.height=256
    const g=cv.getContext('2d')
    g.fillStyle='#0c4557';g.fillRect(0,0,768,256)
    g.strokeStyle='#faf5e1';g.lineWidth=8;g.strokeRect(10,10,748,236)
    g.fillStyle='#faf5e1';g.font='bold 88px Arial,sans-serif';g.textAlign='center'
    g.fillText(label,384,115,680)
    g.fillStyle='#f4d38b';g.font='bold 52px Arial,sans-serif';g.fillText(sub,384,202,680)
    const map=new T.CanvasTexture(cv)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const panel=new T.Mesh(new T.PlaneGeometry(3.9,1.3),new T.MeshBasicMaterial({map,toneMapped:false}))
    panel.position.set(x,y+2.6,z);panel.rotation.y=angle
    const pole=new T.Mesh(post,metal)
    pole.position.set(x,y+1.55,z)
    const back=new T.Mesh(panel.geometry,metal)
    back.position.copy(panel.position);back.rotation.y=angle+Math.PI
    group.add(pole,panel,back)
  }
  sign(approach+6.5,0,gate-1,0,'SAN LUPO','↑   500 m')
  sign(eastGate+6.5,0,gate-1,0,'LEVANTE','↑   San Lupo')
  const east=town(87,-8)
  sign(east.x,quay,east.z,Math.PI+.284,'PORTO SERA','↑   Levante')
  const q=town(-6.7,-8)
  sign(q.x,quay,q.z,Math.PI+.284,'PORTO SERA','↑   500 m')
  const p=town(5,86)
  sign(p.x,quay,p.z,.284,'SAN LUPO','Chiesa   ↑   A piedi')
  return group
}
