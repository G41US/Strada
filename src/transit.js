// The island shuttle stops outside Marina, Lido, the hangars and cargo.
const stops=[[-728,-253],[-1080,-253],[-1494,0],[-1080,253],[-731,253]]
const corners=[[-705,-253],[-1494,-253],[-1494,253],[-705,253]]
const points=[]
for(let i=0;i<4;i++){
  const [x,z]=corners[i],prev=corners[(i+3)%4],next=corners[(i+1)%4]
  for(let j=0;j<=8;j++){
    const t=j/8,u=1-t
    points.push([x+16*(Math.sign(prev[0]-x)*u*u+Math.sign(next[0]-x)*t*t),
      z+16*(Math.sign(prev[1]-z)*u*u+Math.sign(next[1]-z)*t*t),false])
  }
  for(const [a,b] of stops){
    if((z===b&&z===next[1])||(x===a&&x===next[0]))points.push([a,b,true])
  }
}
// Rolling radius in metres.
export const tyre={Courier:.32,Freight:.36,Recovery:.36,Shuttle:.57}
export function fleet(){
  return ['Shuttle','Freight','Courier','Recovery'].map((kind,i)=>{
    const index=[9,21,30,11][i],p=points[index]
    return {kind,x:p[0],z:p[1],index,yaw:0,hold:i===0?12:0,speed:0,spin:0,
      radius:[1.3,1.2,.42,1.05][i],probes:[[-4.85,-2.43,0,2.43,4.85],[-1.85,0,1.85],[-.6,0,.6],[-1.8,0,1.8]][i]}
  })
}
export function updateFleet(list,s,dt){
  for(const v of list){
    if(v.loan)continue
    const next=(v.index+1)%points.length,[x,z,stop]=points[next]
    const d=Math.hypot(x-v.x,z-v.z),yaw=Math.atan2(x-v.x,v.z-z)
    const fx=Math.sin(yaw),fz=-Math.cos(yaw)
    const ahead=o=>{
      const dx=o.x-v.x,dz=o.z-v.z,forward=dx*fx+dz*fz
      return forward>0&&forward<10+v.speed*.8&&Math.abs(dx*fz-dz*fx)<2.45
    }
    v.hold=Math.max(0,v.hold-dt)
    const block=s.frame?.name==='city'&&(ahead(s)||s.walker&&!s.walker.ride&&ahead(s.walker))||list.some(o=>o!==v&&(!o.area||o.area==='city')&&ahead(o))
    const waiting=v.kind==='Shuttle'&&stop
    const max=waiting?Math.min(13,Math.sqrt(7*d)):d<15&&!stop?8:14
    v.speed=block||v.hold?Math.max(0,v.speed-9*dt):Math.min(max,v.speed+2.7*dt)
    v.yaw+=Math.atan2(Math.sin(yaw-v.yaw),Math.cos(yaw-v.yaw))*Math.min(1,10*dt)
    const step=Math.min(d,v.speed*dt)
    v.x+=step*fx;v.z+=step*fz;v.spin+=step/tyre[v.kind]
    if(d-step<.025){
      v.index=next;v.x=x;v.z=z
      if(waiting){v.hold=9;v.speed=0}
    }
  }
}

