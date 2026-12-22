// Direct-only, opt-in ghost driving. RoadPair's race frames and the HTTP
// fallback keep their own format. Neither player can move the other's car.
export function convoyFrame(s,car,clock){
  if(!s.pair?.requested||!car)return
  const {x,y,z}=car.position
  const values=[Math.floor(clock),s.carId,x,y,z,car.rotation.x,car.rotation.y,car.rotation.z,s.vel,s.steer,s.brakeLight||0]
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
