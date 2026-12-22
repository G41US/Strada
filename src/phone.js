// The lead's phone, in metres: screen faces +Z, top is +Y. The screen shows
// the live map, his money and the current job.
import * as T from 'three'
const W=.715,H=1.47,D=.08,SW=430,SH=900
const outline=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h)
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const slab=(w,h,r,d,b=0)=>new T.ExtrudeGeometry(outline(w-2*b,h-2*b,r-b),{depth:d-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:10}).translate(0,0,-d/2+b)
const paint=(r,g,b)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t}
// Tap areas on the screen, in canvas pixels.
const areas=[{name:'gps',y:128,h:414},{name:'career',y:560,h:300}]

export class Phone{
  constructor(material){
    const root=this.root=new T.Group();root.visible=false
    const body=new T.Group();body.scale.setScalar(.1);root.add(body)
    const shell=material(paint(52,52,56),0,.9),black=material(paint(12,12,14),0,.9)
    const add=(g,m,x=0,y=0,z=0)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);q.frustumCulled=false;body.add(q);return q}
    add(slab(W,H,.11,D,.02),shell);add(slab(W-.02,H-.02,.1,.004),black,0,0,D/2+.001)
    add(slab(.33,.33,.07,.02,.004),shell,-W/2+.21,H/2-.21,-D/2-.01)
    for(const [x,y] of [[-.075,.075],[-.075,-.075],[.08,0]])add(new T.CylinderGeometry(.062,.066,.022,20),black,-W/2+.21-x,H/2-.21+y,-D/2-.03).rotation.x=Math.PI/2
    add(new T.BoxGeometry(.012,.22,.03),shell,W/2+.004,.28)
    const cv=this.canvas=document.createElement('canvas');cv.width=SW;cv.height=SH
    this.map=new T.CanvasTexture(cv);this.map.anisotropy=4
    const g=new T.ShapeGeometry(outline(W-.045,H-.045,.085),12),p=g.attributes.position,uv=g.attributes.uv
    for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(W-.045)+.5,p.getY(i)/(H-.045)+.5)
    this.screen=add(g,material(this.map,.92),0,0,D/2+.0065)
    this.info={title:'',lines:[]};this.next=0
  }
  // Which app a tap lands on; uv comes from a ray against the screen.
  hit(uv){const y=(1-uv.y)*SH;return areas.find(a=>y>=a.y&&y<a.y+a.h)?.name??null}
  draw(time){
    if(time<this.next&&time>this.next-1)return
    this.next=time+.25
    const c=this.canvas.getContext('2d'),{cash,title,lines}=this.info
    const font=(w,s)=>{c.font=w+' '+s+'px system-ui,-apple-system,Roboto,sans-serif'}
    const card=(x,y,w,h,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,34);c.fill()}
    const fit=(s,x,y,w)=>{while(s.length>1&&c.measureText(s).width>w)s=s.replace(/.…?$/,'…');c.fillText(s,x,y)}
    const g=c.createLinearGradient(0,0,SW,SH);g.addColorStop(0,'#16245c');g.addColorStop(.55,'#4b2a86');g.addColorStop(1,'#c25a4a')
    c.fillStyle=g;c.fillRect(0,0,SW,SH)
    c.fillStyle='#000';c.beginPath();c.roundRect(155,22,120,36,18);c.fill()
    c.fillStyle='#fff';c.textAlign='left';c.textBaseline='alphabetic'
    const now=new Date();font(700,30);c.fillText(now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false}),40,52)
    c.beginPath();c.roundRect(338,30,48,24,8);c.lineWidth=2.5;c.strokeStyle='#ffffffb0';c.stroke();c.beginPath();c.roundRect(342,34,34,16,4);c.fill()
    font(600,24);c.fillStyle='#ffffffc8';c.fillText(now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}),40,106)
    card(24,128,382,414,'#101820')
    const map=document.getElementById('map')
    if(map){c.save();c.beginPath();c.roundRect(24,128,382,414,34);c.clip();const k=map.width/448;c.drawImage(map,81*k,69*k,286*k,310*k,24,128,382,414);c.fillStyle='#101820d8';c.fillRect(24,484,382,58);c.restore()}
    c.fillStyle='#fff';font(600,26);fit(title||'Maps',72,522,310)
    if(cash){
      card(24,560,382,118,'#ffffff24');c.fillStyle='#ffffffb8';font(600,22);c.fillText('Wallet',72,598)
      c.fillStyle='#fff';font(700,50);c.fillText(cash,72,654)
    }
    const top=cash?696:560
    card(24,top,382,860-top,'#ffffff24')
    lines.forEach((s,i)=>{c.fillStyle=i===1?'#fff':'#ffffffb8';font(i===1?700:600,i===1?32:23);fit(s,72,top+40+i*42,310)})
    c.fillStyle='#ffffffd0';c.beginPath();c.roundRect(145,880,140,6,3);c.fill()
    this.map.needsUpdate=true
  }
}
