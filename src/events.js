let stars=0,quiet=0,caught=0,chapterTime=0,cutscene=null,trial=null,battle=null,lastPulse=-10
const pulse=mesh(new T.TorusGeometry(1,.035,6,56),flat({color:0x42ffef,transparent:true}),world)
pulse.rotation.x=pi/2;pulse.visible=false
const officers=[]
for(let j=0;j<2;j++){
 let f=folks[24+j]
 f.job='патруль';f.officer=true;f.car=null;f.mood=0;officers.push(f)
 const station=houses.filter(h=>h.idx===13)[j]
 f.place=station;schedule(f,station,3)
}
function offence(n){
 stars=clamp(stars+n,0,5);quiet=0
 notify('Розыск   '+'★'.repeat(stars));beep(255,.22,.21,611)
}
function police(dt){
 if(!stars){caught=0;return}
 quiet+=dt
 if(quiet>16){stars--;quiet=0;if(!stars){notify('Розыск снят');return}}
 const target=inside||who()
 let close=false
 for(const c of patrols){
  if(c===held||c.patrolId>=stars)continue
  if(!c.nextPath||time>c.nextPath){
   c.nextPath=time+2.25;c.path=pathTo(c,target)
   if(c.path.length>1&&dist(c,c.path[1])<dist(c,c.path[0]))c.path.shift()
  }
  while(c.path.length>1&&dist(c,c.path[0])<5)c.path.shift()
  const d=dist(target,c),to=d<21?target:c.path[0]
  if(d<5)close=true
  c.yaw=turn(c.yaw,Math.atan2(c.x-to.x,c.z-to.z),3.7,dt)
  c.speed=smooth(c.speed,d<4?0:min(13+stars*2,d*1.05),4,dt)
  c.x-=sin(c.yaw)*c.speed*dt;c.z-=cos(c.yaw)*c.speed*dt
  if(collide(c,c))c.speed=-1
 }
 for(const f of officers){
  const pt=who()
  if(dist(pt,f)>42||f.down)continue
  f.delay=.4
  const a=Math.atan2(f.x-pt.x,f.z-pt.z)
  f.x-=sin(a)*dt*3.86;f.z-=cos(a)*dt*3.86;collide(f)
  animateHuman(f.fig,3.8,dt)
  if(dist(pt,f)<2)close=true
 }
 caught=clamp(caught+(close&&(!held||abs(held.speed)<1)?dt:-2*dt),0,4)
 if(caught>=4){data.cash=max(0,data.cash-stars*60);stars=caught=0;save();notify('Патруль выписал штраф')}
}
const chapters=['Звонок Лии','Встреча у PACÍFICO','Призма банка','Гонка за сигналом','Вид с моста','Свободная игра']
function message(text){
 data.inbox.unshift(text);data.inbox.length=min(15,data.inbox.length);save()
}
function badge(t){if(!data.badges.includes(t))data.badges.push(t)}
function storyPoint(){
 const f=folks[2]
 return [null,{x:f.x,z:f.z},aurora,data.branch==='express'?marina:{x:108,z:-108},{x:144,z:-184},null][data.chapter]
}
function trackChapter(){
 const next=storyPoint()
 if(!next){if(!data.chapter)call(2);else show('game');return}
 mission=null;focusPoint=next;show('game')
 notify(chapters[data.chapter]+' · GPS')
}
function nextChapter(n,line,reward=0){
 data.chapter=n;message(line)
 if(reward)earn(reward,chapters[n])
 if(n===5)badge('Огни пролива')
 focusPoint=storyPoint();mission=null;save()
}
function scene(title,caption,point,fn){
 show('game')
 cutscene={title,caption,point,fn,t:0,origin:cam.position.clone(),quaternion:cam.quaternion.clone(),fov:cam.fov}
 mode='scene';$('touch').hidden=true;keys={};$('hud').hidden=true;$('movie').hidden=false
 $('movieTitle').textContent=title;$('caption').textContent=caption
 updateSound();talkVoice(caption)
}
function finishScene(){
 if(!cutscene)return
 const fn=cutscene.fn
 cutscene=null;$('movie').hidden=true
 window.speechSynthesis?.cancel();show('game');fn?.()
}
function specialCamera(){
 interiorCam()
 if(mode==='chat'&&speaker){
  const f=speaker,n=f.fig.node,a=n.rotation.y
  player.node.visible=false
  cam.position.set(f.x-1.11*sin(a),1.596+floorY,f.z-1.11*cos(a))
  cam.lookAt(f.x,1.302+floorY,f.z);cam.fov=39
 }
 if(!cutscene)return
 const {t,point:p,origin,quaternion,fov}=cutscene,k=clamp(min(t,6-t)/1.1),a=.5+t*.19
 const ease=k*k*(3-2*k)
 cam.position.set(p.x+sin(a)*28,11+t*1.34,p.z+cos(a)*28)
 cam.lookAt(p.x,2.4,p.z);cam.position.lerp(origin,1-ease)
 cam.quaternion.slerp(quaternion,1-ease);cam.fov=mix(fov,44,ease)
}
function call(i){
 const f=folks[i]
 if(i===2&&!data.chapter){
  nextChapter(1,'Лия · Жду у кафе PACÍFICO. Нужно вернуть городу свет.')
  scene('I   /   Погасший маяк','Лия: На северном берегу погас маяк. Найди меня у кафе.',homeCafe)
 }else {
  focusPoint={x:f.x,z:f.z};mission=null
  chat(f,true)
 }
}
function chat(f,phone=false){
 speaker=f;f.delay=9
 if(!phone)f.fig.node.rotation.y=Math.atan2(f.x-hero.x,f.z-hero.z)
 let plot=f.id===2&&data.chapter===1&&!phone
 const bad=attitude(f)<0
 const greetings=['Как тебе у нас на берегу?','Ты тоже слышишь музыку с площади?','С высоты мост кажется золотым.','Я сегодня не в настроении.']
 const line=plot?'Призма в банке «Аврора» разрядилась. Доставишь её к маяку или соберёшь энергию на арене?':bad?'Сейчас не лучшее время. Что тебе нужно?':phone?'Я у '+f.place.name+'. Оставлю метку в GPS.':greetings[f.mood]
 const answer=plot?[['express','Доставлю сам'],['arena','Я иду на арену']]:[['nice',bad?'Извини':'Давай знакомиться'],['hint','Что здесь интересного?'],['rude','Мне некогда']]
 show(phone?'call':'chat')
 $('title').textContent=(phone?'☎   ':'')+f.name+'  ·  '+f.job
 $('panel').innerHTML='<div class="conversation">'+portrait(f.id)+'<div><small>'+(bad?'Настороженно':attitude(f)>0?'Дружелюбно':'Нейтрально')+'</small><p id="reply">'+line+'</p></div></div><div class="answers">'+answer.map(([id,text])=>'<button class="option" data-answer="'+id+'">'+text+'</button>').join('')+'</div>'
 talkVoice(line,f);dirty=true
}
function answer(key){
 const f=speaker
 if(key==='express'||key==='arena'){
  data.branch=key
  nextChapter(2,'Лия · Найди золотой знак банка на карте. В зале ищи светящийся кристалл.')
  scene('II   /   Аврора','Лия: Соедини цвета призмы в нужном порядке. Я отмечу банк на карте.',aurora)
  return
 }
 const val=data.friends[f.id]=clamp((data.friends[f.id]||0)+(key==='nice'?1:key==='rude'?-1:0),-3,3)
 let msg='До встречи.'
 if(key==='nice'){
  f.irritated=0
  if(!data.contacts.includes(f.id))data.contacts.push(f.id)
  msg='Запиши мой номер. Если что, позвони!'
  message(f.name+' • '+f.job+' • '+f.place.name)
 }else if(key==='hint'){
  const dest=[marina,aurora,houses.find(h=>h.idx===14),homeCafe][f.mood]
  msg='Загляни в '+dest.name+'. Я отметил место на карте.'
  focusPoint={x:dest.x,z:dest.z};mission=null
 }else if(val<0)msg='Тогда оставь меня в покое.'
 $('reply').textContent=msg;document.querySelector('.answers').innerHTML='<button data-do="game" class="primary">Продолжить</button>'
 talkVoice(msg,f);save()
}
function bankTrial(){
 if((data.nextBank||0)>Date.now()){notify('Призма перезаряжается');return}
 trial={sequence:Array.from({length:6},()=>floor(random()*4)),index:0,expires:performance.now()+18000,bank:inside}
 show('trial');drawTrial()
}
function drawTrial(){
 $('title').textContent=trial.bank.name+' · Призма'
 const notes=['◆','●','▲','✦'],colors=['#50e5d6','#fa7489','#ffca58','#a99cff']
 $('panel').innerHTML='<p>Повтори последовательность слева направо за 18 секунд. Выбери приз после победы.</p><div class="notes">'+trial.sequence.map((n,j)=>'<b style="color:'+colors[n]+';opacity:'+(j<trial.index?.22:1)+'">'+notes[n]+'</b>').join('')+'</div><div class="pads">'+notes.map((n,i)=>'<button data-note="'+i+'" style="background:'+colors[i]+'">'+n+'</button>').join('')+'</div><p id="timer"></p>'
}
function playNote(n){
 if(!trial||trial.win)return
 if(performance.now()>trial.expires||trial.sequence[trial.index]!==n){
   trial=null;show('game');notify('Цепочка прервана. Попробуй снова.');beep(151);return
 }
 beep(340+n*94);trial.index++
 if(trial.index<6){drawTrial();return}
 trial.win=true
 $('panel').innerHTML='<p>Призма восстановлена. Выбери награду.</p><div class="answers"><button class="option" data-prize="0">Контракт · 850 $</button><button class="option" data-prize="1">Аркадное ограбление · 1 800 $ · ★★★</button></div>'
}
function prize(risk){
 if(!trial?.win)return
 const quest=data.chapter===2&&trial.bank===aurora
 trial=null;show('game');data.nextBank=Date.now()+60000;data.stats.prisms=(data.stats.prisms||0)+1
 if(risk)offence(3)
 earn(risk?1800:850,'Призма');badge('Спектр')
 if(quest){
  nextChapter(3,data.branch==='arena'?'Лия · Победи три дрона в парке на севере.':'Лия · Довези призму до PALM HEIGHTS. Нужна машина.')
  scene('III   /   Резонанс',data.inbox[0],storyPoint())
 }
 save()
}
const drones=[]
for(let i=0;i<3;i++){
 const node=group(world)
 mesh(new T.IcosahedronGeometry(.446,1),std({color:0x543b89,metalness:.67,roughness:.27}),node)
 mesh(new T.TorusGeometry(.564,.066,8,31),flat({color:0xff4779}),node)
 sprite(node,0,0,0,2.58,0xff2761,.71)
 node.visible=false;drones.push(node)
}
function arena(){
 if(held||inside)return notify('Для арены выйди на улицу пешком')
 battle={x:hero.x,z:hero.z,start:time,hit:0}
 for(let [i,d] of drones.entries()){d.visible=true;d.life=3;d.position.set(hero.x+8*sin(i*2.1),1.24,hero.z+8*cos(i*2.1))}
 notify('Арена · импульс G в радиусе 5 м')
}
function burst(){
 if(held||time-lastPulse<.82)return
 lastPulse=time;pulse.position.set(hero.x,floorY+1,hero.z);pulse.visible=true;beep(819,.31,.25,82)
 for(let d of drones)if(d.visible&&dist(d.position,hero)<5.35){
  d.life--;d.visible=d.life>0
  const a=Math.atan2(d.position.x-hero.x,d.position.z-hero.z)
  d.position.x+=sin(a)*3;d.position.z+=cos(a)*3
 }
}
function arenaTick(dt){
 if(pulse.visible){
  const t=(time-lastPulse)*2.34
  pulse.material.opacity=clamp(1-t);pulse.scale.setScalar(t*5.45);pulse.visible=t<1
 }
 if(pulse.visible&&!held)for(let {s,arm,elbow} of player.joints){
  const k=sin(pi*clamp((time-lastPulse)*2.34))
  arm.rotation.x+=1.35*k;arm.rotation.z+=s*.51*k;elbow.rotation.x+=k*.36
 }
 if(!battle)return
 for(let d of drones)if(d.visible){
  const n=dist(d.position,hero),a=Math.atan2(hero.x-d.position.x,hero.z-d.position.z)
  d.rotation.y+=dt*3;d.position.y=1.36+.32*sin(time*4+a)
  if(n>1){d.position.x+=dt*2.74*sin(a);d.position.z+=dt*2.74*cos(a)}
  if(n<1.6&&time>battle.hit){data.hp-=9;shake=.091;battle.hit=time+.81;beep(97)}
 }
 if(data.hp<=0||held||inside||dist(hero,battle)>27){
  for(let d of drones)d.visible=false
  battle=null;data.hp=max(45,data.hp);notify('Испытание прервано')
 }else if(!drones.some(d=>d.visible)){
  const quest=data.chapter===3&&data.branch==='arena'&&dist(battle,storyPoint())<16
  battle=null;earn(620,'Победа на арене');badge('Резонанс')
  if(quest)nextChapter(4,'Лия · Доставь заряд на восточный мост.')
 }
}
function simulation(dt){
 clockStep(dt);police(dt);arenaTick(dt)
 if(!battle&&stars===0)data.hp=min(100,data.hp+.61*dt)
 if(data.chapter===1&&focusPoint&&floor(time*4)!==floor((time-dt)*4))focusPoint=storyPoint()
 if(data.chapter===3&&dist(who(),storyPoint())<10){
  if(data.branch==='express'&&held)nextChapter(4,'Лия · Осталось доехать до восточного моста.',640)
  else if(data.branch==='arena'&&!held&&!battle)arena()
 }
 if(data.chapter===4&&dist(who(),storyPoint())<9){
  nextChapter(5,'Лия · Маяк снова горит! Дальше весь город твой.',1600)
  scene('IV   /   Огни пролива','Лия: Смотри, огни вернулись. Встретимся на рассвете!',{x:105,z:-206})
 }
 if(data.hp<1)data.hp=35
 data.stats.seconds=(data.stats.seconds||0)+dt
 if(held)data.stats.distance=(data.stats.distance||0)+abs(held.speed)*dt
 chapterTime+=dt
 if(chapterTime>10){chapterTime=0;save()}
}
