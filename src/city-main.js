// Porto Sera free roam. Shares the garage, controls, HUD and sound with
// the mountain road and reads (never writes) its saved preferences.
import {HUD} from './hud.js'
import {Input} from './input.js'
import {AudioDirector,tracks} from './audio.js'
import {lineup,colours} from './motor.js'
import {designFor,normalizedPaint} from './livery.js'
import {clamp} from './route.js'
import {icon} from './icons.js'
import {buildCity,districtAt,BLOCKS,BLOCK,blockMin,HALF,SPAN} from './city-map.js'
import {CityDrive} from './city-drive.js'
import {CityView,cameraNames} from './city-view.js'
import {CityTraffic} from './city-traffic.js'

const $=id=>document.getElementById(id)
const roadKey='strada-passo-sera-1',cityKey='strada-porto-sera-1'
function settings(){
  const p={camera:0,car:0,assist:0,gearbox:0,imperial:true,vibration:false,steering:0,reach:1,controlSize:1,contrast:1,leftPedals:false,
    muted:false,track:0,sfx:.8,music:.38,fps:false,sky:0,wet:0,layout:0,hands:true,paints:lineup.map(c=>c.tint),designs:lineup.map(()=>designFor())}
  let road={},own={}
  try{road=JSON.parse(localStorage.getItem(roadKey))||{}}catch{}
  try{own=JSON.parse(localStorage.getItem(cityKey))||{}}catch{}
  for(const key of ['imperial','muted','vibration','leftPedals'])if(typeof road[key]==='boolean')p[key]=road[key]
  const caps={car:lineup.length-1,assist:1,gearbox:1,steering:1,reach:2,controlSize:2,contrast:2,track:tracks.length-1}
  for(const key in caps)if(Number.isFinite(road[key]))p[key]=clamp(Math.round(road[key]),0,caps[key])
  for(const key of ['sfx','music'])if(Number.isFinite(road[key]))p[key]=clamp(road[key],0,1)
  p.paints=p.paints.map((c,i)=>normalizedPaint(colours,c,road.paints?.[i]))
  p.designs=lineup.map((_,i)=>designFor(road.designs?.[i]))
  for(const key of ['car','sky','camera','wet'])if(Number.isFinite(own[key]))p[key]=own[key]
  if(typeof own.muted==='boolean')p.muted=own.muted
  return p
}

