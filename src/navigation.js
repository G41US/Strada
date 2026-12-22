import {drawRoute,drawWorld,playerMark} from './world-map.js'
import {clamp,roadPoint,heading,LENGTH,STAGE,CHUNK} from './route.js'

const TAU=Math.PI*2
const gold='#ffc353'
const rgb=(r,g,b,a)=>'rgba('+[r,g,b,a].join(',')+')'

// Cache the full route ribbon in world coordinates. Only the leading
// segment, waypoint and traffic dots move relative to it on each update.
function routeRibbon(lo,hi){
  const path=new Path2D()
  for(let t=lo;t<hi;t+=5){
    const p=roadPoint(t)
    path.lineTo(p.x,p.z)
  }
  const end=roadPoint(hi)
  path.lineTo(end.x,end.z)
  return path
}
export function arrow(c){
  c.beginPath()
  c.moveTo(0,-12.9);c.lineTo(9.01,10.64);c.lineTo(0,6.42);c.lineTo(-9.01,10.64);c.closePath()
  c.lineWidth=3.64;c.strokeStyle='#10171cbb';c.stroke()
  c.fillStyle='#fffcf6';c.fill()
  c.beginPath();c.moveTo(0,-11.6);c.lineTo(8.3,9.52);c.lineTo(0,5.85);c.closePath()
  c.fillStyle='#b9ccdb';c.fill()
}
export function compass(canvas,chart){
  const c=canvas.getContext('2d')
  const res=canvas.width/200
  c.setTransform(res,0,0,res,0,0)
  c.lineCap=c.lineJoin='round'
  const lens=c.createLinearGradient(46,8,138,196)
  lens.addColorStop(0,rgb(17,25,30,.52));lens.addColorStop(.544,rgb(17,24,28,.46));lens.addColorStop(1,rgb(9,15,19,.68))
  const bezel=c.createLinearGradient(22,0,153,196)
  bezel.addColorStop(0,'#fffdf4cb');bezel.addColorStop(.43,'#fffefa5d');bezel.addColorStop(1,'#e1e9ed48')
  let index,track
  return (s,k,gps)=>{
    const d=s.d,pos=roadPoint(d,s.l),a=heading(d)+(s.openRoad?s.yaw:(Math.abs(s.yaw)>Math.PI/2?Math.PI:0)+s.camYaw*.42)
    const scale=.374-.093*clamp(Math.abs(s.vel)/66,0,1)
    const rc=Math.cos(a),rs=Math.sin(a)
    const tile=Math.floor(d/CHUNK)
    if(tile!==index){
      index=tile
      track=routeRibbon(tile*CHUNK-478,Math.min(LENGTH,(tile+1)*CHUNK+772))
    }
    const projection=(at,l=0)=>{
      const p=roadPoint(at,l)
      const x=p.x-pos.x,z=p.z-pos.z
      return [(x*rc+z*rs)*scale,(z*rc-x*rs)*scale]
    }
    c.clearRect(0,0,200,200)
    c.save()
    c.beginPath();c.arc(100,100,95.2,0,TAU);c.clip()
    c.fillStyle=lens;c.fillRect(0,0,200,200)
    c.translate(100,125)
    chart.paint(c,d,pos,a,scale)
    c.save()
    c.rotate(-a);c.scale(scale,scale);c.translate(-pos.x,-pos.z)
    c.strokeStyle='#11191ed6';c.lineWidth=7.6/scale;c.stroke(track)
    c.strokeStyle='#e7e8e2b6';c.lineWidth=4.88/scale;c.stroke(track)
    if(chart.game?.cityZone&&(d<760||d>23000))drawWorld(c,chart.game,scale,pos,650,null,false)
    if(gps)drawRoute(c,gps,scale,{pos,angle:a,offset:25})
    c.restore()
    if(!gps){
      c.beginPath()
      const dir=Math.cos(s.yaw)<0?-1:1
      for(let i=0;i<111;i++){
        const t=d+dir*i*5
        if(t>=LENGTH||t<0)break
        const [x,y]=projection(t)
        c.lineTo(x,y)
        if(y< -135)break
      }
      if(dir>0&&LENGTH-d<558)c.lineTo(...projection(LENGTH))
      c.lineWidth=4.73;c.strokeStyle=gold;c.stroke()
      c.lineWidth=1.98;c.strokeStyle='#ffdf86';c.stroke()
    }
    for(const t of s.nearby){
      if(!t.active||Math.abs(t.d-d)>564)continue
      const [x,y]=projection(t.d,t.l)
      c.beginPath();c.arc(x,y,t.remote?4.3:s.competing?3.01:2.33,0,TAU)
      c.fillStyle=t.wrecked?'#ff643e':t.remote?'#71f1ee':s.competing?'#83ede0':t.sign<0?'#eadfc5':'#fafafa'
      c.strokeStyle='#12191bec';c.lineWidth=1.37;c.stroke();c.fill()
    }
    if(s.racing&&s.rival&&!s.rival.ended){
      const [x,y]=projection(s.rival.d,s.rival.l)
      c.beginPath();c.arc(x,y,3.54,0,TAU)
      c.fillStyle='#12272a';c.strokeStyle='#a5fbff';c.lineWidth=1.48;c.fill();c.stroke()
    }
    if(!gps&&k-d<598){
      const [x,y]=projection(k)
      c.save();c.translate(x,y);c.rotate(Math.PI/4)
      c.fillStyle='#11191e';c.fillRect(-6,-6,12,12)
      c.fillStyle=k===LENGTH?'white':gold;c.fillRect(-4.4,-4.4,8.8,8.8)
      c.fillStyle='#11191e';c.fillRect(-1.9,-1.9,3.8,3.8)
      c.restore()
    }
    c.rotate(heading(d)+s.yaw-a)
    arrow(c)
    c.restore()
    c.beginPath();c.arc(100,100,95.46,0,TAU)
    c.lineWidth=1.01;c.strokeStyle=bezel;c.stroke()
    compassRing(c,a)
  }
}
function compassRing(c,a){
    c.save();c.translate(100,100);c.rotate(-a)
    c.beginPath()
    for(let i=1;i<16;i++){
      const t=i*TAU/16,n=i%4?2.36:4.74
      c.moveTo(Math.sin(t)*94.98,-Math.cos(t)*94.98)
      c.lineTo(Math.sin(t)*(94.98-n),-Math.cos(t)*(94.98-n))
    }
    c.strokeStyle='#fffef994';c.lineWidth=1.06;c.stroke()
    c.translate(0,-94.5);c.rotate(a)
    c.beginPath();c.arc(0,0,8.17,0,TAU)
    c.fillStyle='#131b20da';c.fill()
    c.lineWidth=.85;c.strokeStyle='#e6ecef95';c.stroke()
    c.fillStyle='#ffffff';c.font='600 10.1px "Segoe UI",Arial,sans-serif';c.textAlign='center'
    c.fillText('N',0,3.51)
    c.restore()
}
// Same rotating lens, chart, north tick and GPS projection as Passo Sera.
export function zoneCompass(canvas,chart){
  const c=canvas.getContext('2d'),res=canvas.width/200
  return (s,gps)=>{
    const p=playerMark(s),a=p.yaw,scale=s.walker?.79:.52-.13*clamp(Math.abs(s.vel)/52,0,1)
    c.setTransform(res,0,0,res,0,0);c.clearRect(0,0,200,200)
    c.save();c.beginPath();c.arc(100,100,95.2,0,TAU);c.clip()
    c.fillStyle='#0d1821df';c.fillRect(0,0,200,200)
    c.translate(100,114);c.rotate(-a);c.scale(scale,scale);c.translate(-p.x,-p.z)
    drawWorld(c,chart.game,scale,p,310,chart)
    drawRoute(c,gps,scale,{pos:p,angle:a,offset:14})
    if(s.pair?.convoy){
      const f=s.pair.friend,k=Math.min(1,72/scale/Math.max(.01,Math.hypot(f.x-p.x,f.z-p.z)))
      if(performance.now()-f.seen<2400){
        c.beginPath();c.arc(p.x+(f.x-p.x)*k,p.z+(f.z-p.z)*k,5/scale,0,TAU)
        c.fillStyle='#67f5ff';c.fill()
      }
    }
    if(s.responder){
      const [x,z]=s.frame.toWorld(s.responder.x,s.responder.z)
      c.fillStyle='#ffae3f';c.fillRect(x-4/scale,z-4/scale,8/scale,8/scale)
    }
    if(s.patrol){
      const [x,z]=s.frame.toWorld(s.patrol.x,s.patrol.z)
      c.fillStyle=s.patrol.lit?'#ff575f':'#569eff'
      c.beginPath();c.arc(x,z,4/scale,0,TAU);c.fill()
      c.strokeStyle='#fff';c.lineWidth=1.1/scale;c.stroke()
    }
    for(const v of s.city.services??[]){
      if(!v.loan||v.area!==s.frame.name||v===s.walker?.ride)continue
      const [x,z]=s.frame.toWorld(v.x,v.z)
      c.fillStyle='#59e2db'
      c.fillRect(x-2.5/scale,z-2.5/scale,5/scale,5/scale)
    }
    for(const t of s.city.movers??[]){
      if(!t.vmax&&!s.drift)continue
      const [x,z]=s.frame.toWorld(t.x,t.z)
      if(Math.hypot(x-p.x,z-p.z)>280)continue
      c.beginPath();c.arc(x,z,2.24/scale,0,TAU);c.fillStyle='#fafaf2';c.fill()
      c.lineWidth=1.18/scale;c.strokeStyle='#10191e';c.stroke()
    }
    if(s.walker){
      const [x,z]=s.frame.toWorld(s.x,s.z),dx=x-p.x,dz=z-p.z,k=Math.min(1,70/scale/Math.hypot(dx,dz))
      c.beginPath();c.arc(p.x+dx*k,p.z+dz*k,5/scale,0,TAU)
      c.fillStyle=gold;c.fill();c.lineWidth=2/scale;c.strokeStyle='#171b1f';c.stroke()
    }
    c.restore();c.save();c.translate(100,114);arrow(c);c.restore()
    c.beginPath();c.arc(100,100,95.46,0,TAU);c.lineWidth=1.01;c.strokeStyle='#fffdf47a';c.stroke()
    compassRing(c,a)
  }
}
