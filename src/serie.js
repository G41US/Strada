// Stable garage IDs are independent of the physics IDs used by races,
// cockpit instruments and older multiplayer clients. 7 is the Concetto.
export const serie=[
  // Real cars, each fitted to the chassis closest to it. Credits in CREDITS.md.
  {name:'Ferrari',kind:'Ferrari 458 Italia',roof:1.187,chassis:0,tint:1,cockpit:true,eye:[0,-.15,0]},
  {name:'Porsche',kind:'Porsche 911 Carrera 4S',roof:1.307,chassis:0,tint:4},
  {name:'Challenger',file:'Hellcat',kind:'Dodge Challenger SRT Hellcat',roof:1.4,chassis:1,tint:5,cockpit:true,eye:[0,.055,.07]},
  {name:'GT3',kind:'Porsche 911 GT3',roof:1.328,chassis:0,tint:2,cockpit:true,eye:[0,0,.22]},
  {name:'GT3 RS',file:'GT3RS',kind:'Porsche 911 GT3 RS',roof:1.33,chassis:0,tint:0,cockpit:true,eye:[0,0,.22]}
].map((s,i)=>({...s,id:8+i,paint:3+i,traffic:6+i,row:4+i}))
export const cityFleetSize=6+serie.length
export const coachFor=(chassis,body)=>serie.find(c=>c.chassis===chassis&&c.id===body)
export const paintSlot=(chassis,body)=>coachFor(chassis,body)?.paint??chassis

// Standalone viewers can still supply the original six-car fleet.
export function citySlot(id,models){
  if(models[id])return id
  return serie.find(c=>c.traffic===id)?.chassis??0
}
