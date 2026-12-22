import * as T from 'three'
import {kit,ink,iron,steel,white,red,brass,glass} from './kit.js'
import {prop} from './props.js'
export function coupe(K=kit()){
 const {root,add,box:B,rod:R,child,lite}=K
 const paint=0xb63420
 function loft(rows,c,k,body=false){
  const pos=[],indices=[]
  rows.forEach(([z,w,b,y,r],i)=>{
   const shape=[[-w*.9,b],[-w,b+.1],[-w,y-.09],[-w*.8,y],[-w*.46,r],[0,r+.02],[w*.46,r],[w*.8,y],[w,y-.09],[w,b+.1],[w*.9,b]]
   for(const [x,h] of shape)pos.push(x,h,z)
   if(i)for(let j=0;j<11;j++){// Leave open door sills, the seat well and the two window apertures.
    if(body&&z>-.74&&z<.9&&j!==10)continue
    if(k==='window'&&(j===10||i>1&&i<4&&[0,1,8,9].includes(j)))continue
    const a=(i-1)*11+j,b=(i-1)*11+(j+1)%11;indices.push(a,a+11,b,b,a+11,b+11)}
  })
  for(let i=1;i<10;i++){const a=(rows.length-1)*11;indices.push(0,i,i+1,a,a+i+1,a+i)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals()
  const o=add(g,c,0,0,0,k);o.material.side=T.DoubleSide
 }
 loft([[-2.22,.84,.22,.8,.84],[-2,.99,.16,.93,.94],[-1.37,1,.16,1,.96],[-.74,.92,.14,.86,.92],[.18,.91,.14,.84,.88],[.82,.93,.14,.863,.875],[1.3,.99,.16,.9,.84],[1.92,.95,.17,.77,.7],[2.21,.78,.19,.59,.59]],paint,'paint',true)
 loft([[-1.63,.76,.83,.965,.98],[-.72,.731,.85,1.288,1.36],[-.14,.72,.85,1.295,1.36],[.32,.738,.84,1.23,1.29],[1.04,.84,.8,.91,.92]],glass,'window')
 loft([[-.76,.633,1.266,1.295,1.38],[-.12,.637,1.28,1.312,1.39],[.298,.631,1.24,1.26,1.32]],ink,'paint')
 for(const k of [-1,1]){
  R([k*.8,.872,1.04],[k*.59,1.29,.24],.041,ink)
  R([k*.75,.91,-1.51],[k*.59,1.31,-.68],.072,paint,'paint')
  R([k*.793,.86,-.51],[k*.62,1.33,-.51],.036,ink)
  B(k*.931,.198,0,.077,.12,1.92,ink)
  const door=child(k*.932,.57,.82,'Door'+k)
  door.box(0,-.028,-.78,.079,.625,1.55,paint,'paint',.027)
  door.box(-k*.058,-.012,-.78,.056,.48,1.46,ink,'',.026)
  door.box(-k*.121,.064,-.67,.12,.05,.51,iron,'',.017)
  door.box(-k*.097,.29,-.78,.21,.044,1.55,iron,'',.02)
  R([k*.87,.898,.84],[k*.63,1.29,.28],.038,ink)
  R([k*.65,1.29,.28],[k*.63,1.31,-.69],.027,ink)
  B(k*.44,.57,-.752,.91,.63,.051,ink)
  B(k*.44,.57,.825,.91,.63,.051,ink)
  door.box(k*.045,.183,-1.22,.03,.03,.21,steel,'metal')
  door.box(k*.104,.42,-.165,.21,.1,.17,ink,'paint',.038)
  door.box(k*.124,.432,-.252,.146,.064,.013,steel,'metal')
  for(const z of [-1.39,1.37]){
   const w=child(k*.981,0,z,'Rim')
   w.root.rotation.y=k*Math.PI/2
   prop(20,w);w.root.scale.setScalar(1.03)
   B(k*.88,.351,z,.258,.565,.59,ink,'',.12)
  }
  const seat=child(k*.39,.198,-.23)
  seat.root.scale.setScalar(.79);prop(16,seat)
  B(k*.39,1.087,-.495,.354,.196,.135,ink,'',.055)
  const lamp=child(k*.584,.519,2.22)
  lamp.root.rotation.y=.195*k
  lamp.box(0,0,0,.442,.144,.09,ink,'',.04)
  lamp.box(0,.03,.05,.387,.026,.022,white,'light',.012)
  for(const d of [-1,1])lamp.ball(d*.102,-.013,.044,.066,.026,.021,white,'light')
  B(k*.673,.306,2.219,.256,.126,.08,ink,'',.025)
  for(const z of [-1.39,1.37]){
   const f=add(new T.TorusGeometry(.437,.034,6,26,Math.PI),ink,k*.996,.386,z)
   f.rotation.y=k*Math.PI/2
  }
  R([k*.34,.62,2.131],[k*.51,.889,1.055],.016,paint,'paint')
  B(k*.495,.712,-2.219,.69,.055,.05,red,'light')
  B(k*.584,.223,-2.233,.25,.108,.09,iron,'metal',.041)
 }
 B(0,.26,0,1.79,.17,1.6,ink)
 B(0,.46,0,.205,.274,1.58,iron,'',.06)
 B(0,.31,2.221,.97,.201,.064,ink,'',.05)
 for(let i=-7;i<=7;i++)B(i*.058,.31,2.255,.017,.179,.016,iron)
 B(0,.525,2.217,.12,.045,.02,brass,'metal')
 B(0,.16,2.112,1.65,.049,.24,ink)
 B(0,.94,.46,1.36,.15,.36,iron,'',.07)
 K.loop(-.38,1.028,.214,.16,.021,ink).rotation.x=-.31
 B(0,1.073,.34,.283,.14,.028,0x3585a3,'light')
 B(0,.956,-2.05,1.8,.045,.183,ink)
 if(!lite)K.label('V E L O R A',0,.598,-2.235,.54).rotation.y=Math.PI
 return root
}
