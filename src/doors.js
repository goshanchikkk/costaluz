function at(h,x,z){
 return {x:h.cx+x*h.dz+z*h.dx,z:h.cz-x*h.dx+z*h.dz}
}
function local(h,p){
 const x=p.x-h.cx,z=p.z-h.cz
 return {x:x*h.dz-z*h.dx,z:x*h.dx+z*h.dz-h.D+7.13}
}
function rect(h,x,z,w,d,kind='wall'){
 let pt=at(h,x,z)
 if(abs(h.dx)>.5)[w,d]=[d,w]
 solid(pt.x,pt.z,w,d,kind)
 return solids.at(-1)
}
const roomLight=new T.PointLight(0xffddbe,0,20,1.66)
world.add(roomLight)
for(let h of houses){
 const {W,D}=h
 h.open=0;h.lift=0;h.liftTarget=0
 rect(h,0,-D+.1,h.w,.35)
 rect(h,0,D-14.11,16,.22)
 for(let s of [-1,1]){
  rect(h,(W-.12)*s,0,.26,h.d)
  rect(h,(W+1.14)*s*.5,D-.058,W-1.14,.36)
  rect(h,7.99*s,D-7.12,.2,14.18)
 }
 h.frame=rect(h,0,D+.03,2.32,.19,'door');h.frame.house=h
 h.staffPoint=at(h,1.25,D-6.02)
}
function moveDoor(h,t){
 h.open=clamp(t)
 for(let d of h.doors){
  let a=at(h,d.side*(.569+1.124*h.open),h.D+.083)
  d.node.position.set(a.x,0,a.z)
 }
}
function attachRoom(h){
 if(h.group)return
 const def=getRoom(h.idx),p=def.p.clone(),o=at(h,0,h.D-7.13)
 h.group=p;p.position.set(o.x,0,o.z);p.rotation.y=h.rot
 world.add(p)
 if(!h.fitted){
  for(const f of def.obstacles){
   const b=rect(h,f.x,f.z+h.D-7.13,f.w*2,f.d*2,'furniture')
   b.house=h
  }
  h.fitted=true
 }
 if(h.loft){
  h.pad=group(p,-6.11,0,-1.81)
  const b=new Batch();b.box(steel,0x776b66,0,-.021,0,2.65,.122,2.42)
  for(let s of [-1,1])b.box(lit,0xffd26f,s*1.22,.058,0,.08,.092,2.35)
  b.finish(h.pad,false)
 }
}
let floorY=0,ride=null,area=null
function entryTick(dt){
 const p=who()
 let nearest=null
 for(let h of houses){
  if(abs(p.x-h.x)>28||abs(p.z-h.z)>28){if(h.open)moveDoor(h,0);continue}
  const a=local(h,p)
  const nearby=!held&&abs(a.x)<2.67&&abs(a.z-7.19)<3.15
  const enter=!held&&abs(a.x)<8.05&&a.z<=7.17&&a.z>=-7.19
  if(nearby||enter){attachRoom(h);nearest=h}
  if(h.open||nearby||h.visit>time)moveDoor(h,h.open+dt*(nearby||h.visit>time?3.7:-1.97))
  if(enter)area=h
 }
 if(inside!==area){
  inside=area
  if(inside){
   if(!data.visited.includes(area.id)){data.visited.push(area.id);earn(75,'Новое место • '+area.name)}
   else notify(area.kind+' · '+area.name)
  }
 }
 area=null
 floorY=terrain(p.x,p.z)
 if(inside?.loft){
  const h=inside,a=local(h,hero)
  if(ride){
   const delta=h.liftTarget-h.lift
   h.lift+=clamp(delta,-1.72*dt,1.72*dt)
   if(abs(delta)<.01)ride=null
  }
  if(a.x>5&&a.z<3)floorY=clamp((3-a.z)/6)*3.42
  if(a.z<=-3)floorY=3.42
  if(abs(a.x+6.11)<1.33&&abs(a.z+1.81)<1.25){
    if(ride||h.lift>0&&hero.level>2)floorY=h.lift
    else h.lift=hero.level>2?3.42:0
  }
  if(abs(floorY-(hero.level||0))>.67&&!ride){
   hero.x=hero.lastX;hero.z=hero.lastZ;floorY=hero.level||0
  }
  h.pad.position.y=h.lift
 }
 hero.level=floorY
 if(nearest){
  const pos=at(nearest,0,nearest.D-6.53)
  roomLight.position.set(pos.x,3.32,pos.z)
 }
 roomLight.intensity=smooth(roomLight.intensity,nearest?38+sin(time*2)*.75:0,7,dt)
}
let lastCull
function zones(){
 const p=who(),range=[118,175,250,355][data.q]
 // A distant facade is hidden only when the opaque core of a nearer tower
 // covers its entire projected width and height in the current line of sight.
 if(!lastCull||dist(lastCull,p)>3.5||time-lastCull.time>.7){
  lastCull={x:p.x,z:p.z,time}
  const blocks=houses.filter(h=>dist(h,p)<71&&dist(h,p)>19&&h.H>14)
  for(const h of houses){
   h.occluded=false
   const x=h.cx-p.x,z=h.cz-p.z,d=hypot(x,z),r=hypot(h.W,h.D)+2
   if(d<70)continue
   for(const b of blocks){
    let u=b.cx-p.x,w=b.cz-p.z,t=(x*u+z*w)/d
    if(t<18||t>d-r-10)continue
    const radius=min(b.W,b.D)-2.5
    if(abs(x*w-z*u)/d+(r+4)*t/(d-r)+2<radius&&b.H>9+h.H*t/(d-r)){
      h.occluded=true;break
    }
   }
  }
 }
 for(let h of houses){
  let d=dist(h,p)
  for(let o of h.exterior)o.visible=(!h.occluded||mode==='scene')&&d<range+h.H*1.16
  for(let leaf of h.doors)leaf.node.visible=(!h.occluded||mode==='scene')&&d<range
  if(d<15)attachRoom(h)
  if(d>40&&h.group){world.remove(h.group);h.group=null;h.pad=null}
  if(h.group)h.group.visible=h===inside||d<16&&local(h,p).z>6
 }
 for(let w of woods)for(let o of w.items)o.visible=dist(w,p)<range+145
}
function specialRoom(){
 if(!inside)return null
 const a=local(inside,hero)
 if(inside.loft&&abs(a.x+6.11)<1.33&&abs(a.z+1.81)<1.25)return {type:'lift',msg:floorY>1?'Лифт · вниз':'Лифт · наверх'}
 if(inside.bank&&hypot(a.x,a.z+1)<3.7)return {type:'bank',msg:'Испытание «Призма»'}
 if([1,7,16].includes(inside.idx)&&a.z< -1.3&&abs(a.x)<3)return {type:'meal',msg:lang('Обед · 30 $ · +40 HP','Lunch · $30 · +40 HP')}
 if([2,8].includes(inside.idx)&&a.z<1)return {type:'dealer',msg:lang('Каталог машин','Car catalog')}
 if(inside.idx===13&&a.z< -1&&stars)return {type:'fine',msg:lang('Оплатить штраф','Pay fine')+' · '+stars*60+' $'}
 if(data.properties.includes(inside.id)&&a.z< -1.1)return {type:'rest',msg:lang('Отдых · 8 часов','Rest · 8 hours')}
 if(inside.idx===14)return {type:'repair',msg:'Мастерская · ремонт 80 $'}
 return null
}
function specialAct(c){
 if(c.type==='lift'){if(!ride){ride=inside;ride.liftTarget=floorY>1?0:3.42;beep()}return true}
 if(c.type==='dealer'){show('phone');app('cars');return true}
 if(c.type==='rest'){action('home:'+villas.indexOf(inside));return true}
 if(c.type==='meal'||c.type==='fine'){
  const cost=c.type==='meal'?30:stars*60
  if(data.cash<cost)notify(lang('Не хватает денег','Not enough money'))
  else{
   data.cash-=cost
   if(c.type==='fine'){stars=caught=0;notify('Розыск снят')}
   else{data.hp=min(100,data.hp+40);notify(lang('Приятного аппетита!','Enjoy your meal!'))}
   save();beep()
  }
  return true
 }
 if(c.type==='repair'){
  const target=autos.filter(v=>v.damage>0).sort((a,b)=>dist(hero,a)-dist(hero,b))[0]
  if(!target||dist(hero,target)>45)notify('Припаркуй повреждённую машину рядом')
  else if(data.cash>=80){data.cash-=80;dent(target,0,true);save();notify('Автомобиль восстановлен')}
  else notify('Не хватает денег')
  return true
 }
 if(c.type==='bank'){bankTrial();return true}
 if(c.type==='talk'){chat(c.obj);return true}
 return false
}
