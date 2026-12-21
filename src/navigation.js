import {drawLeg} from './gps-ink.js'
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
    const d=s.d,pos=roadPoint(d,s.l),a=heading(d)+(Math.abs(s.yaw)>Math.PI/2?Math.PI:0)+s.camYaw*.42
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
    if(gps)drawLeg(c,gps.legs[0],scale,gps.legs.length===1,{pos,angle:a,offset:25})
    c.restore()
    if(!gps){
      c.beginPath()
      for(let i=0;i<111;i++){
        const t=d+i*5
        if(t>=LENGTH)break
        const [x,y]=projection(t)
        c.lineTo(x,y)
        if(y< -135)break
      }
      if(LENGTH-d<558)c.lineTo(...projection(LENGTH))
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
    c.rotate(s.yaw-(Math.abs(s.yaw)>Math.PI/2?Math.PI:0)-s.camYaw*.42)
    arrow(c)
    c.restore()
    c.beginPath();c.arc(100,100,95.46,0,TAU)
    c.lineWidth=1.01;c.strokeStyle=bezel;c.stroke()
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
}

// Free-roam zones: a top-down plan of the zone turning around the player,
// heading up, in the same round lens as the route map.
export function zoneCompass(canvas){
  const c=canvas.getContext('2d'),res=canvas.width/200
  const plans=new Map()
  const raster=plan=>{
    const [x0,x1,z0,z1]=plan.bounds,cv=document.createElement('canvas')
    cv.width=Math.ceil(x1-x0);cv.height=Math.ceil(z1-z0)
    const g=cv.getContext('2d');g.translate(-x0,-z0);plan.draw(g)
    return cv
  }
  return (s,gps)=>{
    const plan=s.city.plan
    if(!plans.has(plan))plans.set(plan,raster(plan))
    const img=plans.get(plan),p=s.walker??s,yaw=s.walker?.view??p.yaw,scale=.62
    c.setTransform(res,0,0,res,0,0)
    c.clearRect(0,0,200,200)
    c.save()
    c.beginPath();c.arc(100,100,95.2,0,TAU);c.clip()
    c.fillStyle='#0d1418d0';c.fillRect(0,0,200,200)
    c.translate(100,112);c.scale(scale,scale);c.rotate(-yaw);c.translate(-p.x,-p.z)
    c.drawImage(img,plan.bounds[0],plan.bounds[2])
    if(gps)drawLeg(c,gps.legs[0],scale,gps.legs.length===1,{pos:p,angle:yaw,offset:12})
    if(s.walker){
      const dx=s.x-p.x,dz=s.z-p.z,k=Math.min(1,124/Math.max(1,Math.hypot(dx,dz)))
      c.beginPath();c.arc(p.x+dx*k,p.z+dz*k,7,0,TAU)
      c.fillStyle=gold;c.fill();c.lineWidth=3;c.strokeStyle='#171b1f';c.stroke()
    }
    c.restore()
    c.save();c.translate(100,112);arrow(c);c.restore()
    c.beginPath();c.arc(100,100,95.46,0,TAU);c.lineWidth=1.01;c.strokeStyle='#fffdf47a';c.stroke()
  }
}
