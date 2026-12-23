import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {CityWorld} from '../src/city-world.js'
import {buildCity,CURB,ROAD,LANE_WIDTH,laneOffset} from '../src/city-map.js'
import {NeonWorld} from '../src/neon-world.js'
import {buildDistrict,CROSS,neonMap} from '../src/neon-district.js'

// Use the actual GLBs and Three loader without a web server or a GPU.
function localModels(t){
  t.mock.method(GLTFLoader.prototype,'loadAsync',async function(path){
    const data=await readFile(new URL('../public/'+path,import.meta.url))
    return this.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  })
}

function lenses(mesh,expected,face){
  const {position,uv,tone,normal}=mesh.geometry.attributes
  const lamps=new Map()
  for(let i=0;i<position.count;i++){
    if(tone.getW(i)!==7)continue
    const id=uv.getY(i)
    if(!lamps.has(id))lamps.set(id,new T.Box3())
    lamps.get(id).expandByPoint(new T.Vector3().fromBufferAttribute(position,i))
    assert.ok(normal.getZ(i)*face>0,'lens normal faces approaching traffic')
  }
  assert.deepEqual([...lamps.keys()].sort(),expected)
  return expected.map(id=>lamps.get(id).getCenter(new T.Vector3()))
}

test('Porto Sera shares a double mast across every approach and keeps the pole on the corner',async t=>{
  localModels(t)
  const city=buildCity(),world=new CityWorld({},[],0)
  await world.signalHeads(city)
  const batches=world.root.children
  assert.equal(new Set(batches.map(m=>m.geometry)).size,1)
  const [red,amber,green]=lenses(batches[0],[0,1,2],-1)
  assert.ok(red.y>amber.y&&amber.y>green.y)
  // The two heads hang over the actual lane centres, with unscaled lenses.
  const {position,tone,uv}=batches[0].geometry.attributes
  const heads=[new T.Box3(),new T.Box3()]
  for(let i=0;i<position.count;i++)if(tone.getW(i)===7&&uv.getY(i)===2){
    const distance=ROAD/2+.8-position.getX(i)
    heads[distance<LANE_WIDTH?0:1].expandByPoint(new T.Vector3().fromBufferAttribute(position,i))
  }
  for(const [lane,box] of heads.entries()){
    assert.ok(Math.abs(ROAD/2+.8-box.getCenter(new T.Vector3()).x-laneOffset(lane))<.01)
    assert.ok(Math.abs(box.getSize(new T.Vector3()).x-.3)<.01)
  }
  const seen=new Set(),matrix=new T.Matrix4(),col=new T.Color()
  for(const mesh of batches){
    assert.ok(mesh.isInstancedMesh&&mesh.frustumCulled)
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      mesh.getColorAt(i,col)
      const pole=new T.Vector3().setFromMatrixPosition(matrix)
      const junction=city.signals.find(s=>Math.abs(pole.x-s.x)<ROAD&&Math.abs(pole.z-s.z)<ROAD)
      assert.ok(junction)
      const dx=junction.x-pole.x,dz=junction.z-pole.z
      for(const d of [dx,dz])assert.ok(Math.abs(Math.abs(d)-ROAD/2-.8)<.001)
      assert.ok(Math.abs(pole.y-CURB)<.001)
      const face=new T.Vector3(0,0,-1).transformDirection(matrix)
      assert.ok(col.r===0?face.z*dz>6:col.r===1&&face.x*dx>6)
      const head=green.clone().applyMatrix4(matrix)
      assert.ok(Math.abs(col.r===0?head.x-junction.x:head.z-junction.z)<ROAD/4)
      seen.add([pole.x,pole.z].join(','))
    }
  }
  assert.equal(seen.size,city.signals.length*4)
})

test('Kabukicho keeps horizontal heads and walk signs on their assigned crossing phases',async t=>{
  localModels(t)
  const D=buildDistrict(),root=new T.Group()
  await NeonWorld.prototype.dress.call({D,root,material:new T.ShaderMaterial()})
  assert.equal(root.children.filter(o=>!o.isInstancedMesh).length,1)
  for(const name of ['traffic_signal','ped_signal']){
    const batches=root.children.filter(o=>o.name===name),mesh=batches[0]
    const places=D.props.filter(p=>p.name===name)
    assert.equal(batches.reduce((n,b)=>n+b.count,0),places.length)
    const m=new T.Matrix4(),c=new T.Color()
    batches.flatMap(b=>b.userData.at.map((p,i)=>[p,b,i])).forEach(([p,b,i])=>{
      b.getMatrixAt(i,m)
      b.getColorAt(i,c)
      assert.equal(c.r,p.group)
      const expected=new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,p.y,p.z)
      assert.ok(m.elements.every((v,k)=>Math.abs(v-expected.elements[k])<.001))
    })
    if(name==='traffic_signal'){
      const [r,y,g]=lenses(mesh,[0,1,2],1)
      assert.ok(r.x<y.x&&y.x<g.x)
      for(const p of places){
        const lens=y.clone().applyAxisAngle(new T.Vector3(0,1,0),p.yaw)
        const side=p.group?p.z-CROSS[Number(p.z>0)]:p.x
        const offset=side+(p.group?lens.z:lens.x)
        const right=p.group?-Math.sin(p.yaw):Math.cos(p.yaw)
        assert.ok(side*right>ROAD/2)
        assert.ok(Math.abs(offset*right-laneOffset(1))<.01)
      }
    }else{
      const [stop,walk]=lenses(mesh,[3,4],1)
      assert.ok(stop.y>walk.y)
    }
  }
})

