import {ridge} from './ridge.js'
import {stops} from './ponente.js'
import {venues as originalVenues} from './venues.js'
import {addresses} from './studio/quarter.js'
const venues=[...originalVenues,...addresses]
import {areaOf,routeTo,waypoint} from './gps.js'
import {drawWorld,worldPoint,playerMark,nearestPin,drawRoute,tunnelPoint} from './world-map.js'
import {arrow} from './navigation.js'
import {icon} from './icons.js'
import {lengthLabel} from './hud.js'
import {sections,roadPoint,clamp} from './route.js'
import {town,approach,shore,eastX} from './san-lupo.js'
import {TUNNEL} from './neon-district.js'
import {HALF} from './city-map.js'

const names={all:'All',pad:'Drift pad',road:'Passo',city:'Porto',neon:'Neon'}
const tools=[['plus','Zoom in'],['minus','Zoom out'],['view','Fit map'],['iris','Find me']]
export function openGPS(menu){
  const {root,app}=menu,{state:s,hud,game}=app,here=areaOf(s),player=playerMark(s)
  const bounds={
    all:[-2510,500,-24950,275],city:[-2260,450,-24900,-22710],
    pad:[-230,40,-130,245],neon:[-75,385,-24875,-24220],
    road:[-300,450,-22880,110]
  }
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
  const screen=p=>matrix.transformPoint({x:p.x,y:p.z})
  function describe(){
    clear.hidden=!hud.target
    status.textContent=route?route.target.name+'  ·  '+lengthLabel(route.meters,app.prefs.imperial)+
      (route.arrived?'  ·  Arrived':route.target.venue?.kind==='fuel'?'  ·  Stop by pumps':route.target.venue?'  ·  Enter on foot':route.walk?'  ·  Walk stairs':''):'Tap a destination to set a waypoint'
  }
  function reset(id,locate=false){
    area=id
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.area===id))
    const [x0,x1,z0,z1]=bounds[id]
    rot=w>h*1.32?Math.PI/2:0
    const a=w-120,b=h-38
    const fitBox=(dx,dz)=>Math.min((rot?b:a)/dx,(rot?a:b)/dz)
    fit=fitBox(3010,25225)
    scale=locate?Math.min(w,h)/510:fitBox(x1-x0,z1-z0)
    center=locate?{x:player.x,z:player.z}:{x:(x0+x1)/2,z:(z0+z1)/2}
    describe();draw()
  }
  function draw(){
    const ratio=canvas.width/w
    matrix=new DOMMatrix().translate((w-46)/2,h/2).rotate(rot?90:0).scale(scale).translate(-center.x,-center.z)
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h)
    c.save();c.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
    drawWorld(c,game,scale,center,Math.hypot(w,h)*.56/scale,hud.chart)
    drawRoute(c,route,scale)
    c.restore()
    c.font='600 12px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle='#0b171ff0'
    labels.length=0
    function label(name,dest,point,x=0,y=0,color='#f3f6f5'){
      const q=screen(worldPoint(dest,point)),half=c.measureText(name).width/2+3
      if(q.x<0||q.x>w||q.y<0||q.y>h)return
      const lx=clamp(q.x+x,half+4,w-half-64),ly=clamp(q.y+y,11,h-11)
      if(labels.some(l=>Math.abs(l.x-lx)<l.half+half&&Math.abs(l.y-ly)<17))return
      labels.push({x:lx,y:ly,half,dest,point})
      c.fillStyle=color;c.strokeText(name,lx,ly);c.fillText(name,lx,ly)
    }
    const gold='#ffd073',compact=scale<.07
    if(scale>.14)for(const v of venues)label(v.name,v.area,v,rot?0:12,rot?-16:-14,'#74f1c2')
    if(scale>.08)for(const p of stops)label(p.name,'city',p,8,-12,'#bbe59d')
    label('Passo Alto','city',ridge[163],0,-14,'#ffe192')
    label('Porto Sera','city',{x:0,z:0},rot?-14:64,rot?32:5)
    label('Kabukichō-9','neon',{x:0,z:-10},rot?-5:58,rot?-31:-17,'#ffc4de')
    label('Drift pad','pad',{x:-70,z:45},rot?12:60,rot?34:0)
    if(!compact){
      label('Galleria Sera','city',tunnelPoint,rot?0:58,rot?-20:0,gold)
      label('San Lupo','city',town(0,38),rot?0:58,rot?-26:0)
      label('Ponte San Lupo','city',{x:approach,z:shore+245},rot?0:66,rot?19:0,gold)
      if(scale>.25){
        label('Ponte Levante','city',{x:eastX(-670),z:-670},rot?0:58,rot?21:0,gold)
        label('Piazza San Lupo','city',town(0,225),rot?30:63,rot?22:2)
        label('Tunnel entrance','neon',{x:0,z:TUNNEL.wall},rot?0:60,rot?21:0,gold)
        label('Tunnel entrance','city',{x:tunnelPoint.x,z:-HALF},rot?0:60,rot?21:0,gold)
      }
    }
    for(const [i,section] of sections.entries()){
      label(section.name,'road',roadPoint(section.start),rot?10:74,rot?(i%2?29:-29):0)
    }
    const q=screen(player)
    c.save();c.translate(q.x,q.y);c.rotate(rot+player.yaw);arrow(c);c.restore()
    c.save();c.translate(26,26);c.fillStyle='#cadbe3';c.fillText('N',0,0)
    c.rotate(rot);c.beginPath();c.moveTo(-4,-10);c.lineTo(0,-19);c.lineTo(4,-10);c.fill();c.restore()
    const units=app.prefs.imperial?1609.344:1000
    const step=units*Math.pow(10,Math.floor(Math.log10(96/scale/units)))
    const meters=step*(step*scale<18?5:step*scale<40?2:1)
    const width=meters*scale
    c.fillStyle='#eef6fa';c.fillRect(16,h-13,width,2)
    c.textAlign='left';c.font='11px system-ui,sans-serif'
    const text=lengthLabel(meters,app.prefs.imperial)
    c.strokeText(text,16,h-24);c.fillText(text,16,h-24)
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    const ratio=Math.min(2,devicePixelRatio||1)
    canvas.width=w*ratio;canvas.height=h*ratio
    const inTube=here==='neon'&&(s.walker??s).z>TUNNEL.wall
    reset(inTube?'city':area,area==='road'&&!route||area==='city'&&s.z>420)
  }
  const world=p=>{const q=matrix.inverse().transformPoint(p);return {x:q.x,z:q.y}}
  const touch=e=>{const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}}
  function zoom(factor,p={x:(w-46)/2,y:h/2},to=p){
    const before=world(p),k=scale
    scale=clamp(k*factor,fit,5)
    const after=world(to)
    center={x:before.x-(after.x-center.x)*k/scale,z:before.z-(after.z-center.z)*k/scale}
    const [x0,x1,z0,z1]=bounds.all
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
    const door=scale>.14&&venues.find(v=>gap([p,screen(worldPoint(v.area,v))])<10)
    const target=door?waypoint(door.area,door):label?waypoint(label.dest,label.point):nearestPin(world(p),14/scale)
    if(target&&(door||venues.includes(label?.point))){
      target.venue=door||label.point;target.name=target.venue.name
    }
    if(!target){status.textContent='Tap closer to a road';return}
    const path=routeTo(s,target)
    if(!path){status.textContent='No route found';return}
    hud.setWaypoint(target);route=path;describe();draw()
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(touches.delete(e.pointerId))start=null}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.002),touch(e))}
  for(const b of tabs)b.onclick=()=>reset(b.dataset.area)
  find('#gps-plus').onclick=()=>zoom(1.7)
  find('#gps-minus').onclick=()=>zoom(1/1.7)
  find('#gps-view').onclick=()=>reset('all')
  find('#gps-iris').onclick=()=>reset(here,true)
  clear.onclick=()=>{hud.setWaypoint(null);route=null;describe();draw()}
  find('#mapDone').onclick=()=>menu.close()
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  return ()=>observer.disconnect()
}
