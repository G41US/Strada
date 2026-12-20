// Light over one day, p in [0,1): day, sunset, nightfall, night, dawn.
// dusk drives the low warm sun; night the moonlit, neon-lit dark.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export function dayLight(p){
  const dawn=smooth(.9,1,p)
  return {dusk:smooth(.3,.48,p)*(1-dawn),night:smooth(.46,.6,p)*(1-dawn)}
}
