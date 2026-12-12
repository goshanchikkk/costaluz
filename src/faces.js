// UV anchors are measured in each portrait's own tile (six columns, five rows).
const portraitEyes=[102,95,119,106,96,109,86,96,108,97,83,100,98,93,109,93,91,105,93,92,96,94,86,99,83,88,96,90,86,96]
const portraitMouth=[158,153,174,162,154,163,145,151,164,151,143,158,154,147,164,149,150,159,153,145,150,149,140,155,140,143,149,144,141,148]
const faceMaterial=std({map:tex.residents,roughness:.72,emissiveMap:tex.residents,emissive:0xffffff,emissiveIntensity:.23,side:T.DoubleSide})
const swatches=[0xab694b,0x71442d,0xc6815c,0xa26746,0xb47c5c,0xc8866d,0x8c4d2b,0xba7b52,0xc18564,0xbe7c57,0x794729,0xdd9c76,0xb17352,0xbb835e,0x935438,0xa76b49,0xae6c4a,0xcd8565,0xb07755,0xad6e51,0xd78f66,0x784327,0xad795c,0xd79072,0x955736,0xc38254,0xad6c4b,0xaf7051,0xc58361,0xaf6741]
function sculpt(fig,index){
 const head=fig.head,i=index%30
 const p=[],uv=[],idx=[],rows=25,cols=26
 const eye=portraitEyes[i],lip=portraitMouth[i]
 const gauss=(x,w)=>Math.exp(-x*x/w)
 for(let j=0;j<=rows;j++){
  const y=j/rows,Y=.005+y*.21
  let width=.104*(.454+.553*Math.pow(1-Math.pow(1-y,7),.72))*(1-.073*gauss(y-1,.026))
  for(let k=0;k<=cols;k++){
   let f=k/cols*2-1,t=f*1.52,x=width*sin(t)
   let nose=.032*gauss(x,.00022)*gauss(y-.47,.032),brow=.008*gauss(y-.68,.006)
   const z=-.027-.118*cos(t)-nose-brow+.009*gauss(y-.58,.005)
   p.push(x,Y,z)
   const v0=lip+(eye-lip)*(y-.238)/.35
   uv.push((i%6+.524+sin(t)*.274)/6,1-(floor(i/6)+v0/234)/5)
   const a=j*(cols+1)+k
   if(k&&j)idx.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1)
  }
 }
 const g=geo(p,idx,uv)
 const surface=mesh(g,faceMaterial,head)
 surface.castShadow=false
 const orig=g.attributes.position.array.slice()
 fig.face={i,g,orig}
}
function expression(f,talk,angry){
 const face=f.fig.face
 if(!face)return
 const {g,i,orig}=face,attr=g.attributes.position
 const blink=clamp(1-abs(((time+i*.831)%4.27)-.12)/.095)
 for(let k=0;k<attr.count;k++){
  const y=orig[3*k+1],x=orig[3*k]
  let mouth=Math.exp(-((y-.042)**2)/.00024-x*x/.001)
  let eye=Math.exp(-((y-.128)**2)/.00019-((abs(x)-.042)**2)/.00041)
  attr.setY(k,y+eye*(.019*blink-(angry?.005:0))-mouth*(talk?.006*(1+sin(time*20)):0))
 }
 attr.needsUpdate=true
}
