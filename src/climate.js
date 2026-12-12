let hour=data.hour??18.36,climate=data.climate??'auto',rain=0,mist=0,cloud=0,darkness=0
const skyState={value:new T.Vector4(1,0,0,0)},drizzle=new T.BufferGeometry(),dropCount=1100
const drops=new T.BufferAttribute(new Float32Array(dropCount*6),3)
drizzle.setAttribute('position',drops)
const shower=new T.LineSegments(drizzle,new T.LineBasicMaterial({transparent:true,opacity:.32,depthWrite:false,color:0xbbd8f6}))
shower.frustumCulled=false;world.add(shower)
for(let i=0;i<dropCount;i++)drops.setXYZ(i*2,range(-16,16),range(0,14),range(-16,16))
const duskColor=color(0xf5a27a),dayColor=color(0xacc7dd),nightColor=color(0x142344),hazeColor=color(0x889aa9)
const envDirection=sky.material.uniforms.lightDir.value
sky.material.uniforms.climate=skyState
sky.material.fragmentShader='uniform vec4 climate;\n'+sky.material.fragmentShader
 .replace('vec2(u,v)','vec2(u+climate.w,v)')
 .replace(' gl_FragColor=vec4(c,1.);',[
 'float day=climate.x, night=climate.y, weather=climate.z;',
 'vec3 blue=mix(vec3(.74,.82,.92),vec3(.025,.205,.57),smoothstep(.0,.73,el))*(.42+cloud.b);',
 'c=mix(c,blue+vec3(9.)*(1.-smoothstep(.015,.021,a)),day);',
 'vec3 evening=mix(vec3(.071,.058,.094),vec3(.013,.029,.074),smoothstep(.0,.3,el))*(.58+cloud.b);',
 'float star=fract(sin(dot(floor(d.xy*651.),vec2(34.15,78.12)))*37965.);',
 'evening+=vec3(.75)*step(.9993,star)*smoothstep(.19,.62,el);',
 'c=mix(c,evening,night);',
 'c=mix(c,vec3(.147,.189,.249)*(.3+cloud.b*1.3)*(1.-night*.78),weather*.91);',
 'gl_FragColor=vec4(c,1.);'].join('\n'))
const oceanState={value:1}
ocean.material.uniforms.daylight=oceanState
ocean.material.fragmentShader='uniform float daylight;\n'+ocean.material.fragmentShader.replace('vec4(c,1.)','vec4(c*daylight,1.)')
const weatherNames=['Солнце','Облака','Дождь','Туман']
function weatherIndex(){return climate==='auto'?[0,1,2,3,0,2,1,0][floor((hour+6)%24/3)]:+climate}
function clockStep(dt){
 hour=(hour+dt/45)%24
 const w=weatherIndex(),t=dt||12
 rain=smooth(rain,w===2?1:0,.74,t)
 cloud=smooth(cloud,[0,.57,.97,.45][w],.53,t)
 mist=smooth(mist,[0,.1,.33,1][w],.48,t)
}
function timeLabel(){return [floor(hour),floor(hour*60)%60].map(n=>('0'+n).slice(-2)).join(':')}
const twinkle=drawtex(512,512,(c,w,h)=>{
 c.fillStyle='#192439';c.fillRect(0,0,w,h)
 for(let x=0;x<8;x++)for(let y=0;y<14;y++){
   c.fillStyle=pick(['#ffd2a4','#394453','#162037','#ffac64','#7390ad','#223348','#ffedc5','#132139'])
   c.fillRect(x*64+6,y*36+4,50,24)
   c.fillStyle='#141e32';c.fillRect(x*64+28,y*36+4,4,24)
 }
})
twinkle.wrapS=twinkle.wrapT=T.RepeatWrapping
const cityGlow=std({map:twinkle,emissiveMap:twinkle,emissive:0xfff6f9,emissiveIntensity:1.55,roughness:.27,metalness:.37})
for(let h of houses)if(h.H>26){
 const b=new Batch()
 for(let j=0;j<4;j++){
  const w=j%2?h.d:h.w,r=h.rot+j*pi/2
  b.frame(h.cx,h.cz,r)
  windows(b,cityGlow,0,h.H*.5+4,(j%2?h.W:h.D)+.23,w-1,h.H-8,1,(h.H-8)/28)
 }
 h.exterior.push(...b.finish(world,false))
}
function atmosphere(){
 const elevation=cos((hour-13)*pi/12)
 const daylight=clamp((elevation-.23)*2.1),night=darkness=clamp((.143-elevation)*3.25)
 pathLight.set(.55*cos((hour-18.36)*pi/12),max(.15,elevation+ .035),-1+daylight*.73).normalize()
 skyState.value.set(daylight,night,cloud,time*.0009)
 cityGlow.emissiveIntensity=.14+(1-daylight)*1.44+night*.49
 sun.intensity=(5.28-4.9*night)*(1-.83*cloud)
 sun.color.copy(duskColor).lerp(color(0xfff1d4),daylight).lerp(color(0xa6c8ff),night)
 hemi.intensity=(1.11+.45*daylight-.515*night)*(1-.2*cloud)
 hemi.groundColor.set(0xd38c84).lerp(color(0x375681),night)
 world.environmentIntensity=.34+.13*daylight-.231*night
 world.fog.color.set(0xc396a2).lerp(dayColor,daylight).lerp(hazeColor,cloud).lerp(nightColor,night)
 world.fog.density=.00378+.016*mist+(data.q===0?.0017:0)
 oceanState.value=1-.78*night-.12*cloud
 for(let m of facades)m.emissiveIntensity=.08+.51*night
 road.roughness=.55-rain*.22
 shower.visible=rain>.03&&!inside
 if(shower.visible){
  let p=who()
  shower.position.set(p.x,floorY,p.z)
  shower.material.opacity=rain*.31
  for(let i=0;i<dropCount*2;i+=2){
   let y=drops.getY(i)-elapsed*13,z=drops.getZ(i),x=drops.getX(i)
   if(y<0){y+=14;z=range(-16,16);x=range(-16,16)}
   drops.setXYZ(i,x,y,z);drops.setXYZ(i+1,x-.08,y+.43,z)
  }
  drops.needsUpdate=true
 }
}
clockStep(0)
