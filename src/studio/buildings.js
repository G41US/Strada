import {kit,ink,iron,steel,wood,white,blue,green,cyan,red,glass,brass} from './kit.js'
import {coupe} from './coupe.js'
import {prop} from './props.js'
import {names} from './quarter.js'
const accents=[0xe49846,0x994e34,0x2c6467,red,0x9f3830,0x326d90,0x21987d,0x285284,0x885577,0xe39336]
export function venue(id,lite=false,only='all'){
 const K=kit(undefined,lite),{box:B,cyl:C,rod:R,label:L,child,root}=K,c=accents[id],home=id===1||id===2
 const item=(i,x,z,a=0,y=.04)=>{const k=child(x,y,z);k.root.rotation.y=a;prop(i,k);return k.root}
 const sides=[-1,1],floors=[1,1,4,1,1,2,3,2,2,1][id]
 root.name=names[id]
 if(only!=='inside'){
  const top=K.child(0,0,0,'Roof')
  for(let f=1;f<floors;f++){
   const y=f*4
   top.box(0,y+2,0,20,4,14,white)
   for(let j=-2;j<=2;j++){
    top.box(j*3.83,y+1.98,7.06,3.06,2.65,.16,iron)
    for(const a of sides)top.box(j*3.83+a*.734,y+1.96,7.16,1.39,2.46,.055,0x386078)
    if(id===2){
     top.box(j*3.83,y+.12,7.61,3.63,.22,1.55,steel)
     top.box(j*3.83,y+.79,8.34,3.56,1.08,.06,glass,'window')
     top.box(j*3.83,y+1.33,8.34,3.64,.07,.085,iron)
     for(let i=-1;i<=1;i++)top.box(j*3.83+i*1.75,y+.79,8.34,.068,1.15,.075,iron)
    }
   }
   for(const a of sides)for(let j=-1;j<=1;j++)top.box(a*10.04,y+2,j*4,.13,2.41,2.67,iron)
  }
  top.box(0,floors*4+.14,0,20.8,.31,14.8,iron)
  if(id===1)for(const a of sides)top.box(0,5.48,a*3.68,21,.3,8.21,c).rotation.x=a*.32
  else for(const a of sides)top.box(a*6,floors*4+.85,-3,2,1.2,2.75,steel)
  B(0,-.08,0,20.5,.21,14.5,home?0xcdad86:0xa9b4ae)
  B(0,2,-7,20,4,.28,white)
  for(const a of sides){
   B(a*10,2,0,.28,4,14,home?0xdec6a1:0xe3e0d5)
   B(a*5.6,1.65,7,8.8,3.3,.09,glass,'window')
   for(let j=0;j<5;j++)B(a*(1.2+j*2.2),1.65,7,.095,3.34,.18,ink)
   B(a*5.6,.15,7,8.8,.3,.23,iron)
   for(let j=0;j<6;j++)B(a*(9.87-.161*j),1.68,7.18,.089,3.34,.27,home?wood:c)
  }
  B(0,3.795,7,20.5,.86,.63,ink);B(0,3.35,7.27,20.55,.082,.32,c,'light')
  L(names[id].toUpperCase(),0,3.792,7.335,Math.min(6.1,names[id].length*.48))
  if(id===6){B(-5,3.8,7.37,.53,.15,.09,red,'light');B(-5,3.8,7.37,.15,.55,.09,red,'light')}
  if(id===4||id===1)for(let i=0;i<33;i++)B((i-16)*.598,3.05,7.89,.6,.09,1.64,i%2?white:c).rotation.x=.245
  if(id===3||id===5)top.box(0,4.08,8.7,21,.22,4.66,c)
  for(const a of sides)for(let j=-1;j<=1;j++)B(a*5,3.91,j*4,6,.04,.19,0xffe5b3,'light')
 }
 if(only==='outside')return root
 for(let i=-4;i<=4;i++)B(i*2,.034,0,.019,.007,13.9,steel)
 B(0,1.07,-5.78,12,2.14,1.28,home?wood:iron)
 B(0,2.17,-5.78,12.08,.078,1.35,c)
 B(0,1.08,-5.105,6.9,1.55,.06,c)
 L(['STUDIO  01','SOLE','LOBBY','MARKET','CUCINA','DEPARTURES','RECEPTION','INFORMATION','GALLERIA','SERVICE'][id],0,1.13,-5.058,3.1)
 for(const k of sides){
  const x=k*5
  if(id===0||id===9){
   C(x,.134,0,2.96,.2,iron);C(x,.238,0,2.92,.03,c,'light')
   const g=child(x,.26,0,'Turntable')
   g.root.rotation.y=-k*.56
   if(!lite||k===1)coupe(g)
   else{g.root.scale.setScalar(1.53);prop(13,g)}
   if(id===9)for(const d of sides){B(x+1.75*d,1.69,0,.39,3.3,.46,c);B(x+1.75*d,1.74,0,.14,3.4,.56,iron)}
  }else if(home){
   if(k===1){
    B(x,.31,0,3,.58,4,wood);B(x,.79,0,2.94,.43,3.91,white,'',.18)
    B(x,1,1,3,.18,2.05,c,'',.09)
    for(const a of sides)B(x+a*.7,1.11,-1.36,1.25,.32,.79,white,'',.16)
    B(x,1,-2,3.1,2,.18,wood);B(x,1.18,-3.2,5.88,2.36,.18,white)
   }else{item(3,x,-2);item(16,x,1.2,Math.PI);item(17,x+1.3,.32);item(2,x+1.3,.32,0,.84)}
   B(x,1.1,-6.59,5,2.2,.55,white)
  }else if(id===3){
   for(const z of [-2,2])item(4,x,z,k*-.65)
   item(6,x+2,0)
  }else if(id===4){
   for(const z of [-1.85,1.85]){
    item(17,x,z)
    for(const a of sides){item(16,x+a*1.23,z,-a*Math.PI/2);C(x+a*.32,.85,z,.178,.026,white)}
    C(x,.99,z,.09,.3,c);C(x,1.23,z,.126,.22,green)
   }
  }else if(id===5){
   for(const z of [-2,0,2]){item(5,x-1,z);item(5,x+1,z)}
   B(x,2.98,-4.5,5,1.49,.1,ink);L(k<0?'A  01   /   16  30':'B  07   /   17  45',x,3,-4.42,3.4,cyan)
  }else if(id===6){
   for(const z of [-1.72,1.72]){
    B(x,.49,z,2.54,.73,1.12,steel);B(x,.94,z,2.65,.24,1.22,white,'',.1)
    B(x-.94,1.14,z,.63,.22,1,0xbae1e3,'',.09);B(x+.65,1.07,z,1.35,.07,1.24,blue)
    R([x+1.59,.04,z],[x+1.59,2.34,z],.036,iron);B(x+1.59,2.06,z,.24,.41,.13,cyan)
   }
  }else if(id===7){
   for(const z of [-2,1.3]){
    B(x,.45,z,3.72,.9,1,wood);item(2,x,z,Math.PI,.9);item(16,x,z+.95,Math.PI)
   }
   if(k>0)for(let j=0;j<15;j++)B(2.57+j*.33,1.72,-3.35,.05,3.44,.05,iron)
  }else{
   for(const z of [-2,0,2]){B(x,.6,z,4.4,1.12,1.08,steel);B(x,1.49,z,4.39,.69,1.08,glass,'window');B(x,1.84,z,4.45,.055,1.12,white)
    for(let i=-2;i<=2;i++)B(x+i*.8,1.35,z,.43,.38,.45,[red,brass,blue,green,wood][i+2],'paint',.08)}
  }
 }
 return root
}
