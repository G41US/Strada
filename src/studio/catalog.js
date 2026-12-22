import {coupe} from './coupe.js'
import {props,prop} from './props.js'
import {venue} from './buildings.js'
import {names} from './quarter.js'
import {cascade,span} from './places.js'
const vehicles='Transport',buildings='Buildings',tech='Devices',outdoors='Landscape',street='Street'
export const models=[
 {name:'Rosso GT',group:vehicles,make:()=>coupe(),action:'Doors'},
 {name:'Velora V1',group:tech,file:'Velora-V1.glb'},
 {name:'Driver',group:'Character',file:'lead.glb'},
 ...names.map((name,i)=>({name,group:buildings,make:()=>venue(i),action:'Cutaway'})),
 {name:'Lido falls',group:outdoors,make:()=>cascade()},
 {name:'Cable bridge',group:outdoors,make:()=>span()},
 {name:'Tunnel section',group:outdoors,make:()=>span(true)},
 ...props.map((name,i)=>({name,group:[12,13,14,15,20,21].includes(i)?vehicles:i<4?tech:[16,17].includes(i)?'Furniture':street,make:()=>prop(i),action:({2:'Lid',11:'Signal'})[i]}))
]
