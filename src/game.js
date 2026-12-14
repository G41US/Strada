import * as T from 'three'
import {makeWorld,clamp} from './atlas.js'
import {createArchitecture} from './architecture.js'
import {createGround} from './ground.js'
import {roadsides} from './streets.js'
import {climate,makeProbe,skies} from './climate.js'
import {createBMW} from './bmw.js'
import {createTraffic} from './traffic.js'
import {createFlora} from './flora.js'
import {Soundscape} from './sound.js'
import {controller} from './control.js'
import {makeExhaust} from './exhaust.js'
import {makeBrakes} from './brakes.js'
import {makeWake} from './wake.js'
import {primeMap} from './prime.js'
import {finish} from './finish.js'
import {hud} from './ui.js'

export async function start(qa){
 const settings={weather:0,quality:2,blur:1,volume:.63,ev:1,sensitivity:1,showFps:true}
 if(!qa){try{const v=JSON.parse(localStorage.getItem('meridian1'));for(let k in settings)if(v&&typeof v[k]===typeof settings[k])settings[k]=v[k]}catch{}}
 for(const [key,lo,hi] of [['blur',0,1],['ev',.6,1.65],['volume',0,1],['sensitivity',.15,1.9],['quality',0,2],['weather',0,skies.length-1]]){
    const n=clamp(settings[key],lo,hi)
    settings[key]=(key==='quality'||key==='weather')?Math.round(n):n
 }
 const canvas=document.getElementById('world')
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!qa})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.155,6200)
 const stage=(t)=>{document.getElementById('stage').textContent=t}
 const audio=new Soundscape(),compose=finish(renderer)
 const resize=()=>{
   const ratio=Math.min(window.devicePixelRatio,[.78,1,1.38][settings.quality],Math.sqrt([1.1e6,2.08e6,3.69e6][settings.quality]/(innerWidth*innerHeight)))
   renderer.setPixelRatio(ratio)
   renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize)
 stage('Строим долину')
 const world=makeWorld(),street=roadsides(scene,world)
 const [ground,arch,sky,car,flora,traffic]=await Promise.all([createGround(scene,world),createArchitecture(scene,world),climate(scene,renderer),createBMW(scene),createFlora(scene,world),createTraffic(scene,world)])
 const wake=makeWake(scene),exhaust=makeExhaust(scene,car,audio),brakes=makeBrakes(scene,car,world)
 const probe=makeProbe(renderer,scene,car,arch,ground)
 stage('Настраиваем свет')
 let ui,weather=-1,t=0,full=true,frame=0,last=performance.now(),mark=last,ticks=0,fps=0
 const game=controller({world,bmw:car,traffic,camera,audio,settings,notice:s=>ui.notice(s)})
 function draw(dt=0,force=false){
   t+=dt;frame++
   const p=skies[settings.weather]
   if(weather!==settings.weather){weather=settings.weather;sky.select(weather);ground.wet.value=p.wet;full=true}
   if(ui.mode==='play'){ui.stepLook(dt);game.tick(dt,t)}
   game.pose(dt,t,p,ui.mode==='intro')
   wake.update(dt,game.car,world,p)
   exhaust.update(dt,game.car,p)
   brakes.update(dt,game.car,p)
   const pos=camera.position
   traffic.update(dt,game.position,game.car,p.night)
   arch.update(pos,p.night);street.update(pos,p.night)
   flora.update(dt,t,pos,p.wind,game.driving?car.root.position:null)
   ground.windTime.value=t
   sky.update(pos,t,settings.ev,camera)
   const near=game.driving||game.distance()<235
   if(near)probe.sample(force||full,t,settings.quality)
   car.root.visible=near
   ground.reflect(renderer,camera,car,settings.quality)
   renderer.shadowMap.needsUpdate=force||full||frame%2===0||settings.quality===2||game.driving
   compose(scene,camera,game,settings.quality,sky,t,car,settings.blur)
   full=false
   ui.sync(dt,fps)
 }
 stage('Готовим объекты вдоль маршрута')
 const initial=skies[settings.weather]
 sky.select(settings.weather)
 game.pose(0,0,initial,true)
 arch.update(camera.position,initial.night);street.update(camera.position,initial.night)
 traffic.update(0,game.position,game.car,initial.night)
 flora.update(0,0,camera.position,initial.wind,null)
 sky.update(camera.position,0,settings.ev,camera)
 const primed=primeMap(renderer,scene,camera)
 if(qa)window.chrome.webview.postMessage('log:'+JSON.stringify({primed}))
 const api={qa:!!qa,primed,scene,camera,renderer,game,settings,world,car,traffic,draw,audio,exhaust,brakes,resize,get time(){return t},refresh(){full=true}}
 ui=hud(api);api.ui=ui
 draw(.016,true)
 if(qa){await (await import('../tools/qa.js')).inspect(api);return}
 let next=0,mode=''
 function render(now){
   const interval=ui.mode==='play'?1000/60:ui.mode==='intro'?1000/24:500
   if(mode!==ui.mode){
     mode=ui.mode
     next=last=mark=now
     ticks=fps=0
   }
   if(!document.hidden&&(now+.65>=next||ui.dirty||full)){
     const dt=clamp((now-last)*.001,0,.09)
     next=now-next>=interval||ui.dirty||full?now+interval:next+interval
     last=now
     if(now-mark>750){fps=Math.round(ticks*1000/(now-mark));ticks=0;mark=now}
     ticks++
     draw(mode==='pause'?0:dt)
   }
   requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
