let a=new Batch(),sandEdge=201
const pavementColor=color(0xede8e4).multiplyScalar(1.18),grassColor=color(0x9aca70).multiplyScalar(1.39)
a.plane(sand,color(0xffe6c6).multiplyScalar(1.93),174,-.035,0,56,315,0,-pi/2)
a.plane(road,0x93929a,0,-.045,0,313,313,0,-pi/2)
a.box(stucco,0xc0ad9b,0,-1.7,0,314,3.2,314)
a.finish(world,false).forEach(o=>o.userData.ground=true)
let waterTime={value:0}
const ocean=new T.Mesh(new T.PlaneGeometry(1260,1260),new T.ShaderMaterial({uniforms:{t:waterTime,ripple:{value:tex.coast_sand_01_n},lightDir:{value:pathLight}},vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',fragmentShader:`
varying vec3 wp; uniform float t; uniform vec3 lightDir;
uniform sampler2D ripple;
vec2 waves(vec2 pos){
 vec2 p=pos*mat2(.8,-.6,.6,.8);
 vec2 a=texture2D(ripple,p*vec2(.047,.134)+t*vec2(.009,-.038)).xy-.5;
 vec2 b=texture2D(ripple,p.yx*vec2(.194,.093)-t*vec2(.027,.011)).yx-.5;
 return a*.7+b*.56;
}
void main(){
 vec3 ray=normalize(wp-cameraPosition);
 vec2 p=wp.xz*vec2(1.,.72);
 vec2 w=waves(p);
 float swell=.088*sin(p.x*1.57+sin(p.y*.78+t*.88)+t*1.65)+.037*cos(p.y*1.74+p.x*.37-t*.72);
 vec3 N=normalize(vec3(w.x*1.8+swell,1.,w.y*1.86));
 vec3 r=reflect(ray,N);
 float h=pow(1.-clamp(-dot(N,ray),0.,1.),4.);
 float f=clamp(dot(r,lightDir),0.,1.);
 vec3 horizon=mix(vec3(.087,.206,.387),vec3(.81,.298,.137),pow(f,4.));
 vec3 deep=mix(vec3(.018,.335,.268),vec3(.016,.099,.156),smoothstep(0.,84.,wp.x-200.));
 vec3 c=mix(deep,horizon,h*.78+.11);
 c+=vec3(1.,.52,.194)*(pow(f,32.)*.48+pow(f,393.)*2.4+pow(f,1600.)*9.);
 float shore=wp.x-201.8+1.25*sin(.41*t+p.y*.27+w.x*1.8)+w.y*3.;
 if(abs(wp.z)<157.) c+=vec3(.86,.814,.74)*(1.-smoothstep(.06,1.9,abs(shore)))*(.4+abs(w.x*4.));
 c=mix(c,horizon,.93*smoothstep(104.,375.,distance(cameraPosition,wp)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`}))
ocean.rotation.x=-pi/2;ocean.position.y=-.19;world.add(ocean)
// Feather palms, each frond curves along its own midrib.
const frondMap=drawtex(512,128,(c,w,h)=>{
 c.strokeStyle='#cacc79';c.lineWidth=3;c.beginPath();c.moveTo(0,64);c.lineTo(w,64);c.stroke()
 for(let s of [-1,1])for(let i=8;i<490;i+=range(4.4,8)){
  let t=i/512,len=pow(sin(t*pi),.71)*range(43,65),off=(1-t)*range(35,95)
  c.fillStyle=pick(['#7da145','#9ebc50','#98bd52','#577736','#769841','#92ab36','#60812c'])
  c.beginPath();c.moveTo(i,64);c.quadraticCurveTo(i+off*.22,64+s*len*.62,i+off,64+s*len);c.quadraticCurveTo(i+off*.25+8,64+s*len*.53,i+11,64);c.fill()
 }
})
const frondMat=std({map:frondMap,side:T.DoubleSide,alphaTest:.47,roughness:.89,emissive:0x121703,emissiveMap:frondMap})
// A bending gradient keeps the base of each frond pinned to the crown.
frondMat.onBeforeCompile=shader=>{
 shader.uniforms.seconds=waterTime
 shader.vertexShader='uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
 float gust=sin(.91*seconds+wp.x*.29+wp.z*.11)+.34*sin(2.1*seconds-.28*wp.z);
 float bend=uv.x*uv.x;
 transformed.y+=bend*gust*.123;
 transformed.xz+=bend*vec2(.153,.058)*(gust+.18*sin(4.5*seconds+wp.x));
 `)
}
const palms=[]
for(let j=0;j<4;j++){
 let b=new Batch(),lean=range(-.55,.55)
 for(let k=0;k<8;k++){
  let y=k/8,q=(k+1)/8
  b.line(plain,pick([0x84644f,0x966d50,0x937961]),lean*y*y,y*7,0,lean*q*q,q*7+.02,0,.224-y*.116,1)
  b.cylinder(plain,0x604736,lean*y*y,y*7+.11,0,.228-y*.114,.065)
 }
 for(let k=0;k<17;k++){
  let p=[],id=[],uv=[],r=k*2.399,up=k/16,len=range(3,4)*(1-up*.51),height=up*3.1+range(-.12,.13)
  for(let n=0;n<=7;n++){
   let t=n/7,y=7+height*t+1.1*sin(t*pi*.98)-t*t*(1-up)*2.1
   for(let s of [-1,1]){p.push(t*len,y+s*.09*t,.60*s);uv.push(t,(s+1)/2)}
   if(n){let m=n*2;id.push(m-2,m-1,m,m,m-1,m+1)}
  }
  b.add(geo(p,id,uv),frondMat,k<4?0xbba754:k<11?0xbacc8d:0xf0ffb3,lean,0,0,1,1,1,r)
 }
 b.ball(plain,0x503b26,lean,6.94,0,.329,.45,.32)
 let g=new T.Group();b.finish(g);palms.push(g)
}
function palm(b,x,z,h=1,collide=true){
 let g=pick(palms).clone();world.add(g);g.position.set(x,0,z);g.scale.setScalar(h);g.rotation.y=range(0,TAU)
 b.shadow(x,.019,z,2.4*h,2.4*h)
 if(collide)solid(x,z,.39*h,.39*h,'tree')
}
const bushGeo=new T.DodecahedronGeometry(1,0)
function hedge(b,x,z,w,d,h=.95){
 b.box(stucco,0xe8c8a9,x,.24,z,w,.48,d)
 for(let n=0;n<Math.ceil(w*d*.89);n++)b.add(bushGeo,plain,pick([0x43652d,0x68843b,0x718338,0x335731]),x+range(-w*.45,w*.45),range(.67,.87)*h,z+range(-d*.36,d*.36),.71,range(.49,.81)*h,.62,random())
 localBlock(b,x,z,w,d,'tree')
}
function bench(b,x,z,r=0){
 b.frame(x,z,r)
 for(let i=0;i<4;i++)b.box(wood,0xffd7a2,0,.51,.155*i-.234,2.22,.065,.132)
 for(let i=0;i<3;i++)b.box(wood,0xf5c993,0,.726+.146*i,-.309,2.22,.124,.075)
 for(let s of [-1,1]){
  b.box(steel,0x2d3e42,s*.816,.319,0,.099,.621,.601)
  b.box(steel,0x2d3e42,s*.816,.753,-.329,.081,.773,.081)
 }
 b.shadow(0,.026,0,3.96,1.46);localBlock(b,0,0,2.2,.7,'tree');b.frame()
}
function lamp(b,x,z,r){
 b.frame(x,z,r);b.cylinder(steel,0x343b40,0,3.435,0,.075,6.87);b.cylinder(steel,0x485153,0,.38,0,.162,.76)
 b.line(steel,0x393e47,0,6.73,0,0,7.36,1.29,.061,1)
 b.box(steel,0x323640,0,7.365,1.68,.388,.149,1.113);b.box(lit,color(0xffc475).multiplyScalar(5.2),0,7.28,1.68,.33,.041,1.032)
 b.shadow(0,.026,0,1.12,1.12);solid(x,z,.25,.25,'tree');b.frame()
}
function signal(b,x,z,r){
 b.frame(x,z,r);let pole=0x465059
 b.cylinder(steel,pole,0,3.128,0,.093,6.256)
 b.cylinder(steel,pole,0,.4,0,.16,.8)
 b.box(steel,pole,4.523,6.14,0,9.186,.114,.114)
 b.line(steel,pole,0,5.21,0,2.37,6.14,0,.094)
 for(let x of [3.8,8.48]){
  b.box(plain,0xe7a628,x,5.51,0,.514,1.415,.308)
  b.box(plain,0x282731,x,5.51,.157,.451,1.333,.05)
  for(let j=0;j<3;j++){b.box(plain,0x242128,x,5.509+(j-1)*.417+.184,.266,.353,.054,.21);b.ball(lit,j===(r===0?0:2)?(r===0?0x48ffb3:0xff6047):0x493432,x,5.511+(j-1)*.418,.2,.145,.145,.057)}
 }
 b.plane(lettering('COSTA LUZ','#007974','#ffffff',1),0xffffff,1.68,5.8,.099,2.48,.61)
 solid(x,z,.33,.33,'tree');b.frame()
}
// A single repeating window module includes curtains, a mullion, shade and a sill.
const facades=[]
for(let style=0;style<6;style++){
 let t=drawtex(384,384,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 let theme=[['#152432','#4b8792','#f9b99b'],['#303146','#7197a2','#f6c18c'],['#154557','#4999ae','#c5dcdb'],['#272837','#785b5e','#f6c089'],['#132c47','#376b93','#9adbd4'],['#303240','#88555a','#f7a496']][style]
 theme.forEach((s,i)=>g.addColorStop(i*.5,s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<20;i++){c.fillStyle='rgba(15,35,47,'+range(.04,.32)+')';c.fillRect(i*23,range(226,372),23,180)}
 if(style%2===0){c.fillStyle='rgba(30,40,59,.42)';c.fillRect(183,0,201,h)}
 else for(let j=0;j<11;j++){c.fillStyle='rgba(240,213,185,'+range(.16,.29)+')';c.fillRect(6+j*7,0,5,h)}
 c.fillStyle='#283544';c.fillRect(0,0,w,10);c.fillRect(0,0,9,h);c.fillRect(w-9,0,9,h);c.fillRect(188,0,7,h);c.fillRect(0,h-19,w,19)
 c.fillStyle='rgba(253,248,200,.55)';c.fillRect(11,11,2,h);c.fillRect(196,11,2,h);c.fillRect(0,h-16,w,4)
 let sh=c.createLinearGradient(0,0,0,109);sh.addColorStop(0,'rgba(12,9,21,.75)');sh.addColorStop(1,'rgba(12,9,21,0)');c.fillStyle=sh;c.fillRect(0,0,384,110)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 let m=std({map:t,metalness:.49,roughness:.18,emissiveMap:t,emissive:0xffe6d9,emissiveIntensity:.12});facades.push(m)
}
function windows(b,m,x,y,z,w,h,n,f,ry=0){
 let g=quadGeo.clone(),attr=g.attributes.uv
 for(let j=0;j<4;j++)attr.setXY(j,attr.getX(j)*n,attr.getY(j)*f)
 b.add(g,m,0xffffff,x,y,z,w,h,1,ry)
}
const extraStores=[
 ['BANCO AURORA','Банк','#173649','#ffd18a',0x867b75],['CIVIL','Участок','#20416a','#dbf3ff',0xa8bec7],['MOTOR 24','АЗС','#093b3a','#9bfdaa',0xe8c999],['SOL MALL','Торговый центр','#44274e','#ffda7c',0xe7deda],['PUERTO','Ресторан','#943849','#ffdaaf',0xf3cb98],['CASA MAR','Вилла','#78614a','#fff2c8',0xe7d5be],
 ['BANCO MAREA','Банк','#23453c','#8affdc',0xc2ded3],['ASTRA','Завод','#473c3c','#ff904a',0x967b71],['PALM HEIGHTS','Отель','#322947','#fac6ed',0x858ba5],['CASA PINO','Вилла','#1a4742','#c2ecdf',0xc3916b]]
const places=[
 ['MIRAGE','Отель','#124450','#ffe6ab',0xe8dbbf],['PACÍFICO','Кафе','#a34732','#ffeab7',0xf3b599],['VOLT','Автосалон','#23202e','#ffba45',0x839da0],['LA OLA','Магазин сёрфинга','#008476','#e5ffbd',0x91dad3],['NORTE','Галерея','#e3dcd4','#1f343f',0xede7dc],['LAGO','Апартаменты','#3f586a','#f4e3b4',0xdccda4],['SOLANA','Отель','#843350','#ffdeba',0xefac9e],['MANGO','Кафе','#f6a836','#251b26',0xffda8c],['APEX','Автосалон','#2a4159','#98ebfb',0xa8becd],['ORILLA','Магазин сёрфинга','#dc5040','#f8f3dd',0xefce9f],['ESTE','Галерея','#364156','#f2d5a5',0xebddcf],['VISTA','Апартаменты','#305353','#eeeeae',0xbeded9]
,...extraStores]
function buildHouse(x,z,rot,w,d,idx,floors){
 let [name,kind,bg,fg,shade]=places[idx],style=idx%6,mat=facades[style],b=new Batch(),D=d/2,W=w/2,H=4.25+floors*3.24,white=0xfef5e1,trim=style===2||style===4?0x314454:white
 let dx=sin(rot),dz=cos(rot),pt={x:x+dx*(D+.25),z:z+dz*(D+.25),cx:x,cz:z,rot,dx,dz,idx,name,kind,id:houses.length,w,d,W,D,H,loft:idx===0||idx===6||idx===20,bank:idx===12||idx===18}
 houses.push(pt);b.frame(x,z,rot)
 // Ground-floor envelope has an actual door opening.
 const wall=style===1?brick:stucco
 b.box(wall,shade,0,2,-D+.12,w,4,.24)
 for(const side of [-1,1]){
  b.box(wall,shade,(W-.13)*side,2,0,.26,4,d)
  b.box(wall,shade,(W+1.17)*.5*side,2,D-.15,W-1.17,4,.3)
 }
 b.box(wall,shade,0,3.664,D-.15,2.4,.74,.3)
 const bottom=pt.loft?7.53:4.05
 if(pt.loft)for(let k=0;k<4;k++){
   const L=k%2?d:w,F=k%2?W:D
   b.frame(x,z,rot+k*pi/2);b.box(stucco,shade,0,5.75,F-.16,L-.15,3.5,.22)
 }
 b.frame(x,z,rot)
 if(H>bottom)b.box(stucco,shade,0,(H+bottom)/2,0,w-.12,H-bottom,d-.12)
 b.box(stucco,trim,0,H,0,w+.57,.35,d+.57)
 b.box(stucco,shade,0,H+.77,0,w*.42,1.37,d*.51)
 for(let j=0;j<2;j++)b.box(steel,0x767886,w*.18-j*5,H+1.67,1.5,1.55,.65,1.54)
 for(let j=0;j<4;j++){
  let r=j*pi/2,L=j%2?d:w,F=j%2?W:D,styleSide=(style===0||style===5)&&j%2===0
  b.frame(x,z,rot+r)
  if(j>0)windows(b,facades[(idx+2)%6],0,1.962,F+.018,L-.99,3.33,round(L/3),1)
  if(style===4||style===2){
    windows(b,mat,0,(H+4.22)*.5,F,L-.55,H-4.22,round(L/3),floors)
    for(let k=1;k<L/3.5;k++)b.box(steel,trim,k*3.5-L/2,H*.5+2.2,F+.043,.157,H-4.25,.211)
  }else{
    for(let k=0;k<floors;k++){
     let y=5.948+3.24*k
     if(style===1||style===3){
       windows(b,mat,0,y,F,L-1.6,2.23,round(L/3),1)
       b.box(plain,trim,0,y-1.18,F,L-.94,.144,.45)
     }else{
       windows(b,mat,0,y-.16,F,L-1.1,2.847,round(L/3),1)
       let ledge=styleSide?1.69:.445
       b.box(stucco,trim,0,y-1.567,F+.27,L+.51,.29,ledge)
       if(styleSide){
         b.box(glass,0x477481,0,y-1,F+1.048,L-.435,.911,.086)
         b.box(steel,0xece7da,0,y-.491,F+1.092,L-.334,.056,.073)
       }
     }
    }
    for(let k=1;k<L/4.5;k++)b.box(stucco,shade,k*4.5-L/2,H/2+2.06,F+.127,.299,H-3.972,.291)
  }
  for(let s of [-1,1])b.box(stucco,shade,s*(L/2-.224),H/2+2.16,F,.55,H-4.164,.4)
 }
 b.frame(x,z,rot);if(!pt.loft)b.box(plain,trim,0,4.031,0,w+1,.37,d+1)
 for(let s of [-1,1]){
  windows(b,facades[(style+1)%6],s*(W*.5+.52),1.983,D+.026,W-2.06,3.11,3,1)
  b.box(plain,trim,s*(W*.5+.52),.277,D+.116,W-1.934,.48,.3)
  for(let k of [1.328,W-.383]){
   b.box(stucco,white,s*k,2.012,D+.161,.367,4.026,.561)
   b.box(lit,color(0xffc193).multiplyScalar(2.4),s*k,2.124,D+.452,.085,1.298,.058)
  }
  if(style===1||style===3){
   for(let j=0;j<11;j++){b.box(plain,j%2?0xf9edd1:color(bg),s*(1.59+(j+.5)*(W-2.01)/11),3.238,D+.738,(W-2.01)/11,.082,1.688,0,.346)
   b.box(plain,j%2?0xf9edd1:color(bg),s*(1.59+(j+.5)*(W-2.01)/11),2.856,D+1.49,(W-2.01)/11,.261,.071)}
  }
  if(style===0||style===5||style===4)hedge(b,s*(W*.5+.97),D+.994,W-3.496,1.07,.83)
 }
 pt.doors=[]
 for(let side of [-1,1]){
  let node=group(world);node.rotation.y=rot
  const leaf=new Batch()
  leaf.box(glass,0x547786,0,1.61,0,1.15,3.22,.065)
  for(const a of [-1,1])leaf.box(steel,0xc0ad8e,a*.555,1.603,0,.048,3.216,.094)
  leaf.box(steel,0xecc17f,-side*.41,1.34,.044,.048,.8,.099)
  leaf.box(lit,0x77ffd3,0,1.76,.051,1.112,.023,.02)
  leaf.finish(node,false);pt.doors.push({node,side})
 }
 b.box(plain,0x202c36,0,3.773,D+.62,6.58,1.353,1.451)
 b.plane(lettering(name,bg,fg),0xffffff,0,3.799,D+1.353,6.438,1.223)
 b.box(lit,color(0xffcf85).multiplyScalar(3.2),0,3.096,D+1.19,6.396,.026,.105)
 b.box(lit,0x78ffd3,0,.041,D+.703,2.034,.036,.097)
 if(style!==2){
  let sign=lettering(name,bg,fg)
  b.box(plain,color(bg),W-.173,6.731,D+1.913,.321,.98,3.923)
  for(let s of [-1,1])b.plane(sign,0xffffff,W-.173+s*.168,6.73,D+1.926,3.863,.952,s*pi/2)
 }
 b.shadow(0,.022,D,w*1.63,3.82);b.shadow(0,.023,-D,w*1.55,3.45)
 if(idx===17||idx===21){
   const roofColor=idx===17?0xa64c31:0x343e36
   for(let sign of [-1,1])b.box(plain,roofColor,0,H+1.15,D*.52*sign,w+1.95,.32,D+1.44,0,sign*.282)
   for(let j=0;j<7;j++)b.box(wood,0xffd5a5,W-1,2.96,1.44+D+j*.43,.21,.23,4.38)
 }else if(floors>=9){
  let light=color(idx%2?0x67ebff:0xff569b).multiplyScalar(3.9)
  for(let sign of [-1,1])b.box(lit,light,(W-.2)*sign,H/2+2,D+.46,.109,H-4,.1)
  b.box(lit,light,0,H+.31,0,w+.33,.121,d+.36)
  b.cylinder(steel,0x536273,0,H+3.26,0,.1,6.52)
  b.ball(lit,0xff2312,0,H+6.6,0,.22,.23,.22)
 }
 pt.exterior=b.finish(world)
 return pt
}

let parks=[],mark=0xf2eee3,center=0xe7ac4e
// Neighbourhoods and small squares
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 let X=-108+i*72,Z=-108+j*72,b=new Batch(),plaza=(i===1&&j===2)||(i===3&&j===0)||(i===0&&j===1)
 b.plane(pavement,pavementColor,X,0,Z,59.42,59.42,0,-pi/2)
 for(let s of [-1,1]){
  b.box(plain,0xc0beba,X+s*29.706,-.047,Z,.186,.126,59.61)
  b.box(plain,0xc0beba,X,-.047,Z+s*29.706,59.61,.126,.186)
 }
 if(plaza){
  parks.push({x:X,z:Z})
  for(let m of [-1,1])for(let n of [-1,1]){
   let x=X+m*14,z=Z+n*14
   b.plane(grass,grassColor,x,.008,z,21,21,0,-pi/2)
   for(let p=0;p<4;p++)palm(b,x+range(-9,9),z+range(-9,9),range(.83,1.67))
   bench(b,x,Z+n*4.08,n**2&&n>0?pi:0)
   hedge(b,X+m*4.39,z,1.2,11)
  }
  b.cylinder(stucco,0xffe6c6,X,.389,Z,5.63,.784)
  b.cylinder(glass,0x33b4c1,X,.802,Z,5.348,.06)
  b.cylinder(stucco,0xecc78d,X,1.269,Z,1.454,1.51)
  for(let k=0;k<3;k++)b.add(new T.TorusGeometry(2.542,.204,8,42),shiny,[0xf1a635,0xfa6b35,0x36bcc2][k],X,4.676,Z,1,1,1,k*pi/3,.438)
  solid(X,Z,10.26,10.26);b.shadow(X,.026,Z,16,16)
 }else{
  b.plane(grass,grassColor,X,.007,Z,9.35,8.33,0,-pi/2)
  palm(b,X,Z,1.6);bench(b,X,Z+3.99)
  for(let m of [-1,1])for(let n of [-1,1]){
   let side=(i===3&&m===1)||(i===0&&m===-1)||(i!==3&&i!==0&&(j+i)%2===0)
   let r=side?pi*.5*m:(n===1?0:pi)
   let dep=range(19.2,21.5),w=range(20.3,23.5),off=24.54-dep/2
   let x=X+m*(side?off:13.97),z=Z+n*(side?13.97:off)
   let idx=floor(random()*12),f=floor(range(2,6))
   if(i===3&&j===2&&m===1&&n===1){idx=1;f=3}
   if(i===3&&j===2&&m===1&&n===-1){idx=0;f=7}
   if((i===2||i===1)&&j===1){idx=pick([0,2,4,5,8,10]);f=floor(range(8,17))}
   if(i===0&&j===3){f=2;idx=pick([5,11,7,9])}
   if(i===3&&j===2&&m===-1&&n===1)idx=12
   if(i===2&&j===2&&m===1&&n===-1)idx=13
   if(i===1&&j===1)f+=9
   buildHouse(x,z,r,w,dep,idx,f)
  }
 }
 for(let k of [-1,1]){
  for(let n of [-21,0,21]){
   palm(b,X+k*28.1,Z+n+(X===108&&Z===36&&k===1&&n===21?5:0),range(.88,1.46))
   if(n!==0)palm(b,X+n,Z+k*28.08,range(.83,1.23))
  }
  lamp(b,X+k*27.86,Z+8*k,k*pi/2)
  lamp(b,X-k*8,Z+k*27.83,k>0?0:pi)
 }
 b.finish(world)
}
for(let t of lanes){
 for(let side of [0,1]){
 let b=new Batch();b.frame(side?0:t,side?t:0,side?pi/2:0)
 for(let mid of [-108,-36,36,108]){
  for(let s of [-1,1]){
   b.plane(plain,center,.128*s,-.029,mid,.096,54.1,0,-pi/2)
   b.plane(plain,mark,4.22*s,-.032,mid,.108,48.85,0,-pi/2)
   for(let j=-4;j<=4;j++)b.plane(plain,mark,s*5.24,-.028,mid+5.64*j,1.908,.072,0,-pi/2)
   for(let j=0;j<11;j++)b.plane(plain,mark,-5.375+j*1.065,-.028,mid+s*28.13,.53,2.38,0,-pi/2)
   b.plane(plain,mark,-2.14*s,-.027,mid+s*26.36,4.022,.272,0,-pi/2)
  }
 }
 b.finish(world,false).forEach(o=>o.userData.ground=true)
 }
}
for(let i=0;i<5;i++)for(let j=0;j<5;j++)if((i+j)%2===0&&i!==4&&j!==4){signal(a,lanes[i]+7.39,lanes[j]+7.24,pi);signal(a,lanes[i]+7.62,lanes[j]-7.75,-pi/2)}
for(let j=0;j<4;j++){
 let r=j*pi/2,b=new Batch()
 b.frame(0,0,r)
 b.plane(pavement,pavementColor,0,0,153.62,313.38,6.85,0,-pi/2)
 b.box(plain,0xcac9c3,0,-.045,150.27,313.73,.131,.15)
 if(j===2)for(let k=-155;k<=155;k+=2)if(![0,144,-144].some(x=>abs(k-x)<9))b.box(stucco,0xe5d5bf,k,.29,156.435,2,.61,.66)
 b.frame()
 for(let n=-143;n<=143;n+=18){
  let x=152.81*sin(r)+n*cos(r),z=152.81*cos(r)-n*sin(r)
  if(j===1||lanes.every(a=>abs(a-n)>7))palm(b,x,z,range(.91,1.45));if((n+143)%36===0)bench(b,x+cos(r)*4,z-sin(r)*4,r)
 }
 b.finish(world)
}
for(let n=-144;n<145;n+=24){
 let b=new Batch(),x=range(169,192),hue=pick([0xff6042,0xfbc844,0x2ab3bb,0x4ca9cd])
 b.cylinder(steel,0xe7d2ab,x,1.205,n,.046,2.454)
 for(let k=0;k<10;k++){
  let t=k*TAU/10,u=(k+1)*TAU/10
  face(b,leaves,k%2?hue:0xfff4dd,[[x,2.799,n],[x+2.139*sin(t),2.073,n+2.139*cos(t)],[x+2.139*sin(u),2.073,n+2.139*cos(u)]])
 }
 b.shadow(x,.019,n,5.4,5.4);solid(x,n,.12,.12,'tree')
 for(let s of [-1,1]){
  b.box(plain,0xffefd7,x+.4,.193,n+1.168*s,2.267,.192,.761)
  b.box(plain,hue,x+.962,.307,n+1.168*s,1.198,.055,.701)
  b.box(plain,hue,x-.587,.554,n+1.168*s,1.097,.12,.701,0,0,-.454)
  b.shadow(x+.309,.016,n+1.168*s,3.407,1.582)
 }
 palm(b,range(158.4,164.4),n+range(-4,4),range(.71,1.15))
 b.finish(world)
}
// Piers and boats
for(let z of [-96,8,104]){
 let b=new Batch()
 b.box(wood,0xffddab,210,-.109,z,33,.268,6.6)
 for(let k=196;k<=226;k+=5)for(let s of [-1,1]){
  b.cylinder(wood,0xdeb27d,k,.067,z+s*3.17,.179,2.21)
  b.cylinder(plain,0xf3ddcc,k,1.116,z+s*3.17,.192,.223)
 }
 b.finish(world)
}
const yachts=[]
for(let i=0;i<29;i++){
 let ang=i*TAU/29,r=range(241,329),b=new Batch(),yaw=range(0,TAU)
 let anchor=group(world,244+abs(sin(ang)*r)*.64,0,cos(ang)*r*1.25)
 anchor.rotation.order='YXZ';anchor.rotation.y=yaw;yachts.push(anchor)
 const profile=[[-5.58,.025,1.29],[-3.61,1.03,.96],[-1.16,1.57,.82],[1.68,1.63,.8],[4.12,1.31,.831],[4.15,0,.84]]
 for(let side of [-1,1]){
  for(let j=1;j<profile.length;j++){
   let [z,r,h]=profile[j-1],[Z,R,H]=profile[j]
   let l=[r*side,h,z],u=[R*side,H,Z],p=[r*.672*side,-.45,z+.2],q=[R*.672*side,-.45,Z+.2]
   face(b,leaves,0xffebce,[l,u,q,p])
   face(b,leaves,0x243b51,[l,u,[R*.911*side,H-.341,Z+.013],[r*.911*side,h-.341,z+.013]])
   face(b,leaves,0xe8a369,[l,u,[0,H,Z],[0,h,z]])
   b.line(leaves,0x283243,...l,...u,.073)
  }
  b.line(leaves,0x433745,0,12.76,-.28,side*1.56,1,1.18,.024)
  b.box(leaves,0x28373d,.947*side,1.22,.84,.033,.325,2.32)
 }
 b.box(leaves,0xffedce,0,1.02,.755,1.86,.871,3.54)
 b.box(leaves,0xeac292,0,1.52,.796,2.167,.188,3.754)
 b.line(leaves,0x363441,0,1,-.28,0,13.43,-.28,.115)
 b.line(leaves,0x562b23,0,2.166,-.147,0,2.43,4.292,.101)
 for(let s of [-1,1]){
  let tip=s<0?-5.34:4.31,root=s<0?-.44:-.133,high=s<0?11.82:13.12
  const sail=(y,f)=>[sin(f*pi)*.637*(1-y),mix(s<0?1.57:2.28,high,y)+f*.24*(1-y),mix(root,tip,f*(1-y))]
  for(let j=0;j<7;j++)for(let k=0;k<4;k++){
   let y=j/7,Y=(j+1)/7,f=k/4,F=(k+1)/4
   let c=s===1&&(j===2||j===3)?[0x227590,0xc85b3c,0x38517b][i%3]:s===1&&j===1?0xd39562:0xfff0d7
   face(b,leaves,c,[sail(y,f),sail(y,F),sail(Y,F),sail(Y,f)])
  }
 }
 b.finish(anchor,false,false)
}
// A few gulls gliding and flapping over the seafront, batched into one mesh.
const flock=new Batch(),down=flat({side:T.DoubleSide,color:0x382a32})
for(let [x,y,z] of [[160,20,-7],[164,21.7,-8],[166,22.7,-7],[171,24.1,-9],[175,23,-7],[181,22.9,-10],[214,12,17],[217,13,16],[221,12.7,14],[227,14.4,11],[219,14.8,13]]){
 let col=0xffffff
 flock.frame(x,z,0,y)
 flock.ball(down,col,0,0,.012,.08,.066,.328)
 for(let s of [-1,1]){
  face(flock,down,col,[[0,0,-.17],[.53*s,.192,-.138],[.497*s,.131,.119],[0,0,.152]])
  face(flock,down,col,[[.53*s,.192,-.138],[1.014*s,.011,.26],[.497*s,.131,.119]])
 }
}
const gulls=flock.finish(world,false,false)[0]
const airForm=gulls.geometry.attributes.position,restShape=airForm.array.slice()
const gullPivot=v(),gullPosition=v(187,14,0),wingHeight=[0,.48,.48,0,.48,1,.48]
function breeze(){
 const t=time
 for(let i=0;i<yachts.length;i++){
  const boat=yachts[i];boat.rotation.z=.047*sin(t*.71+i*7.4);boat.rotation.x=.021*cos(t*.85+i*4.2);boat.position.y=.069*sin(t*1.41+i)
 }
 gulls.position.set(6.6*sin(.21*t),1.25*sin(.44*t),-26.2*sin(.228*t))
 gulls.rotation.y=-.23*cos(.228*t)+.18*sin(.347*t)
 gulls.position.add(gullPosition).sub(gullPivot.copy(gullPosition).applyAxisAngle(yAxis,gulls.rotation.y))
 for(let i=0;i<airForm.count;i++){
  let idx=floor(i/131)
  let wave=sin(t*10.51+idx*1.52)*max(0,sin(.89*t+idx*.9))
  airForm.setY(i,restShape[i*3+1]+.67*sin(t*.83+idx*2)+wave*.47*(i%131<117?0:wingHeight[(i%131-117)%7]))
 }
 airForm.needsUpdate=true
}
let heroCar=addCar(138.99,53,0,0,0xf23216)
for(let i=0;i<5;i++)for(let j=0;j<4;j++){
 let t=lanes[i],n=lanes[j]+36
 if(i!==4||j!==2)addCar(t+pick([-5.21,5.21]),n+pick([-11,11]),pick([0,pi]),floor(range(0,4)))
 addCar(n+pick([-11,11]),t+pick([-5.15,5.15]),pick([pi*.5,-pi*.5]),floor(range(0,4)))
}
for(let i=0;i<10;i++){
 let dir=i%2?1:-1,z=lanes[i%5]+dir*2.08
 addCar(range(-132,132),z,-dir*pi/2,i%4,pick(paints),{axis:'x',dir,speed:range(5.2,9.6)})
 let x=lanes[(i+2)%5]-dir*2.08
 addCar(x,range(-132,132),dir>0?pi:0,(i+2)%4,pick(paints),{axis:'z',dir,speed:range(5.2,9.6)})
}
function loopPath(x0,z0,x1,z1,reverse){
 let offset=reverse?-2.07:2.07,R=reverse?8.23:4.15
 x0+=offset;x1-=offset;z0+=offset;z1-=offset
 let w=x1-x0,h=z1-z0,arc=pi*.5*R,len=2*(w+h)-8*R+arc*4,sections=[]
 for(let [x,z,r,d] of [[x0+R,z0,0,w],[x1,z0+R,pi/2,h],[x1-R,z1,pi,w],[x0,z1-R,-pi/2,h]]){
  let a=cos(r),b=sin(r),l=d-2*R;sections.push({x,z,r,a,b,l,cx:x+a*l-b*R,cz:z+b*l+a*R})
 }
 return {len,set(car,distance){
  let s=((reverse?-distance:distance)%len+len)%len
  for(let seg of sections){
   let {x,z,r,a,b,l,cx,cz}=seg
   if(s>l+arc){s-=l+arc;continue}
   if(s<=l){
    car.x=x+a*s;car.z=z+b*s;car.steer=0
   }else{
    r+=(s-l)/R;car.x=cx+R*sin(r);car.z=cz-R*cos(r);car.steer=reverse?.45:-.7
   }
   car.yaw=-pi/2-r+(reverse?pi:0)
   return
  }
 }}
}
const circuits=[[-144,-144,144,144],[-72,-72,72,72],[-144,-144,0,0],[0,0,144,144],[-72,-144,72,144],[-144,-72,144,72],[0,-144,144,0],[-144,0,0,144],[-72,-72,144,0],[0,-72,72,144]]
let nCar=0
for(let c of autos)if(c.route){
 const path=loopPath(...circuits[floor(nCar/2)],nCar%2===1),route=c.route
 route.path=path;route.s=path.len*((.182+nCar*.371)%1)
 path.set(c,route.s)
 for(let j=0;j<20&&autos.some(o=>o!==c&&dist(o,c)<6.13);j++){route.s+=9.3;path.set(c,route.s)}
 nCar++
}

let player=person(world,true,data.avatar)
for(let i=0;i<30;i++){
 let x=i<6?135.54+(i%2?.28:-.24):i<10?154.64:pick(lanes)+pick([-8.95,9.02]),z=range(-139,139),dir=i%2?1:-1
 let fig=person(world,false,i);fig.node.position.set(x,0,z);fig.node.rotation.y=dir>0?pi:0
 folks.push({x,z,dir,fig,speed:range(.91,1.66)})
}
const tokenRing=new T.TorusGeometry(.557,.054,10,36),gold=std({color:0xffbd2d,emissive:0xff8600,emissiveIntensity:.7,metalness:.56,roughness:.27})
for(let [x,z] of [[144,25],[181,8],[108,0],[84,-72],[36,-144],[-72,-108],[-108,-29],[-144,72],[-36,48],[0,126],[72,94],[193,109]]){
 let id=pickups.length,p=group(world,x,1.4,z)
 mesh(tokenRing,gold,p);let core=mesh(new T.OctahedronGeometry(.295),gold,p)
 core.scale.y=1.27;sprite(p,0,0,0,3.98,0xffb03d,.68)
 p.visible=!data.found.includes(id);pickups.push({x,z,id,p})
}
const goalRing=group(world),markerMat=flat({transparent:true,opacity:.88,color:0x59efcb,side:T.DoubleSide,depthWrite:false,toneMapped:false})
mesh(new T.RingGeometry(1.71,1.878,54),markerMat,goalRing).rotation.x=-pi/2
let arrow=mesh(new T.ConeGeometry(.54,.91,4),markerMat,goalRing);arrow.rotation.z=pi
goalRing.visible=false
