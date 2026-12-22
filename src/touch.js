import {clamp} from './route.js'
import {icon} from './icons.js'

function pedal(gas){
  const paths=gas?
    '<rect x="7" y="3" width="32" height="66" rx="8"/><path d="M16 14v44m7-44v44m7-44v44"/>':
    '<rect x="3" y="6" width="52" height="37" rx="7"/><path d="M13 17h32M13 24.5h32M13 32h32"/>'
  return '<button class="pedal" aria-label="'+(gas?'Accelerate':'Brake or reverse')+'" data-hold="'+(gas?'throttle':'brake')+'">'+
    '<svg viewBox="0 0 '+(gas?'46 72':'58 49')+'" fill="none" stroke="currentColor" aria-hidden="true">'+paths+'</svg></button>'
}
export function touchLayout(){
  return '<div id="touch">'+
    '<div class="footMove"><button data-hold="move" aria-label="Move character"><span></span></button></div>'+
    '<div class="footActions">'+
    '<button data-do="walk" id="enterCar" hidden aria-label="Enter car"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="m3 12 2-6h14l2 6v7h-3v-2H6v2H3zM3 12h18M6 14.5h3m6 0h3"/></svg>Enter</button>'+
    '<button data-do="phone" aria-label="Phone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M11 5h2"/></svg>Phone</button>'+
    '<button data-hold="run" aria-label="Hold to run"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="16" cy="4" r="2"/><path d="m5 11 3-4 6 1 3 4h4M14 8l-4 6 5 2-1 6m-4-8-3 5H2"/></svg>Run</button></div>'+
    '<div class="touchSteer">'+
      '<button class="handSlide" data-hold="steer" aria-label="Slide left and right to steer">'+
        '<span class="meter"><i></i></span><span class="slideGrip">'+icon('steer',31)+'</span>'+icon('left',20)+icon('arrow',20)+'</button>'+
      '<button data-hold="left" aria-label="Steer left">'+icon('left',30)+'</button>'+
      '<button data-hold="right" aria-label="Steer right">'+icon('arrow',30)+'</button>'+
    '</div>'+
    '<div class="touchShift" id="paddles" hidden><button data-do="downshift" aria-label="Shift down">−</button><button data-do="upshift" aria-label="Shift up">+</button></div>'+
    '<div class="touchDrive"><button data-hold="hand" aria-label="Handbrake">'+icon('brake',24)+'</button>'+pedal(false)+pedal(true)+'</div>'+
    '</div>'
}
export function setTouch(root,p){
  root.classList.toggle('steerButtons',p.steering===1)
  root.classList.toggle('leftPedals',!!p.leftPedals)
  root.dataset.size=p.controlSize??1
  root.dataset.contrast=p.contrast??1
}
export function steeringAt(position,reach){
  const x=clamp(position/([.54,.715,.89][reach]??.715),-1,1)
  return Math.sign(x)*Math.pow(clamp((Math.abs(x)-.048)/.952,0,1),1.35)
}
const pedalGroup=['throttle','brake']
const steerGroup=['right','left']
function press(node,on){
  if(node)node.classList.toggle('pressed',on)
}
// Bind each finger to one control group for its lifetime. A thumb can roll
// from accelerator to brake without releasing steering, and vice versa.
export class TouchDeck{
  constructor(prefs){
    this.prefs=prefs
    this.active=new Map()
  }
  begin(e,node){
    if(this.active.has(e.pointerId))this.end(e.pointerId)
    const type=node.dataset.hold
    if(type==='steer'||type==='move')for(const contact of this.active.values())if(contact.type===type)return
    const keys=pedalGroup.includes(type)?pedalGroup:steerGroup.includes(type)?steerGroup:null
    const lane=keys?.map(name=>{
      const button=node.parentElement.querySelector('[data-hold="'+name+'"]')
      return {button,bounds:button.getBoundingClientRect()}
    })
    node.setPointerCapture(e.pointerId)
    const bounds=node.getBoundingClientRect()
    const control={type,node,bounds,lane,level:1,y0:e.clientY}
    this.active.set(e.pointerId,control)
    press(node,true)
    this.move(e)
  }
  move(e){
    const c=this.active.get(e.pointerId)
    if(!c)return
    if(c.type==='move'){
      const b=c.bounds,r=b.width*.32
      const x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
      const length=Math.hypot(x,y),scale=clamp((length/r-.1)/.9,0,1)/(length||1)
      c.x=x*scale;c.z=-y*scale
      c.node.style.setProperty('--mx',c.x*r+'px')
      c.node.style.setProperty('--my',-c.z*r+'px')
      return
    }
    if(c.type==='steer'){
      const {width,left}=c.bounds
      const x=(e.clientX-left)*2/Math.max(1,width)-1
      c.level=steeringAt(x,this.prefs.reach)
      c.node.style.setProperty('--shift',Math.round(clamp(x,-.71,.71)*width*.5)+'px')
      c.node.style.setProperty('--twist',(c.level*85).toFixed(1)+'deg')
      return
    }
    if(!c.lane)return
    for(const {button,bounds:b} of c.lane){
      if(button===c.node||e.clientX<b.left+1||e.clientX>b.right-1||e.clientY<b.top-16||e.clientY>b.bottom+24)continue
      const old=c.node
      c.node=button
      c.type=button.dataset.hold
      c.y0=e.clientY
      this.lift(old)
      press(button,true)
      break
    }
    if(pedalGroup.includes(c.type)){
      // Tap for full power. Pull the pedal toward you to feather the input.
      c.level=clamp(1-Math.max(0,e.clientY-c.y0-7)/56,.08,1)
      c.node.style.setProperty('--travel',c.level.toFixed(2))
    }
  }
  lift(node){
    for(const contact of this.active.values())if(contact.node===node)return
    press(node,false)
    if(node.dataset.hold==='move'){
      node.style.removeProperty('--mx')
      node.style.removeProperty('--my')
    }else if(node.dataset.hold==='steer'){
      node.style.removeProperty('--shift')
      node.style.removeProperty('--twist')
    }else if(pedalGroup.includes(node.dataset.hold))node.style.removeProperty('--travel')
  }
  end(id){
    const contact=this.active.get(id)
    if(contact){
      this.active.delete(id)
      this.lift(contact.node)
    }
  }
  clear(){
    for(const id of this.active.keys())this.end(id)
  }
  read(v){
    let left=0,right=0
    for(const c of this.active.values()){
      if(c.type==='move'){v.moveX=c.x;v.moveZ=c.z}
      else if(c.type==='steer')v.turn=c.level
      else if(c.type==='left')left=1
      else if(c.type==='right')right=1
      else if(c.type in v)v[c.type]=Math.max(v[c.type],c.level)
    }
    v.turn+=right-left
  }
}
