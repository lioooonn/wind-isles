import * as T from './three.js';
import {engine} from './flight.js';
import {routes} from './world.js';
import {Race} from './race.js';
const $=id=>document.getElementById(id),on=(id,fn)=>$(id).addEventListener('click',fn);
const stage=$('stage'),canvas=$('sky'),trailer=$('trailer'),ctxName=window.AudioContext||window.webkitAudioContext;
let e,screen='loading',level=0,selectedSound=true,game=null,clock=0,ac,master,drone,running,now=0,t0=0;
const keys=new Set(),stick={down:false,x:0,y:0},clamp=T.MathUtils.clamp;
const load=(field,defaultValue)=>{try{return JSON.parse(localStorage.getItem('isles.'+field))??defaultValue}catch{return defaultValue}};
function save(k,v){try{localStorage.setItem('isles.'+k,JSON.stringify(v))}catch{}}
const bgm=new Audio('loop.mp3');bgm.loop=true;bgm.volume=.48;
selectedSound=load('music',true);level=clamp(Number(load('last',0))||0,0,2);
function unlock(){
 if(!selectedSound)return;
 try{
  if(!ac&&ctxName){
   ac=new ctxName();master=ac.createGain();master.connect(ac.destination);
   let osc=ac.createOscillator();osc.type='triangle';osc.frequency.value=83;
   drone=ac.createGain();drone.gain.value=0;osc.connect(drone).connect(master);osc.start();running=osc;
  }
  if(ac?.state==='suspended')ac.resume().catch(()=>{});
 }catch{}
}
function sound(){
 const ok=selectedSound&&screen!=='film'&&!document.hidden;
 if(master)master.gain.setTargetAtTime(ok?1:0,ac.currentTime,.04);
 if(drone)drone.gain.setTargetAtTime(ok&&screen==='play'?.06:0,ac.currentTime,.09);
 if(ok&&['play','result','home'].includes(screen)&&ac){
  bgm.volume=screen==='play'?.53:.35;if(bgm.paused)bgm.play().catch(()=>{});
 }else bgm.pause();
 $('audio').querySelector('use').setAttribute('href',selectedSound?'#loud':'#quiet');
 $('audio').setAttribute('aria-label',selectedSound?'关闭声音':'开启声音');
}
function chime(tones,vol=.11,len=.28){
 if(!ac||!selectedSound)return;
 for(let j=0;j<tones.length;j++){
  let t=ac.currentTime+j*.075,osc=ac.createOscillator(),gain=ac.createGain();
  osc.frequency.value=tones[j];osc.type='sine';gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.014);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(gain).connect(master);osc.start(t);osc.stop(t+len+.02)
 }
}
function clearInput(){keys.clear();stick.down=false;stick.x=stick.y=0;$('pad').style.display='none'}
function setState(s){
 clearInput();screen=stage.dataset.state=s;
 for(let [id,enable] of Object.entries({home:s==='home',hud:s==='play',loader:s==='loading',veil:['pause','result','help','film'].includes(s),help:s==='help',pauseBox:s==='pause',result:s==='result',cinema:s==='film',fallback:s==='fallback'}))$(id).hidden=!enable;
 sound();
}
function choose(id){
 level=(id+3)%3;save('last',level);e.select(level);
 const r=routes[level];$('routeName').textContent=r.name;$('rank').textContent=r.rank;
 $('record').textContent='最高分　'+load('score'+level,0).toLocaleString('zh-CN');
 e.menu(clock);
}
function home(){game=null;choose(level);setState('home')}
function start(){
 unlock();game=new Race(level);e.reset();
 $('stageName').textContent=game.route.name;$('target').textContent='目标 '+game.route.goal;
 $('signal').className='';$('tutorial').style.opacity='1';$('guide').style.display='none';
 const touch=matchMedia('(pointer:coarse)').matches;
 $('tutorial').textContent=(touch?'按住拖动操纵':'方向键 / WASD 操纵')+'　穿过 '+game.route.goal+' 个风环';
 setState('play');chime([440,587,880],.10,.45);
 updateHUD();e.chase(game.p,clock,1/60);guide();t0=performance.now();
}
function pause(){if(screen==='play'){$('pauseRoute').textContent=game.route.name+'　已穿过 '+game.hits+' 环';setState('pause')}}
function resume(){if(screen==='pause'){unlock();setState('play');t0=performance.now()}}
function finish(pass){
 const prev=load('score'+level,0);save('score'+level,Math.max(prev,game.score));
 $('finishRoute').textContent=game.route.name;
 $('ending').textContent=pass?(game.hits===game.route.n?'完美航程':'挑战成功'):'再试一次';
 $('finalScore').textContent=String(game.score).padStart(5,'0');
 $('stats').textContent='穿环 '+game.hits+' / '+game.route.n+'　·　最高连击 '+game.longest;
 $('bestText').textContent=pass?(game.score>prev?'刷新航线纪录！':'最高分　'+prev):'还差 '+(game.route.goal-game.hits)+' 环即可过关';
 $('advance').textContent=pass?(level===2?'飞回晴风海湾':'下一条航线'):'重新挑战';
 $('again').hidden=!pass;
 setState('result');chime(pass?[440,554,659,880,1108,1318]:[493,370,293],.14,.6)
}
function updateHUD(){
 $('pts').textContent=String(game.score).padStart(5,'0');
 $('count').textContent=game.hits+' / '+game.route.n;
 $('done').style.width=(game.index/game.route.n*100)+'%';
 $('streak').textContent=game.chain>1?'连击 × '+game.chain+(game.boostTime>0?'　疾速！':''):'';
}
function notice(msg,miss=false){
 const n=$('signal');n.className='';void n.offsetWidth;n.textContent=msg;n.className=miss?'flash miss':'flash'
}
function guide(){
 const g=game.plan[game.index],el=$('guide'),aim=$('aim'),p=game.p;
 aim.hidden=!g||p.z-g.z<5;
 if(!aim.hidden){
  const projected=new T.Vector3(p.x,p.y,g.z).project(e.camera);
  aim.style.left=(projected.x*50+50)+'%';aim.style.top=(50-projected.y*50)+'%';
  aim.className=Math.hypot(p.x-g.x,p.y-g.y)<game.route.rad-.12?'aligned':'';
 }
 if(!g){el.style.display='none';return}
 const loc=new T.Vector3(g.x,g.y,g.z).project(e.camera);
 if(Math.abs(loc.x)<.95&&Math.abs(loc.y)<.95){el.style.display='none';return}
 el.style.display='block';el.style.left=clamp(loc.x*50+50,5,95)+'%';el.style.top=clamp(50-loc.y*50,17,92)+'%';
}
function step(dt){
 let x=Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA'));
 let y=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'));
 if(stick.down){x=stick.x;y=stick.y}
 const n=Math.max(1,Math.ceil(dt*80));let boosted=game.boostTime>0;
 for(let i=0;i<n;i++){
  let event=game.tick(dt/n,x,y);if(!event)continue;
  if(event.type==='end'){finish(event.pass);return}
  if(event.type==='hit'){
   e.burst(event.g.x,event.g.y,event.g.z);
   notice((event.perfect?'完美穿环  ':'穿环  ')+'+'+event.pts);
   let f=[587.33,659.25,739.99,880,987.77,1174.66][(game.chain-1)%6];
   chime(game.chain%3===0?[587,739,880,1174]:event.perfect?[f,f*1.5]:[f]);
  }else{notice('错过风环',true);chime([285,215],.075)}
  updateHUD()
 }
 if(boosted&&game.boostTime<=0)updateHUD();
 if(running)running.frequency.setTargetAtTime(81+game.p.boost*29+Math.abs(game.vy)*.95+Math.sin(clock*6)*1.4,ac.currentTime,.1);
 if(game.time>3.6)$('tutorial').style.opacity=0;
 e.chase(game.p,clock,dt);guide();
}
function film(){
 setState('film');trailer.currentTime=0;trailer.muted=!selectedSound;
 trailer.play().catch(()=>{});
}
function closeFilm(){trailer.pause();setState(e?'home':'fallback')}
on('watch',film);on('fallbackBtn',film);on('closeTrailer',closeFilm);
on('audio',()=>{selectedSound=!selectedSound;save('music',selectedSound);unlock();sound();chime([659,880])});
on('info',()=>setState('help'));on('closeHelp',()=>setState('home'));on('gotIt',()=>setState('home'));
on('prev',()=>choose(level-1));on('next',()=>choose(level+1));on('start',start);
on('pause',pause);on('resume',resume);on('restart',start);on('again',start);
on('advance',()=>{if(game.hits>=game.route.goal)choose(level+1);start()});
document.querySelectorAll('.back').forEach(el=>el.onclick=home);
if(!stage.requestFullscreen&&!stage.webkitRequestFullscreen)$('full').hidden=true;
on('full',async()=>{try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (stage.requestFullscreen||stage.webkitRequestFullscreen).call(stage)
 }catch{$('full').hidden=true}});
