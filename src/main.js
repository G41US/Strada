import {inside,lots} from './studio/quarter.js'
import {onRidge} from './ridge.js'
import {updateFleet} from './transit.js'
import {streetAction,useStreet} from './street-life.js'
import {snapshot} from './phone.js'
import {forecast,runs,currentPin} from './life.js'
import {Career,carFor,cash,jobs} from './career.js'
import {careerDisplay,guide} from './career-menu.js'
import {insideVenue,venues} from './venues.js'
import {padPlan} from './gps.js'
import {approach,gate,placeName} from "./san-lupo.js"
import {profiles,pixelBudget,PHONE,ULTRA} from './fidelity.js'
import {handheld} from './surface-images.js'
import {showPlates} from './plates.js'
import {warmDevice,loaderProgress} from './warmup.js'
import {Journey} from './journey.js'
import {FramePacer,frameRates} from './pacing.js'
import {nextScale,resolutionPlan,WorkTimer} from './driving-resolution.js'
import {stillSamples} from './lens.js'
import {impactRate,captureImpact,wreckDuration} from './incident.js'
import {designFor,normalizedPaint} from './livery.js'
import {SectorBook} from './sectors.js'
import {Trial} from './trial.js'
import {climate} from './climate.js'
import {Renderer} from './renderer.js'
import {Drive,TICK} from './drive.js'
import {serie,coachFor,paintSlot} from './serie.js'
import {lineup,colours,paint} from './motor.js'
import {clamp,tunnelShade,sections} from './route.js'
import {Input} from './input.js'
import {icon} from './icons.js'
import {HUD} from './hud.js'
import {Menu} from './menu.js'
import {Duo} from './duo.js'
import {AudioDirector,tracks} from './audio.js'
import {districtAt} from './city-map.js'
import {atDoor,walkBlock} from './on-foot.js'
import {toggleWalk,enterZone} from './city-drive.js'
import {inBore} from './zone-tunnel.js'
import {DriftScore,spawn as padSpawn} from './drift-pad.js'
import {spawn as citySpawn} from './city-map.js'

