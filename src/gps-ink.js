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
export function drawLeg(c,leg,scale,mini){
  const points=pathPoints(leg,mini?700:Infinity)
  c.save()
  const w=(mini?5:4)/scale
  stroke(c,points,'#081919e8',w*1.7)
  stroke(c,points,cyan,w)
  if(leg.walk){
    const a=points[0],b=points.at(-1)
    const end=leg.door||b.edge?.walk?b:a,start=end===b?points.at(-2):points[1]
    c.setLineDash([5/scale,5/scale]);stroke(c,[start,end],'#193535',w*.85)
  }
  c.restore()
}