document.addEventListener('keydown',ev=>{
 if(screen==='film'){if(ev.code==='Escape')closeFilm();return}
 if(screen==='help'){if(ev.code==='Escape')setState('home');return}
 if(ev.code==='Escape'||ev.code==='KeyP'){
  if(ev.repeat)return;
  if(screen==='play')pause();else if(screen==='pause')resume();else if(screen==='result')home();return
 }
 if(screen==='home'&&!ev.repeat){
  if(ev.code==='ArrowLeft')choose(level-1);if(ev.code==='ArrowRight')choose(level+1);
  if((ev.code==='Enter'||ev.code==='Space')&&document.activeElement.tagName!=='BUTTON'){ev.preventDefault();start()}
 }
 if(screen==='play'&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyD','KeyS','KeyW','Space'].includes(ev.code)){
  ev.preventDefault();keys.add(ev.code)
 }
});
document.addEventListener('keyup',ev=>keys.delete(ev.code));
canvas.addEventListener('pointerdown',ev=>{
 if(screen!=='play'||stick.down)return;
 canvas.setPointerCapture(ev.pointerId);Object.assign(stick,{down:true,id:ev.pointerId,x0:ev.clientX,y0:ev.clientY,x:0,y:0});
 let pad=$('pad');pad.style.cssText='display:block;left:'+stick.x0+'px;top:'+stick.y0+'px';pad.firstElementChild.style.transform='none'
});
canvas.addEventListener('pointermove',ev=>{
 if(!stick.down||ev.pointerId!==stick.id)return;
 const x=ev.clientX-stick.x0,y=stick.y0-ev.clientY,l=Math.hypot(x,y),f=Math.max(44,l);
 stick.x=x/f;stick.y=y/f;$('pad').firstElementChild.style.transform='translate('+(stick.x*35)+'px,'+(-stick.y*35)+'px)';
});
for(let evt of ['lostpointercapture','pointerup','pointercancel'])canvas.addEventListener(evt,ev=>{if(stick.id===ev.pointerId)clearInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();trailer.pause()}sound()});
window.addEventListener('blur',pause);
let pixelCap=1.65,slow=0;
function resize(){if(!e)return;
 let width=stage.clientWidth,height=stage.clientHeight;
 e.resize(width,height,Math.min(devicePixelRatio,pixelCap,Math.sqrt(2350000/(width*height))));
 if(game)e.chase(game.p,clock,0);else e.menu(clock)
}
window.addEventListener('resize',resize);
function loop(ms){
 const elapsed=Math.max(0,(ms-t0)/1000);t0=ms;
 if((screen==='home'||screen==='play')&&!document.hidden){
  const dt=Math.min(elapsed,.085);clock+=dt;
  if(elapsed>.049)slow++;else slow=Math.max(0,slow-.7);
  if(slow>16&&pixelCap>.71){slow=0;pixelCap=Math.max(.7,Math.min(pixelCap,devicePixelRatio)*.76);resize()}
  if(screen==='play')step(dt);else e.menu(clock)
 }
 requestAnimationFrame(loop)
}
try{
 e=engine(canvas);resize();home();t0=performance.now();requestAnimationFrame(loop)
}catch(err){console.error(err);setState('fallback')}
