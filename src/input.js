import {OrbitGesture} from './orbit.js'
import {clamp} from './route.js'
import {TouchDeck} from './touch.js'
import {Feedback} from './feedback.js'

const commands={
  KeyG:'gps',Escape:'pause',KeyP:'photo',KeyH:'hud',KeyC:'camera',KeyV:'pilot',
  KeyM:'sound',KeyN:'next',KeyF:'full',KeyR:'recover',KeyX:'upshift',KeyZ:'downshift',KeyT:'walk',KeyJ:'phone'
}
const directions={
  ArrowLeft:'left',ArrowRight:'right',ArrowUp:'throttle',ArrowDown:'brake',
  KeyW:'throttle',KeyS:'brake',KeyA:'left',KeyD:'right',Space:'hand',
  KeyQ:'lookLeft',KeyE:'lookRight',KeyB:'back'
}
const footKeys={
  KeyW:'forward',KeyS:'reverse',KeyA:'left',KeyD:'right',
  ArrowUp:'forward',ArrowDown:'reverse',ArrowLeft:'left',ArrowRight:'right',
  KeyQ:'panLeft',KeyE:'panRight',ShiftLeft:'run',ShiftRight:'run',Space:'run'
}
const footAxes={moveX:0,moveZ:0,run:0,pan:0,tilt:0}
const menuKeys=new Set(['KeyG','Enter','Equal','Minus','NumpadAdd','NumpadSubtract'])
const padButtons=['Space','Escape','KeyR','KeyC',null,null,null,null,'KeyP','Escape','KeyV',null,'ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const deadZone=x=>Math.sign(x)*clamp((Math.abs(x)-.098)/.902,0,1)
export class Input {
  constructor(app){
    this.app=app
    this.keys=new Set()
    this.deck=new TouchDeck(app.prefs)
    this.pressed=[]
    this.pad=null
    this.feedback=new Feedback()
    this.readPads=true
    this.controller=false
    this.values={turn:0,throttle:0,brake:0,hand:0,look:0,back:0}
    this.freeGesture=new OrbitGesture()
    const unlock=()=>app.audio.start()
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||!app.ready||e.target?.closest?.('input,textarea,select,[contenteditable]'))return
      this.controller=false
      const code=e.code
      const bindings=app.state?.walker&&!app.menu.page?footKeys:directions
      if(!(bindings[code]||commands[code]||menuKeys.has(code)&&app.menu.page))return
      e.preventDefault()
      if(!e.repeat)unlock()
      if(app.menu.page){
        if(!e.repeat||code.startsWith('Arrow'))app.menu.key(code)
      }else if(bindings[code]){
        this.keys.add(code)
      }else if(!e.repeat)app.action(commands[code])
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('pointerdown',e=>{
      if(!app.ready)return
      this.controller=false
      unlock()
      const target=e.target.closest?.('[data-hold]')
      if(target&&!app.menu.page){
        e.preventDefault()
        this.deck.begin(e,target)
      }else if(!app.menu.page&&!e.target.closest?.('button,a,input,select,[data-action],#menu')){
        // Drag on the open screen to swing a free camera round the car; pinch
        // to zoom; double-tap (or the camera button) to return to the chase view.
        if(app.state?.walker){
          if(!app.state.walker.transfer&&!this.freeGesture.points.size)this.freeGesture.start(e.pointerId,e.clientX,e.clientY)
          return
        }
        const now=performance.now(),last=this.lastTap
        this.lastTap={t:now,x:e.clientX,y:e.clientY}
        if(last&&now-last.t<320&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<30){app.game.freeOrbit=null;this.lastTap=null;return}
        if(this.freeGesture.start(e.pointerId,e.clientX,e.clientY))this.freeMoved=false
      }
    })
    addEventListener('pointermove',e=>{
      this.deck.move(e)
      if(!this.freeGesture.points.has(e.pointerId))return
      const g=app.game
      const w=app.state?.walker
      if(w){
        const p=this.freeGesture.points.get(e.pointerId)
        if(!app.menu.page&&!w.transfer){
          w.view+=(e.clientX-p.x)*.006
          w.pitch=clamp(w.pitch+(e.clientY-p.y)*.005,-.12,.87)
        }
        p.x=e.clientX;p.y=e.clientY
        return
      }
      if(!g.freeOrbit){
        const p=this.freeGesture.points.get(e.pointerId)
        if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<8)return
        g.freeOrbit={azimuth:0,pitch:.22,radius:6.4,height:.75,fov:52}
      }
      this.freeGesture.move(g.freeOrbit,e.pointerId,e.clientX,e.clientY)
      // Pinch also pulls the camera in or out, not just the lens.
      if(this.freeGesture.points.size===2)g.freeOrbit.radius=Math.min(16,Math.max(3.2,6.4*52/g.freeOrbit.fov))
    },{passive:true})
    for(const ev of ['pointerup','lostpointercapture','pointercancel'])addEventListener(ev,e=>{this.deck.end(e.pointerId);this.freeGesture.end(e.pointerId)})
    addEventListener('resize',()=>this.clear())
    addEventListener('gamepaddisconnected',()=>{this.pad=null;this.pressed=[];this.feedback.attach(null)})
    addEventListener('blur',()=>this.clear())
    addEventListener('contextmenu',e=>{if(e.target.closest?.('#touch'))e.preventDefault()})
  }
  clear(){
    this.feedback.stop()
    this.keys.clear()
    this.freeGesture.clear()
    this.lastTap=null
    Object.assign(this.values,footAxes)
    this.deck.clear()
    this.values.turn=this.values.throttle=this.values.brake=this.values.hand=this.values.look=this.values.back=0
  }
  read(){
    const {app,values:v}=this
    v.turn=v.throttle=v.brake=v.hand=v.look=v.back=0
    Object.assign(v,footAxes)
    const apply=type=>{
      if(type==='left')v.turn--
      else if(type==='right')v.turn++
      else if(type==='lookLeft')v.look--
      else if(type==='lookRight')v.look++
      else if(type)v[type]=1
    }
    let pad
    // A denied Gamepad API in an embedded browser must not block keys.
    if(this.readPads)try{pad=navigator.getGamepads?.()}catch{this.readPads=false}
    this.pad=null
    if(pad)for(const p of pad)if(p&&p.connected&&p.mapping==='standard'){
      this.pad=p
      const val=i=>p.buttons[i]?.value||0
      for(let i=0;i<padButtons.length;i++){
        const active=val(i)>.52
        if(active&&!this.pressed[i]){
          this.controller=true
          const code=app.state?.city&&!app.menu.page&&i===1?'KeyT':
            app.menu.page==='settings'&&i===4?'KeyQ':
            app.menu.page==='settings'&&i===5?'KeyE':
            app.menu.page==='photo'&&i===4?'KeyF':
            app.menu.page==='photo'&&i===5?'KeyG':
            app.prefs.gearbox&&!app.menu.page&&i===4?'KeyZ':
            app.prefs.gearbox&&!app.menu.page&&i===5?'KeyX':padButtons[i]
          if(!app.audio.ac)app.audio.start()
          if(code){
            if(app.menu.page)app.menu.key(code)
            else if(commands[code]&&(i!==1||code==='KeyT'))app.action(commands[code])
          }
        }
        this.pressed[i]=active
      }
      if(!app.menu.page&&app.state?.walker){
        v.moveX=deadZone(p.axes[0]||0)
        v.moveZ=-deadZone(p.axes[1]||0)
        v.pan=deadZone(p.axes[2]||0)
        v.tilt=deadZone(p.axes[3]||0)
        v.run=val(0)>.5?1:0
        if(v.moveX||v.moveZ||v.pan||v.tilt||v.run)this.controller=true
      }else if(!app.menu.page){
        v.turn=deadZone(p.axes[0]||0)
        v.brake=deadZone(val(6));v.throttle=deadZone(val(7))
        v.hand=val(0)
        v.look=deadZone(p.axes[2]||0)
        v.back=(!app.prefs.gearbox&&val(5)>.49)||(p.axes[3]||0)>.69?1:0
        if(v.throttle||v.brake||v.hand||v.look||v.back||Math.abs(v.turn)>.12)this.controller=true
        if((v.throttle||v.brake)&&!app.audio.ac)app.audio.start()
      }
      break
    }
    this.feedback.attach(app.prefs.vibration&&this.controller&&!app.menu.page?this.pad:null)
    if(app.state?.walker){
      if(!app.state.walker.transfer){
        for(const key of this.keys){
          switch(footKeys[key]){
            case 'left':v.moveX--;break
            case 'right':v.moveX++;break
            case 'forward':v.moveZ++;break
            case 'reverse':v.moveZ--;break
            case 'panLeft':v.pan--;break
            case 'panRight':v.pan++;break
            case 'run':v.run=1;break
          }
        }
        this.deck.read(v)
      }
      return v
    }
    for(const code of this.keys)apply(directions[code])
    this.deck.read(v)
    v.turn=clamp(v.turn,-1,1)
    v.look=clamp(v.look,-1,1)
    return v
  }
}
