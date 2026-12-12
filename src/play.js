let lensSpeed=0
let keys={},held=null,focusPoint=null,mission=null,retire=0,cameraTurn=0,tilt=.174,fly=0,shake=0,walkDist=0,toastTimer=0,tips=13
const hero={x:136.78,z:54.76,h:0,vy:0,dir:0,speed:0},owned=id=>data.owned.includes(id),who=()=>held||hero
const fx={};let audio,bus
function soundInit(){
 if(!data.sound||audio)return
 try{
  audio=new AudioContext();bus=audio.createGain();bus.connect(audio.destination);bus.gain.value=.29
  let filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=310;filter.connect(bus)
  fx.motorGain=audio.createGain();fx.motorGain.connect(filter);fx.motorGain.gain.value=0
  fx.motor=[0,1,2].map((n)=>{let osc=audio.createOscillator();osc.type=n===2?'triangle':'sawtooth';osc.frequency.value=60;osc.connect(fx.motorGain);osc.start();return osc})
  const noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
  let a=noise.getChannelData(0);for(let n=0;n<a.length;n++)a[n]=Math.random()*2-1
  let loop=audio.createBufferSource(),f=audio.createBiquadFilter()
  fx.surfSource=loop;loop.buffer=noise;loop.loop=true;loop.connect(f);f.type='lowpass';f.frequency.value=570;fx.surf=audio.createGain();f.connect(fx.surf);fx.surf.connect(bus);fx.surf.gain.value=0;loop.start()
 }catch{}
}
function beep(f=580,d=.116,vol=.16,end=750,delay=0,wave='sine'){
 if(!audio||!data.sound)return
 let now=audio.currentTime+delay,osc=audio.createOscillator(),g=audio.createGain()
 osc.type=wave;osc.frequency.setValueAtTime(f,now);osc.frequency.exponentialRampToValueAtTime(end,now+d)
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+d)
 osc.connect(g);g.connect(bus);osc.start(now);osc.stop(now+d+.01)
}
function updateSound(){
 if(!audio||!fx.motor)return
 audioMix()
 let now=audio.currentTime,r=held?abs(held.speed):0,rev=36+r*1.53+((r+2)%11)*3.2+(keys.KeyW?9:0),on=mode==='game'&&data.sound
 fx.motor.forEach((s,i)=>s.frequency.setTargetAtTime(rev*[1,1.016,1.995][i],now,.076))
 fx.motorGain.gain.setTargetAtTime(on&&held?.089+r*.002:0,now,.095)
 fx.surf.gain.setTargetAtTime(on&&!inside?.023+.16*clamp((who().x-129)/61)+.046*(1+sin(time*.8))+r*.006:0,now,.162)
}
function notify(text,secs=2.4){$('toast').textContent=text;toastTimer=secs;$('toast').classList.add('show')}
function earn(n,note){
 data.cash+=n;save();notify(note+'   + '+n+' $',3);beep(540,.155,.21,831);beep(885,.289,.21,1340,.107)
}
function setTarget(){
 let now=who()
 if(mission){mission=null;notify('Доставка отменена');return}
 let candidates=houses.filter(p=>dist(p,now)>171),h=pick(candidates),x=h.x+h.dx*11.19,z=h.z+h.dz*11.19
 mission={x,z,name:h.name,reward:round(dist(now,h)/1.4+170)+(data.eventBonus||0)}
 focusPoint=null;notify('Доставь посылку к '+h.name+' • '+mission.reward+' $');beep()
}
const field=p=>abs(p.z-8)<2.78||abs(p.z+96)<2.78||abs(p.z-104)<2.78?225.06:199.97
function push(a,dx,dz,r){
 if(abs(dx)>=r||abs(dz)>=r)return false
 let h=hypot(dx,dz);if(h>=r)return false
 if(h<.00001){a.x+=r;return true}
 a.x+=dx*(r/h-1);a.z+=dz*(r/h-1);return true
}
// A narrow grid keeps the hot physics loop local. Room shapes only append.
const obstacleGrid=new Map()
let indexed=0
function cellSolids(p){
 while(indexed<solids.length){
  const o=solids[indexed++]
  for(let x=floor((o.x-o.w-5)/24);x<=floor((o.x+o.w+5)/24);x++){
   for(let z=floor((o.z-o.d-5)/24);z<=floor((o.z+o.d+5)/24);z++){
    const id=x*128+z
    if(!obstacleGrid.has(id))obstacleGrid.set(id,[])
    obstacleGrid.get(id).push(o)
   }
  }
 }
 return obstacleGrid.get(floor(p.x/24)*128+floor(p.z/24))||[]
}
function collide(obj,car,skip=null){
 let hit=false,half=car?car.model.len*.5-car.model.wide*.49:0,R=car?car.model.wide*.5:.305
 let sx=car?sin(car.yaw):0,sz=car?cos(car.yaw):0
 let list=cellSolids(obj)
 for(let k=car?-1:0;k<=(car?1:0);k++){
  let offx=sx*half*k,offz=sz*half*k,x=obj.x+offx,z=obj.z+offz
  let tx=clamp(x,bounds.west+R,field({z})-R),tz=clamp(z,bounds.north+R,bounds.south-R)
  if(x!==tx||z!==tz){obj.x+=tx-x;obj.z+=tz-z;x=tx;z=tz;hit=true}
  for(let o of list){
   let dx=x-o.x,dz=z-o.z
   if(abs(dx)>o.w+R||abs(dz)>o.d+R)continue
   if(o.kind==="door"&&!car&&o.house.open>.72||o.kind==="furniture"&&floorY>1.8)continue
   let rx=dx-clamp(dx,-o.w,o.w),rz=dz-clamp(dz,-o.d,o.d)
   if(!rx&&!rz){
    if(o.w-abs(dx)<o.d-abs(dz))obj.x+=(dx>=0?1:-1)*(o.w+R-abs(dx))
    else obj.z+=(dz>=0?1:-1)*(o.d+R-abs(dz))
    hit=true
   }else if(push(obj,rx,rz,R))hit=true
   x=obj.x+offx;z=obj.z+offz
  }
  if(!inside)for(let o of autos){
   if(o===car||o===skip||abs(x-o.x)>4||abs(z-o.z)>4)continue
   let a=sin(o.yaw),b=cos(o.yaw),dx=x-o.x,dz=z-o.z,m=o.model.len*.5-o.model.wide*.49,d=clamp(dx*a+dz*b,-m,m)
   if(push(obj,dx-a*d,dz-b*d,R+o.model.wide*.485)){hit=true;x=obj.x+offx;z=obj.z+offz}
  }
 }
 return hit
}
function context(){
 if(held)return {obj:held,type:'leave',msg:abs(held.speed)>3?'Остановиться и выйти':'Выйти из машины'}
 let special=specialRoom()
 if(special)return special
 let contact=nearPerson()
 if(contact)return {type:'talk',obj:contact,msg:'Разговор · '+contact.name}
 if(inside)return {type:'shop',msg:'Открыть магазин'}
 let door,car,u=3.36,w=3.7
 for(let o of houses){let d=dist(o,hero);if(d<u&&(hero.x-o.x)*o.dx+(hero.z-o.z)*o.dz>-.2){u=d;door=o}}
 for(let o of autos){let d=dist(o,hero);if(d<w){w=d;car=o}}
 if(door&&(!car||u<w-.087))return {type:'in',obj:door,msg:'Войти • '+door.name}
 if(car)return {type:'drive',obj:car,msg:'За руль • '+car.model.name}
 return null
}
function getIn(c){
 if(c.police)offence(2)
 if(c.route) c.yaw=angle(c.yaw)
 signalDir=0;held=c;c.route=null;hero.h=hero.vy=hero.speed=0;player.node.visible=false
 lensSpeed=abs(c.speed);cameraTurn=c.yaw;tilt=.194;fly=0;c.steer=0;c.slide=0;applyPaint();beep(121,.272,.282,43,0,'triangle')
 tips=6
}
function getOut(){
 let c=held;if(!c)return
 c.speed=c.steer=c.slide=0;c.tail.visible=false;c.hi.rotation.z=0
 let best=null,dd=Infinity
 for(let [side,end] of [[-1.6,0],[1.6,0],[0,3.024],[0,-3.024]]){
  let x=c.x+cos(c.yaw)*side+sin(c.yaw)*end,z=c.z-sin(c.yaw)*side+cos(c.yaw)*end
  let o={x,z};collide(o);let d=hypot(o.x-x,o.z-z);if(d<dd){best=o;dd=d}
 }
 Object.assign(hero,best,{dir:c.yaw,h:0,vy:0,speed:0})
 signalDir=0;player.node.visible=true;held=null;tilt=.174;beep(138,.131,.16,41)
}
function faceDoor(h){
 const direction=inside?h.rot+pi:h.rot
 cameraTurn=direction;hero.dir=direction;tilt=.105
 notify('Пройди через дверь · W')
}
function act(){
 let c=context();if(!c){notify('Подойди к машине или двери');return}
 if(specialAct(c))return
 if(c.type==='drive')getIn(c.obj)
 else if(c.type==='leave')getOut()
 else if(c.type==='in')faceDoor(c.obj)
 else show('shop')
}
function reset(){
 ride=null;inside=null;hero.level=floorY=0
 if(held)getOut()
 Object.assign(hero,{x:136.78,z:54.76,h:0,vy:0,dir:0,speed:0})
 cameraTurn=0;tilt=.174;collide(hero);notify('Набережная • Коста-Лус')
}
function walk(dt){
 hero.lastX=hero.x;hero.lastZ=hero.z;if(ride)return
 let right=+!!keys.KeyD-!!keys.KeyA,fwd=+!!(keys.KeyW||keys.ArrowUp)-!!(keys.KeyS||keys.ArrowDown),len=0
 right+=analog.x;fwd-=analog.y;len=hypot(right,fwd)
 cameraTurn+=(+!!keys.ArrowLeft-!!keys.ArrowRight)*dt*2.39
 if(len)hero.dir=turn(hero.dir,cameraTurn+Math.atan2(-right,fwd),19,dt)
 let running=keys.ShiftLeft||keys.ShiftRight
 hero.speed=smooth(hero.speed,len?(running?(owned('runner')?8.21:6.25):2.78)*min(1,len):0,16,dt)
 let speed=hero.speed,dx=(right*cos(cameraTurn)-fwd*sin(cameraTurn)),dz=-right*sin(cameraTurn)-fwd*cos(cameraTurn)
 if(len){hero.x+=dx*speed*dt/len;hero.z+=dz*speed*dt/len}
 collide(hero)
 hero.vy-=dt*16;hero.h+=hero.vy*dt
 if(hero.h<=0){hero.h=hero.vy=0;if(len){walkDist+=speed*dt;if(walkDist>(running?1.69:1.168)){walkDist=0;beep(120,.079,.09,44,0,'triangle')}}}
 animateHuman(player,speed,dt,clamp(hero.h*2))
}
function drive(c,dt){
 const previousV=c.speed
 let forward=analog.y<-.32||keys.KeyW||keys.ArrowUp,reverse=analog.y>.32||keys.KeyS||keys.ArrowDown,turning=+!!(keys.KeyA||keys.ArrowLeft)-!!(keys.KeyD||keys.ArrowRight)-analog.x,brake=keys.Space,v=c.speed,absV=abs(v),type=c.model,boost=owned('power')?1.23:1
 let steer=c.steer=smooth(c.steer,turning,9,dt),grip=(brake?2.36:9)*(1-rain*.51)
 let traction=1-rain*.27;let acc=type.acc*boost*traction*(1-c.damage*.51)*(c.x>156?.563:1)
 if(forward)v+=(v<-.4?19:acc)*dt
 if(reverse)v-=(v>.4?22*traction:acc*.76)*dt
 if(!forward&&!reverse||brake)v=Math.sign(v)*max(0,abs(v)-dt*(brake?17.2:3.23))
 v*=Math.exp(-dt*(.081+(c.x>156?.356:0)))
 c.speed=clamp(v,-11.64,type.top*boost)
 c.tail.visible=!!(brake||reverse)
 let yawRate=steer*min(1.81,absV*.261)*type.turn*clamp(1.377-absV*.026,.57,1.04)*(brake?1.385:1)*Math.sign(v)
 c.yaw+=yawRate*dt
 c.slide=smooth(c.slide,yawRate*v*(brake?.478:.098),grip,dt)
 c.x+=dt*(-sin(c.yaw)*v+cos(c.yaw)*c.slide)
 c.z+=dt*(-cos(c.yaw)*v-sin(c.yaw)*c.slide)
 if(collide(c,c)){
  if(absV>4&&shake<.04){dent(c,absV/78);c.spring=.99;data.hp=max(1,data.hp-floor(absV*.4));beep(149,.255,.27,36,0,'triangle');shake=.156}
  c.speed=-v*.161;c.slide=0
  collide(c,c)
 }
 suspension(c,dt,(c.speed-previousV)/dt)
 c.hi.rotation.z=smooth(c.hi.rotation.z,-.047*yawRate*clamp(absV/11),7,dt)
 lensSpeed=smooth(lensSpeed,abs(c.speed),5.78,dt)
 fly=max(0,fly-dt)
 if(!fly){cameraTurn=turn(cameraTurn,c.yaw,5+absV*.124,dt);tilt=smooth(tilt,.197,2.2,dt)}
}
function traffic(dt){
 let focus=who()
 for(let c of autos)if(c.route){
  let route=c.route,dx=-sin(c.yaw),dz=-cos(c.yaw)
  let blocked=false
  for(let o of autos){
   if(o===c||abs(o.x-c.x)>10||abs(o.z-c.z)>10)continue
   let x=o.x-c.x,z=o.z-c.z,forward=dx*x+dz*z,side=abs(dx*z-dz*x)
   if(forward<.12||forward>6.14+c.speed*.319)continue
   if(side<2.1){blocked=true;break}
   if(o.route&&side<5.53&&forward>3.1&&abs(sin(c.yaw-o.yaw))>.78&&o.speed>1){
     let approach=x*sin(o.yaw)+z*cos(o.yaw)
     if(approach>0&&approach<forward+.056){blocked=true;break}
   }
  }
  if(!held){
   let x=hero.x-c.x,z=hero.z-c.z,forward=dx*x+dz*z
   if(abs(dx*z-dz*x)<1.526&&forward>0&&forward<5.1)blocked=true
  }
  c.speed=smooth(c.speed,blocked?0:c.steer?min(5.68,route.speed):route.speed,blocked?11:2,dt)
  c.tail.visible=blocked;route.s+=dt*c.speed;route.path.set(c,route.s)
 }
 citizens(dt)
}
function tick(dt){
 time+=dt;tips-=dt;toastTimer-=dt;shake=max(0,shake-dt)
 if(held)drive(held,dt);else walk(dt)
 entryTick(dt);traffic(dt);simulation(dt)
 if(inside)return
 let o=who()
 for(let p of pickups)if(!data.found.includes(p.id)&&dist(p,o)<(held?2.47:1.635)){
  p.p.visible=false;data.found.push(p.id);earn(data.found.length===pickups.length?1200:200,data.found.length===pickups.length?'Вся коллекция собрана!':'Жетон • '+data.found.length+' / '+pickups.length)
 }
 if(mission&&dist(mission,o)<4.788){let amount=mission.reward;mission=null;data.jobs++;badge('Курьер');earn(amount,'Посылка доставлена')}
 if(focusPoint&&dist(o,focusPoint)<4.5){focusPoint=null;notify('Вы на месте')}
}
function syncScene(){
 let o=who(),menu=mode==='menu'||(mode==='help'&&previous==='menu')
 player.node.visible=!held&&!menu;player.node.position.set(hero.x,hero.h+floorY,hero.z);player.node.rotation.y=hero.dir
 zones();atmosphere();
 sun.target.position.set(round(o.x/3)*3,floorY,round(o.z/3)*3)
 sun.position.copy(sun.target.position).addScaledVector(pathLight,91)
 waterTime.value=time;breeze()
 for(let c of autos){
  let d=dist(o,c);c.p.visible=d<[81,121,164,217][data.q]
  if(!c.p.visible)continue
  c.hi.visible=d<[17,27,42,58][data.q];c.lo.visible=!c.hi.visible
  c.p.position.set(c.x,terrain(c.x,c.z)+((c.x<156&&min(...lanes.map(i=>min(abs(c.x-i),abs(c.z-i))))>6.21)||c.x>201?.003:-.037),c.z);c.p.rotation.y=c.yaw
  if(c.hi.visible){if(mode==='game')c.roll-=c.speed*elapsed/.35
  for(let {w,g,side,dir} of c.wheels){g.rotation.y=dir===-1?c.steer*.465:0;w.rotation.x=c.roll*side}}
 }
 lights()
 for(let f of folks)f.fig.node.visible=!menu&&!f.riding&&dist(o,f)<[17,32,49,65][data.q]
 for(let p of pickups){p.p.visible=!menu&&mode!=="photo"&&!cleanFrame&&!data.found.includes(p.id);p.p.rotation.y=time*1.68+p.id;p.p.position.y=1.167+.173*sin(time*2.82+p.id)}
 let point=mission||focusPoint
 goalRing.visible=!!point&&mode!=="photo"&&!cleanFrame
 if(point){goalRing.position.set(point.x,terrain(point.x,point.z)+.092,point.z);arrow.position.y=2.994+sin(time*2.83)*.369;arrow.rotation.y=time*1.381}
}
function setCamera(){
 if(mode==='menu'||(mode==='help'&&previous==='menu')){
  let scale=clamp(1.63/cam.aspect,.97,2.3)
  cam.position.set(139-3.835*scale,1.077+(scale-1)*.52,53+6.393*scale)
  cam.lookAt(cam.aspect<1.2?138.61:137.81,cam.aspect<1.2?2.03:1.429,52.196);cam.fov=41
 }else{
 let car=held,p=who(),n=car?clamp(lensSpeed/40):0,r=car?7.19+n*.628:(inside?3.34:4.473)
 let dx=sin(cameraTurn)*cos(tilt),dz=cos(cameraTurn)*cos(tilt),y=car?1.338:1.263+hero.h*.746
 if(mode==='photo'){r=car?7.53:inside?3.5:4.89;y=car?.846:.95+hero.h}
 y+=floorY
 {
  for(let o of solids){
   if(o.kind!=='wall'||abs(p.x-o.x)>o.w+r||abs(p.z-o.z)>o.d+r)continue
   let k0=(o.x-o.w-.173-p.x)/(dx||1e-8),k1=(o.x+o.w+.173-p.x)/(dx||1e-8),k2=(o.z-o.d-.173-p.z)/(dz||1e-8),k3=(o.z+o.d+.173-p.z)/(dz||1e-8)
   let start=max(min(k0,k1),min(k2,k3)),end=min(max(k0,k1),max(k2,k3))
   if(start<=end&&end>.01&&start>=0)r=min(r,start)
  }
 }
 r=max(.172,r)
 if(!car&&r<1.028)player.node.visible=false
 let ycam=clamp(y+sin(tilt)*r+(mode==='photo'?0:shake*sin(time*83)),floorY+.264,inside?(inside.loft?6.93:3.59):floorY+13)
 cam.position.set(p.x+r*dx,ycam,p.z+r*dz)
 cam.lookAt(p.x,y,p.z);cam.fov=mode==='photo'?photoFov:car?56+n*10:inside?61:55
 }
 specialCamera();cam.updateProjectionMatrix();sky.position.copy(cam.position)
}
