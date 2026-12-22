import {nearLoan,hitsOwner} from './transit.js'
import {decks} from './ponente.js'
import {waypoint} from './gps.js'

export const jackets=['White','Burgundy','Ocean','Sand']
export const boutique={x:-729,z:-303}
export function streetAction(s){
  const w=s.walker
  if(!w||w.transfer)return
  if(w.ride)return {name:'Get out',car:w.ride}
  for(const car of s.cityZone?.map.services??[]){
    if(car.loan&&car.area===s.frame?.name&&nearLoan(w,car)&&!w.swim&&!w.lift&&!w.climb&&!w.deck)return {name:'Drive '+car.label,car}
  }
  if(s.frame?.name==='neon'&&!w.lift&&!w.swim){
    const actor=s.city.crowd?.find(a=>!a.fall&&!a.alert&&a.lane.signal==null&&Math.hypot(a.x-w.x,a.z-w.z)<2.25)
    if(actor)return {name:'Talk',actor}
  }
  if(s.frame?.name!=='city')return
  if(w.swim||w.lift||w.climb||w.deck)return
  for(const deck of decks){
    const dx=w.x-deck.x,dz=w.z-deck.z
    if(Math.abs(dx)<deck.w/2+1.4&&Math.abs(dz)<deck.d/2+1.4)return {name:'Climb',deck}
  }
  if(Math.hypot(w.x-boutique.x,w.z-boutique.z)<6)return {name:'Clothing'}
  for(const car of s.city.services??[]){
    if(car.loan){
      if(car.area==='city'&&nearLoan(w,car))return {name:'Drive '+car.label,car}
      continue
    }
    if(car.kind==='Shuttle'&&car.speed<.2&&Math.hypot(w.x-car.x,w.z-car.z)<5.7)return {name:'Board shuttle',car}
  }
  let best=3.9,target
  for(const car of s.city.traffic?.cars??[]){
    if(car.speed>1)continue
    const dist=Math.hypot(car.x-w.x,car.z-w.z)
    if(dist<best){best=dist;target=car}
  }
  if(target)return {name:target.breakdown?'Help driver':'Ride along',car:target}
  for(const actor of s.city.crowd??[]){
    if(!actor.fall&&!actor.alert&&Math.hypot(actor.x-w.x,actor.z-w.z)<2.25)return {name:'Talk',actor}
  }
}
export function useStreet(app){
  const s=app.state,w=s.walker,action=streetAction(s),c=app.career
  if(!action)return
  const {car}=action
  if(action.actor){
    const p=action.actor
    p.chat=3.5
    w.yaw=Math.atan2(p.x-w.x,w.z-p.z);w.gesture=1.45
    const tips=['A shuttle circles the island. Look for it at Marina.','Drive south from the farm for Passo Alto.','Mira needs drivers. Open Dispatch on your phone.','There’s a clothing shop at the east end of Marina.']
    p.line=((p.line??Math.floor(p.phase*tips.length)-1)+1)%tips.length
    app.hud.toast(tips[p.line],3.5);return
  }
  if(action.deck){
    const d=action.deck,dx=d.w/2-.65,dz=d.d/2-.65
    w.climb={deck:d,t:0,x:w.x,z:w.z,toX:Math.max(d.x-dx,Math.min(w.x,d.x+dx)),toZ:Math.max(d.z-dz,Math.min(w.z,d.z+dz))}
    w.crouch=false;w.pace=0;return
  }
  if(!car){app.menu.mobile=10;app.menu.show('phone');return}
  if(w.ride){
    if(!s.city){app.hud.toast('Exit at the drift pad or in town',2);return}
    if(car.loan&&Math.abs(car.speed)>.45){app.hud.toast('Stop before getting out',1.5);return}
    car.hold=3
    car.speed=0
    for(const sign of [1,-1]){
      const x=car.x+sign*2.1*Math.cos(car.yaw),z=car.z+sign*2.1*Math.sin(car.yaw)
      if(!hitsOwner(s,x,z,.4)&&!s.city.collide(x,z,.4,{})){
        if(car.loan)car.lean=car.steer=0
        w.x=x;w.z=z;w.ride=null;w.pitch=.12;return
      }
    }
    app.hud.toast('Both doors blocked',1.8);return
  }
  if(car.breakdown){
    car.breakdown=false;car.hold=1
    if(c.active){c.data.cash+=450;c.save();app.hud.toast('Roadside help · +€450',2)}
    return
  }
  if(car.loan){
    app.hud.toast('Push forward to drive, pull back to brake or reverse',4)
    w.home=null;w.view=car.yaw
  }
  w.phone=false;w.ride=car;w.pace=0;w.crouch=false;w.pitch=.29
}
export function roadside(c,s,notice){
  if(s.frame?.name!=='city'||!s.city.traffic?.cars)return
  const a=c.data.life
  if(c.stranded){
    if(!c.stranded.breakdown||c.stranded.hold<=0){c.stranded.breakdown=false;c.stranded=null}
    return
  }
  if(a.clock<a.event||s.walker||a.run||c.data.job||c.data.heat)return
  a.event=a.clock+110+Math.random()*90
  const nearby=s.city.traffic.cars.filter(t=>{
    const d=Math.hypot(s.x-t.x,s.z-t.z)
    return d>55&&d<165&&!t.turn&&!t.committed&&t.lane===1&&!(t.hold>0)
  })
  if(!nearby.length)return
  const car=c.stranded=nearby[Math.floor(Math.random()*nearby.length)]
  car.breakdown=true;car.hold=85
  notice('Driver stranded · Phone → Roadside')
}
export function findDriver(c){
  if(!c.stranded?.breakdown)return null
  return {...waypoint('city',c.stranded),name:'Stranded driver'}
}
