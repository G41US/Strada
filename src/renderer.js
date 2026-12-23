import {District} from './studio/district.js'
import {streetCamera,inside as studioInterior} from './studio/quarter.js'
import {inspectPanel} from './access-panels.js'
import {fleet,loans,tyre} from './transit.js'
import {displayFleet,transport,turnWheels} from './transit-art.js'
import {realUniforms} from './real.js'
import {Ridge} from './ridge-art.js'
import {onRidge} from './ridge.js'
const outfits=[[0,0,0],[.62,.13,.2],[.2,.42,.68],[.86,.74,.52]]
import {island,dressIsland} from './ponente-art.js'
import {drawWest,lampPosts} from './ponente.js'
import {showPatrol} from './patrol.js'
import {addVenues,streamVenues} from './venue-art.js'
import {signalDetail} from './neon-props.js'
import {roomCamera} from './venues.js'
import {expressway} from './expressway.js'
import {boreLength,inBore,station} from './zone-tunnel.js'
import {lampHeads,updateStreetLamps,lampPower} from './street-lamps.js'
import {height,drawHarbour,deck,gate,approach,eastX,eastLand} from "./san-lupo.js"
import {viaduct,directionSigns} from "./san-lupo-bridge.js"
import * as T from 'three'
import {entryPose} from './boarding.js'
import {boscoData} from './bosco.js'
import {handheld,SurfaceImages} from './surface-images.js'
import {prepareCoachView,beginCoachView} from './coach-lod.js'
import {collectLamps} from './lamp-field.js'
import {PhotoLens} from './lens.js'
import {orbitCamera,orbitCity} from './orbit.js'
import {impactView} from './incident.js'
import {BarrierMeshes} from './rail-repair.js'
import {LightRig,makeSky,common,vehicleShadow,surfaceFiles,fetchMaps,snapShadow} from './light.js'
import {loadCockpit} from './cockpit.js'
import {habitatData,Nature} from './nature.js'
import {loadCrinale} from './crinale.js'
import {loadLampGlass} from './lamp-glass.js'
import {ondaData} from './onda.js'
import {Riva} from './riva.js'
import {readRiva} from './riva-records.js'
import {profiles,PHONE,renderPixelCap,screenScale,effectPlan,reflectionSchedule} from './fidelity.js'
import {reflectionBand} from './reflection-band.js'
import {signage} from './signage.js'
import {surfaceMaterials} from './surface.js'
import {Landscape} from './landscape.js'
import {corridor} from './road.js'
import {RoadBands} from './road-bands.js'
import {swingDoor} from './coach-doors.js'
import {vehicleData,coachData,Motor,lineup} from './motor.js'
import {ContactTrails} from './contact-trails.js'
import {Leaves} from './leaves.js'
import {Rainfall} from './weather.js'
import {CrashFX} from './crash-fx.js'
import {loadVillages} from './villages.js'
import {SunCache} from './sun-cache.js'
import {Optics} from './optics.js'
import {outputExtent} from './reconstruct.js'
import {loadTunnels} from './tunnels.js'
import {Rival} from './rival.js'
import {loadForte} from './forte.js'
import {loadPorto} from './porto.js'
import {serie} from './serie.js'
import {fleetKey,fetchFleet} from './fleet.js'
import {loadCascata} from './cascata.js'
import {loadObservatory} from './osservatorio.js'
import {loadTiming} from './cronometro.js'
import {loadSprigs} from './sprigs.js'
import {loadIvy} from './ivy.js'
import {falesiaData} from './falesia.js'
import {pietraData} from './pietra.js'
import {argineData} from './argine.js'
import {SoilView} from './soil-view.js'
import {loadSottobosco} from './sottobosco.js'
import {loadWings} from './wings.js'
import {setCoat} from './patina.js'
import {Glance} from './glance.js'
import {loadStella} from './stella.js'
import {loadFunivia} from './funivia.js'
import {loadBridges} from './bridges.js'
import {loadBasin} from './basin.js'
import {CHUNK,roadPoint,heading,curve,grade,bank,clamp,smooth,blend,forests,mix} from './route.js'
import {buildCity,HALF,CURB} from './city-map.js'
import {citySun,CityLightTravel} from './city-light.js'
import {CityWorld} from './city-world.js'
import {CityTraffic} from './city-traffic.js'
import {BASE,placeCity,toLocal,inCity,terrainAbove,cityFrame} from './city-link.js'
import {padFrame,padMap,Drifters} from './drift-pad.js'
import {PadWorld} from './drift-world.js'
import {neonFrame,buildDistrict,neonMap} from './neon-district.js'
import {NeonWorld} from './neon-world.js'
import {NeonTraffic} from './neon-traffic.js'
import {loadPeople,Crowd} from './people.js'
import {loadLead,Avatar} from './lead.js'
import {dayLight} from './day-cycle.js'
import {flatGround} from './crash-road.js'

