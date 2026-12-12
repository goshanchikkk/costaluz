// Runs in memory in a dedicated Playwright page. Not included in the release build.
async function regression(){
 const results=[]
 function expect(ok,label){if(!ok)throw Error(label);results.push(label)}
 const steps=(n,dt=.01)=>{for(let j=0;j<n;j++)tick(dt)}
 show('game');tick(.01)
 expect(context()?.obj===heroCar,'first interaction')
 for(let h of houses){
  reset();Object.assign(hero,at(h,0,h.D+2));cameraTurn=h.rot;keys={KeyW:true}
  steps(164)
  if(inside!==h)throw Error('entry '+h.id)
  keys={KeyS:true};steps(164);keys={}
  if(inside)throw Error('exit '+h.id)
 }
 expect(houses.length===103,'103 round trips')
 reset();Object.assign(hero,at(marina,-6.11,marina.D-7.13-1.81));entryTick(.1)
 act();steps(250);expect(floorY===3.42,'lift up');act();steps(250);expect(floorY===0,'lift down')
 Object.assign(hero,at(marina,6.11,marina.D-7.13+3.4));entryTick(.1);cameraTurn=marina.rot;keys={KeyW:true}
 steps(270);keys={};expect(floorY===3.42,'stairs')
 reset()
 data.chapter=0
 call(2);expect(mode==='scene','cinematic');finishScene()
 const f=folks[2]
 Object.assign(hero,{x:f.x+.1,z:f.z+1});entryTick(.1);chat(f)
 answer('express');finishScene()
 expect(data.chapter===2&&focusPoint===aurora,'Lia and GPS')
 Object.assign(hero,at(aurora,0,aurora.D-5.8));entryTick(.1);act()
 const amount=data.cash
 for(const n of trial.sequence)playNote(n)
 prize(1);finishScene()
 expect(data.chapter===3&&stars===3&&data.cash-amount===1800,'prism')
 reset();getIn(heroCar)
 Object.assign(held,at(marina,0,marina.D+5));tick(.01)
 expect(data.chapter===4,'express')
 Object.assign(held,{x:144,z:-184});tick(.01)
 expect(data.chapter===5&&mode==='scene','free roam')
 finishScene();reset();data.chapter=3;data.branch='arena';stars=0
 Object.assign(hero,storyPoint());tick(.01)
 for(let i=0;i<1400;i++){tick(.01);if(battle&&i%90===0)burst()}
 expect(data.chapter===4&&!battle,'arena')
 stars=0;offence(7);expect(stars===5,'stars capped')
 for(let j=0;j<85;j++)police(1)
 expect(stars===0,'pursuit decay')
 reset();data.chapter=5;Object.assign(f,{x:135.2,z:50.4,down:0,delay:5});stars=0
 Object.assign(hero,{x:f.x+.3,z:f.z+.5});entryTick(.1);pushPerson()
 expect(stars===1&&f.down>0,'reaction')
 f.down=0;getIn(heroCar);Object.assign(held,{x:f.x,z:f.z,speed:8});citizens(.01)
 expect(f.down>0&&stars===3,'car collision')
 getOut();reset()
 climate=2;clockStep(0);expect(rain>.9,'rain')
 climate=0;clockStep(0);expect(rain<.01,'clear')
 show('phone');app('bank')
 const total=data.cash
 action('deposit');expect(data.bank===100,'deposit');action('withdraw');expect(total===data.cash,'withdraw')
 app('homes');action('home:0');expect(data.properties.includes(villas[0].id),'home')
 show('phone');app('cars');action('car:3');expect(data.vehicles.includes(3)&&focusPoint===garage[3],'garage')
 show('phone');app('avatar');action('pick:5');expect(player===avatars.get(5),'character')
 show('game');render()
 expect(!lastCull||houses.some(h=>h.occluded),'occlusion')
 reset();data.hp=42;Object.assign(hero,at(homeCafe,0,homeCafe.D-9.3));entryTick(.1)
 act();expect(data.hp===82,'restaurant')
 reset();getIn(heroCar);pov=true;render();expect(!$('driver').hidden,'cockpit')
 const c=held;dent(c,.45)
 expect(c.original&&c.damage>=.45,'deformation')
 dent(c,0,true);expect(c.damage===0,'repair')
 getOut();reset()
 const speedTest=w=>{
  Object.assign(heroCar,{x:-416,z:90,yaw:0,speed:0});getIn(heroCar)
  climate=w;clockStep(0);keys={KeyW:true};steps(120)
  const speed=held.speed;keys={};getOut();return speed
 }
 expect(speedTest(0)>speedTest(2),'wet traction')
 const pad={axes:[.5,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 pollPad();expect(analog.x===.5,'pad movement')
 pad.buttons[3].pressed=true;pollPad();expect(mode==='phone','pad phone')
 window.regression=results
}
await regression()
