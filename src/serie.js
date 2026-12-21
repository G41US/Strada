// Stable garage IDs are independent of the physics IDs used by races,
// cockpit instruments and older multiplayer clients. 7 is the Concetto.
export const serie=[
  // Real cars, each fitted to the chassis closest to it. Credits in CREDITS.md.
  // car: published figures (hp, N·m, kerb kg, km/h). tune: the chassis
  // setup it replaces. gears are km/h at the redline from the real ratios,
  // final drive and tyre; front is the static weight on the front axle,
  // drive the front torque share, aero g of downforce per (m/s)², peak the
  // rpm fraction of maximum torque, shift seconds per upshift. boost
  // scales delivery so dry 0-100 and 0-200 km/h land on the published times,
  // drag so a long full-throttle run settles at the published top speed.
  {name:'Ferrari',kind:'Ferrari 458 Italia',roof:1.187,chassis:0,tint:1,cockpit:true,eye:[0,-.15,0],
    car:{year:'2010',type:'4.5 L naturally aspirated V8 · 7-speed dual clutch · RWD',power:562,torque:540,weight:1485,speed:325,grip:1.1},
    tune:{wb:2.65,front:.42,height:.45,inertia:1.6,drive:0,redline:9000,gears:[87,122,164,207,260,319,388],
      corner:12,aero:.00004,delivery:.06,spring:1.05,brakes:.62,lock:.47,boost:.84,peak:.667,shift:.09,drag:.547,voice:3}},
  {name:'Porsche',kind:'Porsche 911 Carrera 4S',roof:1.307,chassis:0,tint:4,
    car:{year:'2012',type:'3.8 L naturally aspirated flat six · 7-speed PDK · AWD',power:395,torque:440,weight:1490,speed:295,grip:1.07},
    tune:{wb:2.45,front:.39,height:.47,inertia:1.5,drive:.3,redline:7800,gears:[75,128,177,225,271,333,472],
      corner:11.4,aero:.00003,delivery:.06,spring:.98,brakes:.6,lock:.49,boost:.91,peak:.72,shift:.1,drag:.605,voice:4}},
  {name:'Challenger',file:'Hellcat',kind:'Dodge Challenger SRT Hellcat',roof:1.4,chassis:1,tint:5,cockpit:true,eye:[0,.055,.07],
    car:{year:'2018',type:'6.2 L supercharged HEMI V8 · 8-speed automatic · RWD',power:717,torque:889,weight:2041,speed:320,grip:1.06},
    tune:{wb:2.95,front:.57,height:.53,inertia:1.8,drive:0,redline:6200,gears:[65,98,146,185,239,308,367,460],
      corner:9.8,aero:.00002,delivery:.05,spring:.86,brakes:.64,lock:.44,boost:1.04,peak:.6,shift:.2,drag:.742,voice:7}},
  {name:'GT3',kind:'Porsche 911 GT3',roof:1.328,chassis:0,tint:2,cockpit:true,eye:[0,0,.22],
    car:{year:'2014',type:'3.8 L naturally aspirated flat six · 7-speed PDK · RWD',power:469,torque:440,weight:1430,speed:315,grip:1.15},
    tune:{wb:2.457,front:.39,height:.44,inertia:1.5,drive:0,redline:9000,gears:[78,123,170,218,263,304,348],
      corner:12.6,aero:.00006,delivery:.06,spring:1.15,brakes:.6,lock:.49,boost:.89,peak:.69,shift:.1,drag:.626,voice:5}},
  {name:'GT3 RS',file:'GT3RS',kind:'Porsche 911 GT3 RS',roof:1.33,chassis:0,tint:0,cockpit:true,eye:[0,0,.22],
    car:{year:'2023',type:'4.0 L naturally aspirated flat six · 7-speed PDK · RWD',power:518,torque:465,weight:1450,speed:296,grip:1.2},
    tune:{wb:2.457,front:.4,height:.43,inertia:1.5,drive:0,redline:9000,gears:[73,114,158,203,245,283,324],
      corner:13.2,aero:.00012,delivery:.06,spring:1.25,brakes:.6,lock:.48,boost:.88,peak:.7,shift:.1,drag:.683,voice:6}}
].map((s,i)=>({...s,id:8+i,paint:3+i,traffic:6+i,row:4+i}))
export const cityFleetSize=6+serie.length
export const coachFor=(chassis,body)=>serie.find(c=>c.chassis===chassis&&c.id===body)
export const paintSlot=(chassis,body)=>coachFor(chassis,body)?.paint??chassis

// Standalone viewers can still supply the original six-car fleet.
export function citySlot(id,models){
  if(models[id])return id
  return serie.find(c=>c.traffic===id)?.chassis??0
}