test('road cones load at grade with reflective bands and instanced contact shadows',async t=>{
  localModels(t)
  const city=buildCity(),world=new CityWorld({},[],0)
  await world.roadCones(city)
  const cones=world.root.children.filter(m=>m.name==='road_cone')
  assert.equal(cones.reduce((n,m)=>n+m.count,0),city.repairs.cones.length)
  assert.ok(cones.every(m=>m.isInstancedMesh&&m.geometry===cones[0].geometry))
  const g=cones[0].geometry
  g.computeBoundingBox()
  assert.ok(Math.abs(g.boundingBox.min.y)<1e-5)
  assert.ok(Math.abs(g.boundingBox.max.y-.75)<1e-5)
  const {tone,position}=g.attributes
  const bands=new Set()
  for(let i=0;i<tone.count;i++)if(tone.getY(i)>.7)bands.add(position.getY(i)>.4?'upper':'lower')
  assert.equal(bands.size,2)
  assert.equal(world.root.getObjectByName('Road cone contact shadows').count,city.repairs.cones.length)
})

test('a fallen cone and its shadow move once and the other instances keep their pose',async t=>{
  localModels(t)
  const city=buildCity(),world=new CityWorld({},[],0)
  await world.roadCones(city)
  const [p]=city.repairs.cones
  const {mesh,index}=world.coneSlots.get(p)
  const ground=world.coneGround
  const m=new T.Matrix4(),other=new T.Matrix4()
  ground.getMatrixAt(1,other)
  Object.assign(p,{x:p.x+1,tilt:Math.PI/2,y:.224,ground:0,version:1})
  world.updateCones()
  mesh.getMatrixAt(index,m)
  assert.ok(Math.abs(m.elements[5])<1e-6)
  assert.ok(Math.abs(m.elements[12]-p.x)<1e-4)
  ground.getMatrixAt(0,m)
  assert.ok(Math.abs(m.elements[12]-p.x)<.26)
  ground.getMatrixAt(1,m)
  assert.ok(m.equals(other))
  const version=mesh.instanceMatrix.version
  world.updateCones()
  assert.equal(mesh.instanceMatrix.version,version)
})

test('night streetlights share geometry, have live optics and keep footpaths clear',async t=>{
  localModels(t)
  const D=buildDistrict(),root=new T.Group(),map=neonMap(D)
  await NeonWorld.prototype.streetlights.call({D,root,material:new T.ShaderMaterial()})
  for(const [name,count] of Object.entries({Arco:38+14,Linea:20+6,Corte:5})){
    const batches=root.children.filter(o=>o.name===name)
    assert.ok(batches.every(m=>m.isInstancedMesh&&m.geometry===batches[0].geometry))
    assert.equal(batches.reduce((n,m)=>n+m.count,0),count)
    const g=batches[0].geometry,{position,tone}=g.attributes
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.min.y)<.001)
    const lens=new T.Box3()
    for(let i=0;i<tone.count;i++)if(tone.getW(i)===10)lens.expandByPoint(new T.Vector3().fromBufferAttribute(position,i))
    assert.ok(!lens.isEmpty()&&lens.min.y>3)
    for(const p of D.lamps.filter(p=>p.name===name)){
      assert.ok(map.onWalk(p.x,p.z))
      assert.equal(p.y,CURB)
      const h=map.collide(p.x,p.z,.32)
      assert.ok(h?.depth>.5&&Math.hypot(h.nx,h.nz)>.99)
      if(name!=='Corte')assert.ok(!map.onWalk(p.x+Math.cos(p.yaw)*lens.max.x,p.z-Math.sin(p.yaw)*lens.max.x))
      for(const l of D.lanes){
        const nearest=(v,a,b)=>Math.max(Math.min(a,b),Math.min(v,Math.max(a,b)))
        const dx=nearest(p.x,l.x0,l.x1)-p.x,dz=nearest(p.z,l.z0,l.z1)-p.z
        // 40 cm of lateral variation, 32 cm walker radius and 20 cm post radius.
        assert.ok(Math.hypot(dx,dz)>.92)
      }
    }
  }
})

test('the night streetlight map switches with the lenses without uploading every frame',()=>{
  const tex=new T.Texture(),seen=[]
  const world={uniforms:{streetPower:{value:1},neonLight:{value:tex}},lightMap(on){seen.push(on);return {on}}}
  for(const on of [true,false,false,true,true])NeonWorld.prototype.switchLights.call(world,on)
  assert.deepEqual(seen,[false,true])
  assert.equal(tex.version,2)
  assert.equal(tex.image.on,true)
})
