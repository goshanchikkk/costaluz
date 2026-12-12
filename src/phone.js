const gallery=[],portraits=[],avatars=new Map([[data.avatar,player]])
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function portrait(i){
 if(!portraits[i]){
  const buf=document.createElement('canvas'),img=tex.residents.image,w=img.width/6,h=img.height/5
  buf.width=120;buf.height=130
  buf.getContext('2d').drawImage(img,i%6*w,floor(i/6)*h,w,h,0,0,120,130)
  portraits[i]=buf.toDataURL('image/jpeg',.91)
 }
 return '<img class="portrait" src="'+portraits[i]+'" alt="">'
}
function rememberPhoto(c){
 const b=document.createElement('canvas')
 b.width=640;b.height=round(640*c.height/c.width)
 b.getContext('2d').drawImage(c,0,0,b.width,b.height)
 gallery.unshift(b.toDataURL('image/jpeg',.88));if(gallery.length>6)gallery.pop()
}
const apps=[
 ['contacts','Контакты','♙','#785bd6'],['calls','Звонки','☎','#1e9b78'],['messages','Сообщения','✉','#278dd4'],
 ['gps','Карта','➤','#197c85'],['photo','Камера','◎','#516480'],['bank','Банк','$','#217f52'],
 ['web','LuzNet','⊕','#3b72be'],['story','Задания','✦','#d88228'],['album','Галерея','▧','#de5776'],
 ['settings','Настройки','⚙','#535d73'],['cars','Машины','◉','#b83c4a'],['homes','Жильё','⌂','#9347be']
]
let appName='home',phoneOrigin='game'
const garage=types.map((_,i)=>autos.find(c=>c.t===i&&!c.police&&!c.route&&c!==heroCar))
const villas=houses.filter(h=>[17,21].includes(h.idx))
const priceOf=i=>[1200,980,810,640][i]
const buyLabel=(list,id,price,ownedText)=>list.includes(id)?ownedText:money(price)
const row=(what,text)=>'<button class="phoneRow" data-action="'+what+'">'+text+'<b>›</b></button>'
function app(next='home',msg=''){
 if(next==='gps'){show('map');return}
 if(next==='photo'){show('game');toggleStudio();return}
 appName=next
 let body='',label=apps.find(a=>a[0]===next)?.[1]||'Costa Luz'
 const balance='<p>'+money(data.cash)+'   ·   '+lang('Игровой баланс','Game wallet')+'</p>'
 const point=h=>row('gps:'+h.id,'<span>'+h.name+'<small>'+h.kind+' · '+round(dist(h,who()))+' м</small></span>')
 switch(next){
 case 'home':
  body='<div class="weather"><strong>'+timeLabel()+'</strong>'+weatherNames[weatherIndex()]+'  /  '+zone(who())+'</div><div class="launcher">'+apps.map(([a,l,i,c])=>'<button data-app="'+a+'"><i style="background:linear-gradient(145deg,'+c+',#ffffff30),'+c+'">'+i+'</i>'+l+'</button>').join('')+'</div>'
  break
 case 'contacts':case 'calls':
  body=(next==='calls'?(data.calls||[]):data.contacts).map(i=>row('call:'+i,portrait(i)+'<span>'+names[i]+'<small>'+folks[i].job+' · '+lang('Позвонить','Call')+'</small></span>')).join('')||row('contacts',lang('Мои контакты','My contacts'))
  break
 case 'messages':
  body=row('call:2',lang('Лия • Перезвонить','Lia • Call back'))+data.inbox.map(m=>'<p class="sms">'+esc(m)+'</p>').join('')
  break
 case 'bank':
  body=balance+'<h2>'+money(data.bank)+'</h2>'+row('deposit',lang('Внести','Deposit')+' 100 $')+row('withdraw',lang('Снять','Withdraw')+' 100 $')+houses.filter(h=>h.bank).map(point).join('')
  break
 case 'web':
  body='<p>luz://city   ·   '+weatherNames[weatherIndex()]+'   '+timeLabel()+'</p>'+row('cars','Costa Motor Club')+row('homes','Villa Luz')+houses.slice().sort((a,b)=>dist(a,who())-dist(b,who())).map(point).join('')
  break
 case 'story':
  body='<p>01  /  '+lang('Огни пролива','Channel lights')+'</p>'+row('chapter',chapters[data.chapter])+'<p>'+esc(data.inbox[0]||lang('Позвони Лии, чтобы начать','Call Lia to start'))+'</p>'+row('delivery',mission?lang('Отменить доставку','Cancel job'):lang('Взять доставку','Take courier job'))+row('arena',lang('Арена дронов','Drone arena'))+'<p>◆ '+data.badges.map(esc).join(' • ')+'</p>'
  break
 case 'album':
  body='<p>'+lang('Последние кадры этого сеанса','Recent shots this session')+'</p>'+gallery.map(src=>'<img class="preview" alt="Costa Luz" src="'+src+'">').join('')+row('photo','Камера')
  break
 case 'settings':
  body=row('lang','Язык / Language · '+data.lang.toUpperCase())+row('avatar',lang('Персонаж','Character'))+row('quality','Графика · '+qa[data.q])+row('fps','FPS · '+data.fps)+row('sound','Звук · '+(data.sound?'Вкл':'Выкл'))+row('radio',lang('Радио','Radio')+' · '+['Выкл','Costa FM','Pulse 92'][data.radio])+row('weather',lang('Погода','Weather')+' · '+(climate==='auto'?'Auto':weatherNames[climate]))+row('time',timeLabel()+'   +3 h')+row('view',lang('Камера','Camera')+' · '+(pov?'1P':'3P'))+row('sense',lang('Чувствительность','Sensitivity')+' ×'+data.sensitivity)+row('size',lang('Размер кнопок','Button size')+' ×'+data.scale)+row('flip',lang('Джойстик','Joystick')+' · '+(data.flip?'→':'←'))+row('logout',lang('Выйти из аккаунта','Sign out'))
  break
 case 'cars':
  body=balance+types.map((t,i)=>row('car:'+i,'<span>'+t.name+'<small>'+round(t.top*3.6)+' км/ч · '+buyLabel(data.vehicles,i,priceOf(i),lang('Вызвать','Deliver'))+'</small></span>')).join('')
  break
 case 'homes':
  body=balance+villas.map((h,i)=>row('home:'+i,'<span>'+h.name+' № '+h.id+'<small>'+buyLabel(data.properties,h.id,960+i*95,inside===h?lang('Отдых','Rest'):'GPS')+'</small></span>')).join('')
  break
 case 'avatar':
  label=lang('Персонаж','Character')
  body=[0,5,12,23].map((id,i)=>row('pick:'+id,(id?portrait(id):'<b>CL</b>')+['Río','Mar','Diego','Sol'][i]+(data.avatar===id?' ✓':''))).join('')
 }
 $('title').textContent=label
 $('panel').innerHTML=(msg?'<p class="sms">'+esc(msg)+'</p>':'')+body+(next!=='home'?'<button class="homebar" data-app="home">⌂   Costa Luz</button>':'')
 $('modal').scrollTop=0;dirty=true
}
function action(id){
 const [k,n]=id.split(':'),i=+n
 let msg=''
 const advance=(a,v)=>a[(a.indexOf(v)+1)%a.length]
 const poor=lang('Не хватает денег','Not enough funds')
 if(k==='call'){
  data.calls=[i,...(data.calls||[])].slice(0,12);save();call(i);return
 }
 if(k==='chapter')return trackChapter()
 if(k==='delivery'){show('game');setTarget();save();return}
 if(k==='arena'){show('game');arena();return}
 if(k==='photo'||k==='contacts'||k==='avatar'||k==='cars'||k==='homes')return app(k)
 if(k==='deposit'||k==='withdraw'){
  const amt=k==='deposit'?100:-100
  if(data.cash>=amt&&data.bank>=-amt){data.cash-=amt;data.bank+=amt;beep()}else msg=poor
 }
 if(k==='gps'||k==='home'){
  const h=k==='gps'?houses[i]:villas[i]
  if(k==='home'){
   if(!data.properties.includes(h.id)){
    let cost=960+i*95
    if(data.cash<cost)return app(appName,poor)
    data.cash-=cost;data.properties.push(h.id);badge('Дом у моря');save()
   }
   if(inside===h){hour=(hour+8)%24;clockStep(0);data.hp=100;save();show('game');notify(lang('Силы восстановлены','Rested'));return}
  }
  mission=null;focusPoint=h;show('game');return
 }
 if(k==='car'){
  const c=garage[i]
  if(!data.vehicles.includes(i)){
   if(data.cash<priceOf(i))return app(appName,poor)
   data.cash-=priceOf(i);data.vehicles.push(i);badge('Мой гараж');save()
  }
  if(inside||held)return app(appName,lang('Для подачи выйди на улицу пешком','Go outside on foot for delivery'))
  for(let n=0;n<28;n++){
   const a=n*2.39,r=4+n/3,p={x:hero.x+r*sin(a),z:hero.z+r*cos(a)}
   if(!collide(p,c)&&!houses.some(h=>abs(h.cx-p.x)<h.W+1&&abs(h.cz-p.z)<h.D+1)){
    Object.assign(c,p,{speed:0,slide:0});break
   }
  }
  show('game');focusPoint=c;mission=null;notify(c.model.name+'  ·  GPS');return
 }
 if(k==='logout')return save().then(logout)
 if(k==='pick'){
  player.node.visible=false
  if(!avatars.has(i))avatars.set(i,person(world,true,i))
  data.avatar=i;player=avatars.get(i)
 }
 if(k==='quality'||k==='sound')settings(k)
 if(k==='radio')data.radio=(data.radio+1)%3
 if(k==='time')hour=(hour+3)%24
 if(k==='weather')climate=advance(['auto',0,1,2,3],climate)
 if(k==='fps')data.fps=advance([30,45,60,90,120],data.fps)
 if(k==='view')pov=!pov
 if(k==='sense')data.sensitivity=advance([.5,.75,1,1.3,1.6,2],data.sensitivity)
 if(k==='size')data.scale=advance([.85,1,1.15,1.3],data.scale)
 if(k==='flip')data.flip=!data.flip
 if(k==='lang'){
  language=data.lang=data.lang==='ru'?'en':'ru'
  try{localStorage.setItem('costa.language',language)}catch{}
  translateUI()
 }
 if(k==='weather'||k==='time')clockStep(0)
 const r=$('modal').scrollTop
 save();app(appName,msg);$('modal').scrollTop=r
}
function resumeData(){
 const pos=data.location
 if(pos&&Number.isFinite(pos.x)&&Number.isFinite(pos.z)){
  Object.assign(hero,{x:pos.x,z:pos.z,dir:pos.dir,level:pos.height,lastX:pos.x,lastZ:pos.z})
  cameraTurn=pos.dir;entryTick(.31);collide(hero)
 }
 if(data.task)mission=data.task
 if(data.chapter)focusPoint=storyPoint()
 stars=data.stars||0
 onServerNews=r=>{
  for(let msg of r.news||[]){data.inbox.unshift(msg);notify(msg,6)}
  data.eventBonus=r.event?.bonus||0
  if(r.event&&r.event.id!==data.eventId){
   data.eventId=r.event.id;data.inbox.unshift(r.event.text+' · +'+r.event.bonus+' $');notify(data.inbox[0],6)
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
}
