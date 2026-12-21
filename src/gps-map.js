import {areaOf,position,roadLine,routeTo,waypoint} from './gps.js'
import {drawLeg,stroke} from './gps-ink.js'
import {arrow} from './navigation.js'
import {icon} from './icons.js'
import {lengthLabel} from './hud.js'
import {sections,roadPoint,clamp} from './route.js'
import {town,approach,shore} from './san-lupo.js'
import {GATE} from './city-link.js'
import {line,BLOCKS} from './city-map.js'

const names={pad:'Drift pad',road:'Passo Sera',city:'Porto Sera',neon:'Neon'}
const tools=[['plus','Zoom in'],['minus','Zoom out'],['view','Fit map'],['iris','Find me']]
export function openGPS(menu){
  const {root,app}=menu,{state:s,hud,game}=app,here=areaOf(s),player=position(s)
  const plans={city:game.cityZone.map.plan,neon:game.neonZone.map.plan,pad:game.padZone.map.plan,
    road:{bounds:[-100,280,roadPoint(GATE).z,0]}}
  root.innerHTML=`<section class="atlas" aria-label="GPS map">
    <header><b>GPS</b>${Object.entries(names).map(([id,name])=>`<button data-area="${id}">${name}</button>`).join('')}
    <button id="mapDone" aria-label="Close map">Done ${icon('check',18)}</button></header>
    <div class="sheet"><canvas aria-label="Tap a destination"></canvas>
      <div class="mapTools">${tools.map(([id,label])=>`<button id="gps-${id}" aria-label="${label}" title="${label}">${icon(id,21)}</button>`).join('')}</div>
    </div>
    <footer>${icon('pin',20)}<span role="status"></span><button id="mapClear">Clear waypoint</button></footer>
  </section>`
  const find=q=>root.querySelector(q),canvas=find('canvas'),c=canvas.getContext('2d')
  const status=find('[role=status]'),clear=find('#mapClear'),tabs=root.querySelectorAll('[data-area]')
  const labels=[]
  let area=here,route=routeTo(s,hud.target),w,h,scale,fit,rot,center,matrix
  function describe(){
    clear.hidden=!hud.target
    status.textContent=route?route.target.name+'  ·  '+lengthLabel(route.meters,app.prefs.imperial)+
      (route.arrived?'  ·  Arrived':route.walk?'  ·  Walk stairs':''):'Tap a destination to set a waypoint'
  }
  function reset(id,locate=false){
    area=id
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.area===id))
    const [x0,x1,z0,z1]=plans[id].bounds
    rot=w>h*1.32&&id!=='pad'?Math.PI/2:0
    const a=w-124,b=h-36
    fit=Math.min((rot?b:a)/(x1-x0),(rot?a:b)/(z1-z0))
    scale=locate?Math.max(fit,Math.min(w,h)/260):fit
    center=locate?{x:player.x,z:player.z}:{x:(x0+x1)/2,z:(z0+z1)/2}
    describe();draw()
  }
  function draw(){
    const ratio=canvas.width/w
    matrix=new DOMMatrix().translate((w-40)/2,h/2).rotate(rot?90:0).scale(scale).translate(-center.x,-center.z)
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    c.save();c.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
    if(area==='road'){
      stroke(c,roadLine(),'#070e16',9/scale);stroke(c,roadLine(),'#a6b5bd',5/scale)
    }else plans[area].draw(c)
    const leg=route?.legs.find(l=>l.area===area)
    if(leg)drawLeg(c,leg,scale,area===route.target.area)
    c.restore()
    c.font='600 12px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#0b171ff0'
    const screen=p=>matrix.transformPoint({x:p.x,y:p.z})
    labels.length=0
    function label(name,p,x=0,y=0,color='#f3f6f5',dest=area,point=p){
      const q=screen(p)
      labels.push({x:q.x+x,y:q.y+y,half:c.measureText(name).width/2+3,dest,point})
      c.fillStyle=color;c.strokeText(name,q.x+x,q.y+y);c.fillText(name,q.x+x,q.y+y)
    }
    if(area==='city'){
      label('San Lupo',town(0,38),rot?0:74,rot?-31:0)
      label('Ponte San Lupo',{x:approach,z:shore+255},rot?0:64,rot?19:0,'#ffcf74')
      if(scale<.65)label('Porto Sera',{x:0,z:0})
      label('Neon',{x:line(BLOCKS),z:line(0)},rot?33:0,rot?0:-10,'#ffcf74','neon',{x:0,z:70})
    }else if(area==='road'){
      for(const [i,section] of sections.entries()){
        label(section.name,roadPoint(section.start),rot?24:78,rot?(i%2?29:-29):0)
      }
      label('Porto Sera',roadPoint(GATE),rot?-40:64,rot?-29:0,'#ffcf74','city',{x:line(BLOCKS),z:line(BLOCKS-1)})
    }else if(area==='neon')label('Porto Sera',{x:0,z:180},rot?0:63,rot?-28:0,'#ffcf74','city',{x:line(BLOCKS),z:line(1)})
    else label('Passo Sera',{x:0,z:-110},-54,6,'#ffcf74','road',roadPoint(100))
    if(area===here){
      const q=screen(player)
      c.save();c.translate(q.x,q.y);c.rotate(rot+(s.walker?.view??player.yaw))
      arrow(c);c.restore()
    }
    c.save();c.translate(27,26);c.fillStyle='#cadbe3';c.fillText('N',0,0)
    c.rotate(rot);c.beginPath();c.moveTo(-4,-10);c.lineTo(0,-19);c.lineTo(4,-10);c.fill();c.restore()
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    const ratio=Math.min(2,devicePixelRatio||1)
    canvas.width=w*ratio;canvas.height=h*ratio
    reset(area)
  }
  const world=p=>{const q=matrix.inverse().transformPoint(p);return {x:q.x,z:q.y}}
  const touch=e=>{const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
  function zoom(factor,p={x:(w-40)/2,y:h/2},to=p){
    const before=world(p),k=scale
    scale=clamp(k*factor,fit,Math.max(4,fit*8))
    const after=world(to)
    center={x:before.x-(after.x-center.x)*k/scale,z:before.z-(after.z-center.z)*k/scale}
    const [x0,x1,z0,z1]=plans[area].bounds
    center.x=clamp(center.x,x0,x1);center.z=clamp(center.z,z0,z1)
    draw()
  }
  const touches=new Map()
  let start
  const gap=([a,b])=>Math.hypot(a.x-b.x,a.y-b.y)
  const mid=([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
  canvas.onpointerdown=e=>{
    if(e.button!==0||touches.size===2)return
    canvas.setPointerCapture(e.pointerId)
    const p=touch(e)
    touches.set(e.pointerId,p);start=touches.size===1?p:null
  }
  canvas.onpointermove=e=>{
    if(!touches.has(e.pointerId))return
    const old=[...touches.values()],p=touch(e)
    if(start&&gap([start,p])<7)return
    start=null;touches.set(e.pointerId,p)
    const now=[...touches.values()]
    if(now.length===2)zoom(gap(now)/Math.max(1,gap(old)),mid(old),mid(now))
    else zoom(1,old[0],p)
  }
  canvas.onpointerup=e=>{
    if(!touches.delete(e.pointerId)||!start)return
    const p=touch(e),tap=gap([p,start])<7
    start=null
    if(!tap)return
    const label=labels.find(l=>Math.abs(l.x-p.x)<l.half&&Math.abs(l.y-p.y)<10)
    const target=label?waypoint(label.dest,label.point):waypoint(area,world(p),14/scale)
    if(!target){status.textContent='Tap closer to a road';return}
    const path=routeTo(s,target)
    if(!path){status.textContent='The coast gate is one-way';return}
    hud.setWaypoint(target);route=path;describe();draw()
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId))start=null}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),touch(e))}
  for(const b of tabs)b.onclick=()=>reset(b.dataset.area)
  find('#gps-plus').onclick=()=>zoom(1.7)
  find('#gps-minus').onclick=()=>zoom(1/1.7)
  find('#gps-view').onclick=()=>reset(area)
  find('#gps-iris').onclick=()=>reset(here,true)
  clear.onclick=()=>{hud.setWaypoint(null);route=null;describe();draw()}
  find('#mapDone').onclick=()=>menu.close()
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  return ()=>observer.disconnect()
}
