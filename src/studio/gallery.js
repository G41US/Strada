import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {models} from './catalog.js'

const $=s=>document.querySelector(s)
const main=$('main'),status=$('#status'),act=$('#act'),clip=$('#clip'),save=$('#save')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.001,1000)
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const env=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(env,.045).texture
env.dispose();pm.dispose()
const controls=new OrbitControls(camera,renderer.domElement)
controls.enableDamping=true;controls.autoRotateSpeed=1.55
controls.addEventListener('start',()=>spin(false))
const sun=new T.DirectionalLight(0xfff1d8,2.4)
sun.position.set(4,7,4);sun.castShadow=true
sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.008
Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:21})
sun.shadow.camera.updateProjectionMatrix()
const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.23}))
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
const stand=new T.Group()
scene.add(stand,floor,sun,new T.HemisphereLight(0xeefaff,0xb9a68e,.7))
const rainGeo=new T.BufferGeometry(),points=[]
for(let i=0;i<750;i++){
 const x=Math.random()*7-3.5,y=Math.random()*8-3,z=Math.random()*7-3.5
 points.push(x,y,z,x+.024,y-.12,z)
}
rainGeo.setAttribute('position',new T.Float32BufferAttribute(points,3))
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xc2e8ff,transparent:true,opacity:.43}))
rain.visible=false;scene.add(rain)
let weather=0,index,model,mixer,clips=[],mode=0,serial=0,visible=[],amount=0
const num=i=>String(i+1).padStart(2,'0')
function spin(v){
 controls.autoRotate=v
 $('#spin').setAttribute('aria-pressed',String(v))
}
$('#spin').onclick=()=>spin(!controls.autoRotate)
$('#sky').onclick=()=>{
 weather=(weather+1)%3
 $('#sky').textContent=['Day','Dusk','Rain'][weather]
 main.classList.toggle('dark',weather!==0)
 rain.visible=weather===2
 scene.environmentIntensity=[.83,.23,.41][weather]
 sun.intensity=[2.4,.84,.55][weather]
 sun.color.set([0xfff1d8,0xff9f55,0xcde1ff][weather])
 scene.fog=weather===2?new T.FogExp2(0x617488,.043):null
}
scene.environmentIntensity=.83
function fit(){
 const w=main.clientWidth,h=main.clientHeight
 if(!query.offsetWidth&&query.value){query.value='';filter()}
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
 const angle=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect))
 const dist=1.73/Math.sin(angle)*(h<470?1.24:1)
 const cut=mode&&models[index]?.action==='Cutaway'
 camera.position.set(...(cut?[.22,1,.45]:index===0?[1,.42,1.05]:[.54,.31,1])).setLength(dist)
 controls.target.set(0,0,0);controls.minDistance=.32;controls.maxDistance=dist*4;controls.update()
}
new ResizeObserver(fit).observe(main)
$('#reset').onclick=()=>{spin(false);fit()}
function dispose(o){
 o?.traverse(n=>{
  n.geometry?.dispose()
  n.material?.map?.dispose()
  n.material?.dispose()
  n.skeleton?.dispose()
 })
}
function animateClip(){
 mixer.stopAllAction()
 mixer.clipAction(clips[clip.selectedIndex]).play()
 mixer.update(0)
}
clip.onchange=animateClip
function interact(){
 const action=models[index].action
 if(action==='Signal'){
  for(let i=0;i<3;i++){
   const m=model.getObjectByName('Lamp'+i).material
   m.emissiveIntensity=i===mode?2:0
   m.color.copy(m.emissive).multiplyScalar(i===mode?1:.12)
  }
 }else if(action==='Cutaway'){
  model.getObjectByName('Roof').visible=!mode
  fit()
 }
 act.setAttribute('aria-pressed',String(!!mode))
}
act.onclick=()=>{mode=(mode+1)%(models[index].action==='Signal'?3:2);interact()}
async function show(i){
 const id=++serial,entry=models[i]
 index=i;mode=amount=0;spin(false)
 history.replaceState(null,'','#'+num(i))
 $('h1').textContent=entry.name
 $('#series').textContent=entry.group+'   /   '+num(i)+' of '+models.length
 $('#info').textContent=''
 $('#pick').value=i
 for(const b of $('nav').children)b.setAttribute('aria-pressed',String(+b.value===i))
 $('nav [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 act.hidden=clip.hidden=save.disabled=true
 mixer?.stopAllAction();mixer=null;clips=[]
 stand.clear();dispose(model);model=null;status.textContent='Loading…'
 try{
  let object
  if(entry.file){
   const g=await new GLTFLoader().loadAsync('./people/'+entry.file)
   object=g.scene
   if(g.animations.length){
    const map=await new T.TextureLoader().loadAsync('./people/lead.webp')
    map.flipY=false;map.colorSpace=T.SRGBColorSpace
    object.traverse(o=>{if(o.isMesh){o.material=new T.MeshStandardMaterial({map});o.castShadow=true;o.frustumCulled=false}})
   }
   if(id!==serial){dispose(object);return}
   if(g.animations.length){
    clips=g.animations;mixer=new T.AnimationMixer(object)
    clip.replaceChildren(...clips.map(a=>new Option(a.name,a.name)))
    clip.hidden=false;animateClip()
   }
  }else object=entry.make()
  model=object
  const box=new T.Box3().setFromObject(model,true),center=box.getCenter(new T.Vector3())
  const scale=1.65/box.getBoundingSphere(new T.Sphere()).radius
  stand.scale.setScalar(scale);stand.position.copy(center).multiplyScalar(-scale);stand.add(model)
  floor.position.y=(box.min.y-center.y)*scale-.003
  let count=0
  model.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3})
  $('#info').textContent=count.toLocaleString()+' triangles  ·  Drag to orbit'
  if(entry.action){act.hidden=false;act.textContent=entry.action;interact()}
  save.disabled=false;fit();status.textContent=''
 }catch(e){status.textContent='Could not load '+entry.name+'. Select another model or retry.';console.error(e)}
}
const category=$('#category'),query=$('#query')
for(const label of ['All',...new Set(models.map(m=>m.group))])category.add(new Option(label,label))
function filter(){
 visible=[];$('nav').replaceChildren();$('#pick').replaceChildren()
 models.forEach((m,i)=>{
  if(category.value!=='All'&&category.value!==m.group||query.offsetWidth&&!m.name.toLowerCase().includes(query.value.toLowerCase()))return
  visible.push(i)
  const b=document.createElement('button')
  b.value=i;b.innerHTML='<span>'+num(i)+'</span>'+m.name
  b.onclick=()=>show(i);$('nav').append(b);$('#pick').add(new Option(m.name,i))
 })
 if(!visible.length){$('nav').textContent='No matches';return}
 if(!visible.includes(index))show(visible[0])
 else{$('#pick').value=index;$('nav button[value="'+index+'"]').setAttribute('aria-pressed','true')}
}
category.onchange=()=>{query.value='';filter()}
query.oninput=filter
$('#pick').onchange=e=>show(+e.target.value)
function step(n){if(visible.length)show(visible[(visible.indexOf(index)+visible.length+n)%visible.length])}
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1)
addEventListener('keydown',e=>{
 if(['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')step(e.key==='ArrowRight'?1:-1)
})
save.onclick=async()=>{
 const id=serial,name=models[index].name
 save.disabled=true
 try{
  const data=await new GLTFExporter().parseAsync(model,{binary:true,animations:clips})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
  a.download=name+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(e){if(serial===id)status.textContent='GLB export failed';console.error(e)}
 finally{if(serial===id)save.disabled=false}
}
index=Number(location.hash.slice(1))-1
if(!Number.isInteger(index)||!models[index])index=0
filter();show(index)
const clock=new T.Clock()
renderer.setAnimationLoop(t=>{
 const dt=Math.min(.1,clock.getDelta())
 controls.update(dt);mixer?.update(dt)
 if(model){
  amount+=(mode-amount)*(1-Math.exp(-dt*8))
  if(models[index].action==='Doors')for(const k of [-1,1])model.getObjectByName('Door'+k).rotation.y=-k*amount*1.12
  if(models[index].action==='Lid')model.getObjectByName('Lid').rotation.x=-.22+1.78*amount
 }
 if(rain.visible)rain.position.y=1-(t*.005%2)
 renderer.render(scene,camera)
})