const V=T.Vector3, M=T.Matrix4
const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
function target(width,height,depth=false,mips=false,samples=0){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:mips,
    minFilter:mips?T.LinearMipmapLinearFilter:T.LinearFilter,
    depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null,
    samples
  })
}
function release(g){
  g.removeFromParent()
  g.traverse(o=>{if(o.userData.own)o.geometry.dispose()})
}
export class Renderer {
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(0x89949e)
    this.scene=new T.Scene()
    // Transform dynamic objects once, then reuse the results for every
    // shadow, paint, glass and asphalt pass in the same frame.
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    this.camera.layers.enable(1)
    this.camera.layers.enable(2)
    this.camera.layers.enable(3)
    this.camera.layers.enable(4)
    this.camera.layers.enable(5)
    this.camera.layers.enable(6)
    this.camera.layers.enable(7)
    this.camera.layers.enable(9) // Opaque foreground depth, main camera only
    this.stage=new T.Group()
    this.scene.add(this.stage)
    this.chunks=new Map()
    this.bands=new RoadBands(this.stage)
    this.barriers=new BarrierMeshes()
    this.scale=1
    this.adaptive=false
    this.mirrorScale=.712
    this.frame=0
    this.roadFrame=this.paintFrame=-5
    this.probeMark=-Infinity
    this.nextFace=0
    this.lightMark=-Infinity
    this.camIndex=0
    this.look=new Glance()
    this.view=profiles[0]
    this.data={}
    this.garage=new Map()
    this.partners=new Map()
    this.models=new Map()
    this.position=0
    this.lens=new PhotoLens()
  }
  async prepare(index=0,redraw){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const images=this.images=new SurfaceImages(this.handheld,index,this.r.capabilities.maxTextureSize,redraw)
    this.landscape=new Landscape()
    this.landscape.warm(0)
    let count=0
    const notify=()=>this.report?.(++count/(surfaceFiles.length+26))
    const [maps,data,habitat,lite,loam,windTable]=await Promise.all([
      fetchMaps([...surfaceFiles,'botany.webp'],notify,images),
      vehicleData(0).then(v=>{notify();return v}),habitatData(),
      fetchFleet(vehicleData),boscoData().then(t=>{notify();return t}),ondaData().then(t=>{notify();return t})
    ])
    maps.bosco={value:loam}
    maps.onda={value:windTable}
    // Load just the traffic shells alongside the other scenery. The
    // mountain road and its six-car streaming pool keep their original IDs.
    const additions=Promise.all(serie.map(spec=>coachData(spec,lite[spec.chassis])
      .catch(e=>{console.warn(spec.name,e);return lite[spec.chassis]})))
    this.trafficData=lite
    this.rival=new Rival(this.scene,lite)
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)
    maps.signs={value:signage()}
    this.preloadMaps=Object.keys(maps)
    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.soil=new SoilView(this.u)
    this.sky=makeSky(this.u)
    this.scene.add(this.sky)
    this.trails=new ContactTrails(this.scene,this.u)
    this.leaves=new Leaves(this.scene,this.u)
    this.precipitation=new Rainfall(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    const [villages,bridges,basin,cockpit,tunnels,funivia,stella,forte,wings,porto,ivy,sprigs,cascade,observatory,timing,understory,relief,strata,bankBeds,crinale,lampGlass,coast]=await Promise.all([
      loadVillages(this.u,this.r,images),loadBridges(this.u,images),loadBasin(this.u),loadCockpit(this.u),
      loadTunnels(this.u,images),loadFunivia(this.u),loadStella(this.u,images),loadForte(this.u,images),loadWings(this.u),loadPorto(this.u),loadIvy(this.u),loadSprigs(this.u,habitat),loadCascata(this.u),loadObservatory(this.u),loadTiming(this.u),loadSottobosco(this.u),falesiaData(),pietraData(),argineData(),loadCrinale(this.u),loadLampGlass(this.u),readRiva()
    ].map(pending=>Promise.resolve(pending).then(result=>{notify();return result})))
    this.crinale=crinale
    this.lampGlass=lampGlass
    this.scene.add(crinale.root,lampGlass.root)
    this.forte=forte
    this.wings=wings
    this.porto=porto
    this.understory=understory
    this.ivy=ivy
    this.sprigs=sprigs
    this.cascade=cascade
    this.observatory=observatory
    this.timing=timing
    this.scene.add(observatory.root,timing.root)
    basin.root.add(forte.root,wings.root,porto.root)
    this.stella=stella
    this.funivia=funivia
    this.villages=villages
    this.bridges=bridges
    this.tunnels=tunnels
    this.basin=basin
    basin.crossings=bridges.root
    this.cockpit=cockpit
    this.scene.add(villages.root,bridges.root,basin.root,cockpit.root,tunnels.root,funivia.root,stella.root)
    this.materials=surfaceMaterials(this.u)
    this.nature=new Nature(habitat,this.u,this.landscape,relief,strata,bankBeds)
    this.nature.view=this.view
    this.nature.density=this.view.density
    this.u.sight.value=this.view.sight
    this.landscape.configure(this.view)
    this.riva=new Riva(habitat,this.u,coast)
    this.scene.add(this.riva.root,this.nature.root,ivy.root,sprigs.root,cascade.root,understory.root)
    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.cityTravel=new CityLightTravel()
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.mirrorTex=target(720,405,false,true)
    this.mirrorCamera=new T.PerspectiveCamera()
    this.mirrorCamera.layers.enable(3)
    this.mirrorCamera.layers.enable(4)
    this.mirrorCamera.layers.enable(5)
    this.mirrorCamera.layers.enable(8)
    // The hill silhouettes baked into the sky are sufficient in shallow puddles.
    this.u.mirrorMap.value=this.mirrorTex.texture
    this.cubeTarget=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.11,1300,this.cubeTarget)
    this.u.probe.value=this.cubeTarget.texture
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    // Porto Sera beyond Punta Stella, lit and filmed by this renderer.
    const cityFleet=this.cityFleet=[...lite,...await additions]
    this.cityMap=buildCity()
    this.cityMap.harbour=true
    const city=this.city=new CityWorld(this.u,cityFleet,BASE)
    placeCity(city.root)
    this.cityMap.services=fleet().concat(loans())
    realUniforms(this.u)
    city.root.add(island(this.u))
    dressIsland(city.root)
    // The game's own cars on show at Velo Motors and in the workshop.
    this.district=new District(this.city.root,{u:this.u,car:(i,k)=>{
      const car=new Motor(cityFleet[i?(k<0?9:10):(k<0?6:8)]??cityFleet[0],this.u,common,i?3:k<0?0:1)
      car.setParked(true);car.pose(0,0,0,0,0,0,0)
      car.traverse(o=>o.layers.set(5))
      return car
    }})
    this.services=this.cityMap.services.map(v=>transport(v.kind,v.loan))
    this.services.forEach((m,i)=>(this.cityMap.services[i].loan?this.scene:city.root).add(m.root))
    this.assistance=transport('Recovery')
    city.root.add(this.assistance.root)
    this.passo=new Ridge(this.u,this.handheld)
    this.ridge=this.passo.root
    placeCity(this.ridge)
    this.passo.build()
    this.passo.carve(basin.root)
    this.scene.add(this.ridge)
    city.root.add(viaduct(bridges.root,BASE),viaduct(bridges.root,BASE,true),directionSigns())
    await city.load(this.cityMap,images,this.r,this.handheld,terrainAbove)
    // Same lamp stations as the historic span in art/bridges.py.
    for(const half of [0,1])for(let i=18;i<228;i+=32)for(const side of [-1,1]){
      const z=gate-(half+i/232)*242.25
      const ez=gate+(eastLand.z-gate)*(half+i/232)*.5
      this.cityMap.harbourLamps.push({x:eastX(ez)+side*5.76,y:deck(ez),z:ez,nx:-side,nz:0,bulb:4.15})
      this.cityMap.harbourLamps.push({x:approach+side*5.76,y:deck(z),z,nx:-side,nz:0,bulb:4.15})
    }
    for(const l of lampPosts)this.cityMap.harbourLamps.push({x:l.x+l.nx*1.36,y:0,z:l.z+l.nz*1.36,nx:l.nx,nz:l.nz,bulb:8.04})
    city.streetMesh.layers.set(1)
    this.scene.add(city.root,city.streetMesh)
    this.bore=expressway(this.cityMap.tunnel,this.u)
    placeCity(this.boreRoot=new T.Group())
    this.boreRoot.add(this.bore.root)
    this.boreRoot.updateMatrixWorld(true)
    this.boreHeads=lampHeads(this.bore.lights,this.boreRoot.matrixWorld,l=>[0,6.42,0,l.kind])
    this.cityMap.traffic=new CityTraffic(this.handheld?26:48)
    this.cityMap.movers=this.cityMap.traffic.cars
    this.cityZone={map:this.cityMap,frame:cityFrame}
    this.cityMap.plan={bounds:[-1620,HALF+2,-1210,HALF+80],draw:g=>{
      g.fillStyle='#5d6266';g.fillRect(-HALF,-HALF,2*HALF,2*HALF)
      drawHarbour(g)
      drawWest(g)
      const fill={park:'#3f6b3a',plaza:'#9a8f7c',tower:'#262b30',mid:'#30353a'}
      for(const b of this.cityMap.blocks){g.fillStyle=fill[b.kind]??'#383d42';g.fillRect(b.x0,b.z0,b.x1-b.x0,b.z1-b.z0)}
      // The coast road out through the gate, and the tunnel to Kabukichō-9.
      const t=this.cityMap.tunnel
      g.fillStyle='#5d6266';g.fillRect(t.x-4.5,HALF,9,80)
      g.fillStyle='#15181b';g.fillRect(t.x-8.5,-HALF-8,17,8)
    }}
    // The drift pad behind the start line, with its drift drivers.
    this.drifters=new Drifters(this.handheld?3:4)
    this.pad=new PadWorld(this.u,lite,this.drifters,this.materials)
    this.scene.add(this.pad.root,this.pad.asphalt,this.pad.cut)
    this.padZone={map:padMap(this.drifters.cars),frame:padFrame,drift:true}
    // Kabukichō-9, the neon district out on the lake (attached only while inside).
    this.neonDistrict=buildDistrict()
    this.peopleTime={value:0}
    this.neon=new NeonWorld(this.u,this.neonDistrict,cityFleet,Motor,this.handheld)
    this.neonZone={map:neonMap(this.neonDistrict),frame:neonFrame}
    this.neonZone.map.services=this.padZone.map.services=this.cityMap.services
    this.neonTraffic=new NeonTraffic(this.handheld?12:18)
    this.neonZone.map.movers=[...this.neonDistrict.parked,...this.neonTraffic.cars]
    const D=this.neonDistrict
    this.neonZone.map.plan={bounds:[-154,154,-234,234],draw:g=>{
      g.fillStyle='#14161c';g.fillRect(-151,-231,302,462)
      g.fillStyle='#6a6470';for(const r of D.roads)g.fillRect(r.x0,r.z0,r.x1-r.x0,r.z1-r.z0)
      g.fillStyle='#3a3540';for(const w of [...D.walks,D.alley])g.fillRect(w.x0,w.z0,w.x1-w.x0,w.z1-w.z0)
      g.fillStyle='#050608';g.fillRect(-8.5,D.END,17,8) // tunnel to Porto Sera
      const hues=['#ff2e9e','#26e6ff','#ffd126','#6aff5a','#ff4a26','#b45aff']
      for(const n of D.neon){g.fillStyle=hues[n.color];g.fillRect(n.p[0]-1.5,n.p[2]-1.5,3,3)}
    }}
    addVenues(city.root,'city',i=>new Motor(cityFleet[[6,10,8][i]]??cityFleet[0],this.u,common,[1,0,5][i]),this.u,this.handheld,redraw)
    addVenues(this.neon.root,'neon',null,null,this.handheld,redraw)
    this.zones=[this.cityZone,this.padZone,this.neonZone]
    const inside=(f,x,z,m)=>{const [a,b]=f.toLocal(x,z),[x0,x1,z0,z1]=f.bounds;return a>x0-m&&a<x1+m&&b>z0-m&&b<z1+m}
    this.nature.exclude=(x,z)=>inside(cityFrame,x,z,8)||inside(padFrame,x,z,8)||inside(neonFrame,x,z,40)||inBore(this.cityMap.tunnel,...cityFrame.toLocal(x,z),14)
    this.cityYaw=0
    this.data[0]=data
    await this.changeCar(0)
    this.clipCity()
    this.setupPost()
    this.resize()
    this.stream(0,true)
    notify()
  }
  // Drift drivers as trail sources: their state carries the pad frame.
  padPool(){
    return this.drifters.cars.map((c,i)=>(c.frame=padFrame,c.d=padFrame.d,c.l=0,[c,this.pad.cars[i]]))
  }
  // The original terrain, rocks, plants and road stop at Porto Sera's
  // footprint: each of their shaders discards fragments inside it.
  clipCity(){
    const keep=new Set([this.ridge,this.city.root,this.city.streetMesh,this.pad.root,this.pad.asphalt,this.pad.cut,this.cockpit.root,this.sky,this.crashes.root,this.stella.root,this.precipitation.mesh,this.leaves.mesh].filter(Boolean))
    // Two rectangles: Porto Sera (with its terraces) and the drift pad.
    const clip={clipA:{value:new T.Vector4(...cityFrame.clip)},boundsA:{value:new T.Vector4(...cityFrame.bounds)},
      clipB:{value:new T.Vector4(...padFrame.clip)},boundsB:{value:new T.Vector4(...padFrame.bounds)},
      clipC:{value:new T.Vector4(...neonFrame.clip)},boundsC:{value:new T.Vector4(...neonFrame.bounds)}}
    const done=new WeakSet(),main=/void\s+main\s*\(\s*\)\s*\{/
    const patch=m=>{
      if(!m?.isShaderMaterial||done.has(m)||!main.test(m.vertexShader)||!main.test(m.fragmentShader))return
      done.add(m)
      Object.assign(m.uniforms,clip)
      m.vertexShader='varying vec3 cityW;\n'+m.vertexShader.replace(main,`void main(){
        #ifdef USE_INSTANCING
        cityW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        #else
        cityW=(modelMatrix*vec4(position,1.)).xyz;
        #endif
        `)
      m.fragmentShader='varying vec3 cityW;\nuniform vec4 clipA,boundsA,clipB,boundsB,clipC,boundsC;\n'+m.fragmentShader.replace(main,`void main(){
        {vec2 q=cityW.xz-clipA.xy;vec2 l=vec2(q.x*clipA.z-q.y*clipA.w,q.x*clipA.w+q.y*clipA.z);
        if(l.x>boundsA.x&&l.x<boundsA.y&&l.y>boundsA.z&&l.y<boundsA.w)discard;
        if(abs(l.x-${this.cityMap.tunnel.x.toFixed(2)})<9.1&&l.y< -${HALF.toFixed(2)}&&l.y> -${(HALF+boreLength).toFixed(2)})discard;
        q=cityW.xz-clipB.xy;l=vec2(q.x*clipB.z-q.y*clipB.w,q.x*clipB.w+q.y*clipB.z);
        if(l.x>boundsB.x&&l.x<boundsB.y&&l.y>boundsB.z&&l.y<boundsB.w)discard;
        q=cityW.xz-clipC.xy;l=vec2(q.x*clipC.z-q.y*clipC.w,q.x*clipC.w+q.y*clipC.z);
        if(l.x>boundsC.x&&l.x<boundsC.y&&l.y>boundsC.z&&l.y<boundsC.w)discard;}
        `)
      m.needsUpdate=true
    }
    const walk=o=>{
      if(keep.has(o)||o.data?.body)return
      for(const m of [].concat(o.material??[]))patch(m)
      for(const c of o.children)walk(c)
    }
    walk(this.scene)
    for(const m of Object.values(this.materials))patch(m)
  }
  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    const spec=serie.find(c=>c.id===id)
    const load=()=>spec?this.model(spec.chassis).then(d=>coachData(spec,d)):vehicleData(id)
    if(!this.models.has(id))this.models.set(id,load().then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }
  async changeCar(chassis,tint=lineup[chassis].tint,id=chassis){
    if(!this.data[id])await this.model(id)
    prepareCoachView(this.data[id])
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[id]])
      this.car.removeFromParent()
      this.reflector.removeFromParent()
    }
    // Keep at most one pair per model. Disposing the last owner of the
    // full paint program used to make the driver relink the whole glass
    // and wheel shader during the first frame of every garage change.
    // CrashFX still owns and detaches the per-run deformed shell.
    let pair=this.garage.get(id)
    if(!pair){
      const car=new Motor(this.data[id],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      car.renderOrder=-40
      // Match the exact shell projection, but run no paint, light or
      // cabin shader behind the outer skin. The bias accommodates independent
      // depth rounding in the colour program. Dented cars bypass this pass.
      const z=new T.Mesh(car.shell.geometry,new T.ShaderMaterial({
        side:T.DoubleSide,colorWrite:false,uniforms:car.params,
        polygonOffset:true,polygonOffsetFactor:.23,polygonOffsetUnits:8,
        vertexShader:car.material.vertexShader,
        fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
      }))
      z.layers.set(9);z.visible=false;z.renderOrder=-35
      z.name='Shell depth'
      car.shell.add(z)
      car.cover=z
      // The puddle pass only needs a lighter silhouette.
      const spec=this.data[id].coach
      const mirror=spec?this.cityFleet[spec.traffic]:this.trafficData[id]??this.data[id]
      const reflector=new Motor(mirror,this.u,common,tint,this.data[0])
      reflector.traverse(o=>o.layers.set(8))
      reflector.renderOrder=-38
      pair={car,reflector}
      this.garage.set(id,pair)
    }
    this.car=pair.car
    this.reflector=pair.reflector
    this.car.setPaint(tint)
    this.reflector.setPaint(tint)
    this.scene.add(this.car,this.reflector)
    this.trails.reset()
    this.force=true
  }
  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view){
      this.view=view
      this.nature.view=view
      this.nature.density=view.density
      this.u.sight.value=view.sight
      this.landscape.configure(view)
      this.index=undefined
      this.force=true
    }
    if(!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.adaptive=adaptive
    const {paint:size,atlas}=effectPlan(view,scale,adaptive)
    this.sunCache.resolution=atlas
    if(this.cubeTarget.width!==size){
      this.cubeTarget.setSize(size,size)
      this.probeMark=-Infinity
    }
    this.scale=scale
    this.mirrorScale=mirrorScale
    this.resize()
  }
  resize(exportPixels=0){
    this.width=Math.max(2,this.canvas.clientWidth);this.height=Math.max(2,this.canvas.clientHeight)
    const ratio=this.width/this.height
    const factor=exportPixels?Math.min(4096/Math.max(this.width,this.height),Math.sqrt(exportPixels/(this.width*this.height))):
      screenScale(this.width,this.height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(this.width*factor)),h=Math.max(2,Math.round(this.height*factor))
    this.camera.aspect=ratio
    this.camera.updateProjectionMatrix()
    const reconstruct=this.reconstruct!==false&&this.adaptive&&this.view!==profiles[1]&&this.view!==profiles[PHONE]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,this.width,this.height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    const {detail:density}=effectPlan(this.view,this.scale,this.adaptive,exportPixels)
    this.optics.resize(w,h,density,outW,outH)
    // Resolve subpixel rails and wires while stopped. During a drive the
    // temporal resolve and the dynamic resolution budget share this work.
    const ms=exportPixels?Math.max(.748,this.mirrorScale):this.mirrorScale
    this.mirrorTex.setSize(Math.max(144,Math.round(ms*w)),Math.max(108,Math.round(ms*h)))
    // A resolution change needs a fresh road mirror. It leaves the actual
    // positions of the sun, probe and vehicle unchanged. Preserve those
    // maps rather than rebuilding the entire cube on the first throttle.
    this.mirrorMark=-Infinity
    this.optics.valid=false
  }
  stream(d,jump=false){
    const c=Math.floor(d/CHUNK)
    if(this.index===c&&!jump)return
    this.index=c
    this.landscape.warm(c)
    const {road,rear}=this.view
    for(const [k,g] of this.chunks)if(k<c-rear||k>c+road){
      this.chunks.delete(k);release(g)
    }
    for(let i=c-rear;i<=c+road;i++)if(!this.chunks.has(i)){
      const g=corridor(i*CHUNK,this.materials,this.landscape.get('road',i))
      this.chunks.set(i,g)
      this.stage.add(g)
      g.updateMatrixWorld(true)
      g.traverse(node=>{node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false})
    }
    this.bands.sync(this.chunks,c,road)
  }
  visible(d,back,ahead){
    for(const [i,g] of this.chunks){
      const offset=i*CHUNK-d
      g.visible=offset<ahead&&offset+CHUNK> -back
      const {panel,farCount,works,worksCount,bankDepth}=g.userData
      if(bankDepth)bankDepth.visible=g.visible&&offset>=-223&&offset<203
      const far=offset>71*this.view.verge||offset< -153*this.view.verge
      if(g.visible&&panel)panel.drawRange.count=far?farCount:Infinity
      if(g.visible&&works){
        const {contour,worksFull}=g.userData
        const distant=contour&&this.adaptive&&this.longRails!==false&&Math.abs(offset)>230&&
          works.boundingSphere.distanceToPoint(this.camera.position)>Math.max(156,this.mainTarget.height*.225)
        works.drawRange.start=distant?worksFull:0
        works.drawRange.count=distant?contour:far?worksCount:worksFull
      }
    }
  }
  setupPost(){
    this.mainTarget=target(1,1,true)
    this.optics=new Optics(this.mainTarget,this.u)
    this.motion=true
  }
  updateCar(s,shutter=false){
    const {d,l,vel}=s
    const f=s.frame
    const a=f?f.heading+s.yaw:heading(d)+(s.yaw||0)
    if(f){
      const [x,z]=f.toWorld(s.x,s.z)
      // Within 14 m of where a zone meets the road, the body eases into the
      // road's height, slope and camber, so crossing over shows no step.
      const r=f.toRoad(s.x,s.z,0),w=f.edge==null?0:1-smooth(0,14,Math.abs(r.d-f.edge)),l=r.l
      const roadY=w?roadPoint(f.edge,l,-.00117*l*l+.009).y:0
      this.car.position.set(x,mix(f.base+s.y+.009,roadY,w),z)
      this.car.rotation.set(w&&Math.atan(grade(f.edge))*w,-a,w&&Math.atan(bank(f.edge))*w,'YXZ')
      if(f===cityFrame&&(s.z< -471||onRidge(s.x,s.z))){
        const dx=Math.sin(s.yaw),dz=-Math.cos(s.yaw),h=height(s.x,s.z)
        const slope=(x,z)=>Math.atan((height(s.x+x,s.z+z)-height(s.x-x,s.z-z))*.5)
        this.car.position.y+=h
        this.car.rotation.set(slope(dx,dz),-a,slope(-dz,dx),"YXZ")
      }
    }else{
      this.car.position.copy(roadPoint(d,l,-.00117*Math.min(l*l,18.92)+.009+(s.y||0)))
      const c=Math.cos(s.yaw||0),r=Math.sin(s.yaw||0)
      this.car.rotation.set(Math.atan(grade(d)*c+bank(d)*r),-a,Math.atan(bank(d)*c-grade(d)*r),'YXZ')
    }
    // Exiting the car cuts its power. Keep the shared dusk/rain lighting
    // for other drivers and street furniture.
    const parked=!!s.walker
    this.car.setParked(parked&&!s.walker.seated)
    this.reflector.setParked(parked)
    const brake=parked?0:(s.brakeLight??s.brake??0),light=Math.max(this.u.under.value,s.lamps||0,this.u.dusk.value*.62,this.u.rainCloud.value*.895,this.u.night.value)
    this.car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(this.car.params,s)
    this.car.updateAero?.(s)
    const flash=s.signal&&Math.sin(s.time*7)>0?s.signal:0
    this.car.params.roadWear.value.set(s.grime||0,flash)
    swingDoor(this.car,s.openDoor?1.05:s.walker?.swing)
    const panelDt=clamp(s.time-(this.panelTime??s.time),0,.1)
    this.panelTime=s.time
    inspectPanel(this.car,s.panel,panelDt)
    this.car.updateMatrixWorld()
    const buddy=this.reflector
    buddy.position.copy(this.car.position)
    buddy.quaternion.copy(this.car.quaternion)
    buddy.params.paintRGB.value.copy(this.car.params.paintRGB.value)
    buddy.params.coachFinish.value.copy(this.car.params.coachFinish.value)
    buddy.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    buddy.params.roadWear.value.set(s.grime||0,flash)
    swingDoor(buddy,s.openDoor?1.05:s.walker?.swing)
    inspectPanel(buddy,s.panel,panelDt)
    buddy.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(this.car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
    u.forest.value=s.city?0:blend(d,forests,76)
  }
  // A second driver has the same bodywork and deformation mesh as the
  // local car. Both can select the same model: their paint, wheel frames,
  // glass and damage must still be independent. Reuse prepared geometry.
  partner(t){
    const id=t.id
    if(!this.data[id]){
      if(!t.requested){
        t.requested=true
        this.model(id).catch(()=>{}) // retain the small model on a failed transfer
      }
      return null
    }
    if(!this.partners.has(id)){
      const own={...this.u,playerPos:{value:new V()},playerDir:{value:new V(0,0,-1)},odometer:{value:t.d}}
      const car=new Motor(this.data[id],own,common,t.tint,this.data[0])
      car.params.surfaceTag.value=.78
      this.partners.set(id,car)
    }
    return this.partners.get(id)
  }
  updateTraffic(s,orbit,shutter=false){
    const cars=this.trafficPool,lights=this.u.cars.value,axes=this.u.axes.value
    const list=s.nearby??[]
    const back=this.look.enabled||this.incident?278:this.camIndex===4?146:26
    const visible=t=>t.active&&Math.abs(t.d-s.d)<278&&(t.d>s.d-back||orbit)
    for(const [t,car] of cars)if(!visible(t)||!list.includes(t)){
      if(car.data.lite)this.standby[car.data.variant??t.id].push(car)
      car.removeFromParent()
      cars.delete(t)
    }
    let count=0
    for(const t of list){
      if(!visible(t))continue
      let car=cars.get(t)
      const partner=t.remote?this.partner(t):null
      if(partner&&car?.data.lite&&!car.panelDamage){
        car.removeFromParent()
        this.standby[t.id].push(car)
        car=null
      }
      if(!car){
        const index=fleetKey(t)
        car=partner||this.standby[index].pop()||new Motor(this.trafficData[index],this.u,common,t.tint)
        car.setPaint(t.tint)
        car.traverse(o=>o.layers.set(5))
        this.scene.add(car)
        cars.set(t,car)
      }
      const a=heading(t.d)+(t.sign<0?Math.PI:0)+t.yaw
      roadPoint(t.d,t.l,-.00117*t.l*t.l+.009,car.position)
      car.rotation.set(Math.atan(grade(t.d))*t.sign,-a,Math.atan(bank(t.d))*t.sign,'YXZ')
      if(!car.data.lite){
        car.params.playerPos.value.copy(car.position)
        car.params.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
        car.params.odometer.value=t.d
        setCoat(car.params,s)
        car.updateAero?.({time:t.time,vel:t.speed,brake:t.brake,ride:t.visualRide})
      }
      car.poseTraffic(t,this.u.lampsOn.value,shutter)
      car.updateMatrixWorld()
      if(count<lights.length){
        this.localCars[count]=car
        lights[count].set(car.position.x,car.position.y,car.position.z,car.params.brake.value)
        axes[count].set(Math.sin(a),0,-Math.cos(a))
        count++
      }
    }
    this.localCars.length=count
    while(count<lights.length)lights[count++].set(1e4,0,1e4,0)
  }
  positionCamera(s,orbit){
    const {d,l,vel}=s
    const cam=this.camera,aspect=cam.aspect
    const v=defaultViews[this.camIndex]
    // Clear the raised cowl in hood view and keep a sightline over the roof
    // in chase view. The seated camera uses its own calibrated eye point.
    const lift=Math.max(0,(this.car.data?.coach?.roof??0)-1.3)
    const viewY=v.y+lift*(this.camIndex<2?.91:this.camIndex===2?.84:0)+(this.camIndex===2?this.car.data?.coach?.hood??0:0)
    const glance=this.look.enabled&&!orbit
    const cutaway=!orbit&&!glance&&impactView(s)
    this.incident=!!cutaway
    if(cutaway)orbit=cutaway
    const seated=orbit?.seat?orbit:null
    const onFoot=s.walker&&!s.walker.seated
    const driving=!onFoot&&(!!seated||this.camIndex===4&&!orbit&&!this.look.rear)
    cam.near=driving?.077:.222
    const g=grade(d)
    const a=heading(d)
    const speed=smooth(2,70,Math.abs(vel))
    const relAspect=clamp(1.57/aspect,1,2.4)
    if(cam.view?.enabled)cam.clearViewOffset()
    if(onFoot&&!orbit&&s.walker.ride?.loan){
      const w=s.walker,f=s.frame,r=w.ride
      const yaw=(f?.heading??0)+w.view
      const [x,z]=f?f.toWorld(w.x,w.z):[w.x,w.z]
      const y=f?f.base+(f===cityFrame?height(w.x,w.z):0):this.car.position.y
      const bike=r.kind==='Courier',back=bike?5:r.kind==='Shuttle'?14:8.5
      const rise=f===cityFrame?height(w.x+Math.sin(w.view)*4,w.z-Math.cos(w.view)*4)-height(w.x,w.z):f?0:4*Math.sin(this.car.rotation.x)
      cam.position.set(x-Math.sin(yaw)*back,y+(bike?2.5:4.8)-rise*back/4,z+Math.cos(yaw)*back)
      cam.lookAt(x,y+(bike?1.15:1.65),z)
      cam.fov=64;cam.near=.08
      if(this.avatar){
        this.avatar.mesh.visible=true
        this.avatar.jacket?.value.fromArray(outfits[s.jacket||0])
        this.avatar.pose((this._av??=new T.Vector3()).set(x,y,z),Math.PI-(f?.heading??0)-w.yaw,0,this.peopleTime.value,0,0,null,w)
        this.avatar.mesh.rotation.x=-Math.atan(rise/4)
      }
    }else if(onFoot&&!orbit&&this.avatar&&(s.frame===this.neonZone?.frame||s.frame===cityFrame||s.frame===padFrame)){
      // Third person on foot in the towns: shoulder camera behind the avatar.
      const w=s.walker,f=s.frame,[x,z]=f.toWorld(w.x,w.z),yaw=f.heading+w.view
      const t=this._av??=new T.Vector3()
      t.set(x,f.base+w.y+(w.lift||0)-(w.swim?(w.dive>0?1.85:1.31):0)+(f===cityFrame?height(w.x,w.z):0),z)
      this.avatar.mesh.visible=!w.ride||!!w.ride.loan
      this.avatar.jacket?.value.fromArray(outfits[s.jacket||0])
      // Baked model faces +z; the walker's yaw 0 heads along local -z.
      this.avatar.pose(t,Math.PI-f.heading-w.yaw,w.pace,this.peopleTime.value,w.bend,w.reach,w.pose,w)
      const distance=w.ride?(w.ride.kind==='Shuttle'?14:w.ride.kind==='Courier'?5:8):3.2+.44*(w.swing||0)
      const back=streetCamera(f.name,w,roomCamera(f.name,w,distance*Math.cos(w.pitch)))
      const up=Math.min(w.ride?4:2,back*Math.tan(w.pitch))
      if(back<.68&&!w.phone)this.avatar.mesh.visible=false
      const focus=f.base+w.y+(f===cityFrame?height(w.x,w.z):0)+(w.swim?.36:1.12)-.22*(w.bend||0)
      cam.position.set(x-Math.sin(yaw)*back,focus+up,z+Math.cos(yaw)*back)
      cam.fov=62;cam.near=.08
      if(back<.68){
        cam.position.set(x,t.y+1.6,z)
        cam.rotation.set(-w.pitch,-yaw,0,'YXZ')
      }else cam.lookAt(x,focus,z)
      if(!w.ride)this.avatar.phoneView?.(cam)
    }else if(onFoot&&!orbit){
      // Keep the same look direction while the player model is loading.
      const w=s.walker,f=s.frame,[x,z]=f.toWorld(w.x,w.z),yaw=f.heading+w.view
      cam.position.set(x,f.base+w.y+(f===cityFrame?height(w.x,w.z):0)+1.64+Math.abs(Math.sin(w.step*1.9))*.035,z)
      cam.fov=68
      cam.near=.08
      cam.rotation.set(-w.pitch,-yaw,0,'YXZ')
    }else if(orbit&&!seated){
      if(s.city)orbitCity(cam,this.car.position,s.frame.heading+s.yaw,orbit)
      else orbitCamera(cam,s,this.car.position,orbit)
    }else if(glance&&!driving&&!s.city){
      this.look.position(cam,s,this.car.position,this.camIndex)
    }else if(s.city){
      // Free roam: trail the body's own heading, as on a straight road.
      const look=this.camIndex>=2
      const travel=s.frame.heading+s.yaw+(Math.abs(vel)>2?(s.slide||0)*.6:0)
      let turn=travel-this.cityYaw
      turn=Math.atan2(Math.sin(turn),Math.cos(turn))
      const dt=clamp((s.time??0)-(this.cityTime??0),0,.1)
      this.cityTime=s.time
      this.cityYaw+=turn*Math.min(1,dt*(look?30:5.5))
      // Q, E and B look left, right and behind from the chase view too.
      const rot=(look?travel:this.cityYaw)+(glance?this.look.angle:0)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=viewY+(!look?(relAspect-1)*.52:0)
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-z*Math.sin(this.car.rotation.x)+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(this.car.rotation.x-v.tilt+(s.pitch||0)*.32,-rot,(s.camRoll||0),'YXZ')
    }else{
      if(this.cityYaw!==undefined)this.cityYaw=heading(d)+(s.yaw||0)
      const look=this.camIndex>=2
      const back=Math.abs(s.yaw??0)>Math.PI/2?Math.PI:0
      const lead=heading(d+(s.openRoad?Math.cos(s.yaw):(back?-1:1))*(12+speed*8))-a
      const rot=s.openRoad?a+s.yaw:a+back+(s.camYaw??s.yaw??0)*(look?.87:.42)
      const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28)
      const y=viewY+(!look?(relAspect-1)*.52:0)
      const da=rot+(look?.04:.196)*lead
      cam.position.copy(this.car.position)
      cam.position.x-=Math.sin(rot)*z
      cam.position.z+=Math.cos(rot)*z
      cam.position.y+=y-g*z*(s.openRoad?Math.cos(s.yaw):1)+(s.shake||0)
      cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6
      cam.rotation.set(Math.atan(g*(s.openRoad?Math.cos(s.yaw):1))-v.tilt+(s.pitch||0)*.32,-da,(s.camRoll||0)+bank(d)*.48,'YXZ')
    }
    // Crossing into or out of a zone: ease from the last camera pose to the
    // new rig's pose over a moment instead of cutting.
    const nowT=performance.now()/1000,camDt=clamp(nowT-(this.camT??nowT),0,.1)
    this.camT=nowT
    if((s.frame||null)!==(this.camZone??null)){
      if(this.camPrev){
        this.camOffPos=this.camPrev.pos.clone().sub(cam.position)
        this.camOffQ=this.camPrev.q.clone().multiply(cam.quaternion.clone().invert())
        // A restart teleports: cut, don't sweep across the map.
        this.camBlend=this.camOffPos.length()<40?1:0
      }
      this.camZone=s.frame||null
    }
    if(this.camBlend>0){
      this.camBlend=Math.max(0,this.camBlend-camDt/.9)
      const w=this.camBlend*this.camBlend*(3-2*this.camBlend)
      cam.position.addScaledVector(this.camOffPos,w)
      cam.quaternion.premultiply(new T.Quaternion().slerp(this.camOffQ,w))
    }
    this.camPrev??={pos:new V(),q:new T.Quaternion()}
    this.camPrev.pos.copy(cam.position);this.camPrev.q.copy(cam.quaternion)
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    this.u.eyePos.value.copy(cam.position)
    this.car.visible=!!onFoot&&!!s.frame||!driving&&(!!orbit||glance||this.camIndex<3)
    if(onFoot&&!s.frame)this.car.visible=false
    // Keep the driver visible above the beltline of the open-top 458.
    const mount=this.car.data?.door
    if(this.avatar&&!onFoot&&this.car.visible&&mount&&this.car.data.coach.name==='Ferrari'&&
       s.frame&&(s.frame===cityFrame||s.frame===this.neonZone?.frame)){
      const pose=mount.seatedPose??=entryPose(1,mount)
      const t=this._av??=new T.Vector3()
      this.car.shell.localToWorld(t.set(pose.x,0,pose.z))
      this.avatar.mesh.visible=true
      this.avatar.pose(t,Math.PI-s.frame.heading-s.yaw,0,this.peopleTime.value,0,0,pose)
      this.car.params.cabinOccupied.value=0
    }
    this.cockpit.root.visible=driving
    if(driving)this.cockpit.update(s,cam,this.car,seated,glance?this.look.angle:0)
  }
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const ahead=new V(Math.sin(-this.car.rotation.y),0,-Math.cos(-this.car.rotation.y))
      const f=this.activeFrame
      const porto=f===cityFrame
      const center=f?this.car.position.clone().addScaledVector(ahead,porto?15:28).setY(this.car.position.y+3.8):roadPoint(plan.anchor+28,0,3.8)
      const dir=u.sun.value.clone()
      if(!porto)dir.y=mix(.537,.354,u.dusk.value)
      // Cover cross streets and allow high roofs to cast across the avenue.
      c.zoom=porto ? .8 : 1
      c.far=porto?420:238
      c.updateProjectionMatrix()
      c.position.copy(center).addScaledVector(dir,porto?210:116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    this.visible(this.activeFrame?this.activeFrame.d:plan.anchor,this.activeFrame===padFrame?300:77,162)
    c.layers.set(0)
    this.r.render(this.scene,c)
    this.r.autoClear=false
    if(this.ridge.visible){
      c.layers.set(20)
      this.scene.overrideMaterial=null
      this.r.render(this.scene,c)
    }
    c.layers.set(3)
    this.nature.selectPass(3)
    this.scene.overrideMaterial=this.nature.depth
    this.r.render(this.scene,c)
    this.r.autoClear=true
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    if(plan.complete(u))this.lightMark=plan.anchor
  }
  reflections(d,mark=d){
    this.u.passId.value=2
    this.visible(d,106,144)
    const cube=this.cubeCam
    cube.position.copy(this.car.position);cube.position.y+=1.224
    this.nature.selectPass(2)
    if(this.force||Math.abs(this.probeMark-mark)>10){
      cube.update(this.r,this.scene)
      this.nextFace=0
    }else{
      const k=[2,4,0,5,2,1,4,3][this.nextFace]
      cube.updateMatrixWorld()
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.nextFace=(this.nextFace+1)%8
    }
    this.probeMark=mark
    this.u.passId.value=0
  }
  mirror(d){
    const u=this.u,cam=this.camera,c=this.mirrorCamera
    const dir=new V(Math.sin(heading(d)),0,-Math.cos(heading(d)))
    const lateral=new V(-dir.z,0,dir.x)
    const normal=this.activeFrame?new V(0,1,0).applyQuaternion(this.car.quaternion):new V(0,1,0).addScaledVector(dir,-grade(d)).addScaledVector(lateral,-bank(d)).normalize()
    const plane=this.activeFrame?new V(this.car.position.x,this.car.position.y-.009,this.car.position.z):roadPoint(d)
    const h=cam.position.clone().sub(plane).dot(normal)
    c.position.copy(cam.position).addScaledVector(normal,-2*h)
    c.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(normal)
    c.lookAt(cam.getWorldDirection(new V()).reflect(normal).add(c.position))
    c.fov=cam.fov+4;c.aspect=cam.aspect;c.near=cam.near;c.far=this.handheld&&this.activeFrame?260:cam.far
    c.view=cam.view
    c.updateProjectionMatrix();c.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.passId.value=1
    this.visible(d,this.activeFrame===padFrame?330:this.look.enabled||this.incident?267:this.cockpit.root.visible?155:79,267)
    this.nature.selectPass(1)
    const target=this.mirrorTex
    // Mountain ribbon bounds exclude the free-roam roads.
    const rows=!this.activeFrame&&this.adaptive&&this.reflectionCrop!==false&&!this.look.enabled&&!this.incident?
      reflectionBand(this.chunks,u.mirrorVP.value,target.height):target.height
    target.scissor.set(0,0,target.width,rows)
    target.scissorTest=rows!==target.height
    this.r.setRenderTarget(target)
    this.r.render(this.scene,c)
    u.passId.value=0
  }
  // Reuse the same simulation instant, shadow map, mirrors and world
  // transforms for subsequent samples at rest or in Photo.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }
  phoneAt(x,y){
    const phone=this.avatar?.phone,box=this.canvas.getBoundingClientRect()
    if(!phone?.root.visible)return null
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x-box.left)/box.width*2-1,1-(y-box.top)/box.height*2),this.camera)
    const hit=ray.intersectObject(phone.screen)[0]
    return hit?phone.hit(hit.uv):null
  }
  // One lead for every town. The neon street glow follows him in and out.
  addAvatar(neon){
    const light=this.leadLight??={neonLight:{value:Object.assign(new T.DataTexture(new Uint8Array(4),1,1),{needsUpdate:true})},
      neonXform:{value:new T.Vector4(0,0,1,0)},neonRect:{value:new T.Vector4(0,0,1,1)},peopleGlow:{value:0}}
    if(neon)for(const k of ['neonLight','neonXform','neonRect'])light[k].value=this.neon.uniforms[k].value
    light.peopleGlow.value=neon?1:0
    this.leadData??=loadLead().then(data=>{
      this.avatar=new Avatar(this.u,data,light)
      this.scene.add(this.avatar.mesh);this.force=true
    }).catch(e=>console.warn('lead',e))
  }
  // Porto Sera and Kabukichō-9 run a 12-minute day: day, sunset, night, dawn.
  // Porto Sera starts at the sunset the road ends in; the neon district at night.
  convoy(s){
    const f=s.pair?.convoy&&s.pair.friend
    if(this.friendCar)this.friendCar.visible=false
    if(!f||performance.now()-f.seen>2400)return
    const info=s.pair.info
    if(info?.kind&&performance.now()-info.seen<2000){
      const models=this.friendFleet??={}
      const m=models[info.kind]??=transport(info.kind,true)
      const root=this.friendCar=m.root
      if(!root.parent)this.scene.add(root)
      root.visible=true
      root.position.lerp(f,root.position.distanceTo(f)>15?1:.45)
      root.rotation.set(f.pitch,f.yaw,f.roll,'YXZ')
      const t=performance.now(),dt=Math.min(.1,(t-(m.last??t))/1000)
      m.last=t
      m.spin=(m.spin||0)+dt*f.vel/tyre[info.kind]
      turnWheels(m,m.spin,f.steer)
      return
    }
    const pool=this.friends??=[]
    if(!pool[f.id]){
      const car=pool[f.id]=new Motor(this.cityFleet[f.id],this.u,common,6)
      car.traverse(o=>o.layers.set(5))
      this.scene.add(car)
    }
    const car=this.friendCar=pool[f.id],t=performance.now()
    const dt=Math.min(.1,(t-(car.userData.at??t))/1000)
    const k=car.position.distanceTo(f)>25||!dt?1:1-Math.exp(-dt*21)
    car.position.lerp(f,k)
    const dy=f.yaw-car.rotation.y
    car.rotation.set(f.pitch,car.rotation.y+k*Math.atan2(Math.sin(dy),Math.cos(dy)),f.roll,'YXZ')
    car.userData.at=t
    car.userData.spin=(car.userData.spin||0)+dt*f.vel/.33
    car.pose(car.userData.spin,f.steer,0,0,0,f.brake,this.u.lampsOn.value)
    car.visible=true
  }
  dayCycle(s){
    if(s.frame!==cityFrame&&s.frame!==neonFrame){this.dayZone=null;return null}
    const now=performance.now()/1000
    if(!this.dayZone){
      // Porto Sera picks up the light the road is in (its dusk), so driving
      // through the gate does not change the hour; smoothstep inverted.
      const dusk=clamp(this.u.dusk.value,0,1)
      this.dayP=s.frame===neonFrame?.4:dusk<.001?.25:.3+.18*(.5-Math.sin(Math.asin(1-2*dusk)/3))
      this.dayT=now
    }
    this.dayZone=s.frame
    this.dayP=(this.dayP+clamp(now-this.dayT,0,.1)/720)%1;this.dayT=now
    const p=s.walker??s
    const t=smooth(60,boreLength-60,station(s.city.tunnel,p.z))
    return dayLight((this.dayP+.22*t)%1)
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    // On the pad, the world streams from the car's road-projected distance,
    // so terrain and trees load gradually and nothing is built at the exit.
    // Porto Sera's gate sits on a chunk boundary: the city keeps the chunk before it.
    if(this.avatar)this.avatar.mesh.visible=false
    const d=s.frame===padFrame?clamp(padFrame.toRoad(s.walker?.x??s.x,s.walker?.z??s.z,0).d,-240,1):s.frame?(s.frame.edge??s.frame.d)-.5:s.d
    // Night falls inside the neon district.
    const sky=this.dayCycle(s)
    this.rig.duskOverride=sky?.dusk
    this.u.night.value=sky?.night??0
    // The pad holds chunk 0 (its rear chunks reach the pad's far end), so the
    // set of loaded chunks does not change on the way out.
    this.stream(s.frame===padFrame?Math.max(d,0):d)
    this.barriers.apply(s.rails,this.chunks,this.index)
    this.rig.update(d,time)
    showPatrol(this,s)
    this.convoy(s)
    const focus=s.walker??s,gate=s.city?.tunnel
    const progress=gate?station(gate,focus.z):0
    const inside=gate&&inBore(gate,focus.x,focus.z)
    if(inside){
      this.u.under.value=smooth(0,14,Math.min(progress,boreLength-progress))
      this.u.tunnelHue.value.set(1,.78,.52).lerp(new V(.54,.84,1),smooth(160,480,progress))
      this.u.rain.value*=1-this.u.under.value
    }
    if(s.frame===cityFrame&&s.walker&&studioInterior(focus))this.u.rain.value=0
    if(gate)citySun(this.u)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    this.forte.update(d,time)
    this.cascade.update(d,this.nature.density)
    this.observatory.update(d,time)
    this.timing.update(s)
    this.porto.update(d,time)
    this.wings.update(d,time)
    const returning=!s.frame&&s.openRoad&&Math.cos(s.yaw)<.4
    this.villages.update(d,returning)
    this.funivia.update(d,time)
    this.stella.update(d,time)
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.cabinDepth!==false&&this.adaptive&&!still&&!orbit
    // Free camera: an orbit the player set by dragging, kept while driving.
    const free=!orbit&&!s.walker&&this.freeOrbit||null
    this.positionCamera(s,orbit||free)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    this.updateTraffic(s,orbit||free||returning,shutter)
    this.rival.update(s,orbit||free,this.look.rear)
    // Rain streaks are oriented in road terms; city yaw is absolute.
    this.precipitation.update(s.city?Object.create(s,{yaw:{value:s.frame.heading+s.yaw-heading(d)}}):s,this.camera,this.mainTarget.height)
    if(!s.city||s.frame===padFrame)this.leaves.update(s,this.camera.position)
    // Skid marks and tyre smoke for the player and, in a zone, its cars.
    this.trails.update(s,this.car,s.frame===padFrame?this.padPool():s.city?[]:this.trafficPool)
    // The city and the pad are only attached and animated near them: far
    // away they cost nothing per frame (no matrix walk, no posing).
    const linked=gate&&inBore(gate,focus.x,focus.z,85)
    this.boreRoot.visible=!!gate||!s.frame&&s.d>cityFrame.edge-1500
    if(this.boreRoot.visible&&!this.boreRoot.parent)this.scene.add(this.boreRoot)
    this.ridge.visible=s.frame===padFrame||s.frame===cityFrame||!s.frame&&(s.d<1200||s.d>cityFrame.edge-2500)
    this.passo.lower(!!s.frame&&this.ridge.visible)
    if(this.ridge.visible){const p=this.passo.at??=new V();this.ridge.worldToLocal(p.copy(this.car.position));this.passo.update(p.x,p.z)}
    const nearCity=!!linked||s.frame===cityFrame&&focus.z<1900||!s.frame&&s.d>cityFrame.edge-2500
    const nearPad=s.frame===cityFrame&&focus.z>22400||s.frame===padFrame||!s.frame&&s.d<900
    const nearNeon=!!linked||s.frame===neonFrame
    if(this.neon&&nearNeon!==this.nearNeon){
      this.nearNeon=nearNeon
      for(const o of [this.neon.root,this.neon.asphalt])nearNeon?this.scene.add(o):this.scene.remove(o)
      if(nearNeon&&!this.people){
        this.neon.dress().catch(e=>console.warn('props',e))
        this.neon.streetlights().then(()=>{this.force=true}).catch(e=>console.warn('streetlights',e))
        this.neon.roadCones(this.neonDistrict).catch(e=>console.warn('road cones',e))
      }
      if(nearNeon&&!this.people)this.people=(this.peopleData??=loadPeople()).then(data=>{
        const extra={neonLight:this.neon.uniforms.neonLight,neonXform:this.neon.uniforms.neonXform,neonRect:this.neon.uniforms.neonRect,
          peopleGlow:{value:1},peopleTime:this.peopleTime}
        this.crowd=new Crowd(this.u,data,extra,this.neonDistrict.lanes,this.handheld?60:180)
        this.neon.root.add(this.crowd.root)
        this.force=true
      }).catch(e=>console.warn('people',e))
    }
    const clock=performance.now()/1000,step=clamp(clock-(this.crowdT??clock),0,.1)
    this.crowdT=clock
    if(!nearNeon)streamVenues('neon',null)
    if(nearNeon){
      // One clock for the lenses, the cars and the walkers.
      this.neon.uniforms.signalTime.value=clock%(44*1000)
      const [nx,nz]=neonFrame.toLocal(...s.frame.toWorld(focus.x,focus.z))
      streamVenues('neon',{x:nx,z:nz})
      if(this.neon.signals)signalDetail(this.neon.signals,nx,nz)
      this.neonZone.map.crowd=this.crowd?.agents
      this.neonTraffic.update(step,clock%(44*1000),{x:nx,z:nz,crowd:this.crowd?.agents})
      this.neon.traffic(this.neonTraffic.cars,{x:nx,z:nz})
      this.crowd?.update(step,clock%(44*1000),null,0,s.frame===neonFrame?s:null)
    }
    this.peopleTime.value=performance.now()/1000%10000
    if(s.frame)this.addAvatar(s.frame===neonFrame&&this.neon)
    if(this.city&&nearCity!==this.nearCity){this.nearCity=nearCity;for(const o of [this.city.root,this.city.streetMesh])nearCity?this.scene.add(o):this.scene.remove(o)}
    if(this.pad&&nearPad!==this.nearPad){this.nearPad=nearPad;for(const o of [this.pad.root,this.pad.asphalt,this.pad.cut])nearPad?this.scene.add(o):this.scene.remove(o)}
    if(this.city){
      flatGround(s.frame?this.car.position.y-.009-s.y:null)
      const p=this.car.position,[x,z]=s.frame===cityFrame?[s.x,s.z]:toLocal(p.x,p.z)
      this.assistance.root.visible=!!s.responder
      if(s.responder){
        const v=s.responder,m=this.assistance
        m.root.position.set(v.x,v.y,v.z);m.root.rotation.y=-v.yaw
        turnWheels(m,v.spin)
      }
      displayFleet(this.services,this.cityMap.services,s.frame===cityFrame?focus:{x,z},s,this.car,nearCity)
      streamVenues('city',nearCity?s.frame===cityFrame?focus:{x,z}:null)
      if(nearCity)this.district.update(s.frame===cityFrame?focus:{x,z},this.peopleTime.value,this.u.night.value,this.u.rain.value)
      if(nearCity)this.city.update(s.frame===cityFrame?focus:{x,z},performance.now()/1000)
      if(s.frame===cityFrame&&!this.cityPeople)this.cityPeople=(this.peopleData??=loadPeople()).then(data=>{
        // Porto Sera's pavements: a lane round each block, 1.3 m in from the kerb.
        const lanes=[],lane=(x0,z0,x1,z1)=>{const len=Math.hypot(x1-x0,z1-z0);lanes.push({x0,z0,x1,z1,length:len,nx:(z1-z0)/len,nz:-(x1-x0)/len,y:CURB})}
        for(const b of this.cityMap.blocks){
          const i=1.3;lane(b.x0+i,b.z0+i,b.x1-i,b.z0+i);lane(b.x1-i,b.z0+i,b.x1-i,b.z1-i);lane(b.x1-i,b.z1-i,b.x0+i,b.z1-i);lane(b.x0+i,b.z1-i,b.x0+i,b.z0+i)
        }
        for(const z of [-295,-327,293,266]){
          lane(-878,z,-720,z);lanes.at(-1).y=0
        }
        lane(-1300,-335,-900,-335);lanes.at(-1).y=0
        const dark=new T.DataTexture(new Uint8Array(4),1,1);dark.needsUpdate=true
        const extra={neonLight:{value:dark},neonXform:{value:new T.Vector4(0,0,1,0)},neonRect:{value:new T.Vector4(0,0,1,1)},peopleGlow:{value:0},peopleTime:this.peopleTime}
        this.cityCrowd=new Crowd(this.u,data,extra,lanes,this.handheld?45:150)
        this.city.root.add(this.cityCrowd.root)
      }).catch(e=>console.warn('people',e))
      if(nearCity&&this.cityCrowd){
        const w=s.walker
        this.cityMap.crowd=this.cityCrowd.agents
        this.cityCrowd.day=this.dayP
        this.cityCrowd.update(step,clock,w?{x:w.x,z:w.z}:{x,z},140,s.frame===cityFrame?s:null)
      }
      if(nearPad)this.pad.update()
    }
    this.activeFrame=s.frame
    this.crashes.update(s,this.car,s.frame===padFrame?t=>this.pad.cars[this.drifters.cars.indexOf(t)]:
      s.frame===neonFrame?t=>this.neon.trafficCars[this.neonTraffic.cars.indexOf(t)]:
      s.city?t=>this.city.trafficCars[this.cityMap.traffic.cars.indexOf(t)]:this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    if(s.frame===cityFrame)this.city.roadLights(this.localCars)
    // The eight nearest lamp posts light the road, walls and cars.
    const heads=inside?this.boreHeads:s.frame===cityFrame?this.cityHeads??=lampHeads(this.cityMap.lamps.concat(this.cityMap.harbourLamps),this.city.root.updateWorldMatrix(true,false)||this.city.root.matrixWorld,
      l=>[l.nx*1.1,l.bulb??5.2,l.nz*1.1,0]):
      nearNeon?this.neonHeads??=lampHeads(this.neonDistrict.lamps,this.neon.root.updateWorldMatrix(true,false)||this.neon.root.matrixWorld,
      l=>l.name==='Corte'?[0,3.4,0,2]:l.name==='Linea'?[Math.cos(l.yaw)*1.77,6.05,-Math.sin(l.yaw)*1.77,0]:[Math.cos(l.yaw)*2.46,8.04,-Math.sin(l.yaw)*2.46,1]):null
    if(heads!==this.lampHeads||++this.lampTick%6===0){
      this.lampHeads=heads;this.lampTick=0
      const c=this.camera.position
      updateStreetLamps(this.u.streetLamps.value,heads,c.x,c.z,inside?.78:lampPower(this.u.dusk.value,this.u.night.value)*(heads===this.neonHeads?.25:1))
    }
    if(s.frame===neonFrame)this.neon.roadLights(this.localCars)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars,this.reflector)
    this.scene.updateMatrixWorld()
    const around=!!orbit||!!free||this.look.enabled||this.incident
    const wide=around||returning
    this.crinale.update(d,this.view,wide)
    this.bridges.update(d,this.view,wide)
    this.tunnels.update(d,this.view,wide)
    this.nature.populate(d,this.force,wide,this.cockpit.root.visible,this.camera)
    // The pad keeps the start line's soil tile, so none is built on the way out.
    this.soil.update(this.landscape,s.frame===padFrame?Math.max(d,0):d)
    this.ivy.update(this.nature,d,wide)
    this.sprigs.update(this.nature,wide,this.force)
    this.understory.update(this.nature,wide,this.force,this.camera)
    this.riva.update(this.nature,wide,this.force,this.camera)
    // City distances come from the odometer: d stays at the gate inside.
    // In a zone the odometer mark follows the car's road-projected distance,
    // so the caches see no jump when the car crosses into or out of a zone.
    const proj=s.frame?.toRoad(s.x,s.z,0)
    // The day clock nudges the mark so shadows and reflections follow the sun.
    const mark=(proj?proj.d+.6*Math.abs(proj.l):d)+(sky?(sky.dusk+sky.night)*600:0)
    const shadowMark=s.frame===cityFrame?this.cityTravel.update(s.x,s.z,s.yaw,sky.dusk+sky.night):mark
    const request=this.sunCache.begin(shadowMark,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    this.sunCache.advance(this.u,shadowMark,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    this.basin.update(this.r,this.camera,this.force||this.prevView!==this.camIndex,!!orbit,this.view)
    // Puddles keep their world-space projection between refreshes.
    // Always refresh on cuts and every time the viewpoint changes abruptly.
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    const skip=this.scale<.932&&!reframe&&!orbit&&time>0
    const moving=this.adaptive&&skip&&this.scale<.842&&this.interleave!==false
    const schedule=reflectionSchedule(this.frame,skip,moving,!!request,
      Math.abs(this.mirrorMark-mark),Math.abs(s.yaw-this.mirrorYaw),Math.abs(this.probeMark-mark),
      this.frame-this.roadFrame,this.frame-this.paintFrame)
    if(this.force||schedule&2){
      this.reflections(d,mark)
      this.paintFrame=this.frame
    }
    if(reframe||(schedule&1)&&this.u.damp.value>.001){
      this.roadFrame=this.frame
      this.mirror(d)
      this.mirrorMark=mark
      this.mirrorYaw=s.yaw
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.visible(d,165,102)
      this.nature.selectPass(1)
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      // Auto's zero is a request for the adaptive atlas, not unlit trim.
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,moving?Math.min(2048,sunWidth):sunWidth,!!orbit,reframe,moving)
    }
    this.nature.selectPass(0)
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens)
    this.prevView=this.camIndex
    this.force=false
    // The pad lies behind the start line: show the original land well behind it too.
    this.visible(d,this.activeFrame===padFrame?330:wide?this.view.back:74,this.view.ahead)
    this.r.setRenderTarget(this.mainTarget)
    const restore=s.walker?null:beginCoachView(this.car,this.camera,!around&&this.camIndex<2&&!still,this.crashes.player)
    const cover=this.car.cover
    if(cover){
      cover.geometry=this.car.shell.geometry
      cover.visible=!!(this.bodyDepth!==false&&restore)
    }
    const combined=this.mergeStrips!==false&&this.adaptive&&!around&&!still
    if(combined)this.bands.begin(this.camera)
    try{
      this.r.render(this.scene,this.camera)
    }finally{
      if(combined)this.bands.end()
      restore?.()
      if(cover)cover.visible=false
    }
    this.optics.finish(this.r)
    this.frame++
  }
}
