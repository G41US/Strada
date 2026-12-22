import * as T from 'three'

// The three original shells are continuous. For inspection, draw
// complementary sections without changing the source mesh or dent indices.
export function inspectPanel(car,side,dt){
  if(!car||car.data.variant>2)return
  const shell=car.shell
  let rig=car.inspection
  if(!rig&&!side)return
  if(!rig){
    const root=new T.Group(),hinge=new T.Group(),bay=new T.Group()
    const cut={value:new T.Vector4()}
    const section=lift=>{
      const source=car.material
      const fragmentShader=source.fragmentShader.replace('uniform vec2 roadWear;','uniform vec2 roadWear; uniform vec4 accessCut;')
        .replace('vec3 P=vWorld,V=normalize(cameraPosition-P);',`
          float extent=vLocal.z*accessCut.x-accessCut.y;
          bool lid=extent>0.&&extent<accessCut.z&&abs(vLocal.x)<(.50-.14*extent)&&vLocal.y>accessCut.w-.19*extent-.105;
          if(${lift?'!':''}lid)discard;
          vec3 P=vWorld,V=normalize(cameraPosition-P);`)
      const mat=new T.ShaderMaterial({uniforms:{...source.uniforms,accessCut:cut},side:source.side,
        defines:source.defines,vertexShader:source.vertexShader,fragmentShader})
      return new T.Mesh(car.data.body,mat)
    }
    const moving=section(true),body=section(false)
    root.add(hinge,body,bay);hinge.add(moving)
    const dark=new T.MeshBasicMaterial({color:0x181e22}),metal=new T.MeshBasicMaterial({color:0x697179})
    function part(w,h,d,x,y,z,mat){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
      mesh.position.set(x,y,z);bay.add(mesh)
    }
    part(.95,.15,.92,0,-.32,0,dark)
    for(const sign of [-1,1])part(.055,.23,.9,.45*sign,-.21,0,dark)
    for(let i=-3;i<=3;i++)part(.07,.04,.54,i*.112,-.23,0,metal)
    root.traverse(o=>o.layers.mask=shell.layers.mask)
    car.add(root)
    rig=car.inspection={root,hinge,body,moving,bay,cut,angle:0,side}
  }
  if(!rig.angle&&side)rig.side=side
  const sign=rig.side
  rig.angle=T.MathUtils.clamp(rig.angle+dt*(side===sign?2.2:-3),0,1)
  const open=rig.angle>0
  rig.root.visible=open;shell.visible=!open
  if(!open)return
  const front=sign<0
  const z=front?(car.data.id===1?1.25:1.16):1.25
  const y=front?.75:[1.09,1.10,.98][car.data.id]
  const length=front?2.04-z:.57
  rig.cut.value.set(sign,z,length,y)
  rig.root.position.copy(shell.position);rig.root.quaternion.copy(shell.quaternion)
  rig.hinge.position.set(0,y,z*sign)
  rig.bay.position.set(0,y,sign*(z+length*.5))
  rig.bay.scale.z=length/.92
  rig.moving.position.copy(rig.hinge.position).negate()
  rig.hinge.rotation.x=-sign*1.12*rig.angle*rig.angle*(3-2*rig.angle)
}
