import {Vector3,Vector4} from 'three'

// Real point lights for the city lamp posts. Each zone lists its lamp heads
// once in world space; every frame the eight nearest feed one uniform that
// the road, pavements, walls and car paint all read. w packs the colour in
// the integer part (0 warm sodium, 1 cool LED, 2 amber) and power in fract.
export const streetLampCount=8
export function streetLampField(){
  return Array.from({length:streetLampCount},()=>new Vector4(0,-1e4,0,0))
}
export const streetLampGLSL=/*glsl*/`
uniform vec4 streetLamps[${streetLampCount}];
vec3 streetLight(vec3 p,vec3 n,vec3 v,float gloss,out vec3 glint){
  vec3 c=vec3(0.);glint=vec3(0.);
  for(int i=0;i<${streetLampCount};i++){
    vec4 l=streetLamps[i];
    float k=fract(l.w);
    vec3 d=l.xyz-p;
    float r2=dot(d,d);
    if(k<.001||r2>1600.)continue;
    float kind=floor(l.w);
    vec3 tint=kind<.5?vec3(1.,.72,.42):kind<1.5?vec3(.86,.93,1.):vec3(1.,.56,.24);
    vec3 dir=d*inversesqrt(r2);
    // Road lanterns throw sideways across the carriageway (cut-off optics):
    // full to about 65 degrees from vertical, nothing near the horizon.
    float cone=smoothstep(.05,.42,dir.y);
    float fall=k*cone*34./(r2*.5+6.)*(1.-smoothstep(700.,1600.,r2));
    c+=tint*fall*max(0.,dot(n,dir)*.85+.15);
    glint+=tint*fall*gloss*pow(max(0.,dot(n,normalize(dir+v))),60.)*6.;
  }
  return c;
}
vec3 streetLight(vec3 p,vec3 n){vec3 g;return streetLight(p,n,vec3(0.,1.,0.),0.,g);}
`
const v=new Vector3()
// heads: [{x,y,z,kind}] in world space.
export function updateStreetLamps(field,heads,x,z,power){
  const near=heads?.length&&power>0?heads.map(h=>[h,(h.x-x)**2+(h.z-z)**2]).sort((a,b)=>a[1]-b[1]):[]
  field.forEach((f,i)=>{
    const h=near[i]?.[0]
    if(!h)f.set(0,-1e4,0,0)
    else f.set(h.x,h.y,h.z,h.kind+Math.min(power,1)*.999)
  })
}
// Lamp heads of a list placed in a frame (root.matrixWorld).
export function lampHeads(list,matrix,head){
  return list.map(l=>{const [dx,y,dz,kind]=head(l);v.set(l.x+dx,(l.y??0)+y,l.z+dz).applyMatrix4(matrix);return {x:v.x,y:v.y,z:v.z,kind}})
}
// Streetlights on at dusk, full at night.
export const lampPower=(dusk,night)=>Math.min(1,Math.max(night*4,(dusk-.75)*4,0))
