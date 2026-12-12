const names='Рауль,Данте,Лия,Диего,Саль,Марисоль,Майло,Рене,Мэй,Нико,Леон,Сол,Алекс,Джо,Наоми,Бруно,Карло,Камила,Кай,Тьяго,Руби,Илай,Оскар,Юна,Луис,Тео,Исабель,Марко,Феликс,Зоя'.split(',')
const vocations=['водитель','бариста','архитектор','курьер','смотритель маяка','сёрфер','музыкант','механик','фотограф','повар']
const citizenMap=[12,19,24,32,41,43,47,51,59,68,72,78,87,96,99,101]
let speaker=null,talkingUntil=0,conversation=null
Object.assign(data,{friends:data.friends||{},contacts:data.contacts||[2],vehicles:data.vehicles||[],properties:data.properties||[],stats:data.stats||{},badges:data.badges||[],chapter:data.chapter||0,branch:data.branch||'',inbox:data.inbox||[],hp:data.hp||100,bank:data.bank||0})
const homeCafe=houses.find(h=>h.idx===1&&h.x>120&&h.z>40&&h.z<59)
const aurora=houses.find(h=>h.bank),marina=houses.find(h=>h.idx===20&&h.z<-210)
function schedule(f,place,n){
 const reach=(x,z)=>at(place,x,place.D+z)
 f.route=[reach(0,-5),reach(0,-.7),reach(0,2.38),reach(6,2.38),reach(0,2.38),reach(-6,2.38),reach(0,2.38),reach(0,-.7)]
 f.step=n;Object.assign(f,f.route[n])
}
for(const [i,f] of folks.entries()){
 const place=i===2?homeCafe:i===0?aurora:i===1?marina:houses[citizenMap[i%16]-(i>15?1:0)]
 Object.assign(f,{id:i,name:names[i],job:vocations[i%10],mood:i%4,place,delay:0,down:0,irritated:0,car:i%6===4?autos.filter(a=>a.route)[floor(i/6)]:null})
 schedule(f,place,i%4===0?0:3)
 if(i===3){schedule(f,homeCafe,3);f.place=homeCafe}
 if(i===2){f.x=135.2;f.z=50.4;f.delay=45}
 if(i===0){f.x=aurora.staffPoint.x;f.z=aurora.staffPoint.z;f.delay=32}
 f.fig.node.position.set(f.x,0,f.z)
}
const attitude=f=>(data.friends[f.id]||0)+(f.mood===3?-1:0)-(f.irritated>0?2:0)
function nearPerson(radius=2.55){
 let best=null
 for(let f of folks){
  if(f.riding||f.down>0||dist(f,hero)>=radius||floorY>1.5)continue
  if(inside&&inside!==f.place||!inside&&local(f.place,f).z<7)continue
  best=f;radius=dist(f,hero)
 }
 return best
}
function streetTalk(){
 if(!conversation&&time>talkingUntil&&time>1.8){
  talkingUntil=time+3
  const nearby=folks.filter(f=>!f.officer&&!f.riding&&!f.down&&dist(f,hero)<14)
  for(const a of nearby){
   const b=nearby.find(o=>o!==a&&dist(a,o)<3.95&&dist(a,o)>.81)
   if(!b)continue
   a.delay=b.delay=5.8
   conversation={a,b,start:time};talkingUntil=time+27;break
  }
 }
 if(!conversation)return
 const {a,b,start}=conversation,t=time-start
 if(t>5.6||a.down||b.down||held||dist(a,hero)>17){
  conversation=null;$('ambient').hidden=true;return
 }
 const turn=t<2.8,s=turn?a:b
 for(const [u,w] of [[a,b],[b,a]])u.fig.node.rotation.y=Math.atan2(u.x-w.x,u.z-w.z)
 const lines=rain>.4?[lang('Зайдём в кафе?','Coffee?'),lang('Да, переждём дождь.','Sure, until the rain stops.')]:
  hour>=18?[lang('Видишь огни на том берегу?','See the lights across the water?'),lang('С моста ещё красивее.','Even better from the bridge.')]:
  [lang('На пляже уже людно?','Is the beach crowded?'),lang('У пирса ещё тихо.','It’s quiet by the pier.')]
 const msg=s.name+' · '+lines[turn?0:1]
 if($('ambient').dataset.line!==msg){
  $('ambient').dataset.line=msg;$('ambient').textContent=translate(msg)
 }
 $('ambient').hidden=!!inside||!!battle
 expression(s,true,false)
}
function citizens(dt){
 streetTalk()
 for(let f of folks){
  f.irritated=max(0,f.irritated-dt)
  f.down=max(0,f.down-dt)
  f.delay=max(0,f.delay-dt)
  const d=dist(f,who()),moving=f.car?.route&&(hour>=7&&hour<9||hour>=16&&hour<19)
  if(moving&&!f.riding&&d>45)f.riding=f.car
  if(f.riding){
   if(moving){f.x=f.car.x;f.z=f.car.z;continue}
   f.riding=null;schedule(f,f.place,3)
  }
  if(d>87)continue
  let goal=f.route[f.step],speed=0,dist0=dist(f,goal)
  if(held&&abs(held.speed)>2.7&&d<1.88&&!f.down){
   f.down=3.5;f.irritated=32;f.vx=-sin(held.yaw)*held.speed*.55;f.vz=-cos(held.yaw)*held.speed*.55
   held.speed*=.65;offence(2);beep(79,.2,.3,42)
  }
  if(f.down){
   f.x+=f.vx*dt;f.z+=f.vz*dt;f.vx*=Math.exp(-5*dt);f.vz*=Math.exp(-5*dt)
   collide(f,null,held)
  }else if(!f.delay&&dist0>.09){
   speed=min(dist0/dt,f.speed*(f.irritated?1.67:1))
   let a=Math.atan2(f.x-goal.x,f.z-goal.z)
   f.fig.node.rotation.y=turn(f.fig.node.rotation.y,a,9,dt)
   f.x-=sin(a)*speed*dt;f.z-=cos(a)*speed*dt
  }else if(!f.delay){
   f.delay=f.step===0?(hour>21||hour<7?55:9):f.step===3||f.step===5?4.3:.01
   f.step=(f.step+1)%f.route.length
  }
  if(f.delay>1||d<2.8)f.fig.node.rotation.y=turn(f.fig.node.rotation.y,Math.atan2(f.x-who().x,f.z-who().z),6,dt)
  if(abs(local(f.place,f).z-7.15)<1.9&&abs(local(f.place,f).x)<1.5){
   f.place.visit=time+.62
  }
  if(d<48){
   const fall=clamp(min(3.5-f.down,f.down)*4)
   f.fig.node.rotation.z=fall*1.49
   f.fig.node.position.set(f.x,.18*fall,f.z)
   animateHuman(f.fig,speed,dt)
   if(d<9)expression(f,f.delay>2&&sin(time+f.id)>.15,f.irritated>0)
  }
 }
}
function talkVoice(text,f){
 if(!data.sound||!window.speechSynthesis)return
 const u=new SpeechSynthesisUtterance(translate(text))
 u.pitch=f&&f.id%3===2?1.1:.88;u.lang=data.lang==='en'?'en-US':'ru-RU';u.volume=.71
 speechSynthesis.cancel();speechSynthesis.speak(u)
}
function pushPerson(){
 if(held||mode!=='game')return
 let f=nearPerson(2.12)
 if(!f)return notify('Подойди ближе')
 f.down=1.3;f.irritated=31;f.delay=1.4
 const n=max(.2,dist(hero,f))
 f.vx=(f.x-hero.x)/n*7;f.vz=(f.z-hero.z)/n*7
 data.friends[f.id]=-2;offence(1);notify(f.name+' • Эй, поосторожнее!');beep(160,.11,.21,73)
}
let navCache=null
function navigation(p,q){
 if(!navCache||q!==navCache.q||dist(p,navCache)>14)navCache={x:p.x,z:p.z,q,path:pathTo(p,q)}
 return dist(p,q)<42?[q]:navCache.path
}
