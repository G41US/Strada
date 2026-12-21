// Stable garage IDs are independent of the physics IDs used by races,
// cockpit instruments and older multiplayer clients. 7 is the Concetto.
export const serie=[
  {name:'Savio',kind:'Sports sedan',roof:1.448,chassis:0,tint:6},
  {name:'Vetta',kind:'SUV',roof:1.76,chassis:1,tint:3},
  {name:'Brenta',kind:'Pickup',roof:1.783,chassis:1,tint:2},
  {name:'Lampo',kind:'GT coupe',roof:1.341,chassis:0,tint:1},
  // Real car: three.js example model, credited in CREDITS.md.
  {name:'Ferrari',kind:'458 Italia',roof:1.187,chassis:0,tint:1}
].map((s,i)=>({...s,id:8+i,paint:3+i,traffic:6+i,row:4+i}))
export const cityFleetSize=6+serie.length
export const coachFor=(chassis,body)=>serie.find(c=>c.chassis===chassis&&c.id===body)
export const paintSlot=(chassis,body)=>coachFor(chassis,body)?.paint??chassis

// Standalone viewers can still supply the original six-car fleet.
export function citySlot(id,models){
  if(models[id])return id
  return serie.find(c=>c.traffic===id)?.chassis??0
}