// Parked loan vehicles stay where the player leaves them for this session.
// The scheduled fleet keeps its own route and never gets commandeered.
export const depot={name:'Marina motor pool',x:-732,z:-257.5}
const specs=[
  ['Courier','Motorcycle',34,6.4,1.34],
  ['Freight','Box truck',24,3.2,3.35],
  ['Recovery','Tow truck',23,3.6,3.16],
  ['Shuttle','Bus',20,2.5,6.63]
]
export function loans(){
  const pool=fleet()
  return specs.map(([kind,label,limit,power,base],i)=>({
    ...pool.find(v=>v.kind===kind),label,limit,power,base,loan:true,area:'city',
    x:depot.x+9-6*i,z:-284,yaw:Math.PI,hold:0,steer:0,lean:0
  }))
}
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const approach=(x,target,step)=>x+clamp(target-x,-step,step)
export function nearLoan(w,v){
  const dx=w.x-v.x,dz=w.z-v.z
  return Math.abs(dx*Math.cos(v.yaw)+dz*Math.sin(v.yaw))<v.radius+1.65&&
    Math.abs(dx*Math.sin(v.yaw)-dz*Math.cos(v.yaw))<v.probes.at(-1)+1.45
}
export function hitsOwner(s,x,z,r){
  const dx=x-s.x,dz=z-s.z,fx=Math.sin(s.yaw),fz=-Math.cos(s.yaw)
  const u=clamp(dx*fx+dz*fz,-1.4,1.4)
  return Math.hypot(dx-fx*u,dz-fz*u)<r+(s.car?.edge??1)
}
// Engine note for a loan vehicle: five gears, a revvy bike, slow diesels.
export function loanEngine(v,packet){
  const s=Math.abs(v.speed),x=Math.min(4.99,s/v.limit*5),bike=v.kind==='Courier'
  packet[0]=(bike?1450:720)+(x<1?x:.42+.58*(x%1))*(bike?4300:1350)
  packet[1]=v.gas||0;packet[2]=(v.gas||0)*.8;packet[3]=s/65
  packet[4]=packet[6]=packet[7]=packet[11]=packet[12]=packet[17]=0
  packet[9]=packet[10]=1;packet[13]=v.speed<0?1:0
}
const hit={}
export function motion(v,input,dt){
  const gas=clamp(input.moveZ||0,-1,1),turn=clamp(input.moveX||0,-1,1)
  const bike=v.kind==='Courier',braking=v.speed*gas<0
  v.gas=braking?0:Math.abs(gas)
  const goal=braking?0:gas*(gas<0?5:v.limit)
  v.speed=approach(v.speed,goal,(braking?10:gas?v.power:3.8)*dt)
  v.steer=approach(v.steer,turn*(bike?.52:.65)/(1+.009*v.speed*v.speed),dt*2.3)
  const step=v.speed*dt,rate=v.speed*Math.tan(v.steer)/v.base
  v.lean=bike?approach(v.lean,-clamp(Math.atan(rate*v.speed/9.81),-.52,.52),dt*2):0
  v.spin+=step/tyre[v.kind]
  return {step,yaw:v.yaw+rate*dt}
}
export function driveLoan(s,v,input,dt){
  const {step,yaw}=motion(v,input,dt)
  const x=v.x+Math.sin(yaw)*step,z=v.z-Math.cos(yaw)*step
  for(const n of v.probes){
    const a=x+Math.sin(yaw)*n,b=z-Math.cos(yaw)*n
    const water=s.frame.name==='city'&&a>-1320&&a< -880&&b< -362&&b> -422
    if(water||hitsOwner(s,a,b,v.radius)||s.city.collide(a,b,v.radius,hit,false,v)){
      v.speed=0;v.lean=0;return
    }
  }
  v.x=x;v.z=z;v.yaw=yaw
}

// Never move an occupied vehicle or place one on top of another road user.
export function returnLoans(s){
  if(s.frame?.name!=='city'||s.walker?.ride)return 'Leave the vehicle in Porto or Ponente first'
  let moved=0,blocked=0
  for(const bay of loans()){
    const car=s.city.services?.find(v=>v.loan&&v.kind===bay.kind)
    if(!car||car.area==='city'&&Math.hypot(car.x-bay.x,car.z-bay.z)<.05)continue
    if((s.walker&&nearLoan(s.walker,bay))||bay.probes.some(n=>
      hitsOwner(s,bay.x,bay.z+n,bay.radius)||s.city.collide(bay.x,bay.z+n,bay.radius,hit,false,car))){
      blocked++;continue
    }
    Object.assign(car,bay,{warning:''});moved++
  }
  return blocked?'Clear the marked bays and retry':moved?'Vehicles returned to Marina':'All vehicles at Marina'
}

export function fleetContact(list,area,x,z,r,test,ignore){
  for(const p of list??[]){
    if(p===ignore||(p.area??'city')!==area)continue
    if(Math.abs(x-p.x)>r+6||Math.abs(z-p.z)>r+6)continue
    for(const o of p.probes){
      const px=p.x+Math.sin(p.yaw)*o,pz=p.z-Math.cos(p.yaw)*o
      const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)
      if(d<r+p.radius){
        const nx=d?dx/d:1,nz=d?dz/d:0
        test(px+nx*p.radius,pz+nz*p.radius,nx,nz,r+p.radius-d)
      }
    }
  }
}
