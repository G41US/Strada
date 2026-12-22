import {runs,sites,currentPin} from './life.js'
import {jobs,catalog,carFor,cash,destination,streetCar} from './career.js'
import {venues} from './venues.js'
import {resetChassis} from './chassis.js'

const fuelCost=d=>Math.ceil((100-d.fuel)*1.8)
const repairCost=s=>Math.ceil(120+650*Math.max(s.bodyWear||0,s.engineDamage||0))
const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearbyCar(app){
  const s=app.state
  if(!s.walker||s.walker.transfer||s.walker.ride)return
  const neon=s.frame?.name==='neon'
  if(!neon&&s.frame?.name!=='city')return
  const list=neon?s.city.movers:s.city.parked
  let nearest,best=3.2
  for(const mesh of (neon?app.game.neon:app.game.city)?.parkedCars??[]){
    const p=mesh.userData.p
    if(!mesh.visible||!p||streetCar(p.id)==null||!list?.includes(p))continue
    const gap=range(s.walker,p)
    if(gap<best){best=gap;nearest=p}
  }
  return nearest
}
export function careerPanel(app,row){
  const {career:c,state:s}=app,d=c.data,i=c.location(s),v=venues[i],job=d.job
  const button=(action,title,value='',icon='pin')=>row('life-'+action,title,icon,value)
  const text=t=>'<div class="detail">'+t+'</div>'
  const top='<div class="careerBalance"><b>'+cash(d.cash)+'</b><span>'+Math.ceil(d.fuel)+'% fuel</span><span>'+d.done+' jobs</span></div>'
  let body=top
  if(c.unsaved)body+=text('Storage unavailable. This session will not be saved.')
  if(!c.active)return '<div class="stack">'+body+text('Drive deliveries, buy cars and move into a home. Career saves on this device. Free drive stays separate.')+
    button('start',d.done||d.job||d.homes.length?'Continue career':'Start career',carFor(d.selected).name,'resume')+row('back','Back','back')+'</div>'
  const target=nearbyCar(app)
  if(d.heat)body+=text('★'.repeat(d.heat)+' Pursuit · Get over 115 m away and stay clear. Stopping near a patrol risks a fine.')
  if(target)body+=button('take','Steal parked car',carFor(streetCar(target.id)).name,'car')
  if(v){
    body+=text(v.name)
    if(v.kind==='fuel'){
      body+=button('fill','Fill tank',cash(fuelCost(d)),'tune')+button('fix','Repair vehicle',cash(repairCost(s)),'restart')
    }
    if(v.price)body+=button('home',d.homes.includes(i)?'Set as home':'Buy property',d.homes.includes(i)?'Owned':cash(v.price),'save')
    if(i===0||d.homes.includes(i)){
      if(c.canSwitch(s)){
        body+=text('The selected car replaces yours in its parking space.')
        for(const car of catalog)if(i===0||d.cars.includes(car.id))
          body+=button('car-'+car.id,car.name,d.cars.includes(car.id)?(s.body===car.id&&!c.temporary?'Current':'Drive'):cash(car.price),'car')
      }else body+=text('Park within 38 m of the entrance and clear any pursuit to use the garage.')
    }
  }
  if(d.life.run)body+=button('dispatch','Active route',runs[d.life.run.id][0])
  else if(job)body+=button('go-'+c.stop,'Track '+jobs[job.id].name,venues[c.stop].name)+button('cancel','Cancel job','','close')
  else{
    body+=text('Contracts · Follow GPS. Walk inside to collect and deliver. Stop at pumps in your car. Timers start after pickup.')
    jobs.forEach((j,k)=>{body+=button('job-'+k,j.name+(j.limit?' · '+j.limit+'s':''),cash(j.pay),'flag')})
  }
  body+=text('Destinations · Tap to navigate')
  venues.forEach((q,k)=>{body+=button('go-'+k,q.name,q.price?(d.homes.includes(k)?'Owned':cash(q.price)):q.kind==='fuel'?'Fuel + repairs':k===0?'Dealership':q.area==='neon'?'Neon':'San Lupo')})
  if(d.fuel<10)body+=button('reserve','Emergency fuel · 15%',cash(Math.min(80,d.cash)),'tune')
  if(!s.walker&&Math.abs(s.vel)<.6)body+=button('tow','Mobile repair',cash(repairCost(s)+300),'restart')
  body+=text('On foot in Porto Sera or Neon, approach a parked sports car to take it. Stolen cars attract police and cannot be saved.')
  return '<div class="stack">'+body+button('leave','Return to free drive','','road')+'</div>'
}
export function guide(app,i){
  app.hud.setWaypoint(i==null?null:destination(i))
}
export async function careerAction(app,name){
  const {career:c,state:s,menu,game}=app,d=c.data
  const say=m=>{menu.close();app.hud.toast(m,2.6)}
  const select=async id=>{
    const car=carFor(id)
    await app.select(car.chassis,id)
    game.crashes.reset(s);game.cockpit.repair?.()
  }
  if(!s.openRoad||s.walker?.transfer)return
  if(name==='start'&&!c.active){
    c.freeBody=s.body
    c.active=true
    try{await select(d.selected)}catch(e){c.active=false;throw e}
    app.restart(0,'drive','city')
    const home=venues[d.homes.includes(d.home)?d.home:0]
    Object.assign(s,{x:home.x,z:home.z+13.75,yaw:-Math.PI/2})
    s.emptyTank=d.fuel<.001
    c.save()
    if(d.life.run)app.hud.setWaypoint(currentPin(d.life))
    else guide(app,c.stop??(d.homes.includes(d.home)?d.home:0))
    app.hud.toast('Career · Tap your balance for jobs and services',3)
    return
  }
  if(!c.active)return
  const [action,n]=name.split('-'),id=Number(n),i=c.location(s)
  if(action==='dispatch'){menu.go('phone');return}
  if(action==='leave'){
    s.jacket=0;s.responder=c.responder=null
    if(c.stranded){c.stranded.hold=0;c.stranded.breakdown=false;c.stranded=null}
    await select(c.freeBody)
    if(c.temporary)d.fuel=c.ownedFuel
    c.active=false;c.temporary=false;s.careerBoost=false;s.grime=0;s.engineOff=false;s.signal=0;s.emptyTank=false;s.patrol=null
    for(const {list,index,p,mesh} of (c.taken??[]).reverse()){
      list.splice(index,0,p)
      if(mesh)mesh.visible=true
    }
    c.taken=[];game.city.frame=0
    delete game.cityMap.units;delete game.neonZone.map.units
    c.save();app.save();app.restart(0,'drive','city');return
  }
  if(action==='go'&&venues[id]){guide(app,id);menu.close();return}
  if(action==='cancel'){d.job=null;guide(app,null);c.save();menu.build();return}
  if(action==='job'&&c.begin(id)){guide(app,c.stop);say('Collect at '+venues[c.stop].name);return}
  if(action==='take'){
    const p=nearbyCar(app)
    if(!p)return say('Move closer to a parked sports car')
    await select(streetCar(p.id))
    const neon=s.frame.name==='neon',list=neon?s.city.movers:s.city.parked
    const index=list.indexOf(p),mesh=neon?game.neon.parkedCars.find(m=>m.userData.p===p):null
    c.taken??=[]
    c.taken.push({list,index,p,mesh})
    list.splice(index,1)
    if(mesh)mesh.visible=false
    else game.city.frame=0
    resetChassis(s)
    Object.assign(s,{x:p.x,z:p.z,yaw:p.yaw,walker:null,parkedAt:-9,gear:1,emptyTank:false})
    s.city.near(p.x,p.z);app.input.clear()
    if(!c.temporary)c.ownedFuel=d.fuel
    c.temporary=true;d.fuel=50;c.report(2)
    say('Stolen vehicle · Lose the patrol');return
  }
  if(d.heat)return say('Lose the patrol first')
  if(action==='home'){
    if(!c.buyHome(s,i))return say('Insufficient funds')
    say(venues[i].name+' · Home and garage saved');return
  }
  if(action==='car'){
    const car=carFor(id)
    if(!car||!c.canSwitch(s))return
    if(!d.cars.includes(id)&&(i!==0||d.cash<car.price))return say('Insufficient funds')
    if(s.body===id&&!c.temporary)return say('Already selected')
    const wasTemporary=c.temporary
    await select(id)
    if(!c.switchCar(s,id))return
    if(wasTemporary){d.fuel=c.ownedFuel;c.save()}
    s.emptyTank=d.fuel<.001
    say(car.name+' · Ready outside');return
  }
  if(s.walker||Math.abs(s.vel)>.6)return say('Stop your car first')
  const pump=venues[i]?.kind==='fuel'
  if(action==='reserve'&&d.fuel<10){c.spend(Math.min(80,d.cash));d.fuel+=15}
  else if(action==='fill'&&pump){
    if(!c.spend(fuelCost(d)))return say('Insufficient funds')
    d.fuel=100
  }else if(action==='tow'||action==='fix'&&pump){
    if(!c.spend(repairCost(s)+(pump?0:300)))return say('Insufficient funds')
    c.save();menu.close();s.recover();return
  }else return
  s.emptyTank=false;c.save();say('Fuel · '+Math.ceil(d.fuel)+'%')
}
export function careerDisplay(app){
  const {career:c,state:s}=app,d=c.data,el=app.wallet
  if(app.game.cityMap){
    const gates=app.game.city.root.userData.gates??[]
    if(c.lockState!==String(c.active)+d.homes.join(',')){
      c.lockState=String(c.active)+d.homes.join(',')
      app.game.cityMap.locked=[]
      for(const {id,door} of gates){
        door.visible=c.active&&!d.homes.includes(id)
        if(door.visible)app.game.cityMap.locked.push(venues[id])
      }
    }
  }
  el.hidden=!c.active||!s.openRoad||!!s.walker?.transfer
  if(el.hidden)return
  const i=c.location(s),j=d.job
  const run=d.life.run
  const action=nearbyCar(app)?'Take car':i>=0?venues[i].name:j?venues[c.stop].name:run?sites[runs[run.id][1][run.stage]].name:'Career'
  const status=d.heat?'★'.repeat(d.heat)+(c.arrest?' · STOPPED':c.lost?' · '+Math.ceil(15+4*d.heat-c.lost)+'s':''):action
  const label=cash(d.cash)+'  ·  '+Math.ceil(d.fuel)+'%  ·  '+status+(run?.stage&&run.left?'  '+Math.ceil(run.left)+'s':'')+(j?.stage&&j.left?'  '+Math.ceil(j.left)+'s':'')
  if(el.textContent!==label)el.textContent=label
  el.classList.toggle('wanted',!!d.heat)
}