const params=new URLSearchParams(location.search)
const staging=params.get('test')==='1'
const canvas=document.getElementById('world')
const loader=document.getElementById('load')
const saveKey='strada-passo-sera-1'
function settings(){
  const choices=[...lineup,...serie]
  const phone=handheld(matchMedia('(pointer:coarse)').matches,globalThis.innerWidth,globalThis.innerHeight)
  const p={
    body:0,sky:0,weather:0,layout:0,difficulty:0,camera:0,car:0,assist:0,gearbox:0,quality:phone||globalThis.StradaApp?PHONE:ULTRA,dynamic:true,frameLimit:0,traffic:true,hands:true,concept:false,imperial:true,vibration:false,cinematic:!matchMedia('(prefers-reduced-motion: reduce)').matches,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    steering:0,reach:1,controlSize:1,contrast:1,leftPedals:false,
    ultra:true,lite:true,muted:false,track:0,rival:0,sfx:.8,music:.38,fps:false,best:0,paints:choices.map(c=>c.tint),designs:choices.map(()=>designFor())
  }
  if(staging)return p
  let data
  try{data=JSON.parse(localStorage.getItem(saveKey))}catch{}
  if(!data)return p
  // Ultra is the default; earlier saves made before that switch move to it once.
  if(data.ultra!==true){data.quality=ULTRA;data.ultra=true}
  // Phone browsers close the page when Ultra outgrows their memory.
  if(phone&&!globalThis.StradaApp&&data.lite!==true)data.quality=PHONE
  const caps={steering:1,reach:2,controlSize:2,contrast:2,layout:1,difficulty:1,sky:2,weather:3,car:lineup.length-1,assist:1,gearbox:1,camera:4,quality:profiles.length-1,frameLimit:2,rival:2,track:tracks.length-1}
  for(const key in p){
    const value=data[key]
    if(typeof value==='boolean'&&typeof p[key]==='boolean')p[key]=value
    if(typeof p[key]==='number'&&Number.isFinite(value)){
      if(key in caps)p[key]=clamp(Math.round(value),0,caps[key])
      else p[key]=clamp(value,0,key==='best'?1e6:1)
    }
  }
  p.paints=p.paints.map((col,i)=>normalizedPaint(colours,col,data.paints?.[i]))
  p.designs=choices.map((_,i)=>designFor(data.designs?.[i]))
  p.body=coachFor(p.car,data.body)?.id??(p.concept&&p.car===1?7:p.car)
  return p
}
function fatal(e){
  console.error(e)
  loader.hidden=false;loader.className='error'
  document.getElementById('loadMessage').textContent=/webgl|context/i.test(e?.message)?
    'WebGL 2 is unavailable. Enable graphics acceleration in your browser and refresh this page.':
    'The game could not load. '+(e?.message||'Please check the game files and refresh.')
}
export class Strada {
  constructor(){
    this.prefs=settings()
    this.pacer=new FramePacer()
    this.hud=new HUD(name=>this.action(name))
    this.state=new Drive((type,data)=>this.event(type,data))
    let storage
    try{if(!staging)storage=localStorage}catch{}
    this.career=new Career(storage)
    this.wallet=document.createElement('button')
    this.wallet.id='wallet';this.wallet.hidden=true
    this.wallet.onclick=()=>{if(this.ready&&!this.menu.page)this.menu.show('career')}
    this.hud.root.append(this.wallet)
    // Tap an app on the phone he is holding. A drag still looks around.
    let down
    addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]})
    addEventListener('click',e=>{
      if(!this.state.walker?.phone||this.menu.page||e.target.closest?.('button,a,#menu')||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>12)return
      const app=this.game.phoneAt(e.clientX,e.clientY)
      if(app==='phone')this.menu.mobile=-1
      if(app)this.menu.show(app)
    })
    this.quick=document.createElement('div')
    this.quick.id='quick'
    this.quick.hidden=true
    this.quick.innerHTML='<button data-do="jump">Jump</button><button data-do="low">Crouch</button><button data-do="street" hidden></button>'
    this.quick.onclick=e=>{
      const s=this.state,w=s.walker,op=e.target.dataset.do
      e.target.blur()
      if(!this.ready||this.menu.page||w?.transfer||w?.climb)return
      if(op==='street')useStreet(this)
      if(w&&!w.seat&&op==='jump'){
        if(w.swim)w.dive=2.5
        else if(!w.lift){w.vertical=4.2;w.crouch=false}
      }
      if(w&&!w.seat&&op==='low')w.crouch=!w.crouch
    }
    this.hud.root.append(this.quick)
    const phone=this.phoneButton=document.createElement('button')
    phone.hidden=true;phone.setAttribute('aria-label','Phone');phone.title='Phone · J'
    phone.innerHTML=icon('phone',18)
    phone.onclick=()=>{
      phone.blur()
      const w=this.state.walker
      if(this.ready&&!this.menu.page&&!w?.transfer&&!w?.climb)this.action('phone')
    }
    this.hud.root.querySelector('.quick').prepend(phone)
    this.trial=new Trial()
    this.sectors=new SectorBook(staging)
    this.journey=new Journey(staging)
    this.audio=new AudioDirector(this.prefs)
    this.audio.onTrack=id=>{
      this.save()
      if(!this.menu.page)this.hud.toast('Now playing   /   '+tracks[id],3)
    }
    this.input=new Input(this)
    this.menu=new Menu(this)
    this.duo=new Duo(this,staging)
    this.hideHud=false
    this.record=false
    this.fps=0
    this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
    this.still=true;this.samples=0;this.saving=false
    this.step=0
    this.last=0;this.lastDraw=0;this.autoScale=.88;this.cooldown=0
    this.resetStats()
    this.frame=this.frame.bind(this)
    this.dirty=true
  }
  async prepare(){
    const report=loaderProgress(loader,document.getElementById('loadMessage'),!!window.__stradaFiles)
    report(0,'Opening the route')
    const game=this.game=new Renderer(canvas,v=>report(.54*v,v<.49?'Loading the landscape':'Preparing the road'))
    await Promise.all([game.prepare(this.prefs.quality,()=>{game.force=true;this.invalidate()}),this.trial.prepare(this.prefs.best,staging)])
    this.hud.chart.attach(game)
    this.workTimer=new WorkTimer(game.r.getContext())
    const sample=this.audio.surfaceMaps(game.rig.u,game.r,game.funivia?.run)
      .then(()=>{this.state.sampleWater=game.trails.sample=this.audio.sonic.water})
    if(this.prefs.body)await this.select(this.prefs.car,this.prefs.body)
    else this.applyDesign()
    this.applyPrefs()
    this.state.cityMap=game.cityMap
    this.state.cityZone=game.cityZone
    this.state.roadObjects=game.villages?.colliders
    this.state.neonZone=game.neonZone
    game.padZone.map.plan=padPlan
    this.state.padZone=game.padZone
    this.drift=new DriftScore()
    this.cityHud()
    this.state.reset()
    this.journey.begin(this.state)
    // city.html opens on the coast road just before Porto Sera.
    if(params.has('city'))this.state.reset(23990)
    // The game opens on the drift pad; its north gap leads onto the road to Porto Sera.
    else if(!params.has('test'))enterZone(this.state,game.padZone,{...padSpawn})
    report(.55,'Preparing the light')
    await Promise.all([sample,warmDevice(game,(v,stage)=>report(.55+.4*v,stage),this.prefs.camera===4)])
    report(.97,'Ready at Lago di Sera')
    game.draw(this.state,0,null,true)
    this.samples=1;this.dirty=false
    this.hud.update(this.state,performance.now(),0)
    report(1,'Ready at Lago di Sera')
    this.hud.root.hidden=staging&&!params.has('hud')
    if(staging)loader.hidden=true
    else{
      loader.classList.add('done')
      setTimeout(()=>loader.hidden=true,470)
    }
    this.ready=true
    this.duo.ready()
    if(staging||import.meta.env.DEV||params.has('diagnostics')){
      Object.assign(window,{game,state:this.state,app:this,ready:true})
      if(staging)this.installStudio()
    }
    if(!staging)requestAnimationFrame(this.frame)
    const checkpoint=()=>{if(this.career.active)this.career.save();return this.state.pair?this.duo.checkpoint():this.journey.checkpoint(this.state,true)}
    addEventListener('pagehide',checkpoint)
    addEventListener('resize',()=>{this.plan=null;this.quality();game.resize();this.invalidate()})
    document.addEventListener('fullscreenchange',()=>{
      if(this.menu.page==='settings')this.menu.build()
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)checkpoint()
      if(document.hidden&&this.state.started&&!this.menu.page&&!staging)this.menu.show('pause')
      this.audio.sleep(document.hidden)
      this.last=0
      this.clearInput()
      this.invalidate()
    })
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      this.lost=true
      this.audio.sleep(true)
      if(!this.menu.page)this.menu.show('pause')
      loader.hidden=false;loader.className='error'
      document.getElementById('loadMessage').textContent='Graphics paused. Waiting for the browser to restore WebGL.'
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      game.force=true
      this.workTimer=new WorkTimer(game.r.getContext())
      this.lost=false;this.last=0
      this.audio.sleep(false)
      loader.hidden=true
      this.invalidate()
    })
  }
  // Start a free drive inside a zone: the drift pad or Porto Sera.
  enterZone(name){
    this.restart(0,'drive',name)
  }
  // Inside Porto Sera the route ribbon names the district instead.
  cityHud(){
    const hud=this.hud,update=hud.update.bind(hud),$=id=>document.getElementById(id)
    // A walk button beside the camera controls, shown only in the city.
    const walk=document.createElement('button')
    walk.className='tapCamera cityWalk';walk.setAttribute('aria-label','Get out and walk  /  T')
    walk.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v3M8 12l3-4 4 1 2 4M11 8l-1 5"/></svg>'
    walk.onclick=()=>{this.action('walk');walk.blur()}
    this.phoneButton.after(walk)
    hud.update=(s,now,fps)=>{
      update(s,now,fps)
      hud.root.classList.toggle('inCity',!!s.city)
      hud.root.classList.toggle('onFoot',!!s.walker)
      hud.root.classList.toggle('transferring',!!s.walker?.transfer)
      $('enterCar').hidden=!atDoor(s)
      hud.root.classList.toggle('riding',!!(s.walker?.ride||s.walker?.seat))
      if(s.walker?.phone)this.phoneInfo()
      hud.root.classList.toggle('hasPlan',!!s.city?.plan)
      const score=this.driftHud??=Object.assign(document.createElement('div'),{className:'driftScore'})
      if(!score.parentNode)hud.root.querySelector('.nextLeg').after(score)
      score.hidden=!s.drift||!!s.walker
      if(!s.city)return
      const set=(id,v)=>{if(hud.route&&id!=='place')return;const el=$(id);if(el.textContent!==v)el.textContent=v}
      if(s.drift&&!s.walker){
        const d=this.drift
        set('place','Lago di Sera');set('next','Drift pad');set('remain','Best '+Math.round(d.best).toLocaleString())
        score.innerHTML='<b>'+Math.round(d.points+d.run).toLocaleString()+'</b>'+(d.run>0?'<span>+'+Math.round(d.run).toLocaleString()+'  x'+d.chain.toFixed(1)+'  '+Math.round(d.angle*57.3)+'°</span>':'<span>Drift to score</span>')
        return
      }
      const p=s.walker??s
      if(p.ride?.loan){
        const v=p.ride
        set('place',v.label);set('next','Motor pool')
        set('remain',(v.speed<0?'R ':'')+Math.round(Math.abs(v.speed)*3.6)+' km/h')
        return
      }
      if(s.drift){set('place','Lago di Sera');set('next','Drift pad');set('remain','Free roam');return}
      const venue=s.walker&&(insideVenue(s.frame?.name,p)||(s.frame?.name==='city'&&inside(p)))
      if(venue){
        const visited=this.visited??=new Set()
        if(!visited.has(venue.name)){
          visited.add(venue.name)
          hud.toast(venue.name+'  ·  '+visited.size+' / '+(venues.length+lots.length)+' discovered',2)
        }
        set('place',venue.name);set('next','Exploring');set('remain','On foot')
        return
      }
      if(s.city.tunnel&&inBore(s.city.tunnel,p.x,p.z)){
        set('place','Galleria Sera');set('next',Math.cos(p.view??p.yaw)>0?'Kabukichō-9':'Porto Sera');set('remain','Free roam');return
      }
      if(s.frame?.name==='city'&&onRidge(p.x,p.z)){set('place','Passo Alto');set('next','Western pass');set('remain','Free roam');return}
      if(s.frame?.name==='neon'){set('place','Kabukichō-9');set('next','Neon district');set('remain','Free roam');return}
      const here=s.walker??s,place=placeName(here.x,here.z)
      if(place){set("place",place);set("next","San Lupo");set("remain","Free roam");return}
      set('place',districtAt(s.walker?.x??s.x,s.walker?.z??s.z));set('next',here.x< -473?'Ponente':'Porto Sera');set('remain','Free roam')
    }
  }
  installStudio(){
    const g=this.game,s=this.state
    g.scale=1;g.nature.density=1;g.resize()
    window.show=(d=0,style='afternoon',view=0,orb=null,l=1.38)=>{
      s.select(g.car.data.id)
      s.weather=g.rig.weather
      s.reset(d);s.l=l;s.lamps=tunnelShade(d)
      g.rig.style=style;g.camIndex=view
      this.hud.updatePrefs({...this.prefs,camera:view})
      g.force=true
      g.draw(s,0,orb)
      g.draw(s,0,orb)
      for(let i=1;i<Math.min(8,Number(params.get('samples')));i++)g.refine(s,i)
      this.hud.nextMap=0
      if(!this.hud.root.hidden)this.hud.update(s,performance.now(),0)
    }
    window.show()
  }
  save(){
    const original=this.career?.active&&carFor(this.career.freeBody)
    const prefs=original?{...this.prefs,body:original.id,car:original.chassis,concept:original.id===7}:this.prefs
    if(!staging)try{localStorage.setItem(saveKey,JSON.stringify(prefs))}catch{}
  }
  invalidate(){this.dirty=true}
  clearInput(){this.pacer.reset();this.input.clear();this.state.request=0;this.step=0;this.last=0;this.resetStats()}
  resetStats(){this.stats={start:0,count:0,steady:0,seconds:0,fast:0,lag:0}}
  // A free drive from the start begins on the drift pad, like a fresh load.
  restart(distance=0,mode=this.state.mode,zone=distance===0&&mode==='drive'?'pad':null){
    this.hud.setWaypoint(null)
    this.state.difficulty=this.prefs.difficulty
    this.state.reset(distance,mode)
    this.journey.begin(this.state)
    this.trial.start(this.state)
    this.sectors.result=null
    this.record=false
    this.game.crashes.reset()
    this.hud.peer('')
    this.hud.expire(Infinity)
    this.game.trails.reset()
    this.game.leaves.reset()
    this.game.cockpit.repair?.()
    this.game.force=true
    this.hud.nextMap=0
    this.audio.bird=3
    this.menu.close()
    this.applyPrefs()
    if(zone&&!this.state.pair&&this.game.padZone){
      const z={pad:[this.game.padZone,padSpawn],city:[this.game.cityZone,citySpawn],lupo:[this.game.cityZone,{x:approach+2,z:gate+12,yaw:0}],neon:[this.game.neonZone,this.game.neonDistrict.spawn]}[zone]
      enterZone(this.state,z[0],{...z[1]})
    }
  }
  async select(id,body=id){
    if(body!==id&&!(body===7&&id===1)&&!coachFor(id,body))return
    if(body===this.game.car?.data?.variant||(this.state.competing||this.state.racing)&&this.state.started)return
    await this.game.changeCar(id,this.prefs.paints[paintSlot(id,body)],body)
    this.prefs.body=body
    this.prefs.concept=body===7
    this.state.select(id,true,body)
    this.state.doorMount=this.game.car?.data?.door
    this.prefs.car=id
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  applyDesign(){
    const id=paintSlot(this.state.carId,this.prefs.body)
    this.game.car.setPaint(this.prefs.paints[id])
    this.state.railPaint=paint(this.prefs.paints[id]).toArray()
    this.game.car.setDesign(this.prefs.designs[id])
  }
  // What the lead's phone shows while he is looking at it.
  phoneInfo(){
    const phone=this.game.avatar?.phone,c=this.career
    if(!phone)return
    const run=c.active&&c.data.life.run,j=c.active&&c.data.job,job=j&&jobs[j.id],left=j&&j.stage&&job.limit?Math.ceil(j.left):0
    phone.info={title:document.getElementById('place').textContent,cash:c.active?cash(c.data.cash):null,
      lines:run?[runs[run.id][0],currentPin(c.data.life).name,'Pays '+cash(runs[run.id][2])]:j?[job.name,venues[c.stop].name,left?Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' left':'Pays '+cash(job.pay)]:
        c.active?['Apps','No active job','Tap to open']:['Apps','Free drive','Tap to open']}
  }
  setPaint(){
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  quality(){
    const g=this.game,q=this.prefs.quality
    const rate=frameRates[this.prefs.frameLimit]||60
    if(!this.plan||q!==this.plan.profile||rate!==this.plan.rate){
      g.images?.select(q)
      this.plan=resolutionPlan(profiles[q],g.canvas.clientWidth,g.canvas.clientHeight,devicePixelRatio,rate)
      Object.assign(this.plan,{profile:q,rate})
      this.autoScale=this.plan.initial
      this.cooldown=0
    }
    const {view,scale,mirrorScale,driving}=pixelBudget(q,this.autoScale,this.still,this.prefs.dynamic)
    if(g.view!==view||g.scale!==scale||g.mirrorScale!==mirrorScale||g.adaptive!==driving){
      this.workTimer?.reset()
      g.setFidelity(view,scale,mirrorScale,driving)
    }
  }
  applyPrefs(){
    const p=this.prefs,g=this.game,s=this.state
    const light=s.pair&&this.duo.setup||p
    const style=['journey','afternoon','sunset'][light.sky]
    if(g.rig.style!==style||g.rig.weather!==light.weather)g.force=true
    s.weather=g.rig.weather=light.weather
    climate(s,light.weather,s.d)
    g.rig.style=style
    g.camIndex=p.camera;g.motion=p.motion
    if(s.pair||!p.cinematic||this.reducedMotion.matches)s.incident=null
    g.cockpit.imperial=!!p.imperial
    g.cockpit.hands=p.hands
    this.quality()
    s.assist=p.assist?'sport':'tour'
    s.manual=p.gearbox===1
    if(!s.manual)s.request=0
    if(!s.competing)s.difficulty=p.difficulty
    s.trafficEnabled=p.traffic&&!s.racing&&!s.competing&&!s.pair
    s.updateTraffic(0)
    this.trial.show(s,p.rival)
    this.audio.apply()
    this.hud.updatePrefs(p)
    this.hud.nextMap=0
    this.save()
    this.invalidate()
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.hud.toast('Fullscreen is unavailable in this browser')}
    this.invalidate()
  }
  async photo(){
    if(this.saving||this.lost||this.menu.page!=='photo')return
    const {state:s,game:g}=this
    const orbit=this.menu.orbit
    const button=this.menu.root.querySelector('[data-action="download"]')
    const label=button?.innerHTML
    const name=sections[Math.min(5,s.sector)].name
    const pixels=matchMedia('(pointer:coarse)').matches?2073600:3686400
    this.saving=true
    if(button){button.disabled=true;button.textContent='Exposing…'}
    try{
      g.resize(pixels)
      g.draw(s,s.time,{...orbit},true)
      // One GPU submission per refresh keeps large captures responsive.
      for(let i=1;i<stillSamples(orbit,true);i++){
        await new Promise(resolve=>requestAnimationFrame(resolve))
        if(this.lost||this.menu.page!=='photo'||this.menu.orbit!==orbit||g.force)return
        g.refine(s,i)
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!blob)throw new Error('Empty image')
      snapshot(canvas,this.career.storage)
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='Velora - '+name+' - '+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }catch(error){
      console.warn('Photo unavailable',error)
      this.hud.toast('Could not save this photo')
    }finally{
      if(button){button.disabled=false;button.innerHTML=label}
      this.saving=false
      if(!this.lost)g.resize()
      this.invalidate()
    }
  }
  action(name){
    if(!this.ready||this.menu.page)return
    const s=this.state,p=this.prefs
    if(name==='gps'&&s.openRoad&&!s.walker?.transfer){this.menu.show('gps');return}
    if(name==='pause'||name==='photo'){
      this.audio.cue('confirm')
      this.menu.show(name)
    }
    if(name==='sound'){
      p.muted=!p.muted
      this.applyPrefs()
      this.audio.cue('tap')
    }
    if(name==='hud'){
      this.hideHud=!this.hideHud
      this.hud.root.hidden=this.hideHud
      this.hud.nextMap=0
    }
    if(name==='recover'&&!s.walker){
      if(this.career.active)this.menu.show('career')
      else s.recover()
    }
    if(name==='walk'&&s.walker?.ride){useStreet(this);return}
    if(name==='walk'&&s.city&&!s.walker?.transfer){
      s.doorMount=this.game.car?.data?.door
      if(toggleWalk(s)){
        this.input.clear()
        this.game.freeOrbit=null
        this.game.force=true
      }else this.hud.toast(walkBlock(s),1.4)
    }
    if(name==='phone'){
      const w=s.walker
      // On his feet he takes it out; at the wheel the apps open directly.
      if(w&&!w.ride&&!w.swim&&this.game.avatar){
        if(w.transfer||w.climb||w.lift)return
        w.phone=!w.phone;w.crouch=false
        this.audio.cue('tap');this.game.force=true
      }else if(s.openRoad&&!w?.transfer){this.menu.mobile=-1;this.menu.show('phone')}
      return
    }
    if(s.walker&&['pilot','upshift','downshift','camera'].includes(name))return
    if(name==='upshift'||name==='downshift')s.paddle(name==='upshift'?1:-1)
    if(name==='pilot'){
      if(s.competing)this.hud.toast('Cruise is off during races')
      else if(s.racing)this.hud.toast('Cruise is off during time trials')
      else s.toggleCruise()
    }
    if(name==='camera'){
      if(s.wrecked&&s.incident){s.incident=null;this.invalidate();return}
      // The camera button also leaves the free camera.
      if(this.game.freeOrbit)this.game.freeOrbit=null
      else p.camera=(p.camera+1)%5
      this.applyPrefs()
    }
    if(name==='next'){
      p.muted=false
      if(!p.music)p.music=.38
      this.audio.switchTrack((p.track+1)%tracks.length)
      this.applyPrefs()
    }
    if(name==='full')this.fullscreen()
    this.invalidate()
  }
  event(type,data){
    const {state:s,hud,game:g}=this
    if(type==='walk'){
      this.input.clear()
      hud.toast(data?(this.input.controller?'Left stick to move   /   B to enter':hud.isTouch.matches?
        'Swipe to look around   /   Hold Run to sprint':'WASD to move   /   Shift to run   /   J for phone   /   T to enter'):'Back in the car',2.5)
      g.force=true
      return
    }
    if(type==='city'){
      this.drift.reset()
      this.zoneAt=performance.now()
      hud.current=-1 // repaint the road labels after a zone
      hud.toast(data==='city'?(s.z>500?'Passo Alto · Western pass':'Welcome to Porto Sera'):data==='pad'?'Drift pad   /   Space to kick the rear out':data==='neon'?'Kabukichō-9   /   T to walk':'Passo Sera',2.4)
      // No forced redraw: driving across a zone edge must not rebuild every cache at once.
      return
    }
    this.audio.cue(type,data)
    if(type==='impact'&&this.career.active&&data.other===s.patrol&&s.patrol)this.career.report(1)
    if(type==='impact'&&s.drift&&data.deltaV>3)this.drift.crash()
    if(type==='blowout')this.input.feedback.blowout()
    if(type==='impact'){
      hud.expire(Infinity)
      if(data.critical)s.incident=captureImpact(s,data,!s.pair&&this.prefs.cinematic&&!this.reducedMotion.matches)
      this.input.feedback.impact(data)
      g.crashes.impact(data)
      g.cockpit.impact?.(data)
      if(data.penalty>0)hud.toast('Impact   +'+data.penalty+' s',1.45)
    }
    if(type==='recover'){
      this.input.feedback.stop()
      g.crashes.reset(s)
      g.trails.reset()
      g.leaves.reset()
      g.cockpit.repair?.()
      g.force=true
      hud.toast(data?.penalty?'Car repaired   +'+data.penalty+' s':'Car repaired',1.55)
    }
    if(type==='shiftLimit')hud.toast('Too fast for that gear',1.18)
    if(type==='pilot')this.audio.cue(data?'confirm':'back')
    if(type==='split')hud.toast(this.sectors.notice(s,this.trial,this.prefs.rival),3)
    if(type==='finish'){
      if(s.pair){this.menu.show('duoFinish');return}
      if(s.racing&&s.valid&&(!this.prefs.best||s.timing<this.prefs.best)){
        this.record=true;this.prefs.best=s.timing;this.save()
      }
      this.journey.finish(s)
      this.sectors.finish(s,this.trial,this.prefs.rival)
      this.trial.finish(s,this.record,!staging)
      this.menu.show('finish')
    }
  }
  measure(now,dt){
    const f=this.stats
    const target=frameRates[this.prefs.frameLimit]||60
    if(!f.start){f.start=now;return}
    f.count++
    // Include every interval in displayed FPS. Use only normal frame
    // intervals to decide whether fewer shaded pixels would actually help.
    if(dt>0&&dt<.157){
      f.steady++;f.seconds+=dt
      if(dt*target>1.32)f.lag++
      if(dt*target<1.08)f.fast++
    }
    const elapsed=now-f.start
    if(elapsed<1160)return
    this.fps=1000*f.count/elapsed
    // Auto resolution holds still inside a zone and for a few seconds after a
    // zone edge: a resolution change reallocates buffers (a visible hitch),
    // and the pad's wide wet surface must not pull the road's quality down.
    // Phones do adapt there: a brief hitch beats a slow city.
    const calm=(!this.state.frame||this.game.handheld)&&now-(this.zoneAt??-1e9)>6000
    if(calm&&this.prefs.dynamic&&now>this.cooldown&&f.seconds>.59){
      const next=nextScale(this.autoScale,this.plan,f,target,this.workTimer.cost())
      if(next!==this.autoScale){
        this.cooldown=now+(next>this.autoScale?3390:1060)
        this.autoScale=next
        this.quality()
      }
    }
    this.resetStats()
  }
  frame(now){
    requestAnimationFrame(this.frame)
    if(document.hidden||this.lost||this.saving)return
    const s=this.state,g=this.game
    const seconds=this.last?(now-this.last)*.001:0
    this.last=now
    const input=this.input.read()
    if(s.panel&&(input.throttle||Math.abs(s.vel)>.6))s.panel=0
    if(s.openDoor&&(s.walker||input.throttle||input.brake||Math.abs(s.vel)>.5))s.openDoor=false
    if(this.career.active){
      const a=this.career.data.life
      const mode=a.live?forecast(a.clock):this.prefs.weather
      if(s.weather!==mode){
        s.weather=g.rig.weather=mode;climate(s,mode,s.d);g.force=true
      }
    }
    if(s.pair)this.duo.tickGate()
    if(g.look.update(input,seconds,!!this.menu.page,this.reducedMotion.matches))this.invalidate()
    const parked=!s.walker&&!s.pair&&!s.panel&&!s.signal&&!g.car?.inspection?.angle&&!s.time&&!s.started&&!s.autopilot&&s.rain<.01&&
      !input.brake&&!input.hand&&!input.throttle&&!input.turn
    const still=!!this.menu.page||parked||this.duo.locked
    if(this.still!==still){
      this.still=still
      this.dirty=true
      this.fps=0
      this.resetStats()
      this.quality()
    }
    if(!still){
      this.step+=clamp(seconds,0,.1)
      while(this.step>=TICK&&!s.finished){
        const budget=TICK/impactRate(s)
        if(this.step<budget)break
        this.step-=budget
        s.tick(input)
        this.input.feedback.sample(s,TICK)
        if(s.racing)this.trial.tick(s)
        if(s.wrecked&&s.wreckTime>wreckDuration)s.recover()
      }
      const traffic=g.cityMap?.traffic
      if(g.cityMap?.services&&g.nearCity!==false)updateFleet(g.cityMap.services,s,clamp(seconds,0,.1))
      if(traffic&&g.nearCity!==false){
        // One clock for the signals drawn by the renderer and the traffic.
        const hour=((g.dayP??.25)*24+6)%24
        traffic.rush=!!s.city&&(hour>=7&&hour<9||hour>=16&&hour<19)
        traffic.update(clamp(seconds,0,.1),now/1000,s.frame?.name==='city'?s:null)
        if(s.frame?.name==='city'&&(!s.walker||s.walker.ride?.loan))traffic.rules(s.walker?.ride??s,now/1000,m=>{
          if(m==='Red light')this.career.report(1)
          this.hud.toast(m,1.6)
        })
      }
      if(g.nearPad!==false)g.drifters?.update(clamp(seconds,0,.1))
      if(s.drift&&!s.walker)this.drift.update(s,clamp(seconds,0,.1))
      this.career.step(s,clamp(seconds,0,.1),m=>this.hud.toast(m,2.5),i=>guide(this,i),p=>this.hud.setWaypoint(p))
      if(!this.career.active&&!s.pair&&!s.walker?.ride?.loan)this.journey.checkpoint(s)
      this.input.feedback.flush(now)
      if(s.racing&&!s.finished)this.trial.show(s,this.prefs.rival)
      const active=!!s.pair||!!s.city||s.wrecked||s.autopilot||Math.abs(s.vel)>.12||s.idle<1.6||(s.racing||s.competing)&&s.started
      if(!active&&!this.dirty&&now-this.lastDraw<65)return
      if(!this.pacer.present(now,frameRates[this.prefs.frameLimit],this.dirty||s.finished))return
      if(active)this.measure(now,(now-this.lastDraw)*.001)
      else{this.fps=0;this.resetStats()}
      this.audio.update(s)
      if(!this.hud.root.hidden){
        if(s.pair&&now>=this.hud.nextMap)this.hud.peer(this.duo.status())
        this.hud.update(s,now,this.fps)
      }
    }else{
      if(!this.menu.page&&this.dirty){
        this.audio.update(s)
        if(!this.hud.root.hidden)this.hud.update(s,now,0)
      }
      this.hud.expire(now)
      if(!this.dirty){
        if(this.samples<stillSamples(this.menu.page==='photo'?this.menu.orbit:null))g.refine(s,this.samples++)
        return
      }
    }
    careerDisplay(this)
    this.phoneButton.hidden=!!s.pair&&!s.pair.convoy||!s.openRoad||!!s.walker?.transfer
    this.quick.hidden=this.phoneButton.hidden||!s.walker
    if(!this.quick.hidden){
      const w=s.walker
      const action=streetAction(s),button=this.quick.children[2]
      button.hidden=!action||!!w?.phone
      if(action&&button.textContent!==action.name)button.textContent=action.name
      this.quick.children[0].hidden=!!(w?.ride||w?.phone)
      const mode=w?.swim?'Dive':'Jump'
      if(this.quick.children[0].textContent!==mode)this.quick.children[0].textContent=mode
      this.quick.children[1].hidden=!!(w?.swim||w?.ride||w?.phone)
      this.quick.children[1].classList.toggle('chosen',!!w?.crouch)
    }
    if(s.walker?.transfer||canvas.style.opacity){
      canvas.style.opacity=s.walker?.fade&&!this.menu.page?String(1-s.walker.fade):''
    }
    this.lastDraw=now
    this.dirty=false
    this.samples=1
    const measure=!still&&this.prefs.dynamic&&this.workTimer.begin()
    try{g.draw(s,s.time,this.menu.page?this.menu.orbit:null,still)}
    finally{if(measure)this.workTimer.end()}
  }
}

async function start(){
  const release=showPlates(loader)
  try{const app=new Strada();await app.prepare()}finally{release()}
}
export function launch(){return start().catch(fatal)}
