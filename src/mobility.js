let pov=!!data.pov,signalDir=0,strobe=0
const beams=new T.SpotLight(0xffe6c3,0,45,.49,.73,1.56)
world.add(beams,beams.target)
const patrols=[]
for(let j=0;j<3;j++){
 let pos=[[-72,144],[72,-144],[-288,0]][j]
 const c=addCar(pos[0]+2,pos[1],0,j===2?1:2,0x263345)
 c.police=true
 const h=c.model.roof,b=new Batch()
 b.box(plain,0xf2f2eb,0,h+.053,.1,1.35,.067,.25)
 for(let s of [-1,1]){
  b.box(lit,s>0?0x218bff:0xff312c,s*.391,h+.123,.1,.602,.119,.23)
  b.plane(lettering('CIVIL','#efeee3','#1c3246'),0xffffff,s*c.model.wide*.502,.606,0,1.44,.373,s*pi/2)
 }
 b.finish(c.p,false)
 c.flashes=[sprite(c.p,-.4,h+.21,.1,4,0xff293a),sprite(c.p,.4,h+.21,.1,4,0x1660ff)]
 c.patrolId=j;patrols.push(c)
}
for(const c of autos){
 c.damage=0;c.lights=[];c.bounce=c.tilt=c.spring=0
 for(let s of [-1,1]){
   const x=c.model.wide*.389
   for(let z of [-1,1])c.lights.push({s,o:sprite(c.hi,x*s,c.model.roof*.5,(c.model.len/2+.102)*z,1.05,0xff950a,.01)})
 }
}
function dent(c,value,reset=false){
 c.damage=reset?0:clamp(c.damage+value)
 const m=c.hi.children.find(o=>o.material===c.paint)
 if(!m)return
 if(!c.original){c.original=m.geometry;m.geometry=m.geometry.clone()}
 const src=c.original.attributes.position,dst=m.geometry.attributes.position
 for(let i=0;i<dst.count;i++){
  const z=src.getZ(i),x=src.getX(i)
  const k=clamp((-z-c.model.len*.25)*1.3)*c.damage
  dst.setXYZ(i,x*(1-.067*k),src.getY(i)+k*(.09+.084*cos(13*x)),z+k*(.31+.108*cos(x*8)))
 }
 dst.needsUpdate=true;m.geometry.computeVertexNormals()
}
function suspension(c,dt,accel){
 const surface=clamp((-c.x-433)/20),speed=abs(c.speed)
 const roadLift=(sin(c.x*2+c.z*2)+.55*sin(c.z*6.43))*(.007+surface*.071)*clamp(speed/4)
 c.spring+=((roadLift-c.bounce)*143-c.spring*14)*dt
 c.bounce+=c.spring*dt;c.tilt=smooth(c.tilt,clamp(accel*.003,-.069,.048),6,dt)
 c.hi.position.y=c.bounce;c.hi.rotation.x=c.tilt
 for(let w of c.wheels)w.g.position.y=(carModels[c.t].r-c.bounce*.6)+w.dir*c.tilt*(c.model.len/2-.8)+roadLift*.49
}
function lights(){
 for(const c of autos)if(c.p.visible){
  for(const a of c.lights)a.o.visible=(c===held?signalDir===a.s:abs(c.steer)>.38&&Math.sign(c.steer)===-a.s)&&sin(time*10)>0
  for(const a of c.lights)a.o.material.opacity=.95
  if(c.flashes)c.flashes.forEach((f,i)=>f.visible=c!==held&&stars>0&&(sin(time*17)>0?1:0)===i)
 }
 beams.intensity=held&&held.damage<.94?46+darkness*93+cloud*86:0
 if(held){
  let x=held.x,z=held.z,a=held.yaw
  beams.position.set(x-2*sin(a),floorY+.73,z-2*cos(a));beams.target.position.set(x-20*sin(a),floorY-.69,z-20*cos(a))
 }
}
function interiorCam(){
 if(!pov||mode!=='game')return
 let p=who(),a=held?held.yaw:cameraTurn,y=floorY+(held?1.12:1.64+hero.h),pitch=held?.075:tilt-.135
 if(held)held.p.visible=false;else player.node.visible=false
 cam.position.set(p.x,y,p.z)
 cam.lookAt(p.x-sin(a),y-Math.tan(pitch),p.z-cos(a));cam.fov=held?74:77
}
function audioMix(){
 if(!audio||!fx.motor)return
 if(!fx.song){
   fx.song=audio.createGain();fx.song.connect(bus);fx.song.gain.value=.12
   fx.wind=audio.createGain();fx.wind.connect(bus)
   let noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
   noise.buffer=fx.surfSource.buffer;noise.loop=true;noise.connect(filter);filter.connect(fx.wind);filter.frequency.value=4700;noise.start()
   fx.siren=audio.createOscillator();fx.pan=audio.createPanner();fx.pan.distanceModel='inverse';fx.pan.refDistance=8
   fx.alert=audio.createGain();fx.alert.gain.value=0
   fx.siren.connect(fx.alert);fx.alert.connect(fx.pan);fx.pan.connect(bus);fx.siren.start()
 }
 const on=data.sound&&mode==='game',now=audio.currentTime
 fx.wind.gain.setTargetAtTime(on&&!inside?.009+.17*rain:0,now,.18)
 fx.alert.gain.setTargetAtTime(on&&stars?.058:0,now,.1)
 fx.siren.frequency.value=560+225*sin(time*6)
 let pt=patrols.find(c=>c!==held),p=who(),x=pt.x-p.x,z=pt.z-p.z
 fx.pan.setPosition(x*cos(cameraTurn)-z*sin(cameraTurn),0,z*cos(cameraTurn)+x*sin(cameraTurn))
 if(!fx.street){
  fx.street=audio.createOscillator();fx.hum=audio.createGain();fx.streetPan=audio.createPanner()
  fx.street.type='triangle';fx.street.connect(fx.hum);fx.hum.connect(fx.streetPan);fx.streetPan.connect(bus)
  fx.streetPan.refDistance=4;fx.hum.gain.value=0;fx.street.start()
 }
 let passing=null,near=42
 for(let c of autos)if(c!==held&&c.route&&dist(c,p)<near){near=dist(c,p);passing=c}
 if(passing){
  let dx=passing.x-p.x,dz=passing.z-p.z
  fx.streetPan.setPosition(dx*cos(cameraTurn)-dz*sin(cameraTurn),0,dz*cos(cameraTurn)+dx*sin(cameraTurn))
  fx.street.frequency.setTargetAtTime(58+abs(passing.speed)*5,now,.08)
 }
 fx.hum.gain.setTargetAtTime(on&&!inside&&passing?.072:0,now,.23)
 if(!on||!data.radio||now<(fx.nextBeat||0))return
 const b=fx.beat=((fx.beat||0)+1)%32,s=data.radio===1
 fx.nextBeat=now+(s?.23:.173)
 function note(hz,v,span,wave){
  const tone=audio.createOscillator(),level=audio.createGain()
  tone.type=wave;tone.frequency.value=hz;tone.connect(level);level.connect(fx.song)
  level.gain.setValueAtTime(.001,now);level.gain.exponentialRampToValueAtTime(v,now+.017)
  level.gain.exponentialRampToValueAtTime(.001,now+span)
  tone.start();tone.stop(now+span+.03)
 }
 const root=(s?110:130.81)*pow(2,[0,-3,5,2][floor(b/8)]/12)
 if(b%4===0)note(root*.5,.92,.6,'sine')
 if(b%2===0||!s)note(root*pow(2,[12,15,19,22,10,19,17,7][b%8]/12),.34,.46,'triangle')
 if(b%4===2)note(179,.19,.09,'square')
}
