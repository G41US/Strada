// Free driving on the open city plane. The road chassis integrates in its
// own (d,l) frame; with s.flat set that frame is a level, straight plane,
// so each substep simply carries the distance travelled into world x/z.
import {resetChassis,setRatio,setup,stepChassis,suspension} from './chassis.js'
import {resetRide} from './ride.js'
import {lineup} from './motor.js'
import {mechanicalDamage} from './contact.js'
import {clamp} from './route.js'
import {collide,nearParked,onWalk,spawn,CURB} from './city-map.js'

const {abs,cos,exp,hypot,max,min,sin}=Math
export const TICK=1/120
// Far beyond the mountain route: every roadside table lookup is empty here.
const ORIGIN=40000
const WRECK=15
const emptyInput={throttle:0,brake:0,turn:0,hand:0}
const contact={}

export class CityDrive{
  constructor(city,event=()=>{}){
    this.city=city
    this.event=event
    this.flat=true
    this.assist='tour'
    this.manual=false
    this.wetness=0;this.rain=0;this.weather=null
    this.sampleWater=null
    this.carId=0
    this.mode='drive'
    this.nearby=[]
    this.reset()
  }
  reset(at=spawn){
    resetChassis(this)
    Object.assign(this,{x:at.x,z:at.z,y:0,yaw:at.yaw,d:ORIGIN,l:0,time:0,idle:0,penalty:0,runTime:0,peak:0,
      started:false,finished:false,autopilot:false,racing:false,competing:false,pair:null,valid:false,hitCool:0})
    this.select(this.carId,true)
  }
  select(i,force=false){
    if(i===this.carId&&!force)return
    this.carId=i
    resetRide(this)
    this.gear=1;this.shift=0
    this.rpm=clamp(this.setRatio(true),955,this.maxRPM)
  }
  get car(){return lineup[this.carId]}
  get maxRPM(){return setup[this.carId].redline}
  get kmh(){return abs(this.vel)*3.6}
  get timing(){return this.runTime}
  setRatio(snap=false){return setRatio(this,snap)}
  toggleCruise(){return false}
  paddle(direction){
    if(!this.manual||this.wrecked||this.gear<0||this.request||abs(direction)!==1)return false
    this.request=direction
    return true
  }
  recover(){
    // Back to the nearest lane, pointing along the street.
    const {x,z}=this
    this.reset({x,z,yaw:this.yaw})
    let probe=0
    while(collide(this.city,this.x,this.z,2.2,contact)&&probe++<40){
      this.x+=contact.nx*1.5;this.z+=contact.nz*1.5
    }
    this.event('recover',{penalty:0})
  }
  // World basis of the body: forward and right unit vectors on the plane.
  basis(){
    const s=sin(this.yaw),c=cos(this.yaw)
    return [s,-c,c,s]
  }
  tick(control=emptyInput,dt=TICK){
    if(dt<=0||!Number.isFinite(dt))return
    if(dt>TICK+1e-10){
      const count=Math.ceil(dt/TICK-1e-10)
      for(let i=0;i<count;i++)this.tick(control,dt/count)
      return
    }
    const active=control.throttle||control.brake||control.hand||abs(control.turn)>.12
    if(!this.started&&(control.throttle>.01||this.vel>.21)){this.started=true;this.event('start')}
    this.time+=dt
    if(this.started)this.runTime+=dt
    this.idle=active?0:this.idle+dt
    this.hitCool=max(0,this.hitCool-dt)
    this.hitTimer=max(0,this.hitTimer-dt)
    this.damage*=exp(-dt*5.7)
    this.scrape*=exp(-dt*9.71)
    if(this.wrecked){
      this.wreckTime+=dt
      if(this.wreckTime>4.2)this.recover()
    }
    this.d=ORIGIN;this.l=0
    stepChassis(this,control,dt)
    // d grows forward along -Z; l grows to the right along +X.
    this.z-=this.d-ORIGIN
    this.x+=this.l
    this.d=ORIGIN;this.l=0
    this.solids()
    this.lat=0
    suspension(this,dt)
    this.y+=((onWalk(this.city,this.x,this.z)?CURB:0)-this.y)*min(1,dt*18)
    this.peak=max(this.peak,this.kmh)
  }
  // Two circles cover the body from bumper to bumper. A contact removes
  // the closing velocity, keeps a little restitution and turns the car.
  solids(){
    if(this.time-(this.parkedAt??-9)>.5){nearParked(this.city,this.x,this.z);this.parkedAt=this.time}
    const [fx,fz,rx,rz]=this.basis()
    const reach=1.32,radius=1.02
    for(const o of [reach,-reach]){
      const px=this.x+fx*o,pz=this.z+fz*o
      const hit=collide(this.city,px,pz,radius,contact)
      if(!hit)continue
      this.x+=hit.nx*hit.depth;this.z+=hit.nz*hit.depth
      let wx=fx*this.vel+rx*this.sideVel,wz=fz*this.vel+rz*this.sideVel
      // The contact point also moves with yaw (positive rot turns right).
      const vn=(wx+rx*o*this.rot)*hit.nx+(wz+rz*o*this.rot)*hit.nz
      if(vn>=0)continue
      const e=.18,closing=-vn
      wx-=(1+e)*vn*hit.nx;wz-=(1+e)*vn*hit.nz
      // Rub along the wall.
      const tx=-hit.nz,tz=hit.nx,vt=wx*tx+wz*tz
      wx-=tx*vt*.22;wz-=tz*vt*.22
      this.vel=wx*fx+wz*fz
      this.sideVel=wx*rx+wz*rz
      // A hit ahead of the centre turns the nose away from the wall.
      const side=(hit.nx*rx+hit.nz*rz)
      this.rot=clamp(this.rot+side*sign(o)*closing*.13,-3,3)
      this.scrape=max(this.scrape,clamp(abs(vt)/14,0,1)*.6)
      // A struck traffic car stops and waits before driving on.
      if(hit.ref&&hit.ref.vmax){hit.ref.speed=Math.min(hit.ref.speed,1);hit.ref.hold=3+closing*.2}
      if(closing>1.2&&this.hitCool<=0)this.impact(closing,hit,px,pz,!!(hit.ref&&hit.ref.vmax),abs(vt))
    }
  }
  // Contact in the car's own frame (+X right, +Y up, +Z rear), normal
  // from body to contact, as the mountain road's hull solver reports it.
  impact(deltaV,hit,px,pz,traffic,slide=0){
    this.hitCool=.35
    this.hitTimer=.36
    const critical=deltaV>=WRECK&&!this.wrecked
    const force=clamp(.065+deltaV/12.3,.065,1)
    const [fx,fz,rx,rz]=this.basis()
    const dx=hit.x-this.x,dz=hit.z-this.z
    const point=[clamp(dx*rx+dz*rz,-this.car.edge,this.car.edge),.549,clamp(-(dx*fx+dz*fz),-2.2,2.2)]
    const normal=[-(hit.nx*rx+hit.nz*rz),0,hit.nx*fx+hit.nz*fz]
    const side=normal[0]<0?-1:1
    this.damage=max(this.damage,force)
    this.bodyWear+=(1-this.bodyWear)*clamp((deltaV-1.65)/17.8,0,.65)
    mechanicalDamage(this,this.carId,point,deltaV)
    if(critical){this.wrecked=true;this.wreckTime=0;this.throttle=0}
    const data={force,side,traffic,point,normal,
      energyJ:.5*this.car.weight*deltaV**2,normalImpulse:this.car.weight*deltaV,tangentImpulse:this.car.weight*slide*.2,slipSpeed:slide,
      speed:this.vel,deltaV,other:null,otherPoint:null,otherNormal:null,otherDeltaV:0,scrape:slide>deltaV*1.5,closing:deltaV,critical,penalty:0}
    this.contact=data
    this.event('impact',data)
  }
}
const sign=x=>x<0?-1:1
// Distance helper for the minimap and spawn checks.
export const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
