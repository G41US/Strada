import {Shape,ExtrudeGeometry} from "three"
import {kit,ink,iron,steel,white,wood,brass,red,blue,green,cyan,glass} from './kit.js'
export const props=['Key fob','Cash machine','Notebook','Television','Fuel pump','Bench','Vending machine','Cone','Bin','Streetlight','Bus shelter','Signal','Bicycle','Motorcycle','Speedboat','Jet ski','Armchair','Table','Grate','Barrier','Wheel','Turboprop']
export function prop(id,K=kit()){
 const {root,add,box:B,cyl:C,rod:R,loop:O,ball:S,label:L,lite}=K
 const signs=[-1,1]
 const panel=(x,y,z,w,h,c)=>B(x,y,z,w,h,.018,c,'light')
 function lcd(x,y,z,w,h){
  B(x,y,z,w,h,.055,ink,'',.018)
  panel(x,y,z+.031,w*.92,h*.86,blue)
  for(let i=0;i<3;i++)panel(x-w*.12,y+h*(.2-.18*i),z+.045,w*(.6-.13*i),h*.052,i?cyan:white)
 }
 if(id===0){
  B(0,.035,0,.039,.07,.016,steel,'metal',.008);B(0,.035,.004,.035,.065,.013,ink,'',.006)
  O(0,.08,0,.012,.0019,steel,'metal')
  for(let i=0;i<3;i++){
   const y=.052-i*.018
   B(0,y,.011,.025,.015,.003,iron,'',.001)
   if(i<2){O(i*.002,y+.002,.013,.003,.00052,white);B(0,y-.001,.013,.008,.005,.001,white)}
   else B(0,y,.013,.011,.002,.001,red)
  }
 }else if(id===1||id===4){
  const pump=id===4,c=pump?red:blue
  B(0,.09,0,1.06,.18,.68,iron);B(0,.91,0,.94,1.64,.56,c,'paint',.06)
  B(0,1.27,.23,.88,.81,.17,steel,'metal',.04);lcd(0,1.37,.31,.64,.36)
  B(0,1.87,0,1,.3,.61,white,'',.045);L(pump?'V   98':'ATM',0,1.87,.311,.47,ink)
  B(0,.75,.295,.55,.09,.04,ink);B(0,.76,.32,.38,.012,.01,steel)
  if(pump){
   for(const k of signs){
    const pts=[[.45,1.6,0],[.69,1.42,0],[.74,.34,0],[.68,.25,.12],[.55,.39,.22],[.52,1,.18]]
    for(let i=1;i<pts.length;i++)R(pts[i-1].map((a,j)=>j?a:a*k),pts[i].map((a,j)=>j?a:a*k),.024,ink)
    B(k*.52,1.12,.18,.085,.28,.11,k>0?green:ink,'',.02).rotation.z=-.24*k
    R([k*.5,1.2,.18],[k*.42,1.33,.02],.023,steel,'metal')
   }
  }else{
   B(0,1,.39,.76,.08,.27,iron)
   for(let j=0;j<3;j++)for(let i=0;i<4;i++)B(-.09+i*.058,1.045,.35+.06*j,.05,.015,.046,i===3?[red,brass,green][j]:steel)
   panel(.29,1.11,.33,.14,.016,green)
  }
 }else if(id===2){
  B(0,.009,0,.35,.018,.236,steel,'metal',.008)
  const lid=K.child(0,.015,-.106,'Lid')
  lid.box(0,.111,0,.349,.223,.011,ink,'metal',.005);lid.box(0,.113,.006,.33,.2,.003,blue,'light')
  lid.root.rotation.x=-.22
  for(let j=0;j<5;j++)for(let i=0;i<14;i++)B((i-6.5)*.023,.019,-.078+j*.021,.02,.003,.018,ink)
  B(0,.019,.067,.123,.002,.074,iron)
 }else if(id===3){
  lcd(0,.54,0,1.49,.84)
  for(const k of signs)for(const a of signs)R([k*.5,.15,0],[k*.58,.012,a*.14],.014,ink)
 }else if(id===5||id===10){
  for(let i=0;i<5;i++)B(0,.45,i*.1-.19,2,.075,.087,wood,'',.012)
  for(let i=0;i<3;i++)B(0,.67+.125*i,-.22,2,.108,.065,wood,'',.01)
  for(const k of signs){
   for(const a of signs)B(k*.79,.225,a*.18,.075,.45,.075,iron)
   B(k*.79,.68,-.22,.066,.6,.09,iron)
   B(k*.79,.405,0,.085,.055,.55,iron)
  }
  if(id===10){
   B(0,1.28,-.62,3.9,2.52,.05,glass,'window')
   for(const k of signs){
    B(k*1.94,1.28,0,.05,2.52,1.3,glass,'window')
    for(const a of signs)B(k*1.94,1.32,a*.64,.083,2.64,.08,iron)
   }
   B(0,2.67,0,4.25,.19,1.85,blue);B(0,2.56,.73,3.92,.032,.065,white,'light')
   L('P O N E N T E    /    04',0,2.67,.94,1.5);lcd(1.42,1.47,-.56,.57,.9)
  }
 }else if(id===6){
  B(0,.97,0,1.08,1.94,.77,red,'paint',.05);B(-.12,1.19,.397,.735,1.22,.04,ink)
  for(let j=0;j<5;j++){
   B(-.12,.61+j*.23,.46,.72,.025,.12,steel)
   for(let i=0;i<6;i++){
    const x=-.41+i*.116,y=.715+.23*j
    C(x,y,.46,.048,.173,[brass,green,cyan,red,white][(i+j)%5]);C(x,y+.085,.46,.045,.012,steel,'metal')
    B(x,y,.51,.053,.025,.006,white)
   }
  }
  B(-.12,1.2,.52,.75,1.25,.02,glass,'window');lcd(.38,1.3,.41,.2,.32)
  B(-.1,.28,.397,.65,.22,.04,ink);L('S O D A',-.12,1.875,.404,.48)
 }else if(id===7){
  B(0,.037,0,.5,.074,.5,ink,'',.025);C(0,.39,0,.203,.65,0xff591b,'',.046)
  C(0,.459,0,.115,.14,white,'',.081);C(0,.716,0,.041,.005,ink)
 }else if(id===8){
  C(0,.5,0,.31,.9,green,'',.36);C(0,.99,0,.37,.09,iron)
  C(0,1.04,0,.205,.024,ink)
  for(let i=0;i<16;i++)R([.31*Math.cos(i*.393),.1,.31*Math.sin(i*.393)],[.355*Math.cos(i*.393),.92,.355*Math.sin(i*.393)],.011,iron)
 }else if(id===9||id===11){
  C(0,.36,0,.17,.72,iron,'',.12);C(0,2.7,0,.081,5.4,iron,'metal',.05)
  R([0,5.32,0],[0,5.7,1.57],.058,steel,'metal')
  B(0,5.72,1.7,.48,.145,1.06,iron,'',.06);B(0,5.63,1.78,.36,.05,.75,white,'light')
  if(id===11){
   B(0,3.67,.15,.52,1.49,.25,ink,'',.06)
   for(let i=0;i<3;i++){
    const y=4.12-i*.45
    C(0,y,.31,.193,.12,iron).rotation.x=Math.PI/2
    const o=C(0,y,.38,.152,.04,[red,brass,green][i],'light');o.rotation.x=Math.PI/2;o.name='Lamp'+i
    B(0,y+.185,.43,.4,.032,.29,ink)
   }
  }
 }else if(id===12||id===13){
  const bike=id===13
  for(const k of signs){
   const x=k*.72
   O(x,.36,0,bike?.276:.333,bike?.084:.027,ink)
   O(x,.36,0,bike?.208:.301,.018,steel,'metal')
   for(let i=0;i<(bike?8:20);i++){
    const a=i*Math.PI/(bike?4:10),r=bike?.215:.301
    R([x,.36,0],[x+Math.sin(a)*r,.36+Math.cos(a)*r,0],bike?.014:.003,steel,'metal')
   }
   R([x,.36,-.1],[x,.36,.1],.038,iron)
  }
  const p=[[-.72,.36,0],[-.13,.34,0],[-.32,.91,0],[.46,1.02,0],[.72,.36,0],[-.12,.34,0]]
  for(const [a,b] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4]])R(p[a],p[b],bike?.047:.026,bike?iron:blue,'paint')
  R([.46,1.02,0],[.38,1.17,0],.024,steel);R([.38,1.17,-.35],[.38,1.17,.35],.02,iron)
  S(-.34,.96,0,.21,.05,.135,ink)
  if(bike){
   S(.16,.9,0,.32,.176,.23,red,'paint')
   B(-.44,.9,0,.52,.14,.34,ink,'',.06)
   for(let i=0;i<7;i++)B(0,.45+i*.044,0,.42,.034,.4,i%2?iron:steel,'metal')
   S(.568,.99,0,.075,.118,.12,white,'light');R([-.86,.43,.21],[0,.26,.21],.066,steel,'metal')
  }else{
   O(-.14,.345,.055,.107,.011,iron)
   for(const k of signs){R([-.14,.345,k*.058],[-.14,.345+k*.164,k*.058],.014,iron);B(-.14,.345+k*.164,k*.11,.086,.024,.13,ink)}
  }
 }else if(id===14||id===15){
  const boat=id===14
  const profile=new Shape()
  profile.moveTo(-1.62,-.58);profile.bezierCurveTo(.55,-.74,1.14,-.43,1.85,0);profile.bezierCurveTo(1.14,.43,.55,.74,-1.62,.58);profile.closePath()
  for(const [y,h,c] of [[.08,.32,blue],[.4,.11,ink],[.51,.15,boat?white:red]]){
   add(new ExtrudeGeometry(profile,{depth:h,bevelThickness:.04,bevelSize:.034,bevelSegments:3}).rotateX(-Math.PI/2),c,0,y,0,'paint')
  }
  B(-.25,.71,0,2.26,.11,.91,boat?wood:ink,'',.05)
  if(boat){
   B(.53,.92,0,.35,.49,1,white);B(.56,1.34,0,.06,.48,1.04,glass,'window').rotation.z=.4
   for(const k of signs)for(const x of [-.96,.025]){B(x,.84,k*.26,.45,.12,.42,white,'',.05);B(x-.2,1,k*.26,.12,.39,.42,white,'',.05)}
   B(-1.74,.63,0,.38,.87,.44,iron,'',.11);root.scale.setScalar(1.85)
  }else{
   S(-.52,.84,0,.73,.24,.32,ink);S(.59,.88,0,.57,.35,.44,red,'paint')
   R([.38,1,0],[.23,1.31,0],.047,iron);R([.23,1.31,-.37],[.23,1.31,.37],.029,ink)
  }
 }else if(id===16){
  B(0,.33,0,.88,.37,.85,blue,'',.12);B(0,.7,-.34,.88,.68,.24,blue,'',.11)
  for(const k of signs){B(k*.4,.5,0,.16,.48,.85,blue,'',.076);for(const a of signs)B(k*.33,.09,a*.32,.07,.18,.07,wood)}
 }else if(id===17){
  C(0,.761,0,.63,.072,wood);C(0,.39,0,.073,.76,iron);C(0,.04,0,.34,.08,iron)
 }else if(id===18){
  C(0,.023,0,.48,.046,iron,'metal');for(let i=-5;i<=5;i++)B(i*.071,.05,0,.042,.012,Math.sqrt(.39**2-(i*.071)**2)*2,ink)
 }else if(id===19){
  for(const k of signs){B(k*.76,.06,0,.4,.12,.6,iron);B(k*.76,.48,0,.09,.86,.09,steel)}
  B(0,.74,0,2,.33,.1,white)
  for(let i=-4;i<=4;i++)B(.21*i,.74,.055,.1,.32,.02,red).rotation.z=-.42
 }else if(id===20){
  O(0,.38,0,.304,.076,ink);O(0,.38,.052,.26,.017,steel,'metal')
  C(0,.38,0,.206,.036,steel,'metal').rotation.x=Math.PI/2
  B(.174,.38,.034,.074,.204,.062,red,'paint',.02)
  for(let i=0;i<10;i++){const a=i*Math.PI/5;R([0,.38,.09],[.264*Math.cos(a),.38+.264*Math.sin(a),.05],.016,iron,'metal')}
  C(0,.38,.093,.061,.027,steel,'metal').rotation.x=Math.PI/2
 }else if(id===21){
  S(0,1.68,0,.87,.94,5.67,white,'paint')
  B(0,1.5,.24,12.5,.19,1.76,steel,'metal',.09);B(0,1.95,-4.36,4.1,.12,1.01,white)
  B(0,2.57,-4.31,.14,2.26,1.2,blue).rotation.x=-.37
  S(0,2,4,.666,.4,.68,ink)
  for(const k of signs){
   S(k*2.38,1.42,1,.42,.43,1.35,blue);B(k*2.38,1.42,2.37,.128,2.1,.063,ink)
   for(let i=-3;i<=3;i++)S(k*.821,1.87,i*.68,.035,.157,.14,ink)
   R([k*1.6,1.47,0],[k*1.6,.3,0],.075,iron);C(k*1.6,.3,0,.3,.21,ink).rotation.z=Math.PI/2
  }
  R([0,1.55,3.6],[0,.23,3.6],.07,iron);C(0,.23,3.6,.23,.16,ink).rotation.z=Math.PI/2
 }
 return root
}
