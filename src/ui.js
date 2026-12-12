let tabs=['Куртки','Краска авто','Улучшения'],tab=0,previous='menu',lastMode='menu',lastMessage='',mouseDrag=false
const catalog=[
 [['scarlet','Алая',0,0xcf2819],['ocean','Океан',180,0x098491],['midnight','Графит',210,0x263244],['peach','Манго',250,0xff963a],['white','Жемчуг',310,0xfff1de]],
 [['stock','Заводская',0,0x8e99a5],['cyan','Лагуна',220,0x00bccb],['orange','Закат',270,0xff7816],['berry','Фуксия',300,0xd31760],['stone','Обсидиан',350,0x191b21]],
 [['runner','Кроссовки',480,0x126756,'Спринт быстрее на 31 %'],['power','Спортпакет',750,0x7d482a,'Разгон и скорость авто +23 %']]
]
function applyPaint(){
 let sw=catalog[0].find(i=>i[0]===data.wear)
 coatMat.color.set(sw?.[3]||0xcf2819)
 if(held)paintCar(held,data.paint==='stock'?held.baseColor:catalog[1].find(i=>i[0]===data.paint)?.[3]||held.baseColor)
}
function money(n){return n.toLocaleString('ru-RU')+' $'}
function zone(o){
 if(inside)return inside.name+' · '+inside.kind
 return o.x<-446?lang('Горы Сьерра','Sierra hills'):o.x<-320&&o.z<-80?lang('Промзона','Industrial park'):o.z>155?lang('Сады Мар','Mar gardens'):o.z<-216?lang('Финансовый район','Financial district'):o.x>156?'Пляж Дорадо':o.x>118?'Набережная':o.z<-80?'Северный берег':o.x<-83?'Старый порт':o.z>72?'Южный квартал':o.x>0?'Центр':'Парк Лус'
}
const mapBase=document.createElement('canvas');mapBase.width=mapBase.height=1000
function drawBase(){
 let c=mapBase.getContext('2d');c.scale(1000/850,1000/850);c.translate(630,425)
 c.fillStyle='#175165';c.fillRect(-630,-425,850,850)
 c.fillStyle='#38665d';c.fillRect(-615,-385,815,770)
 c.fillStyle='#6b7882';c.fillRect(-157,-156,314,313);c.fillRect(-157,-385,314,171)
 c.fillStyle='#b79869';c.fillRect(157,-385,44,770)
 c.fillStyle='#175165';c.fillRect(-157,-214,370,57)
 for(let z of [-96,8,104])c.fillRect(194,z-3,32,6)
 for(let r of routes){c.strokeStyle='#c2c7c7';c.lineWidth=r.width;c.beginPath();c.moveTo(r.x,r.z);c.lineTo(r.X,r.Z);c.stroke()}
 c.fillStyle='#4b4a57';for(let h of houses)c.fillRect(h.cx-h.W,h.cz-h.D,h.w,h.d)
 for(let o of parks){c.fillStyle='#41836a';c.fillRect(o.x-26,o.z-26,52,52);c.fillStyle='#85b294';c.fillRect(o.x-25,o.z-3,50,6);c.fillRect(o.x-3,o.z-25,6,50)}
 c.fillStyle='#243442';for(let o of solids)if(o.kind==='wall')c.fillRect(o.x-o.w,o.z-o.d,o.w*2,o.d*2)
}
drawBase()
function mapDraw(el,large=false){
 let c=el.getContext('2d'),n=el.width,playerPos=who(),rot=large?0:cameraTurn,k=n/(large?850:132)
 c.save();c.fillStyle='#175165';c.fillRect(0,0,n,n);c.translate(n/2,n/2);c.rotate(rot);c.scale(k,k);c.translate(large?205:-playerPos.x,large?0:-playerPos.z)
 c.drawImage(mapBase,-630,-425,850,850)
 function dot(p,col,r,edge='#172534',line=.61){
 c.beginPath();c.arc(p.x,p.z,r,0,TAU);c.strokeStyle=edge;c.lineWidth=line;c.fillStyle=col;c.fill();if(line)c.stroke()
 }
 for(let h of houses)dot(h,h.bank?'#ffd36a':data.visited.includes(h.id)?'#44877a':'#ebf1d9',h.bank?5:large?2.54:1.04)
 for(let p of pickups)if(p.p.visible){c.save();c.translate(p.x,p.z);c.rotate(pi/4);c.fillStyle='#ffcb53';c.strokeStyle='#7b4e14';c.lineWidth=.68;let r=large?2.945:1.741;c.fillRect(-r,-r,r*2,r*2);c.strokeRect(-r,-r,r*2,r*2);c.restore()}
 for(let car of autos)if(!car.route&&car!==held){
  c.save();c.translate(car.x,car.z);c.rotate(-car.yaw);c.fillStyle='#d5efff';c.fillRect(-1.017,-2.16,2.034,4.32);c.restore()
 }
 let point=mission||focusPoint
 if(point){c.strokeStyle='#62ffd8';c.lineWidth=large?1.743:1.152;c.setLineDash([2.57,2.21]);c.beginPath();c.moveTo(playerPos.x,playerPos.z);for(let n of navigation(playerPos,point))c.lineTo(n.x,n.z);c.stroke();c.setLineDash([]);dot(point,'#62ffd8',large?5:3.58)}
 if(!large){
  c.save();c.translate(playerPos.x,playerPos.z-49.35);c.rotate(-rot);dot({x:0,z:0},'#172533',5.484,'#ffffffaa',.49)
  c.fillStyle='#fff';c.textAlign='center';c.font='700 7px manrope';c.fillText('С',0,2.542);c.restore()
 }
 c.translate(playerPos.x,playerPos.z);c.rotate(-(inside?0:held?held.yaw:hero.dir))
 if(large)c.scale(1.626,1.626)
 c.beginPath();c.moveTo(0,-6.02);c.lineTo(-4.4,4.18);c.lineTo(0,2.58);c.lineTo(4.4,4.18);c.closePath()
 c.fillStyle='#fff9ed';c.fill();c.strokeStyle='#0f3244';c.lineWidth=.943;c.stroke();c.restore()
}
const setHtml=(id,html)=>{let el=$(id);if(el.dataset.value!==html){el.innerHTML=html;el.dataset.value=html}}
function drawHUD(){
 updateControls()
 $('clock').textContent=timeLabel()
 $('wanted').textContent='★'.repeat(stars)+'☆'.repeat(5-stars)
 $('hp').style.width=data.hp+'%'
 let action=context(),now=who(),point=mission||focusPoint,k=!!held
 $('balance').textContent=money(data.cash);$('coins').textContent='◆  '+data.found.length+' / '+pickups.length
 $('prompt').hidden=!action
 if(action)setHtml('prompt','<kbd>E</kbd>'+action.msg)
 $('location').textContent=zone(now)
 $('minimap').hidden=!!inside
 if(!inside)mapDraw($('minimap'))
 $('speed').hidden=!k
 $('driver').hidden=!k||!pov
 if(k&&pov){
  $('wheel').style.transform='rotate('+round(held.steer*87)+'deg)'
  $('dials').textContent=(held.speed<-.3?'R':'D')+'   /   '+round(abs(held.speed)*3.6)+'  km/h'
 }
 if(k){
 $('dashboard').textContent=(signalDir<0?'◀ ':signalDir>0?'▶ ':'')+round(900+abs(held.speed)*134)+' RPM   /   '+round(100-held.damage*100)+' %'
 $('vname').textContent=held.model.name+'  /  '+(held.speed<-1?'R':held.speed>1?'D':'N')
 $('kph').textContent=round(abs(held.speed)*3.6)
 $('speedfill').style.width=clamp(abs(held.speed)/held.model.top)*100+'%'
 }
 $('tip').hidden=k||tips<0&&!inside
 if(!k)setHtml('tip',inside?'<kbd>Q</kbd> Найти выход &nbsp; <kbd>B</kbd> Покупки':'<kbd>WASD</kbd> Идти &nbsp; <kbd>Shift</kbd> Бежать<br><kbd>↔</kbd> Камера &nbsp; <kbd>H</kbd> Управление')
 $('compass').hidden=!!inside||!point
 if(point&&!inside){$('meters').textContent=round(dist(point,now))+' м';$('north').style.transform='rotate('+(Math.atan2(point.x-now.x,now.z-point.z)+cameraTurn)+'rad)'}
 setHtml('nav',inside?'<b>'+inside.name+'</b><small>'+data.visited.length+' из '+houses.length+' зданий открыто</small>':mission?'<b>Доставка • '+esc(mission.name)+'</b><small>'+money(mission.reward)+' &nbsp; / &nbsp; J — отменить</small>':focusPoint?'<b>Метка на карте</b><small>M — изменить метку</small>':k&&tips>0?'<b>'+held.model.name+'</b><small>W / S &nbsp; Газ и тормоз &nbsp; • &nbsp; Пробел &nbsp; Занос</small>':'<b>J &nbsp; Взять доставку</b><small>M &nbsp; Карта &nbsp; / &nbsp; B &nbsp; Магазин &nbsp; / &nbsp; Esc &nbsp; Меню</small>')
 if(battle)setHtml('nav','<b>✦ G &nbsp; '+lang('Импульс','Pulse')+'  ·  '+drones.filter(d=>d.visible).length+' / 3</b><small>'+drones.map(d=>'◆'.repeat(d.life)).join(' / ')+'</small>')
 else if(!inside&&!mission)setHtml('nav','<b>T &nbsp; '+lang('Телефон','Phone')+'   ·   '+chapters[data.chapter]+'</b><small>M &nbsp; Карта &nbsp; / &nbsp; B &nbsp; Магазин &nbsp; / &nbsp; Esc &nbsp; Меню</small>')
 $('toast').classList.toggle('show',toastTimer>0)
}
const qa=['Низкие','Средние','Высокие','Ультра']
function info(){
 $('quality').textContent='Графика · '+qa[data.q]
 $('sound').textContent='Звук · '+(data.sound?'Вкл':'Выкл')
}
function settings(k){
 if(k==='quality'){data.q=(data.q+1)%4;resize()}
 else if(k==='sound'){data.sound=!data.sound;if(data.sound){soundInit();audio?.resume();beep()}if(bus)bus.gain.value=data.sound?.29:0}
 else if(k==='full'){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{})}catch{}}
 info();save()
 if(mode==='pause')content('pause')
}
function shop(){
 let used=tab===0?data.wear:data.paint
 $('panel').innerHTML='<p>На счету &nbsp; <strong>'+money(data.cash)+'</strong> &nbsp; · &nbsp; Только игровые деньги</p><div id="tabs">'+tabs.map((s,i)=>'<button data-tab="'+i+'" class="'+(i===tab?'on':'')+'">'+s+'</button>').join('')+'</div>'+
 catalog[tab].map(([id,name,cost,col,sub],i)=>{
 let chosen=tab===2?owned(id):id===used
 return '<div class="goods"><i style="background:#'+col.toString(16).padStart(6,'0')+'">'+(tab===2?'↑':'')+'</i><div>'+name+(sub?'<small>'+sub+'</small>':'')+'</div><button class="smallbtn '+(chosen?'using':'')+'" data-buy="'+i+'">'+(chosen?(tab===2?'Куплено':'Выбрано'):owned(id)?'Выбрать':money(cost))+'</button></div>'
 }).join('')+'<div id="storeInfo">'+(lastMessage||(tab===1?'Выбранная краска наносится при посадке в машину.':'За новые места, жетоны и доставки начисляются деньги.'))+'</div>'
}
function buy(i){
 let [id,name,cost]=catalog[tab][i]
 if(!owned(id)){
  if(data.cash<cost){lastMessage='Не хватает '+money(cost-data.cash)+'. Можно взять доставку клавишей J.';shop();return}
  data.cash-=cost;data.owned.push(id);lastMessage='Покупка • '+name+'   − '+money(cost)
 }else lastMessage='Выбрано • '+name
 if(tab===0)data.wear=id;else if(tab===1)data.paint=id
 applyPaint();save();shop();beep(499,.25,.256,811);dirty=true
}
function content(name){
 $('modal').dataset.page=name
 $('title').textContent=({pause:'Пауза',shop:'Магазин',map:'Карта острова',help:'Управление'})[name]
 let el=$('panel')
 if(name==='phone'){app();return}
 if(name==='shop')shop()
 if(name==='pause')el.innerHTML='<p>'+zone(who())+' &nbsp; · &nbsp; Открыто '+data.visited.length+' / '+houses.length+' &nbsp; · &nbsp; Доставок '+data.jobs+'</p><div class="grid"><button class="primary wide" data-do="game">Продолжить <span>→</span></button><button class="option" data-do="phone">Телефон <kbd>T</kbd></button><button class="option" data-open="settings">Настройки</button><button class="option" data-do="map">Карта <kbd>M</kbd></button><button class="option" data-do="shop">Магазин <kbd>B</kbd></button><button class="option" data-do="help">Управление <kbd>H</kbd></button><button class="option" data-do="reset">К началу <kbd>R</kbd></button><button class="option wide" data-do="photo">Фоторежим <kbd>V</kbd></button><button class="smallbtn" data-do="quality">Графика · '+qa[data.q]+'</button><button class="smallbtn" data-do="sound">Звук · '+(data.sound?'Вкл':'Выкл')+'</button><button class="smallbtn" data-do="full">На весь экран</button><button class="smallbtn" data-do="share">Поделиться игрой</button></div><p><button data-open="avatar">Персонаж</button>  ·  <button data-action="logout">Выйти из аккаунта</button></p>'
 if(name==='help'){
 let h=[['Идти или ехать','W A S D'],['Повернуть камеру пешком','← →'],['Бег','Shift'],['Прыжок или ручной тормоз','Пробел'],['За руль, разговор, действие','E / F'],['Повернуться к выходу','Q'],['Телефон и задания','T'],['Толкнуть','X'],['Импульс на арене','G'],['Сменить вид','N'],['Поворотники','[ / ]'],['Радио','L'],['Сигнал автомобиля','C'],['Карта и магазин','M / B'],['Взять или отменить доставку','J'],['Фоторежим и сохранение снимка','V / Enter'],['Скрыть или вернуть интерфейс','U'],['Вернуться на набережную','R'],['Пауза или закрыть меню','Esc / P']]
 el.innerHTML='<p>Удерживай левую кнопку мыши и двигай мышь, чтобы осмотреться. Клавиши работают и с русской раскладкой.</p><div style="margin:14px 0">'+h.map(([k,a])=>'<div class="hint">'+k+'<kbd>'+a+'</kbd></div>').join('')+'</div><p>У входов горит бирюзовая полоска. За первое посещение каждого здания начисляется <strong>75 $</strong>, за жетон — от <strong>200 $</strong>.</p>'
 }
 if(name==='map'){
 el.innerHTML='<div id="maps"><canvas width="1050" height="1050" id="fullmap"></canvas><div id="mapinfo"><strong>▲ &nbsp; Вы здесь</strong><span>◆ &nbsp; Жетоны '+data.found.length+' / 12</span><div>• &nbsp; Входы '+data.visited.length+' / '+houses.length+'</div><div>▯ &nbsp; Машины</div><small>'+(mission?'Цель доставки отмечена на карте. Нажми J в игре, чтобы отменить заказ.':'Нажми на дорогу или здание, чтобы поставить метку.')+'</small><button class="smallbtn" data-do="unpin">'+(mission?'Отменить заказ':'Убрать метку')+'</button><button class="smallbtn" data-do="game">В игру →</button></div></div>'
 mapDraw($('fullmap'),true)
 $('fullmap').onclick=e=>{
 if(mission)return
 let r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*850-630,z=(e.clientY-r.top)/r.height*850-425
 x=clamp(x,-611,198);z=clamp(z,-382,382)
 let h=houses.find(h=>abs(h.cx-x)<11.6&&abs(h.cz-z)<11.6)
 focusPoint=h?{x:h.x+h.dx*2.087,z:h.z+h.dz*2.087}:{x,z}
 mapDraw(e.target,true);beep()
 }
 }
}
function show(next){
 const was=mode;if(next===was)return
 if(next==='phone'&&['game','pause'].includes(was))phoneOrigin=was
 if(['chat','call'].includes(was)){speaker=null;window.speechSynthesis?.cancel()}
 mode=next;keys={};mouseDrag=false;resetStick();updateControls()
 if(was==='game'&&next==='pause')save()
 if(next==='help'||next==='map'||next==='shop'){previous=was;lastMessage=''}
 if(next==='pause')previous='game'
 $('save').hidden=mode!=='menu'||!location.protocol.startsWith('http');$('front').hidden=mode!=='menu';$('hud').hidden=mode!=='game'||cleanFrame;$('overlay').hidden=mode==='menu'||mode==='game'
 if(!$('overlay').hidden){content(next);$('modal').scrollTop=0}
 if(mode==='game'){soundInit();audio?.resume();if(was==='menu'){beep(360,.36,.19,770);notify(zone(who())+' • Коста-Лус')}}
 document.activeElement?.blur();updateSound();dirty=true
}
function back(){
 if(mode==='menu')return
 if(mode==='scene')return finishScene()
 if(mode==='photo')return toggleStudio()
 if(mode==='trial')trial=null
 if(mode==='phone'&&appName!=='home')return app()
 show(mode==='game'?'pause':mode==='phone'?phoneOrigin:['pause','chat','call','trial'].includes(mode)?'game':previous)
}
$('skip').onclick=finishScene
$('panel').onclick=e=>{
 let b=e.target.closest('button');if(!b)return
 let d=b.dataset
 if(d.app)return app(d.app)
 if(d.open){show('phone');app(d.open);return}
 if(d.action)return action(d.action)
 if(d.answer)return answer(d.answer)
 if(d.note!=null)return playNote(+d.note)
 if(d.prize!=null)return prize(+d.prize)
 if(d.tab!=null){tab=+d.tab;lastMessage='';shop();return}
 if(d.buy!=null){buy(+d.buy);return}
 let k=d.do
 if(k==='share')shareGame()
 else if(k==='photo')toggleStudio()
 else if(['quality','sound','full'].includes(k))settings(k)
 else if(k==='reset'){reset();show('game')}
 else if(k==='unpin'){focusPoint=mission=null;content('map')}
 else if(k)show(k)
}
$('close').onclick=back;$('help').onclick=()=>show('help');$('launch').onclick=()=>show('game')
for(let id of ['quality','sound','full'])$(id).onclick=()=>settings(id)
addEventListener('keydown',e=>{
 if(dialog.open)return
 let c=e.code;if(e.ctrlKey||e.altKey||e.metaKey)return
 if(mode==='scene'&&['Escape','Space','Enter'].includes(c)){finishScene();return}
 if(c==='KeyT'&&!e.repeat&&['game','phone'].includes(mode)){show(mode==='phone'?'game':'phone');return}
 if(mode==='photo'){
  if(c==='Escape'||c==='KeyV'||c==='KeyP'){e.preventDefault();if(!e.repeat)toggleStudio()}
  if(c==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)snapshot()}
  return
 }
 if(c==='KeyV'&&(mode==='game'||mode==='pause')){e.preventDefault();if(!e.repeat)toggleStudio();return}
 if(c==='Escape'||c==='KeyP'){if(!e.repeat)back();return}
 if(mode==='menu'){if(c==='Enter'&&document.activeElement===document.body)show('game');if(c==='KeyH')show('help');return}
 if(mode!=='game'){
  if(!e.repeat&&((mode==='shop'&&c==='KeyB')||(mode==='help'&&c==='KeyH')||(mode==='map'&&c==='KeyM')))back()
  return
 }
 e.preventDefault();keys[c]=true;if(e.repeat)return
 if(c==='KeyH')show('help')
 if(c==='KeyB')show('shop')
 if(c==='KeyM')show('map')
 if(c==='KeyU'){flipHUD();updateControls()}
 if(c==='KeyX')pushPerson()
 if(c==='KeyG')burst()
 if(c==='KeyN')pov=!pov
 if(c==='KeyL'){data.radio=(data.radio+1)%3;notify(['Radio Off','Costa FM','Pulse 92'][data.radio])}
 if(held&&c.startsWith('Bracket')){const dir=c==='BracketLeft'?-1:1;signalDir=dir===signalDir?0:dir}
 if(c==='KeyJ'){if(inside)notify('Выйди из здания, чтобы взять доставку');else setTarget()}
 if(c==='KeyR')reset()
 if(c==='KeyE'||c==='KeyF')act()
 if(c==='KeyQ'&&inside){let h=inside;cameraTurn=Math.atan2(hero.x-h.x,hero.z-h.z);notify('Выход • '+round(dist(hero,h))+' м')}
 if(c==='KeyC'&&held){beep(370,.337,.17,363,0,'square');beep(474,.336,.162,468,0,'square')}
 if(c==='Space'&&!held&&hero.h<.007)hero.vy=5.96
})
addEventListener('keyup',e=>delete keys[e.code])
addEventListener('blur',()=>{keys={};mouseDrag=false;if(mode==='game')show('pause')})
function reflect(){
 for(let o of autos)o.p.visible=false
 for(let o of folks)o.fig.node.visible=false
 player.node.visible=false
 const target=new T.WebGLCubeRenderTarget(256,{type:hdrOK?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 let capture=new T.CubeCamera(.15,165,target),sh=renderer.shadowMap.enabled
 renderer.shadowMap.enabled=false;sky.scale.setScalar(.2);sky.position.copy(capture.position.set(139,1.3,53));capture.update(renderer,world)
 renderer.shadowMap.enabled=sh;sky.scale.setScalar(1)
 for(let m of [carPaint,carGlass,steel,shiny,glass,...facades,...autos.map(o=>o.paint)]){
  m.envMap=target.texture;m.needsUpdate=true
 }
 for(let o of autos)o.p.visible=true
 player.node.visible=true
}
reflect()
info();applyPaint();resumeData();setupLocale()
let prevFrame=performance.now()
function render(){
 syncScene();setCamera()
 expose()
 if(mode==='game'&&!cleanFrame)drawHUD()
 dirty=false
}
function frame(t){
 if(t-prevFrame+1<1000/data.fps){requestAnimationFrame(frame);return}
 elapsed=clamp((t-prevFrame)/1000,0,.108);prevFrame=t;pollPad()
 if(mode==='game'){
  let n=Math.ceil(elapsed/.014);for(let i=0;i<n;i++)tick(elapsed/n)
  updateSound();render()
 }else if(mode==='scene'){
  cutscene.t+=elapsed
  if(cutscene.t>=6)finishScene()
  render()
 }else if(mode==='chat'&&speaker){
  time+=elapsed;expression(speaker,true,attitude(speaker)<0);render()
 }else if(mode==='trial'&&trial&&!trial.win){
  const remaining=trial.expires-t
  if(remaining<=0)playNote(-1)
  else $('timer').textContent=Math.ceil(remaining/1000)+' s'
 }else if(dirty)render()
 requestAnimationFrame(frame)
}
render()
$('load').hidden=true;$('front').hidden=false;$('save').hidden=!location.protocol.startsWith('http')
requestAnimationFrame(frame)
