// Direct-only, opt-in ghost driving. RoadPair's race frames and the HTTP
// fallback keep their own format. Neither player can move the other's car.
export function convoyFrame(s,car,clock){
  if(!s.pair?.requested||!car)return
  const ride=s.walker?.ride
  if(ride?.loan&&ride.rendered)car=ride.rendered
  const {x,y,z}=car.position
  const values=[Math.floor(clock),s.carId,x,y,z,car.rotation.x,car.rotation.y,car.rotation.z,ride?.speed??s.vel,ride?.steer??s.steer,s.brakeLight||0]
  return 'cv1'+JSON.stringify(values.map(x=>Math.round(x*1000)/1000))
}
export function receiveConvoy(s,data,clock){
  const pair=s.pair
  if(!pair||typeof data!=='string'||data.length>270||!data.startsWith('cv1'))return false
  let a
  try{a=JSON.parse(data.slice(3))}catch{return false}
  if(!Array.isArray(a)||a.length!==11||!a.every(Number.isFinite))return false
  const [stamp,id,x,y,z,pitch,yaw,roll,vel,steer,brake]=a
  if(Math.abs(stamp-clock)>4000||stamp<=(pair.friend?.stamp??-Infinity)||!Number.isInteger(id)||id<0||id>2||
    Math.abs(x)>6000||Math.abs(y)>5000||Math.abs(z)>32000||Math.max(Math.abs(pitch),Math.abs(roll))>2||
    Math.abs(yaw)>1e5||Math.abs(vel)>160||Math.abs(steer)>2||brake<0||brake>1)return false
  pair.friend={stamp,id,x,y,z,pitch,yaw,roll,vel,steer,brake,seen:performance.now()}
  if(pair.requested&&!pair.convoy){
    pair.convoy=true
    pair.peer.active=false
    pair.pending.length=0
    s.nearby.length=0;s.traffic.length=0
  }
  return true
}

// An optional second message keeps cv1 compatible with older private rooms.
// Share only coordinates, never a user-supplied label, route graph or save.
const areas=['road','city','neon','pad']
const vehicles=['','Courier','Freight','Recovery','Shuttle']
export function convoyInfo(s,target,clock){
  const pair=s.pair
  if(!pair?.convoy)return
  const p=s.walker??s,ride=p.ride
  const area=areas.indexOf(s.frame?.name??'road')
  const pin=pair.share&&target
  return 'cv2'+JSON.stringify([Math.floor(clock),area,area?p.x:0,area?p.z:0,
    Number(!!pair.suspended),pin?areas.indexOf(pin.area):-1,pin?pin.x:0,pin?pin.z:0,
    ride?.loan?vehicles.indexOf(ride.kind):0])
}
export function receiveInfo(s,data,clock){
  const pair=s.pair
  if(!pair?.convoy||typeof data!=='string'||!data.startsWith('cv2')||data.length>240)return false
  let a
  try{a=JSON.parse(data.slice(3))}catch{return false}
  if(!Array.isArray(a)||a.length!==9||!a.every(Number.isFinite))return false
  const [stamp,i,x,z,paused,j,px,pz,k]=a
  if(Math.abs(stamp-clock)>4000||stamp<=(pair.info?.stamp??-Infinity)||
    !Number.isInteger(i)||!areas[i]||!Number.isInteger(j)||j< -1||j>=areas.length||
    ![0,1].includes(paused)||!Number.isInteger(k)||k<0||k>=vehicles.length||
    Math.max(Math.abs(x),Math.abs(z),Math.abs(px),Math.abs(pz))>40000)return false
  pair.info={stamp,area:areas[i],x,z,paused,kind:vehicles[k],seen:performance.now(),
    pin:j<0?null:{area:areas[j],x:px,z:pz}}
  return true
}
