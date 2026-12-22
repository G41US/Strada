import {addresses} from './studio/quarter.js'
import {depot} from './transit.js'
import {respond} from './responders.js'
import {ridge} from './ridge.js'
import {jackets,roadside} from './street-life.js'
import {stops} from './ponente.js'
import {waypoint} from './gps.js'

export const sites=[...stops,
  {name:'Porto taxi rank',x:51.5,z:51.5},
  {name:'Neon station',area:'neon',x:0,z:70},
  {name:'Harbour market',x:-154.5,z:-154.5},
  {name:'West gate',x:-463.5,z:257.5},
  {name:'North gate',x:-463.5,z:-257.5},
  {name:'Passo Alto summit',...ridge[163]},depot,...addresses]
export const runs=[
  ['Airport taxi',[5,0],1900,0,'Luca needs a lift from the taxi rank to his flight.'],
  ['Night ride',[6,3],3100,0,'Mira just finished a night shift. Take her to the beach.'],
  ['Farm to table',[2,7],2800,135,'Deliver fresh produce to the harbour market before it closes.'],
  ['Port manifest',[1,4,0],3500,0,'Collect a sealed manifest, get it signed in the village and take it to the airfield.'],
  ['Ponente Cup I',[8,1,2,4,9],2700,115,'Qualify through the farm track. Pass each marker in order.'],
  ['Ponente Cup II',[9,4,3,0,1,8],4400,120,'Take the runway loop and finish on the southern causeway.'],
  ['Ponente Cup III',[5,8,0,3,9,6],7700,235,'The final stage runs from Centro to Neon via the island.'],
  ['The missing crate I',[7,1,2],3200,0,'Mira found a mismatched manifest. Trace the missing crate from the market to the farm.'],
  ['The missing crate II',[2,0,6,5],6400,270,'The crate holds medical supplies. Collect the air waybill and return the cargo via Neon.'],
  ['Express parcel',[11,4,3,0],2400,105,'Take the motorcycle from Marina to Lido and the airfield.','Courier'],
  ['Harvest freight',[11,2,1],3250,155,'Take the box truck to the farm and unload at Porto Cargo.','Freight'],
  ['Workshop parts',[11,1,0],2900,175,'Collect spare parts with the tow truck and deliver them to the hangars.','Recovery'],
  ['Island local',[11,3,0,1,4],4100,0,'Drive the bus to Lido, the airfield, Porto Cargo and Marina.','Shuttle']
]
export const race=i=>i>=4&&i<=6
export const weather=[3,2,1,3,3,1]
export const forecast=t=>weather[Math.floor(t/180)%weather.length]
export const sitePin=i=>{
  const p=sites[i]
  const pin={...waypoint(p.area??'city',p),name:p.name}
  if(p.kind==='studio')pin.venue=p
  return pin
}
export function loadLife(src){
  const d=src??{}
  const amount=x=>Number.isFinite(x)?Math.min(1e9,Math.max(0,x)):0
  const a={bank:amount(d.bank),clock:amount(d.clock),business:!!d.business,earned:amount(d.earned),
    cover:!!d.cover,boost:Array.isArray(d.boost)?d.boost.filter(Number.isInteger):[],
    race:Math.min(3,Math.floor(amount(d.race))),story:Math.min(2,Math.floor(amount(d.story))),
    dirt:Math.min(1,amount(d.dirt)),kits:Math.min(4,Math.floor(amount(d.kits))),
    jacket:[0,1,2,3].includes(d.jacket)?d.jacket:0,wardrobe:jackets.map((_,i)=>i).filter(i=>i===0||Array.isArray(d.wardrobe)&&d.wardrobe.includes(i)),
    found:!!d.found,live:d.live!==false,run:null,log:[],event:amount(d.event)}
  if(Array.isArray(d.log))a.log=d.log.filter(x=>typeof x==='string'&&!/[<>&]/.test(x)).slice(0,8)
  const r=d.run
  if(r&&Number.isInteger(r.id)&&Number.isInteger(r.stage)&&runs[r.id]?.[1][r.stage]!=null)
    a.run={id:r.id,stage:r.stage,left:amount(r.left)}
  return a
}
export function record(a,msg){a.log.unshift(msg);a.log.length=Math.min(8,a.log.length)}
export function accept(c,id){
  const a=c.data.life,r=runs[id]
  if(!c.active||!r||a.run||c.data.job||id>=4&&id<=6&&id-4>a.race||id>=7&&id<=8&&id-7>a.story)return false
  a.run={id,stage:0,left:r[3]}
  record(a,r[4]);c.save();return true
}
export function currentPin(a){return a.run?sitePin(runs[a.run.id][1][a.run.stage]):null}
export function stepLife(c,s,dt,notify,pin){
  const d=c.data,a=d.life,previous=a.clock
  a.clock+=dt
  roadside(c,s,notify)
  respond(c,s,dt,notify)
  s.jacket=a.jacket
  if(a.business&&Math.floor(a.clock/120)>Math.floor(previous/120))a.earned+=450
  s.careerBoost=!c.temporary&&a.boost.includes(s.body)
  const dirt=s.frame?.name==='city'&&s.x< -690&&(Math.abs(s.x+1080)<10||Math.abs(s.z)<7)
  a.dirt=Math.min(1,a.dirt+Math.abs(s.vel)*dt*(dirt?.0005:.000015))
  s.grime=a.dirt
  if(!a.found&&s.walker?.deck?.x===-1016){
    a.found=true;d.cash+=750;record(a,'Hidden cash on the Lido pier · +€750')
    notify('Hidden cash · +€750');c.save()
  }
  const r=a.run
  if(!r)return
  const [name,path,pay,limit,,required]=runs[r.id],p=sites[path[r.stage]]
  const message=m=>{notify(m);record(a,m)}
  if(limit&&r.stage&&(r.left-=dt)<=0){
    message(name+' · Out of time');a.run=null;pin(null);c.save();return
  }
  const sprint=race(r.id)&&r.stage>0
  const ride=s.walker?.ride
  if(required?(!ride?.loan||ride.kind!==required):s.walker)return
  const vehicle=required?ride:s
  const radius=required&&r.stage===0?32:sprint?25:14
  if(d.heat||(!sprint&&Math.abs(required?vehicle.speed:s.vel)>.8)||s.frame?.name!==(p.area??'city')||Math.hypot(p.x-vehicle.x,p.z-vehicle.z)>radius)return
  if(++r.stage===path.length){
    if(race(r.id))a.race=Math.max(a.race,r.id-3)
    if(r.id>=7&&r.id<=8)a.story=Math.max(a.story,r.id-6)
    d.cash+=pay;d.done++;a.run=null;pin(null);message(name+' · +€'+pay)
  }else{
    pin(currentPin(a));message((r.id<2?'Passenger aboard · ':'Next · ')+sites[path[r.stage]].name)
  }
  c.save()
}
