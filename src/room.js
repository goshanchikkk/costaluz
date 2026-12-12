let rooms=new Map(),interior=null,furniture=[]
room.background=color(0xffe6c6)
room.add(new T.HemisphereLight(0xffe7d6,0xc0aac3,1.23))
let mainLight=new T.PointLight(0xffcd92,41,20,1.77);mainLight.position.set(1,4,0);room.add(mainLight)
let fill=new T.DirectionalLight(0xd4e7ff,1.06);fill.position.set(-4,7,3);room.add(fill)
let roomArt=[]
for(let j=0;j<5;j++){
 let t=drawtex(384,384,(c,w,h)=>{
 c.fillStyle=pick(['#18344e','#204148','#312438','#1b4770']);c.fillRect(0,0,w,h)
 for(let i=0;i<11;i++){
 c.fillStyle=pick(['#f0906b','#e04e28','#ffe2ad','#4caf93','#4394a1','#35647e'])
 c.beginPath();c.arc(range(40,350),range(30,297),range(29,111),0,TAU);c.fill()
 }
 for(let k=0;k<8;k++){c.fillStyle=k%2?'#1e2c3a':'#eebb58';c.fillRect(0,286+k*14,w,range(1,12))}
 })
 roomArt.push(std({map:t}))
}
function getRoom(idx){
 if(rooms.has(idx))return rooms.get(idx)
 const [name,kind,bg,fg,shade]=places[idx],style=idx%6,theme=color(bg),cream=0xffeed9,trim=0x392b2c,teal=0x184449
 let p=group(room),b=new Batch(),obstacles=[]
 function block(x,z,w,d){obstacles.push({x,z,w:w*.5,d:d*.5})}
 b.plane([1,3,5].includes(style)?wood:pavement,[1,3,5].includes(style)?0xffe6c6:pavementColor,0,0,0,16.3,14.4,0,-pi/2)
 b.box(plain,cream,0,5.25,0,16.4,.21,14.3)
 for(let i=0;i<4;i++){
  let r=i*pi/2,w=i%2?14.18:16.19,d=i%2?8:7
  b.frame(0,0,r);b.box(style===1&&i===0?brick:stucco,i===0?shade:cream,0,2.573,-d,w,5.188,.206)
  b.box(plain,trim,0,.127,-d+.128,w,.25,.07)
  b.box(plain,theme,0,4.81,-d+.17,w,.281,.146)
  b.box(lit,color(0xffbb72).multiplyScalar(3.),0,4.632,-d+.17,w,.061,.16)
  if(i===2){
   b.box(steel,trim,0,1.522,-6.84,2.175,3.027,.149)
   b.box(glass,0x68a6ac,0,1.437,-6.743,1.913,2.802,.061)
   b.box(steel,0xe7bd6e,0,1.411,-6.672,.066,2.798,.09)
   b.plane(lettering('ВЫХОД','#08866c'),0xffffff,0,3.443,-6.806,1.92,.511)
   for(let s of [-1,1])windows(b,facades[2],4.354*s,2.11,-6.873,5.831,3.625,3,1)
  }
  if(i===1||i===3)for(let k=-1;k<=1;k++){
   let x=k*3.74;b.box(plain,trim,x,2.617,-7.816,2.515,2.515,.116)
   b.plane(roomArt[(idx+i+k)%5],0xffffff,x,2.617,-7.744,2.347,2.347)
  }
 }
 b.frame();b.box(plain,trim,0,3.278,-6.797,6.872,1.728,.134)
 b.plane(lettering(name,bg,fg),0xffffff,0,3.275,-6.722,6.586,1.573)
 function sofa(x,z,w,r=0){
  b.frame(x,z,r)
  b.box(plain,theme,0,.375,0,w,.519,.971)
  b.box(plain,theme,0,.733,-.433,w,1.082,.283,0,-.116)
  for(let s of [-1,1]){b.box(plain,theme,(w/2-.117)*s,.617,0,.244,.513,.932)
  b.box(plain,shade,(w/2-.473)*s,.859,-.112,.485,.485,.171,0,-.293,.151*s)}
  b.shadow(0,.009,0,w*1.7,2.508);block(x,z,w,1.109);b.frame()
 }
 function plant(x,z){
  b.cylinder(stucco,cream,x,.476,z,.455,.95)
  b.cylinder(plain,trim,x,.925,z,.441,.105)
  for(let j=0;j<13;j++){let t=j*2.39
  b.ball(leaves,pick([0x4c8830,0x28573a,0x75a249]),x+.231*sin(t),1.346+range(0,.45),z+.231*cos(t),.163,range(.541,.878),.073,t,range(.261,.88))}
  b.shadow(x,.012,z,2.266,2.266);block(x,z,.951,.951)
 }
 for(let s of [-1,1]){plant(6.841*s,5.609);plant(6.639*s,-5.671)}
 for(let x of [-4,0,4])for(let z of [-3.6,1.4]){
  b.cylinder(steel,trim,x,4.695,z,.018,.956)
  b.add(new T.CylinderGeometry(.243,.544,.38,24),plain,style===1?teal:theme,x,4.204,z)
  b.cylinder(lit,color(0xffce8a).multiplyScalar(5.2),x,4.021,z,.525,.054)
  sprite(p,x,3.984,z,2.66,0xffce88,.39)
 }
 let cx=style===2||style===5?-3.16:0,cz=-4.087
 if(style!==5){
  b.box(style===1?wood:stucco,theme,cx,.604,cz,5.078,1.216,1.131)
  b.box(stucco,cream,cx,1.268,cz,5.34,.138,1.361)
  b.box(lit,0xfed38c,cx,1.086,cz+.581,5.066,.061,.046)
  b.box(plain,0x243043,cx+1,1.37,cz,.273,.156,.293)
  b.box(plain,0x344256,cx+1,1.608,cz,.658,.399,.083,0,.218)
  b.shadow(cx,.019,cz,8.392,2.89)
  block(cx,cz,5.463,1.333)
 }
 if(style===0||style===5){
  b.box(plain,theme,0,.018,1,7.63,.036,4.646)
  b.box(plain,cream,0,.047,1,7.2,.024,4.226)
  sofa(-3.62,.02,3.183);sofa(3.62,.02,3.183);sofa(-3.62,3.346,3.183,pi);sofa(3.62,3.346,3.183,pi)
  for(let s of [-1,1]){let x=3.62*s
   b.cylinder(steel,trim,x,.314,1.682,.283,.628);b.cylinder(wood,cream,x,.659,1.682,.794,.11);block(x,1.682,1.6,1.6)}
  if(style===5){
   b.box(plain,trim,0,.331,-4.637,4.27,.661,3.871)
   b.box(plain,cream,0,.796,-4.637,4.176,.298,3.724)
   b.box(plain,theme,0,.969,-3.987,4.223,.188,2.43)
   for(let s of [-1,1])b.box(plain,cream,s,1.09,-5.936,1.683,.381,.802)
   block(0,-4.637,4.27,3.871)
  }
 }else if(style===1){
  for(let x of [-4.841,-2.14,2.14,4.841])for(let z of [-.65,3]){
   b.cylinder(steel,trim,x,.439,z,.159,.878);b.cylinder(wood,cream,x,.904,z,.759,.104)
   b.cylinder(plain,cream,x,.999,z,.109,.236);b.shadow(x,.014,z,2.64,2.83)
   for(let s of [-1,1]){b.cylinder(steel,trim,x,.247,z+.999*s,.101,.494);b.cylinder(plain,teal,x,.506,z+.999*s,.399,.139)}
   block(x,z,1.41,2.561)
  }
 }else if(style===2){
  // Turntable with a scale design study behind the desk
  b.cylinder(steel,0x262633,3,.157,-1.62,2.56,.314)
  b.cylinder(plain,0xc0ad94,3,.388,-1.62,.307,.456)
  let demo=carModels[idx===2?0:1].body.clone();demo.position.set(3,.713,-1.62);demo.rotation.y=2.49;demo.scale.setScalar(.68);p.add(demo)
  let model=carModels[idx===2?0:1]
  for(let i of [-1,1])for(let j of [-1,1]){let wh=model.wheel.clone();demo.add(wh);wh.position.set(i*(model.a-.103),model.r,model.ax*j);wh.rotation.y=i>0?0:pi}
  block(3,-1.62,4.898,4.918);sofa(-4.399,2.678,3.68,pi)
 }else if(style===3){
  for(let x of [-5,5])for(let z of [-1,3]){
   b.box(wood,0xffe0b1,x,.186,z,3.678,.365,1.261)
   for(let j=-1;j<2;j++){
    let xx=x+j*1.15;b.ball(plain,pick([0xf57142,0x38afa9,0xfcd154]),xx,1.907,z,.525,1.718,.108,0,-.116,-.161)
    b.box(plain,cream,xx,1.94,z+.113,.037,2.775,.028,0,-.116,-.161)
   }block(x,z,3.671,1.26)
  }
 }else{
  for(let x of [-3.98,3.98])for(let z of [-1.46,2.588]){
   b.box(stucco,cream,x,.67,z,1.776,1.352,1.776)
   b.add(new T.TorusKnotGeometry(.583,.172,52,9),shiny,pick([0xbc7152,0xecaf53,0x266673]),x,2.316,z,1,1,1,random(),random())
   block(x,z,1.8,1.8);b.shadow(x,.015,z,3.93,3.93)
  }
 }
 b.finish(p,false);let res={p,obstacles,cx,cz};rooms.set(idx,res);return res
}

