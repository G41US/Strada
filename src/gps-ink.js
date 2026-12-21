import {roadPoint} from './route.js'
import {pathPoints} from './gps.js'

export const cyan='#59eeeb'
export function stroke(c,points,color,width){
  c.beginPath()
  for(const p of points)c.lineTo(p.x,p.z)
  c.lineJoin=c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
export function pin(c,x,y,color=cyan){
  c.save();c.translate(x,y);c.rotate(Math.PI/4)
  c.fillStyle='#08141e';c.fillRect(-8,-8,16,16)
  c.fillStyle=color;c.fillRect(-6.3,-6.3,12.6,12.6)
  c.fillStyle='#08141e';c.fillRect(-2.6,-2.6,5.2,5.2);c.restore()
}
// Caller has already transformed the canvas to local map coordinates.
// Clamp the pin to the round lens while the destination is beyond view.
export function drawLeg(c,leg,scale,final,mini){
  const points=pathPoints(leg,mini?700:Infinity)
  c.save()
  const w=(mini?5:4)/scale
  stroke(c,points,'#081919e8',w*1.7)
  stroke(c,points,cyan,w)
  const q=mini&&leg.area==='road'?roadPoint(leg.end):points.at(-1)
  if(leg.walk){
    const a=points[0],b=points.at(-1)
    const end=b.edge?.walk?b:a,start=b.edge?.walk?points.at(-2):points[1]
    c.setLineDash([5/scale,5/scale]);stroke(c,[start,end],'#193535',w*.85)
  }
  c.restore()
  if(mini){
    const {pos,angle,offset}=mini
    const dx=(q.x-pos.x)*scale,dz=(q.z-pos.z)*scale
    const x=dx*Math.cos(angle)+dz*Math.sin(angle),y=dz*Math.cos(angle)-dx*Math.sin(angle)+offset
    const f=Math.min(1,83/Math.hypot(x,y))
    c.save()
    c.translate(pos.x,pos.z);c.rotate(angle);c.scale(1/scale,1/scale)
    pin(c,x*f,y*f-offset,final?cyan:'#ffd071')
    c.restore()
  }else{
    c.save();c.translate(q.x,q.z);c.scale(1/scale,1/scale)
    pin(c,0,0,final?cyan:'#ffd071');c.restore()
  }
}
