import * as T from 'three'
import {Motor} from './motor.js'
import {common} from './light.js'

// One shared model travels between the two local frames. The simulation
// keeps the patrol positions independent when the driver changes districts.
export function showPatrol(game,s){
  if(!s.patrol){
    if(game.unit)game.unit.visible=false
    return
  }
  if(!game.unit){
    const unit=game.unit=new Motor(game.cityFleet[0],game.u,common,0)
    const bar=(x,y,z,w,h,d,color)=>{
      const box=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
      box.position.set(x,y,z);unit.add(box)
      return box
    }
    bar(0,1.38,0,1.18,.08,.26,0x172335)
    unit.red=bar(-.28,1.46,0,.51,.1,.23,0xff152a)
    unit.blue=bar(.28,1.46,0,.51,.1,.23,0x248bff)
    for(const side of [-1,1]){
      bar(side*.996,.69,0,.034,.24,1.81,0x173e83)
      bar(side*1.017,.69,0,.018,.09,1.6,0xefefef)
    }
    unit.traverse(o=>o.layers.set(5))
  }
  const car=game.unit,u=s.patrol,root=s.frame.name==='city'?game.city.root:game.neon.root
  if(car.parent!==root)root.add(car)
  car.visible=true
  car.position.set(u.x,u.y,u.z);car.rotation.y=-u.yaw
  car.red.material.color.set(u.lit?0xff3242:0x781821)
  car.blue.material.color.set(u.siren&&!u.lit?0x38beff:0x183679)
  car.pose(u.wheel,0,0,0,0,u.speed<1?1:0,game.u.lampsOn.value)
}
