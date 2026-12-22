import {onRidge} from './ridge.js'
import {loadLife,stepLife} from './life.js'
import {lineup} from './motor.js'
import {serie} from './serie.js'
import {venues,insideVenue} from './venues.js'
import {waypoint,routeTo} from './gps.js'
import {height} from './san-lupo.js'

export const catalog=[...lineup.map((c,id)=>({id,chassis:id,name:c.name})),
  {id:7,chassis:1,name:'Concetto'},...serie].map((c,i)=>({...c,price:[0,14000,5500,25000,19500,17200,8800,23500,31000][i]}))
export const jobs=[
  {name:'Harbour courier',stops:[0,1],pay:2600},
  {name:'Arcade express',stops:[1,2],pay:5800,limit:210},
  {name:'Workshop run',stops:[3,4,0],pay:4100},
  {name:'Night shift',stops:[2,0,1],pay:6900,limit:300}
]
export const key=globalThis.location?.pathname?.endsWith('/expansion.html')?'velora.preview.career.1':'velora.career.1'
export const cash=n=>'€'+Math.ceil(n).toLocaleString('en-US')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const carFor=id=>catalog.find(c=>c.id===id)
export const streetCar=id=>id<=2?id:serie.find(c=>c.traffic===id)?.id
const patrols={
 city:[[51.5,154.5],[-154.5,154.5],[-154.5,-154.5],[154.5,-154.5],[154.5,154.5]],
 neon:[[0,70],[141.5,70],[141.5,-70],[0,-70]]
}
export function destination(i){
  const v=venues[i]
  return {...waypoint(v.area,v),name:v.name,venue:v}
}
export class Career{
  constructor(storage){
    this.storage=storage
    this.active=false
    this.units={}
    this.timer=0
    let d
    try{d=JSON.parse(storage?.getItem(key))}catch{}
    if(!d||!Array.isArray(d.cars)||!Array.isArray(d.homes))d={}
    const amount=(n,f,limit)=>Number.isFinite(n)?Math.max(0,Math.min(limit,n)):f
    const cars=catalog.filter(c=>!c.id||d.cars?.includes(c.id)).map(c=>c.id)
    this.data={life:loadLife(d.life),cars,selected:cars.includes(d.selected)?d.selected:0,homes:venues.map((v,i)=>v.price&&d.homes?.includes(i)?i:-1).filter(i=>i>=0),
      cash:amount(d.cash,6000,1e9),fuel:amount(d.fuel,100,100),done:amount(d.done,0,1e6),heat:amount(d.heat,0,3),
      home:d.home,job:null}
    const j=d.job
    if(j&&Number.isInteger(j.id)&&Number.isInteger(j.stage)&&jobs[j.id]?.stops[j.stage]!=null)
      this.data.job={id:j.id,stage:j.stage,left:amount(j.left,0,300)}
    this.temporary=false
    this.lost=0
    this.arrest=0
    this.cooldown=0
  }
  save(){
    try{this.storage.setItem(key,JSON.stringify(this.temporary?{...this.data,fuel:this.ownedFuel}:this.data));this.unsaved=false}
    catch{this.unsaved=true}
  }
  spend(n){
    if(n<0||!Number.isFinite(n)||this.data.cash<n)return false
    this.data.cash-=n
    return true
  }
  begin(id){
    if(this.data.job||this.data.life.run||!jobs[id])return false
    this.data.job={id,stage:0,left:jobs[id].limit??0}
    this.save()
    return true
  }
  get stop(){
    const j=this.data.job
    return j?jobs[j.id].stops[j.stage]:null
  }
  location(s){
    const area=s.frame?.name,p=s.walker??s
    return venues.findIndex(v=>v.area===area&&(v.kind==='fuel'?dist(s,v)<24&&!s.walker&&Math.abs(s.vel)<.6:
      s.walker&&(insideVenue(area,p)===v||v.price&&dist(v,p)<4)))
  }
  buyHome(s,i){
    const d=this.data,v=venues[i]
    if(!v?.price||this.location(s)!==i||d.heat)return false
    if(!d.homes.includes(i)){
      if(!this.spend(v.price))return false
      d.homes.push(i)
    }
    d.home=i;this.save()
    return true
  }
  canSwitch(s){
    const i=this.location(s)
    return !this.data.heat&&(i===0||this.data.homes.includes(i))&&dist(s,venues[i])<38
  }
  switchCar(s,id){
    const d=this.data,c=carFor(id)
    if(!c||!this.canSwitch(s))return false
    if(!d.cars.includes(id)){
      if(this.location(s)!==0||!this.spend(c.price))return false
      d.cars.push(id)
    }
    d.selected=id;this.temporary=false;this.save()
    return true
  }
  report(level){
    if(!this.active||this.cooldown>0&&level<2)return
    this.data.heat=Math.min(3,this.data.heat+level)
    this.cooldown=8;this.lost=0;this.save()
  }
  // Patrols use the same junction graph as the player's GPS. Never steer
  // straight through a block to reach an off-street target.
  police(s,dt){
    const area=s.frame?.name,driver=s.walker??s,d=this.data
    const path=area==='city'&&onRidge(driver.x,driver.z)?null:patrols[area]
    let gap=Infinity
    s.patrol=null
    if(path){
      const u=this.units[area]??={vmax:30,hold:0,x:path[0][0],z:path[0][1],i:1,age:0,yaw:0,speed:0,wheel:0}
      u.siren=!!d.heat
      u.hold=Math.max(0,u.hold-dt)
      const focus=s.walker??s
      const [x,z]=path[u.i]
      if(!d.heat&&Math.hypot(u.x-x,u.z-z)<3)u.i=(u.i+1)%path.length
      u.age-=dt
      if(u.age<=0||!u.next||dist(u,u.next)<.6){
        u.age=.35
        const pin=waypoint(area,d.heat?focus:{x,z},100)
        const line=routeTo({city:s.city,frame:s.frame,x:u.x,z:u.z},pin)?.legs[0].points
        u.next=line?.find(q=>dist(u,q)>.5)??pin
      }
      const p=u.next
      if(p){
        const len=dist(p,u),yaw=Math.atan2(p.x-u.x,u.z-p.z)
        const turn=Math.atan2(Math.sin(yaw-u.yaw),Math.cos(yaw-u.yaw))
        u.yaw+=turn*Math.min(1,dt*8)
        const speed=u.hold>0||dist(u,focus)<4.7?0:d.heat?18+4*d.heat:9
        u.speed=Math.min(speed,u.speed+dt*6,len/Math.max(.001,dt))
        if(len>.05){
          const step=Math.min(len,u.speed*dt)
          u.x+=(p.x-u.x)*step/len;u.z+=(p.z-u.z)*step/len;u.wheel+=step/.33
        }
      }
      u.y=area==='city'?height(u.x,u.z):0
      s.patrol=u
      s.city.units??=[u]
      gap=dist(focus,u)
    }
    if(!d.heat)return
    this.lost=gap>115?this.lost+dt:0
    this.arrest=gap<8&&(s.walker||Math.abs(s.vel)<2)?this.arrest+dt:0
    if(this.arrest>3||this.lost>15+d.heat*4){
      const fine=this.arrest>3?Math.min(d.cash,450*d.heat):0
      const msg=this.arrest>3?'Stopped by police · '+cash(fine)+' fine':'Pursuit ended'
      d.cash-=fine;d.heat=0;this.arrest=this.lost=0;this.save()
      return msg
    }
  }
  step(s,dt,notice,guide,pin=()=>{}){
    if(!this.active||!s.openRoad)return
    const d=this.data
    this.timer+=dt;this.cooldown=Math.max(0,this.cooldown-dt)
    if(!s.walker){
      const speed=Math.hypot(s.vel,s.sideVel)
      d.fuel=Math.max(0,d.fuel-speed*dt*(.0024+.0012*s.throttle))
      if(d.fuel<.001&& !s.emptyTank)notice('Tank empty · Open Career for roadside fuel')
      s.emptyTank=d.fuel<.001
      if(s.city&&!s.drift&&speed>35&&s.patrol&&dist(s,s.patrol)<65)this.report(1)
    }
    stepLife(this,s,dt,notice,pin)
    const message=this.police(s,dt)
    if(s.patrol)s.patrol.lit=!!d.heat&&Math.sin(s.time*18)>0
    if(message)notice(message)
    const j=d.job
    if(j){
      const job=jobs[j.id],i=this.stop
      if(j.stage&&job.limit&&(j.left-=dt)<=0){
        d.job=null;notice('Time expired · Try again from Career');guide(null);this.save()
      }else if(!d.heat&&this.location(s)===i&&!s.walker?.transfer){
        if(++j.stage===job.stops.length){
          d.cash+=job.pay;d.done++;d.job=null
          notice('Delivered · +'+cash(job.pay));guide(null)
        }else{
          guide(this.stop)
          notice('Next stop · '+venues[this.stop].name)
        }
        this.save()
      }
    }
    if(this.timer>4){this.timer=0;this.save()}
  }
}
