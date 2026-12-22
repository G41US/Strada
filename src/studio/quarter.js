export const avenue=-128
export const names=['Velo Motors','Casa Sole','Aurora Suites','Blu Service','Trattoria Uno','Sera Air','San Marco Clinic','Police Station','Galleria','Officina']
export const lots=names.map((name,i)=>({name,i,x:-952+31*(i%5),z:avenue+(i<5?-1:1)*22,dir:i<5?1:-1}))
// Real buildings are larger than their rooms: [half width left, right, back].
export const shells=[[11.9,11.9,7.5],[10.7,10.7,15.8],[13.5,13.5,7.7],[10.5,10.5,14.8],[11.5,11.5,7.7],[13.8,13.8,8],[13.6,13.6,9],[14.1,14.1,7],[12.8,10,7],[14.9,11.9,11.9]]
export const addresses=lots.map(l=>({name:l.name,x:l.x,z:l.z+l.dir*5.9,area:'city',kind:'studio',i:l.i}))
export const inQuarter=(x,z)=>x>-978&&x< -802&&Math.abs(z-avenue)<40
export function inside(p){
 if(!inQuarter(p.x,p.z))return
 return lots.find(l=>Math.abs(p.x-l.x)<10&&Math.abs(p.z-l.z)<7)
}
export function quarterHit(x,z,r,test,camera=false){
 if(!camera&&z< -370&&z> -410){
  check(-1090,-375,6.72,2.28)
  check(-1077,-380,3.42,1.2)
  check(-1210,-398,24,8)
  for(const k of [-1,1])check(-1210+k*7,-393,10,7)
 }
 if(!camera&&Math.abs(x+1540)<10&&Math.abs(z-70)<10){
  check(-1540,70,1.8,11.3);check(-1540,70,12.5,1.8)
 }
 if(!inQuarter(x,z))return
 if(!camera)for(const o of furniture)check(o.x,o.z,o.w,o.d)
 function check(a,b,w,d){
  const dx=x-a,dz=z-b,u=w/2+r-Math.abs(dx),v=d/2+r-Math.abs(dz)
  if(u<=0||v<=0)return
  if(u<v)test(a+Math.sign(dx)*w/2,z,Math.sign(dx)||1,0,u)
  else test(x,b+Math.sign(dz)*d/2,0,Math.sign(dz)||1,v)
 }
 for(const l of lots){
  if(Math.abs(x-l.x)>16||Math.abs(z-l.z)>18)continue
  const wall=(X,Z,w,d)=>check(l.x+X*l.dir,l.z+Z*l.dir,w,d)
  for(const k of [-1,1]){
   wall(k*10,0,.28,14)
   wall(k*5.6,7,8.8,.19)
   wall(k*5,0,5.9,6.8)
  }
  wall(0,-7,20,.28)
  const [left,right,back]=shells[l.i]
  if(left>10.3)wall(-(left+10)/2,(7-back)/2,left-10,7+back)
  if(right>10.3)wall((right+10)/2,(7-back)/2,right-10,7+back)
  if(back>7.3)wall(0,-(back+7)/2,20.2,back-7)
  if(l.i===1)for(const k of [-1,1])wall(k*4.2,8.1,5.4,2)
  wall(0,-5.75,12,1.32)
  if(r>.4)wall(0,7,2.4,.2)
 }
}

export const furniture=lots.flatMap(l=>[
 [l.i===5?10:5,-4,10,l.i===5?3.9:2,.64,'Sit'],
 [l.i===3?4:l.i%2?6:1,4,10,1.2,.92,l.i===3?'Refuel':l.i%2?'Buy soda':'Bank'],
 [8,8,10,.7,.7],
 ...([0,9].includes(l.i)?[[l.i?13:12,6,10,2.2,1]]:[])
].map(([id,X,Z,w,d,name])=>({id,x:l.x+l.dir*X,z:l.z+l.dir*Z,dir:l.dir,w,d,name})))
export function streetCamera(area,w,distance){
 if(area!=='city'||!inQuarter(w.x,w.z))return distance
 for(let d=.2;d<distance;d+=.15){
  let hit=false
  quarterHit(w.x-Math.sin(w.view)*d,w.z+Math.cos(w.view)*d,.15,()=>{hit=true},true)
  if(hit)return Math.max(.05,d-.22)
 }
 return distance
}
