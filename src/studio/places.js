import * as T from 'three'
import {kit,iron,white,steel,cyan,wood,brass} from './kit.js'

export function cascade(lite=false){
 const k=kit(undefined,lite),{add,box,cyl,ball}=k
 const rock=(x,y,z,w,h,d,c,a)=>add(new T.DodecahedronGeometry(1).scale(w,h,d).rotateY(a),c,x,y,z)
 box(0,-.36,0,26,.7,16,0x217f86,'paint')
 for(let i=-6;i<=6;i++){
  const x=i*1.77,h=3.65+.92*Math.sin(8*i)
  rock(x,h-1,-5,2.4,h+2,3.25,0x696c60,i)
  rock(x,2*h,-5,2.38,.66,3.03,0x5a773f,i)
  if(Math.abs(i)<2)continue
  for(const j of [0,1]){
   const y=1.5+Math.sin(i*17+j),z=j*3-1
   rock(x,.14,z,2.15,y,2.3,0x7d7767,j+i)
   if(j&&i%2)continue
   cyl(x,y+.62,z,.14,1.85,wood)
   for(let t=0;t<3;t++)cyl(x,y+1.82+.72*t,z,1.15-t*.19,2.42,0x234f37+t*0x081007,'',0,8)
  }
 }
 for(let i=-7;i<=7;i++){
  const x=.21*i,h=8.53+.15*Math.sin(i*7)
  box(x,h/2,-1.31,.232,h,.36,i%3?0x92dae8:0xcceef5,'paint').rotation.x=-.27
  ball(x,.13,.05+Math.cos(i)*.29,.62,.29+.14*Math.sin(i),.84,white)
 }
 for(let i=0;i<19;i++)ball(8*Math.sin(7*i),.01,1+i*.34,1,.018,.06,cyan)
 return k.root
}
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
export function span(tunnel=false){
 const {root,box,cyl,rod,add}=kit()
 box(0,0,0,12,.68,42,0x444c52)
 for(let i=-4;i<=4;i++)box(0,.35,i*4.5,.17,.02,2,white)
 for(const a of [-1,1]){
  box(a*4.94,.35,0,.15,.02,42,brass)
  box(a*5.55,.54,0,.9,.41,42,steel)
  if(tunnel){
   box(a*5.83,1.23,0,.49,2.03,42,iron)
   for(let i=-4;i<=4;i++)box(a*4.64,5.2,4.6*i,.22,.15,3,0xffd594,'light')
  }else{
   for(const b of [-1,1]){
    cyl(a*5.56,1.5,12*b,.58,19,steel,'',.32)
    box(0,-3.81,12*b,11.7,7,1.42,iron)
    for(let j=1;j<=5;j++)for(const d of [-1,1])
     rod([a*5.56,11-j*.54,12*b],[a*5.56,.77,12*b+d*j*1.76],.052,white)
   }
   rod([a*5.54,1.45,-21],[a*5.54,1.45,21],.069,steel)
   for(let i=-10;i<=10;i++)cyl(a*5.54,1.1,2*i,.052,.78,iron)
  }
 }
 if(tunnel){
  const ring=(z,r,d,c)=>add(new T.CylinderGeometry(r,r,d,32,1,true,0,Math.PI).rotateX(Math.PI/2).rotateZ(Math.PI/2),c,0,2,z)
  // Local cylinder along Z with its open half facing the roadway.
  for(let j=-7;j<=7;j++)ring(j*3,5.79,.24,steel).material.side=T.DoubleSide
  ring(0,5.94,42,0x747d82).material.side=T.DoubleSide
 }
 return root
}
