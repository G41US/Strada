import {mouseLook} from './mouse.js'
import {skies} from './climate.js'
import {depots,spot,clamp,PI} from './atlas.js'
const icons={
 play:'M4 12h15m-6-6 6 6-6 6',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 sliders:'M4 6h9m4 0h3M4 12h3m4 0h9M4 18h7m4 0h5M13 4v4h4V4zM7 10v4h4v-4zM11 16v4h4v-4z',
 back:'M20 12H4m6-6-6 6 6 6',
 power:'M12 2v9m-5-6a9 9 0 1 0 10 0',
 check:'m4 12 5 5L20 6',
 foot:'M12 4a1.6 1.6 0 1 1 3.2 0 1.6 1.6 0 1 1-3.2 0M5 13l2-4 5-2 4 5 4 1m-8-6-2 7 5 3 1 5M10 14l-2 4-5 2',
 auto:'M3 11l2-5h14l2 5m-18 0h18v8h-2v-2H5v2H3zM6 14h2m8 0h2M2 9h2m16 0h2',
 0:'M6 16a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 1 7zM8 20h8',
 1:'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 2:'M2 16h20M6 16a6 6 0 1 1 12 0M12 2v3M3 7l2 2m14 0 2-2M6 20h12',
 3:'M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 1 1 1 7M8 13l-2 6m7-6-3 8m8-8-2 6',
 4:'M3 6h8m3 0h5M7 10h15M2 14h11m3 0h4M5 18h12',
 5:'M21 14a9 9 0 0 1-11-11A9.4 9.4 0 1 0 21 14zM18 3v6m-3-3h6'
}
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
const get=id=>document.getElementById(id)
const row=(id,label,ic,tail='',cls='')=>'<button class="row '+cls+'" data-act="'+id+'">'+icon(ic)+'<span>'+label+'</span><small>'+tail+'</small></button>'
const key=t=>'<kbd>'+t+'</kbd>'
const heading=(a,b)=>'<button class="back" data-act="back">'+icon('back')+' Назад</button><div class="eyebrow">'+a+'</div><h2>'+b+'</h2>'
const svgLogo='<svg viewBox="0 0 45 25" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="miter"><path d="M3 23 14 4l9 16 9-16 10 19"/><path d="M21 5h4"/></svg>'
export function hud(api){
 const {audio,game:g,settings:s,world:W,resize}=api
 const app=get('app')
 let releasedAt=-1000
 let mode='intro',page='root',hide=false,hold=0,now=0,dirty=true
 const isHost=!!window.chrome?.webview
 app.innerHTML='<div id="menu"><div id="brand">'+svgLogo+' MORAX HUB</div><div id="panel"></div><div id="edition">MERIDIAN &nbsp; / &nbsp; 01.21</div><div id="meta"></div></div><div id="hud" hidden><div id="area"></div><div id="readout"></div><div id="action"></div><div id="hint"></div></div><div id="fps"></div><div id="note"></div>'
 const panel=get('panel'),menu=get('menu'),info=get('hud'),note=get('note'),area=get('area'),action=get('action'),read=get('readout')
 const blurb=()=>get('meta').innerHTML='<b>BMW M8</b><span>COMPETITION &nbsp; / &nbsp; WIDEBODY</span>'
 const save=()=>{if(api.qa)return;try{localStorage.setItem('meridian1',JSON.stringify(s))}catch{}}
 const notice=text=>{note.textContent=text;hold=2.25;note.classList.add('up')}
 const mouse=mouseLook(api,()=>mode==='play',notice,()=>{releasedAt=performance.now();pause()})
 function open(p='root'){
  dirty=true;page=p
  menu.hidden=false;info.hidden=true;get('fps').hidden=true;note.classList.remove('up')
  menu.classList.toggle('wide',p==='map')
  blurb()
  if(p==='root'){
   const init=mode==='intro'
   panel.innerHTML='<div class="eyebrow"><i></i>КИТАНО &nbsp; / &nbsp; ЯПОНИЯ</div><h1>MERIDIAN</h1><div class="sub">Свободная поездка</div>'+
     row('play',init?'Начать прогулку':'Продолжить','play',key('Enter'),'primary')+
     row('map','Карта','pin',init?depots[0][0]:spot(g.position.x,g.position.z))+
     row('climate','Погода',s.weather,skies[s.weather].name)+
     row('settings','Настройки','sliders')+
     (isHost?'<button class="quit" data-act="exit">'+icon('power')+'Выйти из игры</button>':'')
  }else if(p==='climate'){
   panel.innerHTML=heading('ОКРУЖЕНИЕ','Погода')+skies.map(({name},i)=>row('w'+i,name,i,s.weather===i?icon('check'):'',s.weather===i?'active':'')).join('')+
    '<p class="foot">Выбери погоду, чтобы сразу увидеть её на карте.</p>'
  }else if(p==='map'){
   const tip='Выбери точку старта. BMW переместится вместе с тобой.'
   panel.innerHTML=heading('КИТАНО','Карта')+'<div class="mapList">'+depots.map(([name],i)=>'<button class="row" data-act="d'+i+'"><em>0'+(i+1)+'</em><span>'+name+'</span>'+icon('play')+'</button>').join('')+'</div><p class="foot">'+tip+'</p><div id="chart"><canvas width="680" height="916"></canvas></div>'
   drawMap()
  }else if(p==='settings'){
   const bar=(k,title,lo,hi)=>'<label><span>'+title+'</span><output>'+Math.round(s[k]*100)+'%</output><input aria-label="'+title+'" type="range" data-id="'+k+'" min="'+lo+'" max="'+hi+'" value="'+Math.round(s[k]*100)+'"></label>'
   panel.innerHTML=heading('MERIDIAN','Настройки')+'<div class="quality">'+['Легко','Высоко','Ультра'].map((t,i)=>'<button class="'+(s.quality===i?'active':'')+'" data-act="q'+i+'">'+t+'</button>').join('')+'</div>'+
    bar('ev','Яркость',60,165)+bar('sensitivity','Мышь',15,190)+bar('blur','Размытие',0,100)+bar('volume','Звук',0,100)+
    row('stats','Показывать FPS','sliders',s.showFps?'Да':'Нет')+row('screen','Полный экран','play',key('F11'))+row('keys','Управление','auto')
   for(const o of panel.querySelectorAll('input'))o.oninput=()=>{
    s[o.dataset.id]=o.value/100;o.previousElementSibling.value=o.value+'%';audio.volume(s.volume);dirty=true;save()
   }
  }else if(p==='keys'){
   panel.innerHTML=heading('MERIDIAN','Управление')+[
    ['W A S D','Движение'],['Мышь','Осмотреться'],['Shift','Бег или нитро за рулём'],['F','Сесть в BMW или выйти'],['C','Сменить камеру'],['Колесо','Расстояние до машины'],['Пробел','Ручной тормоз'],['L','Фары'],['M','Карта и переезд'],['P','Погода'],['R','Расстояние до BMW'],['H','Скрыть интерфейс'],['Esc','Пауза']
   ].map(([k,t])=>'<div class="keyrow">'+key(k)+t+'</div>').join('')
  }
 }
 function drawMap(){
  const chart=get('chart'),c=chart.querySelector('canvas'),a=c.getContext('2d')
  const loc=(x,z)=>[340+x*.229,458+z*.229]
  const gradient=a.createLinearGradient(0,0,680,916)
  gradient.addColorStop(0,'#17282c');gradient.addColorStop(1,'#202f32')
  a.fillStyle=gradient;a.fillRect(0,0,680,916)
  for(let z=-1880;z<1880;z+=20)for(let x=-1400;x<1400;x+=20){
    const [X,Z]=loc(x,z),h=W.height(x,z)
    if(h>2){a.fillStyle='rgba(128,163,143,'+clamp(h/430,.018,.4)+')';a.fillRect(X,Z,4.9,4.9)}
  }
  a.fillStyle='#45585a'
  for(const b of W.buildings){
    a.save();a.translate(...loc(b.x,b.z));a.rotate(-b.yaw);a.fillRect(-b.w*.115,-b.d*.115,b.w*.23,b.d*.23);a.restore()
  }
  for(const {pts,kind} of W.roads){
    a.beginPath();a.strokeStyle=kind==='main'?'#cbf7dd':'#89999b';a.lineWidth=kind==='main'?3.6:2
    for(const [x,z] of pts)a.lineTo(...loc(x,z));a.stroke()
  }
  for(let i=0;i<depots.length;i++){
    const [n,x,z]=depots[i],[X,Z]=loc(x,z),q=document.createElement('button')
    q.dataset.act='d'+i;q.textContent='0'+(i+1);q.title=n;q.ariaLabel=n;q.style.left=X/6.8+'%';q.style.top=Z/9.16+'%';chart.append(q)
  }
  for(const [o,c,r] of [[g.car,'#6cccf6',10],[g.driving?g.car:g.walk,'#fdf6d9',5]]){
    a.beginPath();a.fillStyle=c;a.arc(...loc(o.x,o.z),r,0,PI*2);a.fill()
  }
 }
 function resume(){
  if(!api.qa){audio.start();audio.volume(s.volume);audio.pause(false)}
  mode='play';hold=0;dirty=true;menu.hidden=true;info.hidden=hide
  g.keys.clear();api.refresh()
  now=0
  mouse.cancel();mouse.acquire()
 }
 function pause(p='root'){
  if(mode==='play'){
   mouse.cancel();g.keys.clear();audio.pause(true)
   mode='pause';if(document.pointerLockElement)document.exitPointerLock()
  }
  open(p)
 }
 function command(id){
  if(id==='play')resume()
  if(id==='back')open(page==='keys'?'settings':'root')
  if(['climate','map','settings','keys'].includes(id))open(id)
  if(/^w\d$/.test(id)){s.weather=+id[1];save();open('climate');api.refresh()}
  if(/^d\d$/.test(id)){if(g.jump(+id[1])!==false)resume()}
  if(/^q\d$/.test(id)){s.quality=+id[1];save();resize();open('settings');api.refresh()}
  if(id==='screen'){
    if(isHost)window.chrome.webview.postMessage('fullscreen-toggle')
    else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen()
  }
  if(id==='stats'){s.showFps=!s.showFps;save();open('settings')}
  if(id==='exit')window.chrome?.webview?.postMessage('exit')
 }
 function set(o,v){if(o.dataset.html!==v){o.dataset.html=v;o.innerHTML=v}}
 function sync(dt,fps){
  dirty=false
  if(mode!=='play')return
  now+=dt
  const drive=g.driving
  get('fps').hidden=!s.showFps||hide
  set(get('fps'),'<i></i>'+(fps||'—')+' FPS')
  if(hide)return
  hold-=dt
  if(hold<=0)note.classList.remove('up')
  set(area,icon('pin')+spot(g.position.x,g.position.z))
  set(action,(!drive&&g.distance()<=4.05)?key('F')+' Сесть за руль':drive&&Math.abs(g.car.speed)<1.8?key('F')+' Выйти из машины':'')
  set(read,drive?'<b>'+Math.round(Math.abs(g.car.speed)*3.6)+'</b> км/ч &nbsp; '+(g.car.speed<-.15?'R':Math.abs(g.car.speed)<.2?'P':'D'+g.car.gear)+
   '<span class="charge'+(g.car.boosting?' active':'')+'"><i style="width:'+Math.round(g.car.nitro*100)+'%"></i></span><small>SHIFT &nbsp; НИТРО &nbsp; '+Math.round(g.car.nitro*100)+'%</small>':'')
  set(get('hint'),drive?key('Shift')+' Нитро '+key('C')+' Камера '+key('L')+' Фары '+key('M')+' Карта '+key('Esc')+' Меню':key('WASD')+' Движение '+key('Shift')+' Бег '+key('M')+' Карта '+key('Esc')+' Меню')
  get('hint').style.opacity=(now<11||drive&&Math.abs(g.car.speed)<4)?1:0
 }
 app.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)command(b.dataset.act)})
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
   const k=e.code
   if(k==='Escape'){if(mode==='play')pause();else if(page!=='root')command('back');else if(mode==='pause'&&performance.now()-releasedAt>195)resume();return}
   if(mode!=='play'){
     if(k==='Enter'&&e.target.tagName!=='BUTTON')resume()
     else if(k==='KeyM'&&page==='map')mode==='pause'?resume():open()
     return
   }
   if(k==='KeyM'){pause('map');return}
   if(k==='KeyH'){hide=!hide;info.hidden=hide;note.classList.remove('up');return}
   if(k==='KeyP'){pause('climate');return}
   if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
   if(k==='KeyF'||k==='KeyC')mouse.reset()
   g.key(k,true)
 })
 window.addEventListener('keyup',e=>g.key(e.code,false))
 window.addEventListener('blur',()=>{if(mode==='play'&&!api.qa)pause()})
 window.addEventListener('wheel',e=>{if(mode==='play'){e.preventDefault();g.wheel(e.deltaY)}},{passive:false})
 open()
 return {get mode(){return mode},set mode(m){mode=m;menu.hidden=m!=='intro'},get dirty(){return dirty},sync,command,notice,pause,stepLook:mouse.stepLook}
}
