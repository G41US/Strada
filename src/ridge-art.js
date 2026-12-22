import * as T from 'three'
import {ridge,ridgeY} from './ridge.js'

// Split the mountain into sections so distant slopes can be culled.
export function ridgeWorld(material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})){
  const root=new T.Group(),sections=[]

  const rows=[]
  for(let i=1;i<ridge.length;i++){
    const a=ridge[i],b=ridge[i+1]??a,c=ridge[i-1]
    const dx=b.x-c.x,dz=b.z-c.z,len=Math.hypot(dx,dz)
    const count=i===ridge.length-1?1:Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/15)
    for(let j=0;j<count;j++){
      const t=j/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
      const y=ridgeY(z),k=Math.min(1,(z-420)/600,Math.max(0,(ridge.length-i-2)/6))
      const point=(r,h)=>[x+r*dz/len,y+h,z-r*dx/len]
      const row={x,z,road:[point(-10,0),point(10,0)],line:[point(-.13,.025),point(.13,.025)]}
      for(const side of [-1,1]){
        const vista=Math.max(0,Math.min(1,side*Math.sin(z*.0014)*2))
        const peak=-k*vista*32+k*(1-vista)*(40+34*Math.sin(z*.003+side*3)+13*Math.cos(x*.01+side*2)+6*Math.sin(z*.045))
        row[side]=[point(side*10,.66),point(side*10,.94),point(side*9.7,.94),point(side*9.7,.66),
          point(side*10,0),point(side*12,-.1),point(side*32,k*(peak*.13-2)),point(side*(60+peak*.42),peak),point(side*164,peak*.43-21),point(side*258,-y-75)]
      }
      rows.push(row)
    }
  }
  for(let i=0;i<rows.length-1;i+=48){
    const pos=[],colors=[]
    function quad(a,b,c,d,tint,f=1){
      const col=new T.Color(tint).multiplyScalar(f)
      for(const v of [a,b,c,a,c,d]){pos.push(...v);colors.push(col.r,col.g,col.b)}
    }
    for(let j=i;j<Math.min(rows.length-1,i+48);j++){
      const a=rows[j],b=rows[j+1]
      quad(...a.road,...b.road.slice().reverse(),0x50555a)
      if(j%2===0)quad(...a.line,...b.line.slice().reverse(),0xf1cc85)
      for(const side of [-1,1]){
        const A=a[side],B=b[side]
        const shift=(v,x,y)=>[v[0]+x,v[1]+y,v[2]]
        quad(A[1],A[4],shift(A[4],.23,0),shift(A[1],.23,0),0xa1a6a9)
        const stripe=v=>[shift(v,-side*.75,.035),shift(v,-side*.56,.035)]
        quad(...stripe(A[4]),...stripe(B[4]).reverse(),0xe3e7df)
        if(j%3!==1){
          const p=A[6],h=4+Math.sin(j*17)*1.5
          for(let tier=0;tier<2;tier++){
            const tip=shift(p,0,h*(tier+.85)),r=h*(.39-tier*.1)
            const rim=Array.from({length:5},(_,i)=>[p[0]+r*Math.cos(1.25664*i),p[1]+h*(tier*.61-.08),p[2]+r*Math.sin(1.25664*i)])
            for(let i=0;i<5;i++)quad(rim[i],rim[(i+1)%5],tip,tip,0x31553a,.66+.12*i)
          }
        }
        const tones=[0x999e9e,0xe5e2d6,0x929996,0x777665,0x778250,0x637449,0x71725f,0x565653]
        for(let n=0;n<9;n++)if(n!==3)quad(A[n],A[n+1],B[n+1],B[n],tones[n>3?n-1:n],n<4?1:.92+.08*Math.cos(j*.8+n+side))
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    g.setAttribute('tone',g.attributes.color)
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    root.add(mesh);sections.push(mesh)
  }
  root.userData.sections=sections.length
  return root
}
