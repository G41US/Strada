import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {buildCity,WALK} from '../src/city-map.js'
import {loadCityKit} from '../src/city-kit.js'
import {NeonWorld} from '../src/neon-world.js'
import {buildDistrict} from '../src/neon-district.js'

test('Porto Sera closes distant openings, preserves depth nearby and packs tall walls safely',async t=>{
  const bytes=await readFile(new URL('../public/models/villages.bin',import.meta.url))
  t.mock.method(globalThis,'fetch',async url=>{
    if(url==='./models/hotel-stella.bin')return new Response(await readFile(new URL('../public/models/hotel-stella.bin',import.meta.url)))
    assert.equal(url,'./models/villages.bin')
    return new Response(bytes)
  })
  const city=buildCity(),world=await loadCityKit({}, {load:()=>new T.Texture()},city)
  assert.equal(world.root.children.length,city.blocks.length)
  const index=city.blocks.findIndex(b=>b.i===3&&b.j===2)
  const hotel=world.root.children[index]
  const count=()=>hotel.geometry.attributes.info.array.filter((v,i)=>i%4===3&&(v===68||v===69)).length
  const distant=count()
  assert.ok(distant>0)
  for(let n=0;n<100&&count()===distant;n++)world.update(hotel.position.x,hotel.position.z)
  assert.ok(count()>distant)
  world.update(10000,10000)
  assert.equal(count(),distant)
  let panes=0,nearPanes=0
  const inspect=(block,index,near)=>{
    const mesh=world.root.children[index]
    const {position,normal,uv,info}=mesh.geometry.attributes
    const half=(block.x1-block.x0)/2-WALK
    for(let j=0;j<position.count;j++){
      const tile=info.getW(j)
      if(tile===0)assert.ok(uv.getY(j)>=0,'plaster UV overflow')
      if(tile<9||tile>12||normal.getY(j)!==0)continue
      const wall=Math.abs(normal.getX(j))>.99?position.getX(j):position.getZ(j)
      const depth=half-Math.abs(wall)
      if(near){
        assert.ok(depth>.18&&depth<.41)
        nearPanes++
      }else{
        assert.ok(Math.abs(depth)<1e-4)
        panes++
      }
    }
  }
  for(const [i,b] of city.blocks.entries())if(['mid','tower'].includes(b.kind))inspect(b,i,false)
  for(const kind of ['mid','tower']){
    const i=city.blocks.findIndex(b=>b.kind===kind),mesh=world.root.children[i]
    const far=mesh.geometry
    for(let n=0;n<64&&mesh.geometry===far;n++)world.update(mesh.position.x,mesh.position.z)
    assert.notEqual(mesh.geometry,far)
    inspect(city.blocks[i],i,true)
    world.update(10000,10000)
    inspect(city.blocks[i],i,false)
  }
  assert.ok(nearPanes>0&&panes>nearPanes)
  for(const mesh of world.root.children)mesh.geometry.dispose()
  world.material.dispose()
})

test('Kabukicho balcony ends and soffits face the correct way on both street axes',()=>{
  const world=Object.create(NeonWorld.prototype)
  world.D=buildDistrict()
  for(const lite of [true,false]){
    world.lite=lite
    const g=world.scenery(),{position,normal,tone}=g.attributes
    let undersides=0,returns=0
    for(let i=0;i<position.count;i+=6){
      const down=normal.getY(i)===-1
      const end=tone.getW(i)===0&&Math.abs(tone.getX(i)-.11)<.0001&&Math.abs(position.getY(i+2)-position.getY(i))>.94
      if(!down&&!end)continue
      const get=(a,j)=>new T.Vector3().fromBufferAttribute(a,j)
      const a=get(position,i),b=get(position,i+1),c=get(position,i+2)
      assert.ok(b.sub(a).cross(c.sub(a)).normalize().dot(get(normal,i))>.999)
      if(down)undersides++
      else returns++
    }
    assert.ok(undersides>=world.D.buildings.filter(b=>!b.end).length&&returns>0)
    g.dispose()
  }
})
