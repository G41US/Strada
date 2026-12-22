import {names} from './quarter.js'
import {causeway} from './places.js'
const set=(group,list)=>list.map(([name,real])=>({name,group,real}))
export const models=[
 ...set('Transport',[['Motorcycle','Courier'],['Box truck','Freight'],['Tow truck','Recovery'],['Shuttle bus','Shuttle'],['Turboprop','Plane'],['Speedboat','Boat'],['Jet ski','Jet'],['Bicycle','Bicycle']]),
 {name:'Velora V1',group:'Devices',file:'Velora-V1.glb'},
 {name:'Driver',group:'Character',file:'lead.glb'},
 ...set('Buildings',names.map((name,i)=>[name,'Venue-'+i])),
 ...set('Rooms',names.map((name,i)=>[name+' room','Room-'+i])),
 ...set('Buildings',[['Marina house','House'],['Barn','Barn'],['Hangar','Hangar'],['Control tower','Tower']]),
 {name:'Cable bridge',group:'Landscape',make:()=>causeway()},
 ...set('Landscape',[['Lido falls','Falls'],['Mossy rock','Rock'],['Pier','Pier']]),
 ...set('Street',[['Streetlight','Streetlight'],['Bench','Bench'],['Bin','Bin'],['Cone','Cone'],['Marker post','Post'],['Bus shelter','Shelter'],['Cash machine','ATM'],['Vending machine','Vending'],['Charging point','Charger'],['Container','Container-red']]),
 ...set('Furniture',[['Armchair','Armchair'],['Table','Table'],['Bookcase','Bookcase'],['Television','TV'],['Laptop','Laptop'],['Fridge','Shelf'],['Snack rack','Rack']])
]
