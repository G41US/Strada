import {kit,white,steel} from './kit.js'

// Fit the cable fans outside the existing 22 m deck and its rail collision line.
export function causeway(){
 const {root,rod,cyl}=kit(undefined,true)
 for(const side of [-1,1]){
  const z=side*11.64
  for(const x of [-40,40]){
   cyl(x,10,z,.83,34,steel,'',.49)
   cyl(x,27,z,.505,.38,0xff5827,'light')
   for(const sign of [-1,1])for(let i=1;i<=6;i++){
    rod([x,15+i*1.84,z],[x+sign*i*4.47,.56,side*11.1],.089,white)
   }
  }
  for(let j=-6;j<=6;j++)cyl(j*10,1.09,side*11,.13,.16,0xffdf92,'light')
 }
 return root
}
