// The harbour divides the east shore in two. World units are metres.
const bounds={west:-613,east:200,north:-384,south:384},bridges=[-144,0,144],routes=[],woods=[],roadNodes=[]
const addStreet=(x,z,X,Z,width=13)=>{
 const b=new Batch(),length=hypot(X-x,Z-z),angle=Math.atan2(X-x,Z-z)
 routes.push({x,z,X,Z,width})
 b.frame((x+X)/2,(z+Z)/2,angle)
 b.plane(road,0x93929a,0,-.038,0,width,length,0,-pi/2)
 for(let s of [-1,1]){
  b.plane(plain,mark,(width/2-.53)*s,-.017,0,.115,length,0,-pi/2)
  b.plane(plain,center,.108*s,-.019,0,.104,length,0,-pi/2)
  if(width>17)for(let y=-length/2+2;y<length/2;y+=7)b.plane(plain,mark,s*4.85,-.016,y,.135,3.8,0,-pi/2)
 }
 b.finish(world,false).forEach(o=>o.userData.ground=true)
}
const terrain=(x,z)=>Math.pow(clamp((-x-448)/151),1.85)*(35+9*sin(z*.024)+6*cos(z*.056+x*.025)+4*sin(.134*x+.12*z))
function landTile(x,z,w,d,m,c){
 const b=new Batch()
 b.plane(m,c,x,-.062,z,w,d,0,-pi/2)
 b.finish(world,false).forEach(o=>o.userData.ground=true)
}
landTile(-301,0,289,770,grass,0xa6c392)
landTile(0,270.75,313,228.5,grass,0xa2c786)
landTile(0,-299.5,313,171,pavement,0xc0b099)
for(const [z,d] of [[270.75,228.5],[-299.5,171]])landTile(179,z,45,d,sand,0xffdda1)
for(let z=-330;z<=330;z+=110){
 const b=new Batch()
 const g=new T.PlaneGeometry(205,110,38,28);g.rotateX(-pi/2)
 let p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-548.5,Z=p.getZ(i)+z
  p.setY(i,terrain(x,Z)-.067)
  g.attributes.uv.setXY(i,x/13,Z/13)
 }
 g.computeVertexNormals();b.add(g,grass,0x7ca46b,-548.5,0,z)
 for(let i=0;i<78;i++){
  const x=range(-627,-451),Z=z+range(-54,54),h=range(3,10),y=terrain(x,Z)
  b.cylinder(plain,0x4e3632,x,y+h*.23,Z,.18,h*.62)
  for(let k=0;k<3;k++)b.add(new T.ConeGeometry(1,1,7),plain,[0x173b38,0x235438,0x335933][k],x,y+h*(.48+k*.19),Z,h*(.291-k*.04),h*.661,h*(.291-k*.04))
  solid(x,Z,.4,.4,'tree')
 }
 woods.push({x:-528,z,items:b.finish(world,false)})
}
for(let z of [-350,-235,0,235,350])addStreet(-425,z,-145,z,z===0?21:13)
for(let z of [-144,-72,72,144])addStreet(-424,z,-156.5,z)
for(let x of [-416,-288,-216])addStreet(x,-356,x,356,x===-416?22:14)
for(let z of [-350,-235,235,350])addStreet(-150,z,154,z,z===350?21:14)
for(let x of [-144,-72,0,72,144]){
 addStreet(x,156.5,x,357);addStreet(x,-357,x,-221)
}
for(let x of bridges){
 addStreet(x,-229,x,-156.5)
 const b=new Batch()
 b.box(stucco,0x827268,x,-.732,-185.5,16.9,1.34,57.5)
 for(let side of [-1,1]){
  const X=x+side*7.9
  b.box(stucco,0xd4cdd1,X,.37,-185.4,.63,.94,56.9)
  b.box(lit,color(0xffbf78).multiplyScalar(3.2),X,.858,-185.4,.37,.045,56.9)
  solid(X,-185.4,.77,57.1,'rail')
  for(let z of [-205,-168]){
   b.box(stucco,0xeee4d8,X,4.7,z,.974,9.4,.975)
   b.box(lit,color(0x67d9ff).multiplyScalar(3.7),X,9.58,z,1.09,.39,1.09)
   for(let j=1;j<=6;j++)b.line(steel,0xded7c7,X,8.66,z,X,1,z+j*(z<-185?2:-2),.052)
  }
 }
 b.finish(world)
}
for(let [x,X] of [[-136,-8],[8,136],[152,202]]){
 solid((x+X)/2,-185.5,X-x,57,'canal')
}
solid(-154.5,-185.5,5,57,'canal')
for(let z of [-215,-156]){
 const b=new Batch()
 for(let x=-129;x<139;x+=9)if(abs(x)>8){b.box(stucco,0x766c75,x,.015,z,.57,1.25,1.33);b.box(lit,0xffc697,x,.775,z,.435,.301,.71)}
 b.finish(world)
}
for(let x of [-106,-76,38,93]){
 const b=new Batch();b.frame(x,-187,Math.PI*.48)
 for(let i=0;i<5;i++){
  b.box(plain,i===1?0x13435e:0xfaf2d1,0,.22+i*.68,i*1.07,5.92-i*.65,.713,19-i*2.166)
  if(i>=2)b.box(glass,0x34758a,0,.65+i*.68,i*1.07,5.271-i*.54,.437,17-i*2.166)
  for(let s of [-1,1])b.box(lit,color(i===0?0x13ddef:0xffc07b).multiplyScalar(2.2),s*(2.98-i*.325),.45+i*.68,i*1.07,.049,.057,17-i*2.1)
 }
 b.cylinder(steel,0xffffff,0,5.64,4,.09,4.142)
 b.finish(world,false)
}
function lot(x,z,rot,idx,floors,w=24,d=22){
 let h=buildHouse(x,z,rot,w,d,idx,floors)
 const b=new Batch()
 b.frame(x,z,rot)
 b.plane(pavement,0xe3dacb,0,-.008,1,w+5,d+6,0,-pi/2)
 if(idx===17||idx===21){
   b.box(plain,0xe4ddca,0,.05,-d*.5-5,16,.21,7)
   b.box(glass,0x219ca7,0,.17,-d*.5-5,15,.07,6.42)
   b.box(lit,0x4ad8e9,0,.201,-d*.5-7.92,14,.034,.123)
 }else if(idx===14){
   b.box(steel,0xc4d8ce,0,4.64,d*.5+7,20,.52,8)
   for(let i of [-7,-3.6,3.6,7]){
    b.box(steel,0x25383d,i,2.22,d*.5+7,.369,4.45,.38)
    b.box(plain,0x167169,i,.816,d*.5+7,1.11,1.631,1.56)
    b.box(lit,0xffd7a8,i,1.41,d*.5+7.82,.81,.3,.06)
    localBlock(b,i,d*.5+7,1.11,1.56,'tree')
   }
 }else if(idx===19){
   for(let j of [-7,6]){b.cylinder(brick,0xab7e66,j,13,-5,1.21,26);b.cylinder(lit,0xff7240,j,26,-5,1.22,.46)}
 }
 b.frame();b.finish(world,false)
 return h
}
for(let i=0;i<8;i++){
 const x=-126+i*36
 lot(x,-264,0,[8,15,12,16,20,18,4,0][i], [7,5,13,3,23,11,9,16][i])
 lot(x,-322,pi,[4,20,6,8,2,10,5,15][i], [16,21,6,15,5,11,13,3][i])
 for(let z of [190,302])lot(x,z,0,(i+z)%3===0?21:17,1,21,20)
}
for(let i=0;i<9;i++){
 const z=[-318,-269,-190,-107,-38,37,110,183,290][i]
 lot(-250,z,pi/2,[13,15,2,16,14,18,20,1,4][i],i%4+2)
 if(i!==4)lot(-329,z,-pi/2,i<4?19:21,i<4?2:1,29,25)
}
lot(-362,41,pi,14,1);lot(-376,-40,0,16,2)
for(let s of [-1,1]){
 for(let i=0;i<31;i++){
  const Z=-365+i*24,X=-393+range(-2,2),b=new Batch()
  if(routes.some(r=>r.X!==r.x&&abs(r.z-Z)<12))continue
  if(s<0){
   b.cylinder(wood,0x885735,X,2,Z,.265,4.6)
   for(let j=0;j<4;j++)b.add(bushGeo,plain,0x386634,X+range(-1.3,1.3),range(4.5,6.6),Z,2.64,2.71,2.45)
  }else if(abs(Z)>167&&!(Z<-155&&Z>-221))palm(b,163,Z,range(.79,1.31))
  b.finish(world,false)
 }
}
for(let i=0;i<16;i++){
 const path=loopPath(-416,-350,-288,350,i%2===0)
 const c=addCar(0,0,0,i%4,pick(paints),{path,s:i/16*path.len,speed:14+i%6})
 path.set(c,c.route.s)
}
// Constrain routing to connections between drivable streets and bridges.
for(let x of lanes)for(let z of lanes){
 if(x!==144)routes.push({x,z,X:x+72,Z:z,width:12})
 if(z!==144)routes.push({x,z,X:x,Z:z+72,width:12})
}
for(let x of lanes)routes.push({x,z:144,X:x,Z:157,width:12})
for(let z of lanes)routes.push({x:-157,z,X:-144,Z:z,width:12})
for(let x of bridges)routes.push({x,z:-158,X:x,Z:-144,width:12})
for(const i of routes.filter(r=>r.x===r.X))for(const j of routes.filter(r=>r.z===r.Z)){
 if(i.x>=min(j.x,j.X)-6&&i.x<=max(j.x,j.X)+6&&j.z>=min(i.z,i.Z)-6&&j.z<=max(i.z,i.Z)+6&&!roadNodes.some(o=>o.x===i.x&&o.z===j.z))roadNodes.push({x:i.x,z:j.z,links:[]})
}
for(const a of roadNodes)for(const axis of ['x','z']){
 const other=axis==='x'?'z':'x'
 const b=roadNodes.filter(n=>n[other]===a[other]&&n[axis]>a[axis]).sort((l,r)=>l[axis]-r[axis])[0]
 if(!b||a.z<-200&&b.z>=-144&&a.x>-150&&!bridges.includes(a.x))continue
 a.links.push(b);b.links.push(a)
}
function pathTo(a,b){
 const closest=p=>roadNodes.reduce((l,r)=>dist(l,p)<dist(r,p)?l:r)
 let start=closest(a),end=closest(b),todo=new Set([start]),prev=new Map(),length=new Map([[start,0]])
 while(todo.size){
  let n=[...todo].reduce((l,r)=>length.get(l)<length.get(r)?l:r)
  if(n===end)break
  todo.delete(n)
  for(let m of n.links){
   let d=length.get(n)+dist(m,n)
   if(d<(length.get(m)??Infinity)){length.set(m,d);prev.set(m,n);todo.add(m)}
  }
 }
 let list=[b]
 for(let n=end;n;n=prev.get(n))list.unshift(n)
 return list
}
