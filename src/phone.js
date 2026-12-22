import {returnLoans} from './transit.js'
import {requestHelp} from './responders.js'
import {freshCoat} from './patina.js'
import {jackets,streetAction,findDriver} from './street-life.js'
import {runs,accept,currentPin,sitePin,sites,record,forecast,race} from './life.js'
import {catalog,carFor,cash} from './career.js'
import {venues} from './venues.js'
import {guide} from './career-menu.js'
import {tracks} from './audio.js'
import {weatherNames} from './climate.js'
import {resetChassis} from './chassis.js'
import {waypoint} from './gps.js'

const apps=['Dispatch','Contacts','Bank','Motors','Homes','Map','Weather','Music','Camera','Gallery','Inventory','Roadside']
const icons=['flag','duo','save','car','pin','view','sun','resume','photo','iris','tune','restart']
const text=m=>'<div class="detail">'+m+'</div>'
const fee=car=>Math.ceil(car.price*.75)
const price=car=>Math.floor(car.price*.55)
const photoKey=globalThis.location?.pathname?.endsWith('/expansion.html')?'velora.preview.album.1':'velora.album.1'
function photos(storage){
  try{return JSON.parse(storage.getItem(photoKey)).filter(s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)).slice(0,6)}
  catch{return []}
}
export function snapshot(canvas,storage){
  try{
    const c=document.createElement('canvas')
    c.width=540;c.height=Math.round(canvas.height*540/canvas.width)
    c.getContext('2d').drawImage(canvas,0,0,c.width,c.height)
    storage.setItem(photoKey,JSON.stringify([c.toDataURL('image/jpeg',.78),...photos(storage).slice(0,5)]))
  }catch{}
}
export function phonePanel(app,row){
  const {career:c,state:s,menu,game,prefs}=app,d=c.data,a=d.life,r=a.run
  const button=(name,title,right='',icon='pin')=>row('mob-'+name,title,icon,right)
  const page=menu.mobile??-1
  const money=c.active?cash(d.cash):'Free drive'
  const clock=Math.floor(((game.dayP??.25)*24+6)%24)
  let body='<div class="careerBalance"><b>'+money+'</b><span>'+String(clock).padStart(2,'0')+':00 · '+weatherNames[s.weather??prefs.weather]+'</span></div>'
  if(page<0){
    if(r)body+=button('app-0',runs[r.id][0],currentPin(a).name,'flag')
    body+='<div class="phoneGrid">'+apps.map((title,i)=>button('app-'+i,title,'',icons[i])).join('')+'</div>'
    body+=row('career',c.active?'Career & services':'Start or resume career','car')
  }else{
    body+=button('home','Apps',apps[page],'left')
    if(!c.active&&[0,2,4,10,11].includes(page))body+=text('Start Career to use this service.')+row('career','Career','flag')
    else if(page===0){
      if(d.job)body+=row('career','Manage active delivery','flag')
      else if(r)body+=text(runs[r.id][4])+button('track','Track destination',currentPin(a).name)+button('cancel','Cancel route')
      else{
        body+=text('Stop at each pickup and drop-off. For cup stages, stop at the start and drive through the checkpoints. Timers start after pickup.')
        runs.forEach(([name,path,pay,time,brief],id)=>{
          const locked=race(id)?id-4>a.race:id>=7&&id<=8&&id-7>a.story
          body+=locked?text(name+' · Finish the previous stage'):button('run-'+id,name,cash(pay)+(time?' · '+time+'s':''),'flag')+text(brief)
        })
        body+=row('career','More deliveries','flag')
      }
    }else if(page===1){
      body+=button('app-0','Mira · Dispatch','Jobs','flag')+button('app-11','Velora Assist','Roadside','restart')+button('go-0','Sera Motors','Navigate','car')
      if(c.active)body+=text('Messages')+a.log.map(text).join('')+(!a.found?text('Mira · Try climbing the middle loading platform at Porto Cargo.'): '')
    }else if(page===2){
      body+=text('Bank balance · '+cash(a.bank))+button('deposit','Deposit',cash(Math.min(1000,d.cash)))+button('withdraw','Withdraw',cash(Math.min(1000,a.bank)))
      body+=a.business?button('collect','Collect freight income',cash(a.earned)):button('company','Buy Ponente Freight','€12,000')
      body+=text('Freight earns €450 every two minutes of career play.')
      body+=a.cover?text('One roadside repair covered'):button('cover','Insure one roadside repair','€250')
    }else if(page===3){
      if(!s.walker)body+=button('engine',s.engineOff?'Start engine':'Stop engine','','car')+
        button('signal-1','Left signal')+button('signal-2','Right signal')+button('signal-3','Hazard lights')+button('signal-0','Signals off')+
        (s.body<=2?button('hood',s.panel===-1?'Close bonnet':'Open bonnet')+button('boot',s.panel===1?'Close boot':'Open boot'):'')+
        (app.game.car?.data?.door?button('door',s.openDoor?'Close driver door':'Open driver door'):'')
      if(c.active){
        body+=button('deliver','Deliver selected car','€150')+text('Used market · Ownership transfers to your garage. Collect at Sera Motors or home. Sell only inactive vehicles.')
        for(const car of catalog.slice(1)){
          if(!d.cars.includes(car.id))body+=button('buy-'+car.id,car.name,cash(fee(car)))
          else if(d.selected!==car.id)body+=button('sell-'+car.id,'Sell '+car.name,cash(price(car)))
        }
        body+=button('upgrade','Engine tune · +12% drive force',a.boost.includes(s.body)?'Fitted':'€2,000')+
          button('wash','Wash · '+Math.round(a.dirt*100)+'% dirt','€45')
      }
      body+=button('go-0','Navigate to dealer')
    }else if(page===4){
      body+=text('Visit the front door on foot to purchase or set your home.')
      venues.forEach((v,i)=>{if(v.price)body+=button('go-'+i,v.name,d.homes.includes(i)?'Owned':cash(v.price))})
    }else if(page===6){
      body+=text('Current conditions · '+weatherNames[s.weather??prefs.weather])
      if(c.active)body+=button('weather','Live forecast',a.live?'On':'Off')+text(a.live?'Next · '+weatherNames[forecast(a.clock+180)]+' in '+Math.ceil(180-a.clock%180)+'s':'Using your weather setting.')
      body+=row('settings','Settings','tune')
    }else if(page===7){
      tracks.forEach((t,i)=>{body+=button('trackMusic-'+i,t,prefs.track===i&&prefs.music&&!prefs.muted?'Playing':'Play','resume')})
      body+=button('mute','Stop music')
    }else if(page===9){
      const list=photos(c.storage)
      body+=list.length?list.map(url=>'<img class="albumPhoto" alt="Saved drive" src="'+url+'">').join(''):text('Save a photo in Camera to add it here. Your last six snapshots stay on this device.')
      body+=row('photo','Open camera','photo')
    }else if(page===10){
      body+=text('Wardrobe · Shop on foot at the first house in Marina village')
      body+=button('site-4','Find clothing store')
      jackets.forEach((name,i)=>{
        if(a.wardrobe.includes(i)||streetAction(s)?.name==='Clothing')body+=button('coat-'+i,name,a.jacket===i?'Wearing':a.wardrobe.includes(i)?'Wear':'€180')
      })
      body+=text('Keys · '+d.cars.map(id=>carFor(id).name).join(', '))+text('Property deeds · '+d.homes.length)+button('kit','Buy fuel can · 15%','€70')+button('use','Use fuel can',a.kits+' / 4')
    }else if(page===11){
      if(findDriver(c))body+=button('stranded','Help stranded motorist','€450')
      body+=button('dispatch','Call recovery truck',c.responder?'En route':a.cover?'Covered':'€350')+text('Available on Porto Sera and Ponente streets. Stay parked until the crew arrives.')
      body+=button('tow','Roadside repair',a.cover?'Covered':'€450')+button('deliver','Recover selected vehicle','€150')+button('go-3','Porto Fuel')+button('go-4','Costa Service')
    }else if(page===5){
      body+=row('gps','Open GPS map','pin')
      body+=button('site-11','Marina motor pool','Drive a loan vehicle','car')
      body+=text('Walk to the bays north of the road. Use the movement stick to drive. Drive across districts and stop in town or on the pad to get out.')
      if(s.frame?.name==='city'&&!s.walker?.ride)body+=button('returnLoans','Return parked loans','Marina')
      sites.forEach((v,i)=>{if(i!==11)body+=button('site-'+i,v.name)})
    }
  }
  return '<div class="stack">'+body+row('resume','Resume','resume')+'</div>'
}
export async function phoneAction(app,name){
  const {career:c,state:s,menu,hud,prefs}=app,d=c.data,a=d.life
  const [action,n]=name.split('-'),id=Number(n)
  const refresh=()=>{menu.index=0;menu.build()}
  const say=m=>{menu.close();hud.toast(m,2.7)}
  const stop=!s.walker&&Math.hypot(s.vel,s.sideVel)<.6
  if(!s.openRoad||s.walker?.transfer)return
  if(action==='home'||action==='app'){
    if(id===8)return menu.go('photo')
    menu.mobile=action==='home'?-1:id;refresh();return
  }
  if(action==='returnLoans')return say(returnLoans(s))
  if(action==='site'){
    hud.setWaypoint(sitePin(id))
    if(id===11)return say('Motor pool · Walk 26 m north of the road to the marked bays')
    if(id>=12){return say(sites[id].name+' · Entrance on the '+(id<17?'north':'south')+' side')}
    if(id===4)return say('Clothing · Walk to the east house, 45 m north of the road')
    menu.close();return
  }
  if(action==='go'){guide(app,id);menu.close();return}
  if(action==='trackMusic'||action==='mute'){
    if(action==='mute')prefs.music=0
    else{prefs.muted=false;prefs.music||=.38;app.audio.switchTrack(id)}
    app.audio.apply();app.save();refresh();return
  }
  if(action==='signal'){s.signal=id;menu.close();return}
  if(action==='hood'||action==='boot'){
    if(!stop||s.body>2)return say('Stop the car first')
    const sign=action==='hood'?-1:1
    s.panel=s.panel===sign?0:sign;menu.close();return
  }
  if(action==='engine'||action==='door'){
    if(!stop)return say('Stop the car first')
    if(action==='engine'){s.engineOff=!s.engineOff;s.autopilot=false;return say(s.engineOff?'Engine off':'Engine on')}
    s.openDoor=!s.openDoor;menu.close();return
  }
  if(!c.active)return
  if(action==='run'||action==='track'){
    if(action==='run'&&!accept(c,id))return say('Finish the current route first')
    hud.setWaypoint(currentPin(a));return say('Stop at '+currentPin(a).name)
  }
  if(action==='stranded'&&findDriver(c)){hud.setWaypoint(findDriver(c));return say('Approach the stopped vehicle on foot')}
  if(action==='coat'&&jackets[id]){
    if(!a.wardrobe.includes(id)){
      if(streetAction(s)?.name!=='Clothing'||!c.spend(180))return say('Visit Marina village with €180')
      a.wardrobe.push(id)
    }
    a.jacket=s.jacket=id
  }
  if(action==='cancel'){a.run=null;hud.setWaypoint(null)}
  if(action==='deposit'){const sum=Math.min(1000,d.cash);d.cash-=sum;a.bank+=sum}
  if(action==='withdraw'){const sum=Math.min(1000,a.bank);a.bank-=sum;d.cash+=sum}
  if(action==='collect'){d.cash+=a.earned;a.earned=0}
  if(action==='weather'){a.live=!a.live}
  const pay=n=>{if(c.spend(n))return true;say('Insufficient funds');return false}
  if(action==='company'&&!a.business){if(!pay(12000))return;a.business=true}
  if(action==='cover'&&!a.cover){if(!pay(250))return;a.cover=true}
  if(action==='kit'&&a.kits<4){if(!pay(70))return;a.kits++}
  if(action==='use'&&a.kits&&d.fuel<100){
    if(!stop)return say('Stop your car first')
    a.kits--;d.fuel=Math.min(100,d.fuel+15);s.emptyTank=false
  }
  if(action==='buy'&&carFor(id)&&!d.cars.includes(id)){
    if(!pay(fee(carFor(id))))return
    d.cars.push(id);record(a,carFor(id).name+' · Keys received')
  }
  if(action==='sell'&&id>0&&d.cars.includes(id)&&d.selected!==id){
    d.cars=d.cars.filter(x=>x!==id);a.boost=a.boost.filter(x=>x!==id);d.cash+=price(carFor(id))
  }
  if(action==='upgrade'&&!a.boost.includes(s.body)){
    if(!stop||c.temporary||d.heat)return say('Stop in your own vehicle outside a pursuit')
    if(!pay(2000))return
    a.boost.push(s.body)
  }
  if(action==='wash'){
    if(!stop||!a.dirt)return say('Stop in a dirty vehicle first')
    if(!pay(45))return
    a.dirt=0;s.grime=0;s.ride.coat=freshCoat(s)
  }
  if(action==='dispatch'){
    if(d.cash<350&&!a.cover)return say('Insufficient funds')
    return say(requestHelp(c,s)?'Recovery truck dispatched · Stay parked':'Stop on a Porto or Ponente street first')
  }
  if(action==='tow'){
    if(!stop||d.heat)return say('Stop outside a pursuit to request assistance')
    if(!a.cover&&!pay(450))return
    s.responder=c.responder=null;a.cover=false;c.save();menu.close();s.recover();return
  }
  if(action==='deliver'){
    const w=s.walker
    if(!w||w.ride||w.swim||w.deck||w.climb||d.heat||a.run||d.job)return say('Request on foot outside jobs and pursuits')
    const p=waypoint(s.frame.name,w)
    if(!p?.edge||p.edge.walk)return say('Stand near a road')
    const yaw=Math.atan2(p.edge.v.x-p.edge.u.x,p.edge.u.z-p.edge.v.z)
    let slot
    for(const delta of [6,-6,10,-10]){
      const x=p.x+Math.sin(yaw)*delta,z=p.z-Math.cos(yaw)*delta
      s.city.near?.(x,z)
      if(Math.hypot(x-w.x,z-w.z)>4&&[-1.4,0,1.4].every(k=>!s.city.collide(x+Math.sin(yaw)*k,z-Math.cos(yaw)*k,1.2,{}))){slot={x,z,yaw};break}
    }
    if(!slot)return say('No clear space nearby')
    if(d.cash<150)return say('Insufficient funds')
    await app.select(carFor(d.selected).chassis,d.selected)
    if(c.temporary)d.fuel=c.ownedFuel
    c.temporary=false;d.cash-=150;resetChassis(s);Object.assign(s,slot,{parkedAt:-9,engineOff:false,emptyTank:d.fuel<.001})
    c.save();return say('Vehicle delivered · Look for the gold marker')
  }
  c.save();refresh()
}
