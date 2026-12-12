const $=id=>document.getElementById(id), TAU=Math.PI*2, pi=Math.PI, {sin,cos,abs,min,max,sqrt,hypot,floor,round,pow}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z),color=s=>new T.Color(s),mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a=0,b=1)=>max(a,min(b,n)),angle=a=>Math.atan2(sin(a),cos(a)),smooth=(a,b,k,dt)=>mix(a,b,1-Math.exp(-dt*k)),turn=(a,b,k,dt)=>a+angle(b-a)*(1-Math.exp(-dt*k))
let seed=450
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>mix(a,b,random()),pick=a=>a[floor(random()*a.length)],dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const data={cash:1250,found:[],visited:[],owned:['scarlet','stock'],wear:'scarlet',paint:'stock',sound:true,q:1,jobs:0}
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
Object.assign(data,{q:mobile?0:1,lang:language,fps:mobile?30:60,sensitivity:1,scale:1,flip:false,radio:0,avatar:0},await authenticate())
function save(){
 const o=who()
 data.location={x:o.x,z:o.z,dir:cameraTurn,height:floorY}
 data.pov=pov;data.hour=hour;data.climate=climate;data.stars=stars;data.task=mission
 return persist(data)
}
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})
document.body.prepend(renderer.domElement)
const canvas=renderer.domElement,world=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.055,720)
let active=world,inside=null,mode='menu',time=0,dirty=true,elapsed=0
const pathLight=v(.55,.202,-1).normalize()
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
world.fog=new T.FogExp2(0xd69890,.0061)
let hemi=new T.HemisphereLight(0xb6d5fd,0xe29d8f,1.03),sun=new T.DirectionalLight(0xffba70,5.74)
world.add(hemi,sun,sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:.5,far:198})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.028;sun.shadow.bias=-.0001;sun.shadow.radius=1.36
const tex={},loader=new T.TextureLoader()
await Promise.all([...Object.keys(ASSETS).filter(n=>n!=="cover").map(async name=>{const t=await loader.loadAsync(ASSETS[name]);tex[name]=t
 if(!name.endsWith('_n'))t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy())}),document.fonts.load('700 36px oswald','АBC'),document.fonts.load('700 18px manrope','АBC')])