class PortoSera{
  constructor(){
    this.prefs=settings()
    this.ready=false
    this.paused=false
    this.city=buildCity()
    this.audio=new AudioDirector(this.prefs)
    this.hud=new HUD(name=>this.action(name))
    this.menu={page:null,key:code=>this.menuKey(code)}
    this.input=new Input(this)
    this.state=new CityDrive(this.city,(t,d)=>this.event(t,d))
    this.view=new CityView($('world'))
    this.fps=0
    this.dressHud()
  }
  dressHud(){
    // Keep the instrument cluster; the route ribbon becomes a district name
    // and the navigator draws the street grid around the car.
    const h=this.hud
    $('progress').parentElement.hidden=true
    $('next').textContent='Porto Sera'
    h.drawMap=s=>this.drawMap(s)
    const update=h.update.bind(h)
    h.update=(s,now,fps)=>{
      update(s,now,fps)
      const name=districtAt(s.x,s.z)
      if($('place').textContent!==name)$('place').textContent=name
      if($('next').textContent!=='Porto Sera')$('next').textContent='Porto Sera'
      const v=Math.round(s.peak*(this.prefs.imperial?.621371:1))
      const top='Top '+v+(this.prefs.imperial?' mph':' km/h')
      if($('remain').textContent!==top)$('remain').textContent=top
    }
    // Grid backdrop for the navigator, drawn once.
    const map=this.grid=document.createElement('canvas')
    map.width=map.height=1024
    const g=map.getContext('2d'),k=1024/SPAN
    g.fillStyle='#2a3238';g.fillRect(0,0,1024,1024)
    for(const b of this.city.blocks){
      g.fillStyle=b.kind==='park'?'#3d5a35':b.kind==='plaza'?'#5d5a52':'#121719'
      g.fillRect((b.x0+HALF)*k,(b.z0+HALF)*k,BLOCK*k,BLOCK*k)
    }
  }
  drawMap(s){
    const c=$('map'),g=c.getContext('2d'),w=c.width,zoom=1.15
    g.setTransform(1,0,0,1,0,0)
    g.clearRect(0,0,w,w)
    g.save()
    g.beginPath();g.arc(w/2,w/2,w/2-6,0,Math.PI*2);g.clip()
    g.translate(w/2,w/2)
    g.rotate(-s.yaw)
    g.scale(zoom,zoom)
    const k=1024/SPAN
    g.drawImage(this.grid,-(s.x+HALF)*k*(SPAN/1024),-(s.z+HALF)*k*(SPAN/1024),SPAN,SPAN)
    g.restore()
    g.fillStyle='#ffbf31'
    g.beginPath();g.moveTo(w/2,w/2-22);g.lineTo(w/2+14,w/2+16);g.lineTo(w/2,w/2+8);g.lineTo(w/2-14,w/2+16);g.closePath();g.fill()
  }
  async start(){
    const bar=$('bar'),msg=$('loadMessage')
    try{
      this.view.resize()
      await this.view.prepare(this.city,f=>{bar.style.transform='scaleX('+f.toFixed(3)+')'})
      this.city.traffic=new CityTraffic(this.view.touch?26:48)
      this.city.movers=this.city.traffic.cars
      msg.textContent='Preparing the garage'
      await this.applyCar()
      this.view.setStyle(this.prefs.sky)
      this.applyWeather()
      this.view.camIndex=Math.min(this.prefs.camera,cameraNames.length-1)
      this.applyPrefs()
    }catch(e){
      console.error(e)
      $('load').className='error'
      msg.textContent=/webgl|context/i.test(e?.message)?'WebGL 2 is unavailable. Enable graphics acceleration and refresh.':'The city could not load. '+(e?.message||'')
      return
    }
    this.ready=true
    $('load').style.opacity=0
    setTimeout(()=>$('load').hidden=true,450)
    $('hud').hidden=false
    addEventListener('resize',()=>this.view.resize())
    addEventListener('visibilitychange',()=>{if(document.hidden)this.pause(true)})
    let last=performance.now(),acc=0,frames=0
    const loop=now=>{
      requestAnimationFrame(loop)
      const dt=Math.min(.05,(now-last)/1000);last=now
      acc+=dt;frames++
      if(acc>.5){this.fps=frames/acc;acc=frames=0}
      const v=this.input.read()
      if(!this.paused){
        this.city.traffic.update(dt,now/1000,this.state)
        this.state.tick(v,dt)
        this.city.traffic.rules(this.state,now/1000,m=>this.hud.toast(m,1.6))
      }
      const climate=this.view.rig.local
      this.state.wetness=climate.wetness;this.state.rain=climate.rain
      this.audio.update(this.state)
      this.hud.update(this.state,now,this.fps)
      this.view.render(this.state,this.paused?null:v,this.city,now/1000,dt)
    }
    requestAnimationFrame(loop)
    this.hud.toast('Welcome to Porto Sera',2.6)
  }
  async applyCar(){
    const p=this.prefs,id=p.car
    this.state.select(id)
    await this.view.setCar(id,p.paints[id],p.designs[id])
  }
  applyWeather(){
    this.view.setWeather(this.prefs.wet)
  }
  applyPrefs(){
    const p=this.prefs
    this.state.assist=p.assist?'sport':'tour'
    this.state.manual=!!p.gearbox
    this.hud.updatePrefs({...p,camera:this.view.camIndex===3?4:0})
    this.audio.apply?.()
  }
  save(){
    const p=this.prefs
    try{localStorage.setItem(cityKey,JSON.stringify({car:p.car,sky:p.sky,wet:p.wet,camera:p.camera,muted:p.muted}))}catch{}
  }
  event(type,data){
    this.audio.cue(type,data)
    if(type==='impact'){this.hud.expire(Infinity);this.input.feedback.impact(data);this.view.crashes.impact(data);if(data.critical)this.hud.toast('Heavy impact',1.4)}
    if(type==='recover'){this.input.feedback.stop();this.view.crashes.reset(this.state);this.hud.toast('Car repaired',1.55)}
    if(type==='shiftLimit')this.hud.toast('Too fast for that gear',1.18)
  }
  action(name){
    if(!this.ready)return
    const p=this.prefs,s=this.state
    if(name==='pause'){this.pause(!this.paused);return}
    if(this.paused)return
    if(name==='sound'){p.muted=!p.muted;this.applyPrefs();this.save();this.audio.cue('tap')}
    if(name==='hud')this.hud.root.hidden=!this.hud.root.hidden
    if(name==='recover')s.recover()
    if(name==='upshift'||name==='downshift')s.paddle(name==='upshift'?1:-1)
    if(name==='camera'){p.camera=this.view.cycleCamera();this.applyPrefs();this.save()}
    if(name==='next'){p.muted=false;this.audio.switchTrack((p.track+1)%tracks.length);this.applyPrefs()}
    if(name==='full')document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.().catch(()=>{})
    if(name==='pilot')this.hud.toast('Cruise is off in the city')
  }
  pause(on){
    if(!this.ready||this.paused===on)return
    this.paused=on
    this.menu.page=on?'pause':null
    this.audio.paused?.(on)
    const o=$('overlay')
    o.hidden=!on
    if(!on){this.input.clear();return}
    this.audio.cue('confirm')
    this.drawMenu()
  }
  drawMenu(){
    const p=this.prefs,car=lineup[p.car]
    const row=(id,label,value)=>'<button class="cityRow" data-id="'+id+'"><span>'+label+'</span><b>'+value+'</b></button>'
    $('overlay').innerHTML='<div class="cityMenu" role="dialog" aria-label="Paused"><h2>Porto Sera</h2>'+
      row('resume','Resume','Esc')+
      row('car','Car',car.name)+
      row('paint','Paint',colours[typeof p.paints[p.car]==='number'?p.paints[p.car]:0]?.[0]??'Custom')+
      row('sky','Time of day',p.sky?'Sunset':'Afternoon')+
      row('wet','Weather',['Dry','Wet road','Rain'][p.wet]??'Dry')+
      row('camera','Camera',cameraNames[this.view.camIndex])+
      row('assist','Assist',p.assist?'Sport':'Tour')+
      row('sound','Sound',p.muted?'Off':'On')+
      row('recover','Reset car','R')+
      '<a class="cityRow" href="./index.html"><span>Passo Sera</span><b>'+icon('arrow',18)+'</b></a></div>'
    $('overlay').querySelectorAll('button[data-id]').forEach(b=>b.onclick=()=>this.choose(b.dataset.id))
  }
  async choose(id){
    const p=this.prefs
    this.audio.cue('tap')
    if(id==='resume')return this.pause(false)
    if(id==='car'){p.car=(p.car+1)%lineup.length;await this.applyCar()}
    if(id==='paint'){
      const cur=typeof p.paints[p.car]==='number'?p.paints[p.car]:-1
      p.paints[p.car]=(cur+1)%colours.length
      this.view.car.setPaint(p.paints[p.car])
    }
    if(id==='sky'){p.sky=p.sky?0:1;this.view.setStyle(p.sky)}
    if(id==='wet'){p.wet=(p.wet+1)%3;this.applyWeather()}
    if(id==='camera'){p.camera=this.view.cycleCamera();this.applyPrefs()}
    if(id==='assist'){p.assist=p.assist?0:1;this.applyPrefs()}
    if(id==='sound'){p.muted=!p.muted;this.applyPrefs()}
    if(id==='recover'){this.state.recover();return this.pause(false)}
    this.save()
    this.drawMenu()
  }
  menuKey(code){
    if(code==='Escape')this.pause(false)
  }
}

export function launch(){
  const game=globalThis.portoSera=new PortoSera()
  game.start()
}
