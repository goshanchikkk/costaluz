const types=[
 {name:'Vento GT',len:4.54,wide:1.94,roof:1.31,top:44,acc:12.4,turn:1.03},
 {name:'Sierra X',len:4.82,wide:1.98,roof:1.79,top:32,acc:8.2,turn:.89},
 {name:'Nube S',len:4.34,wide:1.82,roof:1.47,top:38,acc:9.6,turn:.98},
 {name:'Pico RS',len:3.85,wide:1.77,roof:1.5,top:34,acc:10.4,turn:1.13}
]
const paints=[0xe73520,0xffae18,0x26508d,0x008578,0xd1dadf,0x3c4657,0x82244c,0xf5ebdf,0x202530]
const carGlass=std({color:0x606a76,roughness:.123,metalness:.91,envMapIntensity:1.08,side:T.DoubleSide})
const dark=0x141923,chrome=0xcad3dc,black=0x0f1115
const carModels=[],carPaint=new T.MeshPhysicalMaterial({roughness:.239,metalness:.49,clearcoat:1,clearcoatRoughness:.121,envMapIntensity:1.12,side:T.DoubleSide})
function paintCar(car,c){car.paint.color.set(c);car.lodPaint.color.set(c)}
function carModel(t){
 let type=types[t],suv=t===1,sport=t===0,hatch=t===3
 let a=type.wide/2,l=type.len/2,h=type.roof,ax=l-.81,r=suv?.396:sport?.348:.33
 const b=new Batch(),body=new T.Group(),paint=carPaint,white=0xffffff,base=suv?1.09:sport?.8:.93
 const belt=base+.05, rr=suv?.27:.17
 const sections=[
 [-l,.822,rr+.095,base-.137],[-l+.09,.915,rr+.045,base-.126],[-l+.33,.982,rr,base-.067],[-ax,.999,rr,base],
 [-l*.36,.993,rr,belt],[-.18,.976,rr,belt+.015],[l*.32,.99,rr,belt+.036],[ax,1,rr,belt+.06],[l-.26,.97,rr+.01,belt+.065],[l-.08,.924,rr+.045,belt+.046],[l,.842,rr+.138,belt-.037]
 ]
 function skin(rows,mat,clr,cap=true){
  let positions=[],indices=[],n=rows[0].length
  for(let i=0;i<rows.length;i++){for(let j=0;j<n;j++){
   positions.push(...rows[i][j]);let a=i*n+j,u=i*n+(j+1)%n
   if(i>0)indices.push(a-n,a,u,u,u-n,a-n)
  }}
  b.add(geo(positions,indices),mat,clr,0,0,0)
  if(cap)for(let [row,dir] of [[rows[0],-1],[rows.at(-1),1]]){
    let idx=[];for(let i=2;i<n;i++)idx.push(...(dir===1?[0,i-1,i]:[0,i,i-1]))
    b.add(geo(row.flat(),idx),mat,clr,0,0,0)
  }
 }
 const curve=new T.CatmullRomCurve3(sections.map(([z,w,y,m])=>v(w,y,m)),false,"catmullrom",.44)
 const shell=[]
 for(let j=0;j<=30;j++){
  const t=j/30,lo=min(9,floor(t*10)),z=mix(sections[lo][0],sections[lo+1][0],t*10-lo)
  let {x:w,y,z:m}=curve.getPoint(t)
  let fender=Math.exp(-((abs(z)-ax)**2)/.23)
  w*=a*(1.+.015*fender)
  let a0=m-.113,h0=m+.039*fender
  const side=[[w*.868,y,z],[w*.956,y+.052,z],[w*.976,y+.123,z],[w*.989,y+.167,z],[w*.978,y+.195,z],[w*.977,m-.224,z],[w*.991,m-.164,z],[w*.998,a0,z],[w*.996,m-.092,z],[w*.976,h0-.054,z],[w*.93,h0-.004,z],[w*.85,h0+.023,z],[w*.779,h0+.027,z],[w*.741,h0+.007,z],[w*.612,m+.011,z]]
  shell.push([...side,[0,m+.021,z],...side.slice().reverse().map(([x,y,z])=>[-x,y,z])])
 }
 skin(shell,paint,white)
 let z0=-l*.493,z1=sport?-.175:suv?-.60:-.39,z2=suv||hatch?l*.735:sport?.702:.92,z3=suv||hatch?l*.931:l*.79
 let width=a*(sport?.718:suv?.84:.742),bo=a*.885
 const roof=[[z0,bo,base+.01,base+.05],[z1,width,belt+.012,h-.064],[z1+.21,width*.984,belt+.016,h-.022],[z2-.16,width*.96,belt+.034,h-.03],[z2,width*.976,belt+.04,h-.072],[z3,bo*.964,belt+.05,belt+.088]]
 skin(roof.map(([z,w,y,m])=>[[-bo,y,z],[bo,y,z],[w,m,z],[w*.87,m+.028,z],[0,m+.054,z],[-w*.87,m+.028,z],[-w,m,z]]),carGlass,white)
 skin(roof.slice(1,-1).map(([z,w,y,m])=>[[-w,m,z],[w,m,z],[w*.96,m+.037,z],[w*.77,m+.066,z],[0,m+.081,z],[-w*.77,m+.066,z],[-w*.96,m+.037,z]]),paint,white)
 for(let sign of [-1,1]){
  const X=sign*a
  b.line(paint,white,bo*sign,belt,z0,width*sign,h-.036,z1,.066)
  b.line(paint,white,bo*sign,belt+.07,z3,width*sign*.961,h-.068,z2+.015,sport?.091:.084)
  b.line(plain,dark,bo*sign,belt+.04,.29,width*sign*.99,h-.043,.29,sport?.063:.088)
  b.line(steel,chrome,bo*sign,belt+.016,z0+.05,bo*sign,belt+.063,z3,.019)
  b.line(plain,dark,X*.975,rr+.025,-ax,X*.975,rr+.025,ax,.067)
  b.line(paint,white,X*.99,rr+.074,-ax+.19,X*.996,rr+.097,ax-.196,.048)
  b.line(plain,black,X*.996,rr+.096,-ax+.39,X*.999,rr+.096,ax-.34,.009)
  b.line(plain,0x371b22,X*.984,rr+.121,z0+.24,X*.993,belt-.07,z0+.192,.006)
  b.line(steel,0x383c45,X*.964,belt-.043,z0+.111,X*.985,belt-.015,ax-.3,.014)
  b.box(plain,dark,X*.991,belt-.132,-ax+.129,.021,.049,.202)
  for(let i=0;i<3;i++)b.box(steel,0x9ca7a9,X*1.014,belt-.136,-ax+.111+i*.055,.032,.047,.012,0,-.335)

  for(let z of [sport?.46:.18,...(sport?[]:[ax-.2])]){
   b.box(steel,chrome,X*.987,belt-.10,z,.029,.035,.177)
   b.line(plain,0x24222a,X*.989,rr+.118,z+.135,X*.99,belt-.045,z+.125,.007)
  }
  b.line(plain,dark,sign*bo,belt+.07,z0+.22,X*1.092,belt+.107,z0+.231,.055)
  b.ball(paint,white,X*1.087,belt+.135,z0+.229,.151,.066,.094)
  b.ball(steel,chrome,X*1.087,belt+.135,z0+.28,.121,.047,.05)
  for(let z of [-ax,ax]){
   b.add(new T.CylinderGeometry(r+.047,r+.047,.194,40),plain,black,X*.917,r,z,1,1,1,0,0,pi/2)
   for(let j=0;j<22;j++){const f=j*pi/22,q=(j+1)*pi/22
    b.line(suv?plain:paint,suv?dark:white,X*1.017,r+(r+.055)*sin(f),z+(r+.055)*cos(f),X*1.017,r+(r+.055)*sin(q),z+(r+.055)*cos(q),suv?.033:.018)
   }
  }
  let xx=X*.662
  const headLED=color(0xffefd4).multiplyScalar(5.1),redLED=color(0xff2114).multiplyScalar(3.21)
  b.box(glass,0x151825,xx,base-.197,-l+.036,.474,.126,.118,-sign*.17)
  b.box(lit,headLED,xx,base-.166,-l-.03,.407,.019,.019,-sign*.17)
  b.box(lit,headLED,X*.824,base-.218,-l-.006,.039,.096,.02,-sign*.17,0,-sign*.4)
  for(let i=0;i<3;i++)b.ball(lit,headLED,X*(.518+.083*i),base-.214,-l-.053+i*.011,.024,.021,.011)
  b.box(plain,black,X*.72,rr+.177,-l+.046,.241,.15,.15,-sign*.195)
  for(let i=-1;i<=1;i++)b.box(steel,0x585956,X*.733,rr+.182+.037*i,-l-.031,.207,.007,.012,-sign*.195)
  b.box(lit,0xff9832,X*.894,base-.173,-l+.137,.029,.031,.125,-sign*.268)
  // Recessed rear lamps with segmented LED bars.
  b.box(glass,0x3c1419,xx,belt-.094,l-.004,.44,.144,.086,sign*.109)
  b.box(lit,redLED,xx,belt-.062,l+.042,.413,.024,.023,sign*.109)
  b.box(lit,redLED,X*.837,belt-.093,l+.024,.036,.076,.021,sign*.109,0,-sign*.45)
  for(let j=0;j<7;j++)b.box(lit,color(0xf81208).multiplyScalar(1.8),X*(.533+j*.041),belt-.122,l+.058-j*.004,.023,.039,.015,sign*.109,0,-sign*.358)

  b.box(plain,0x100f16,X*.727,rr+.147,l+.01,.238,.166,.078)
  for(let p of [-.055,.055]){
   b.add(new T.CylinderGeometry(.051,.055,.098,24),steel,0xb5b0a9,X*.719+p,rr+.131,l+.064,1,1,1,0,pi/2)
   b.add(new T.CylinderGeometry(.04,.04,.019,24),plain,0x09090d,X*.719+p,rr+.131,l+.106,1,1,1,0,pi/2)
  }
  b.box(lit,0xb12b1b,X*.713,rr+.274,l+.016,.204,.023,.019)
 }
 b.box(plain,0x10131c,0,rr+.23,-l,.839,sport?.185:.27,.07)
 for(let i=-1;i<2;i++)b.box(steel,0x454954,0,rr+.225+i*.05,-l-.037,.78,.014,.013)
 b.box(plain,dark,0,rr+.079,-l+.092,a*1.74,.073,.34)
 b.box(steel,chrome,0,base-.141,-l-.019,.095,.043,.019)
 b.box(plain,dark,0,rr+.143,l-.024,a*1.72,.208,.135)
 for(let i=-3;i<=3;i++)b.box(steel,0x282c33,i*.156,rr+.085,l+.047,.023,.136,.207,0,.137)
 b.box(plain,black,0,rr+.293,l-.013,.173*a+.437,.178,.057)
 b.box(steel,0x464044,0,rr+.396,l+.011,.681,.021,.054)
 b.box(plain,0x1b1a1d,0,rr+.32,l+.025,.502,.161,.027)
 b.plane(lettering(['V E N T O','S I E R R A','N U B E','P I C O'][t],'#16151b','#f4e3ba',1),white,0,belt-.114,l+.054,.323,.078)

 b.box(plain,black,0,belt-.101,l+.007,.926,.129,.045)
 b.box(lit,color(0xf81417).multiplyScalar(2.42),0,belt-.062,l+.038,.926,.017,.014)
 b.box(plain,white,0,rr+.321,l+.021,.452,.128,.03)
 b.plane(lettering('LUZ • 24','#fff5da','#213445',1),white,0,rr+.32,l+.048,.44,.121)
 if(sport||hatch){
   for(let s of [-1,1])b.box(plain,black,s*.548,sport?belt+.143:h-.053,sport?l-.225:z2,.049,.127,.164)
   b.box(steel,dark,0,sport?belt+.216:h+.016,sport?l-.204:z2+.045,a*1.69,.027,.206,0,-.14)
   for(let s of [-1,1])b.box(steel,0x21242a,a*.843*s,sport?belt+.219:h+.012,sport?l-.204:z2+.045,.022,.064,.212,0,-.145)
 }
 if(suv)for(let s of [-1,1])b.box(steel,0x495767,s*width*.865,h+.026,.535,.061,.061,2.043)
 b.finish(body)
 const wheel=new T.Group()
 function disc(rad,x,width,material,hue){
  b.add(new T.CylinderGeometry(rad,rad,width,44),material,hue,x,0,0,1,1,1,0,0,-pi/2)
 }
 function tyreProfile(points,material,hue){
  let g=new T.LatheGeometry(points.map(([x,ratio])=>new T.Vector2(r*ratio,x)),48)
  b.add(g,material,hue,0,0,0,1,1,1,0,0,-pi/2)
 }
 tyreProfile([[-.129,.66],[-.139,.872],[-.127,.954],[-.105,.994],[-.085,1.],[-.049,.996],[.049,.996],[.092,1.],[.122,.982],[.141,.926],[.146,.84],[.14,.773],[.123,.737]],rubber,0x1b1a1e)
 disc(.791*r,.139,.029,steel,0xe3e6e9)
 disc(.749*r,.156,.014,steel,0x22242a)
 disc(.602*r,.165,.01,steel,0x767882)
 disc(.372*r,.171,.011,steel,0x333539)
 for(let i=0;i<34;i++){
  let t=i*TAU/34
  b.ball(plain,black,.171,r*.535*cos(t),r*.535*sin(t),.004,.006,.006)
 }
 b.box(plain,0xc5291a,.176,-.024,.147,.014,.134,.043)
 for(let i=0;i<5;i++){
  let f=i*TAU/5
  for(let sign of [-1,1]){
   let t=f+sign*.173
   b.line(steel,0x424558,.185,.049*cos(f),.049*sin(f),.181,.723*r*cos(t),.723*r*sin(t),.03)
   b.line(steel,0xf2eee3,.201,.06*cos(f),.06*sin(f),.192,.72*r*cos(t),.72*r*sin(t),.012)
  }
  b.ball(steel,0x878786,.21,.057*cos(f),.057*sin(f),.008,.01,.01)
 }
 disc(.066,.196,.019,steel,0x2d3037);disc(.036,.212,.013,steel,0xd4d3d1)
 disc(.028,.22,.006,steel,0x292a31)
 b.finish(wheel)
 const low=new T.Group()
 b.box(paint,white,0,(rr+base)/2,0,a*1.975,base-rr,2*l)
 b.box(carGlass,white,0,(h+base)/2,(z1+z2)/2,a*1.59,h-base,z2-z1+.36)
 b.box(paint,white,0,h,(z1+z2)/2,width*2,.056,z2-z1)
 for(let s of [-1,1]){b.box(lit,0xffe2b2,s*a*.63,base-.133,-l-.01,.39,.09,.04);b.box(lit,0xff3322,s*a*.63,base-.11,l+.01,.39,.098,.04)
 for(let z of [-ax,ax])b.cylinder(plain,black,s*(a-.087),r,z,r,.251,pi/2)}
 b.finish(low)
 return {body,wheel,low,ax,a,r}
}
const chassisShadow=decal(drawtex(256,256,(c,w,h)=>{
 for(let i=0;i<22;i++){
 const j=5+i*1.83
 c.fillStyle='rgba(20,12,23,.113)'
 c.beginPath();c.roundRect(j,j*.76,w-j*2,h-j*1.52,27);c.fill()
 }
}),.94)
function addCar(x,z,yaw,t=0,c=pick(paints),route=null){
 let p=group(world,x,0,z);p.rotation.y=yaw
 let {body,wheel,low,ax,a,r}=carModels[t]??(carModels[t]=carModel(t))
 let hi=body.clone(),lo=low.clone();p.add(hi,lo);lo.visible=false
 const custom=carPaint.clone();custom.color.set(c)
 for(let o of [...hi.children,...lo.children])if(o.material===carPaint)o.material=custom
 let wheels=[]
 for(let side of [-1,1])for(let dir of [-1,1]){
 let g=group(hi,side*(a-.112),r,dir*ax),w=wheel.clone();g.add(w);if(side===-1)w.rotation.y=pi;wheels.push({g,w,side,dir})
 }
 let tail=group(hi),h=[.8,1.09,.93,.93][t]
 for(let s of [-1,1]){
  sprite(hi,.653*s,h-.039,types[t].len/2+.116,.77,0xff160a,.467)
  sprite(hi,.64*s,h-.168,-types[t].len/2-.121,.928,0xffd5aa,.523)
 }
 for(let s of [-1,1])sprite(tail,.65*s,h,types[t].len/2+.102,1.17,0xff1a10,.8)
 tail.visible=false
 let b=new Batch();b.plane(chassisShadow,0xffffff,0,.016,0,a*2.72,types[t].len*1.19,0,-pi/2);b.shadow(0,.025,0,a*3.45,types[t].len*1.35);b.finish(p,false,false)
 let car={x,z,yaw,t,p,hi,lo,wheels,tail,paint:custom,lodPaint:custom,baseColor:c,speed:0,steer:0,slide:0,roll:0,route,model:types[t]}
 autos.push(car);return car
}
// Tailored cross-sections form the fabric, shoes and head of a jointed figure.
function taper(b,m,c,rows,n=14){
 let p=[],id=[],uv=[]
 for(let k=0;k<rows.length;k++){
  let [y,w,d,z=0,x=0]=rows[k]
  for(let i=0;i<n;i++){
   let t=i*TAU/n,u=k*n+i,a=k*n+(i+1)%n
   p.push(x+w*sin(t),y,z+d*cos(t));uv.push(i/n,k/rows.length)
   if(k)id.push(u-n,a-n,u,a-n,a,u)
  }
 }
 let end=p.length/3-n
 for(let i=2;i<n;i++)id.push(0,i,i-1,end,end+i-1,end+i)
 b.add(geo(p,id,uv),m,c,0,0,0)
}
const coatMat=std(), printMat=new T.MeshStandardMaterial({map:drawtex(256,256,(c,w,h)=>{
 c.fillStyle='#ffdb81';c.beginPath();c.arc(128,101,83,0,TAU);c.fill()
 c.globalCompositeOperation='destination-out';for(let i=0;i<8;i++)c.fillRect(0,82+14*i,256,2+i*1.1);c.globalCompositeOperation='source-over'
 c.textAlign='center';c.font='700 54px oswald';c.fillStyle='#fff9ed';c.fillText('COSTA LUZ',128,206,244);c.font='700 19px manrope';c.fillText('M O T O R   C L U B',128,233)
}),transparent:true,alphaTest:.32})
function person(parent,isPlayer=false,index=0){
 const node=group(parent),pelvis=group(node,0,.926,0),spine=group(pelvis),head=group(spine,0,.604,-.03),b=new Batch()
 let skin=isPlayer?0xad6241:pick([0x784027,0xde9571,0xc88955,0x835239]),hair=0x241914,denim=pick([0x233145,0x2a292c,0x343b44]),coat=isPlayer?coatMat:plain,col=isPlayer?0xffffff:pick([0xffc33f,0x28ada6,0x1e4354,0xe56c55,0xf9eddc,0x697bcb]),cream=0xffeed9
 if(!isPlayer){skin=swatches[index%30];col=[0x174354,0x324855,0xb1a9ad,0x292a32,0xc2bdb2,0xa94a35,0x9f9368,0x4a617b,0x3e8479][index%9]}
 if(isPlayer&&index)skin=swatches[index]
 let man=index%3!==2
 taper(b,plain,denim,[[-.062,.137,.089],[.015,.171,.128,.012],[.112,.16,.104]])
 b.finish(pelvis)
 taper(b,coat,col,[[.036,.16,.11],[.065,.169,.118],[.086,.164,.119],[.101,.188,.132],[.136,.174,.134],[.155,.187,.134],[.25,.182,.129],[.346,.205,.135,-.004],[.432,.234,.143,-.007],[.485,.241,.124,-.006],[.521,.184,.109],[.545,.092,.084,-.014]],22)
 taper(b,plain,skin,[[.494,.083,.073],[.59,.069,.069,-.025],[.685,.084,.093,-.035]])
 taper(b,coat,col,[[.495,.129,.104],[.565,.111,.095,-.013],[.584,.108,.096,-.01]])
 if(isPlayer){
  b.plane(printMat,0xffffff,0,.343,.142,.239,.226,0,-.043)
  b.line(plain,0x49332b,0,.063,-.122,0,.449,-.153,.012)
  for(let s of [-1,1])b.line(plain,cream,s*.095,.172,-.116,s*.143,.241,-.086,.008)
  taper(b,plain,cream,[[.049,.171,.122],[.062,.174,.122]])
 }
 b.finish(spine)
 if(isPlayer&&!index){
 taper(b,plain,skin,[[.004,.046,.078,-.061],[.041,.083,.094,-.046],[.101,.101,.116,-.02],[.181,.102,.107,-.011],[.232,.091,.092],[.256,.057,.066]],18)
 b.ball(plain,hair,0,.168,.026,.117,.127,.118)
 b.ball(plain,hair,0,.105,.069,.085,.064,.062)
 b.ball(plain,skin,0,.102,-.135,.018,.03,.021)
 for(let s of [-1,1]){
  b.ball(plain,skin,s*.102,.1,.005,.021,.036,.023)
  b.ball(plain,0x171d24,s*.049,.125,-.121,.048,.03,.019,s*-.34)
  b.line(plain,black,s*.102,.131,-.016,s*.09,.137,-.111,.009)
 }
 b.box(plain,black,0,.134,-.136,.047,.009,.009)
 b.box(plain,0x612f28,0,.06,-.136,.049,.005,.006)
 }else{
   const i=index%30
   const shade=[4,7,13,22,24,28].includes(i)?0x766050:[11,25].includes(i)?0xb5834f:i===20?0x7d3523:0x261915
   b.ball(plain,skin,0,.118,.008,.102,.127,.106)
   for(let side of [-1,1]){
    b.ball(plain,skin,side*.102,.109,-.007,.019,.036,.023)
    if(i%3===2||i===1)b.add(new T.TorusGeometry(.022,.004,6,16),steel,0xffd079,side*.117,.065,-.022)
   }
   if(![10,28].includes(i)){
    b.ball(plain,shade,0,.198,.018,.116,.087,.138)
    b.ball(plain,shade,0,.139,.081,.101,.098,.064)
    if([0,2,5,9,12,16,17,19,20,24,29].includes(i))
     for(let k=0;k<17;k++)b.ball(plain,shade,.092*sin(k*2.39),.231+.016*cos(k*4),.097*cos(2.39*k),.043,.051,.041)
    if(!man||i===24||i===6)for(let k=-4;k<5;k++)b.ball(plain,shade,.106*sin(k*.38),.107,.11*cos(k*.38),.039,.141+(i%4)*.021,.052)
   }
   if(i%4===0)b.line(steel,0xeccd8a,-.095,-.057,-.102,.085,-.059,-.097,.009)
 }
 if(isPlayer&&!index||index===3){
  taper(b,plain,0x1b2532,[[.164,.125,.141,-.004],[.19,.128,.146,-.003],[.237,.116,.133],[.272,.079,.094],[.284,.034,.044]],24)
  b.ball(plain,0x1b2532,0,.17,-.141,.129,.014,.107)
  b.ball(plain,0x303743,0,.285,0,.013,.008,.013)
  b.box(coat,col,0,.19,.143,.077,.022,.005)
  b.box(plain,cream,0,.211,-.144,.035,.035,.005)
 }else if(!man)b.ball(plain,hair,0,.034,.117,.098,.159,.054)
 b.finish(head)
 let joints=[]
 for(let s of [-1,1]){
  let leg=group(pelvis,.094*s,-.004,0),knee=group(leg,0,-.426,0),foot=group(knee,0,-.394,.003)
  taper(b,plain,denim,[[-.466,.067,.067],[-.403,.077,.081,-.009],[-.372,.073,.074],[-.351,.084,.092],[-.297,.083,.094],[-.163,.095,.105],[.004,.093,.11],[.044,.077,.087]])
  if(isPlayer)b.box(plain,0x344256,0,-.052,.101,.116,.112,.011)
  b.finish(leg)
  taper(b,plain,denim,[[-.373,.062,.064],[-.351,.071,.067],[-.325,.061,.061],[-.293,.068,.071],[-.257,.064,.064,.006],[-.144,.077,.084,.012],[-.081,.073,.08,.008],[.018,.074,.078],[.052,.059,.055]])
  b.finish(knee)
  taper(b,plain,cream,[[-.089,.073,.148,-.067],[-.071,.078,.152,-.068],[-.034,.073,.141,-.066],[.013,.071,.099,-.026],[.073,.063,.068,.002]])
  taper(b,plain,0xe1e0e0,[[-.098,.075,.15,-.068],[-.076,.08,.153,-.068]])
  b.box(coat,col,0,-.041,.076,.084,.024,.011)
  b.finish(foot)
  let arm=group(spine,s*.216,.443,0),elbow=group(arm,0,-.304,.008)
  taper(b,coat,col,[[-.341,.065,.067],[-.3,.074,.076],[-.274,.069,.067],[-.25,.073,.074],[-.122,.079,.081],[-.018,.086,.092],[.034,.073,.079],[.066,.046,.055]])
  if(isPlayer)taper(b,plain,cream,[[-.169,.081,.084],[-.145,.082,.084]])
  b.finish(arm)
  taper(b,coat,col,[[-.264,.044,.048],[-.218,.05,.05],[-.199,.062,.061],[-.176,.059,.061],[-.145,.066,.063],[-.096,.07,.07],[-.009,.068,.07],[.038,.052,.054]])
  b.ball(plain,skin,0,-.311,-.013,.043,.084,.049)
  b.ball(plain,skin,-s*.027,-.305,-.049,.018,.037,.023)
  b.finish(elbow)
  joints.push({s,leg,knee,foot,arm,elbow})
 }
 if(!man)node.scale.set(.86,.95,.9);else node.scale.set(1.055,1,1.04)
 b.shadow(0,.023,0,1.1,.95);b.finish(node,false,false)
 let figure={node,pelvis,head,spine,joints,phase:0,pace:0}
 if(!isPlayer||index){sculpt(figure,index);node.scale.multiplyScalar(.94+index%7*.019)}
 return figure
}
function animateHuman(o,speed,dt,jump=0){
 let k=o.pace=smooth(o.pace,clamp(speed/2),13,dt),run=clamp((speed-2.7)/3.3),p=o.phase+=dt*(7+run*4.3)*clamp(speed/1.76)
 o.pelvis.position.y=.926+(.026+.017*run)*k*(-cos(2*p))-.025*k+.004*sin(time*2.49)
 o.pelvis.rotation.y=-.12*sin(p)*k
 o.spine.rotation.set(-.04-.19*run-.09*jump,.29*sin(p)*k,.035*k*cos(p))
 o.head.rotation.x=.01+.13*run;o.head.rotation.y=-.14*sin(p)*k+sin(time*1.55)*.17*(1-k)
 for(let {s,leg,knee,foot,arm,elbow} of o.joints){
  let t=p+(s>0?pi:0)
  leg.rotation.x=k*((.43+.36*run)*sin(t)+.15+.18*run)+jump*(s>0?.96:.2)
  knee.rotation.x=-.07-k*(.62+run*.99)*pow(.5+.5*cos(t+.69),2)-jump*.78
  foot.rotation.x=-(leg.rotation.x+knee.rotation.x)*.69
  arm.rotation.set(-.146-(.35+.48*run)*k*sin(t)-run*.32+jump*s*.82,0,s*(.122+.045*k+.24*jump))
  elbow.rotation.x=.275+run*.99+.194*k*cos(t)+jump*.49
 }
}