const std=(options={})=>new T.MeshStandardMaterial(options),flat=(options={})=>new T.MeshBasicMaterial(options)
function surface(name,span,norm=.55){const m=std({map:tex[name],normalMap:tex[name+'_n'],normalScale:new T.Vector2(norm,norm),roughness:.89});m.span=span;return m}
const road=surface('asphalt_02',9,.42), pavement=surface('concrete_pavement_02',4.8),sand=surface('coast_sand_01',8),stucco=surface('white_plaster_02',6,.35),grass=surface('grass_ground',6),brick=surface('red_brick_03',3.3),wood=surface('wood_floor_deck',3.6),plain=std({roughness:.76}),steel=std({roughness:.32,metalness:.59}),lit=flat({toneMapped:false}),glass=std({metalness:.49,roughness:.22,envMapIntensity:1.55}),leaves=std({side:T.DoubleSide,roughness:1}),rubber=std({roughness:.86}),shiny=std({metalness:.56,roughness:.23,envMapIntensity:1.45})
road.roughness=.537;road.normalScale.set(.27,.27);pavement.roughness=.69
function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function mesh(g,m,p,x=0,y=0,z=0){let obj=new T.Mesh(g,m);p.add(obj);obj.position.set(x,y,z);obj.castShadow=!m.noshadow;obj.receiveShadow=!m.noshadow;return obj}
function drawtex(w,h,draw){let el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'),w,h);let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function decal(t,opacity=1){let m=flat({map:t,transparent:true,opacity,depthWrite:false,toneMapped:false});m.noshadow=true;return m}
const blob=decal(drawtex(128,128,c=>{let grad=c.createRadialGradient(64,64,5,64,64,64);for(let [n,a] of [[0,.83],[.4,.61],[.7,.28],[1,0]])grad.addColorStop(n,'rgba(24,14,20,'+a+')');c.fillStyle=grad;c.fillRect(0,0,128,128)}),.88)
const glowmap=drawtex(128,128,c=>{let grad=c.createRadialGradient(64,64,0,64,64,64);for(let [n,a] of [[0,1],[.08,.64],[.25,.25],[.5,.09],[1,0]])grad.addColorStop(n,'rgba(255,255,255,'+a+')');c.fillStyle=grad;c.fillRect(0,0,128,128)})
function sprite(p,x,y,z,size,col,opacity=1){const o=new T.Sprite(new T.SpriteMaterial({map:glowmap,color:col,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));p.add(o);o.scale.setScalar(size);o.position.set(x,y,z);return o}
let skyGeo=new T.SphereGeometry(550,48,30)
const sky=new T.Mesh(skyGeo,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{pano:{value:tex.sunset},lightDir:{value:pathLight}},vertexShader:'varying vec3 vd; void main(){vd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 vd;
uniform sampler2D pano;
uniform vec3 lightDir;
void main(){
 vec3 d=normalize(vd);
 float yaw=atan(d.z,d.x);
 float u=(yaw-atan(lightDir.z,lightDir.x))*.159155+.632;
 float el=asin(clamp(d.y,-1.,1.));
 float v=.501 + max(.0,el)*.59/(1.+max(0.,el)*.51);
 vec3 cloud=texture2D(pano,vec2(u,v)).rgb;
 float lum=dot(cloud,vec3(.27,.65,.08));
 float crest=smoothstep(.22,.57,lum);
 float a=length(d-lightDir);
 float t=clamp(.05+1.6*el,0.,1.);
 vec3 sky=mix(vec3(.436,.116,.087),vec3(.013,.109,.273),t);
 vec3 c=sky*(.416+1.61*cloud.b);
 c+=vec3(.345,.144,.158)*crest;
 c+=vec3(.866,.206,.038)*exp(-a*1.95)*(.058+1.3*crest);
 c+=vec3(1.,.317,.044)*exp(-a*7.5)*(.17+1.142*crest);
 c=mix(c,vec3(.758,.309,.177)+vec3(.41,.174,.059)*exp(-a*2.4),.84*exp(-abs(el)*22.));
 c+=vec3(1.,.362,.045)*.82*exp(-a*18.);
 c+=vec3(1.,.613,.257)*2.34*exp(-a*61.);
 c+=vec3(21.,13.,5.6)*(1.-smoothstep(.013,.015,a));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`}))
sky.renderOrder=-50;world.add(sky)
tex.sky.mapping=T.EquirectangularReflectionMapping
world.environment=tex.sky;world.environmentIntensity=.37

function resize(){
 let w=innerWidth,h=innerHeight;renderer.setPixelRatio(min([.75,1,1.25,1.65][data.q],devicePixelRatio*(data.q===3?1.27:1),sqrt([760000,1540000,2350000,4150000][data.q]/(w*h))));renderer.setSize(w,h)
 cam.aspect=w/h;cam.updateProjectionMatrix();renderer.shadowMap.enabled=data.q!==0
 dirty=true
}
addEventListener('resize',resize);resize()
const cubeGeo=new T.BoxGeometry(),quadGeo=new T.PlaneGeometry(),ballGeo=new T.SphereGeometry(1,12,8),cylGeo=new T.CylinderGeometry(1,1,1,12)
const unit=v(1,1,1),yAxis=v(0,1,0)
function matrix(x,y,z,w=1,h=1,d=1,ry=0,rx=0,rz=0){
 return new T.Matrix4().compose(v(x,y,z),ry.isQuaternion?ry:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),v(w,h,d))
}
class Batch {
 constructor(){this.a=new Map();this.m=new T.Matrix4()}
 frame(x=0,z=0,r=0,y=0){this.m=matrix(x,y,z,1,1,1,r);return this}
 add(g,m,c,x,y,z,w=1,h=1,d=1,ry=0,rx=0,rz=0){
  let b=this.a.get(m);if(!b)this.a.set(m,b={p:[],n:[],u:[],c:[],i:[]})
  let t=this.m.clone().multiply(matrix(x,y,z,w,h,d,ry,rx,rz)),nm=new T.Matrix3().getNormalMatrix(t),co=color(c),a=g.attributes,k=b.p.length/3,vec=v()
  for(let i=0;i<a.position.count;i++){
   vec.fromBufferAttribute(a.position,i).applyMatrix4(t);b.p.push(vec.x,vec.y,vec.z)
   vec.fromBufferAttribute(a.normal,i)
   let su=m.span?(abs(vec.x)>.7?d:w)/m.span:1,sv=m.span?(abs(vec.y)>.7?d:h)/m.span:1
   vec.applyNormalMatrix(nm);b.n.push(vec.x,vec.y,vec.z)
   b.u.push((a.uv?.getX(i)||0)*su,(a.uv?.getY(i)||0)*sv)
   b.c.push(co.r,co.g,co.b)
  }
  if(g.index){for(let i=0;i<g.index.count;i++)b.i.push(g.index.array[i]+k)}
  else for(let i=0;i<a.position.count;i++)b.i.push(i+k)
  return this
 }
 box(m,c,x,y,z,w,h,d,r=0,rx=0,rz=0){return this.add(cubeGeo,m,c,x,y,z,w,h,d,r,rx,rz)}
 plane(m,c,x,y,z,w,h,r=0,rx=0,rz=0){return this.add(quadGeo,m,c,x,y,z,w,h,1,r,rx,rz)}
 shadow(x,y,z,w,h){return this.plane(blob,0xffffff,x,y,z,w,h,0,-pi/2)}
 cylinder(m,c,x,y,z,r,h,rot=0){return this.add(cylGeo,m,c,x,y,z,r,h,r,0,0,rot)}
 ball(m,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){return this.add(ballGeo,m,c,x,y,z,w,h,d,ry,rx,rz)}
 line(m,c,x,y,z,a,b,d,r,sides=0){let dir=v(a-x,b-y,d-z),length=dir.length();return this.add(sides?cylGeo:cubeGeo,m,c,(x+a)/2,(y+b)/2,(z+d)/2,r,length,r,new T.Quaternion().setFromUnitVectors(yAxis,dir.normalize()))}
 finish(p,cast=true,receive=true){
  let arr=[]
  for(let [m,b] of this.a){let g=new T.BufferGeometry();for(let [name,a,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.u,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,size));g.setIndex(b.i)
   m.vertexColors=true;let obj=mesh(g,m,p);obj.castShadow=cast&&!m.noshadow;obj.receiveShadow=receive&&!m.noshadow;arr.push(obj)
  }
  this.a.clear();return arr
 }
}
function geo(pos,idx,uv){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function face(b,m,c,pts){
 let g=geo(pts.flat(),pts.length===4?[0,1,2,0,2,3]:[0,1,2],[0,0,1,0,1,1,0,1]);b.add(g,m,c,0,0,0)
}
const solids=[],houses=[],autos=[],folks=[],pickups=[],lanes=[-144,-72,0,72,144]
function solid(x,z,w,d,kind='wall'){solids.push({x,z,w:w*.5,d:d*.5,kind})}
function localBlock(b,x,z,w,d,kind){let pt=v(x,0,z).applyMatrix4(b.m);if(abs(b.m.elements[0])<.5)[w,d]=[d,w];solid(pt.x,pt.z,w,d,kind)}
const labels=new Map()
function lettering(label,bg='#16343c',fg='#ffffff',type=0){
 let k=label+bg+fg+type;if(labels.has(k))return labels.get(k)
 let map=drawtex(512,128,(c,w,h)=>{
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
 c.font='700 '+(type?76:80)+'px oswald';c.fillText(label,w/2,58,458)
 if(!type){c.fillRect(20,25,4,78);c.fillRect(w-24,25,4,78)}
 })
 let m=std({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.81});labels.set(k,m);return m
}
