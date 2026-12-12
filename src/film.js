// Floor reflection is rendered from a camera below the road. Only the upper scene is in layer 1.
const hdrOK = renderer.extensions.has('EXT_color_buffer_float')
const gl=renderer.getContext()
const colorSamples=hdrOK?gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES):[]
const msaaLimit=colorSamples?.length?max(...colorSamples):0
const hasFilm=()=>data.q>0&&hdrOK
const floorCam=new T.PerspectiveCamera()
floorCam.layers.set(1)
world.traverse(o=>{
 if(!o.userData.ground&&o!==ocean&&![road,pavement,grass,sand,blob,chassisShadow].includes(o.material))o.layers.enable(1)
})
const fpTarget=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{depthBuffer,type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const wetView=fpTarget(true),wetActive={value:0},inverseScreen={value:new T.Vector2(1,1)}
const floorDirection=v()
function surfaceReflections(m,paver){
 m.customProgramCacheKey=()=>paver?'rainTiles12':'rainRoad12'
 m.onBeforeCompile=s=>{
  s.uniforms.streets={value:wetView.texture};s.uniforms.inverseSize=inverseScreen;s.uniforms.rain=wetActive;s.uniforms.grit={value:tex.clean_asphalt}
  s.vertexShader='varying vec3 streetCoord;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n streetCoord=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=`
  uniform sampler2D streets;uniform sampler2D grit;uniform vec2 inverseSize;uniform float rain;
  varying vec3 streetCoord;
  float grain(vec2 q){
   vec3 p=fract(vec3(q.xyx)*.1031);
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
  }
  float patchNoise(vec2 q){
   vec2 f=fract(q),i=floor(q);f=f*f*(3.-2.*f);
   return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
  }
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
  if(rain>.001){
   vec2 coord=streetCoord.xz;
   vec2 st=coord*.46+25.412;
   vec2 warp=texture2D(normalMap,vNormalMapUv).xy-.5;
   float chip=texture2D(grit,coord*.078).g;
   float wet=patchNoise(st*.47)*.44+patchNoise(st*1.1)*.31+patchNoise(st*2.9)*.148+patchNoise(st*8.)*.105;
   float pool=smoothstep(.416,.617,wet+chip*.29-length(warp)*.23);
   vec3 dir=normalize(cameraPosition-streetCoord);
   float graze=pow(1.-clamp(dir.y,0.,1.),3.42);
   vec2 pixel=gl_FragCoord.xy*inverseSize;
   vec2 jitter=warp*mix(vec2(.051,.12),vec2(.004,.008),pool);
   jitter.y+=(chip-.054)*.086;
   vec2 ruv=vec2(pixel.x,1.-pixel.y)+jitter;
   vec2 stepY=vec2(inverseSize.x,(.003+inverseSize.y)*(1.41-pool));
   vec3 spec=texture2D(streets,ruv).rgb*.38;
   spec+=.21*(texture2D(streets,ruv+stepY).rgb+texture2D(streets,ruv-stepY).rgb);
   spec+=.10*(texture2D(streets,ruv+stepY*2.71).rgb+texture2D(streets,ruv-stepY*2.71).rgb);
   float amount=(.056+.674*graze)*(.138+.788*pool);
   amount*=rain*${paver?'0.49':'1.0'}*smoothstep(.0,.08,pixel.y);
   vec2 lane=abs(mod(coord+36.,72.)-36.);
   float track=abs(abs(min(lane.x,lane.y)-2.138)-.808);
   float tires=1.-smoothstep(.068,.27,track);
   outgoingLight=outgoingLight*(1.-pool*rain*.257)*(1.-tires*.128);
   outgoingLight=mix(outgoingLight,min(spec,vec3(3.8))*vec3(.95,.97,1.),amount);
  }
  #include <opaque_fragment>`)
 }
}
surfaceReflections(road,false);surfaceReflections(pavement,true)
function mirrorStreet(w,h){
 const pl=who(),need=!inside&&pl.x<188
 wetActive.value=0
 if(!need)return
 const res=data.q>=2?.55:.39
 wetView.setSize(max(1,round(w*res)),max(1,round(h*res)))
 floorCam.fov=cam.fov;floorCam.aspect=cam.aspect;floorCam.near=.11;floorCam.far=data.q>=2?195:132
 floorCam.updateProjectionMatrix()
 cam.getWorldDirection(floorDirection);floorDirection.y*=-1
 floorCam.position.copy(cam.position);floorCam.position.y=-cam.position.y-.081
 floorCam.lookAt(floorDirection.add(floorCam.position))
 // Keep the sky within the shorter reflection frustum.
 sky.position.copy(floorCam.position);sky.scale.setScalar(.18)
 const auto=renderer.shadowMap.autoUpdate
 renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(wetView);renderer.render(world,floorCam)
 renderer.shadowMap.autoUpdate=auto
 sky.scale.setScalar(1);sky.position.copy(cam.position)
 wetActive.value=.66+rain*.34
}
const focusSun={value:new T.Vector3()},hdrView=fpTarget(true)
hdrView.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
hdrView.depthTexture.minFilter=T.NearestFilter
hdrView.depthTexture.magFilter=T.NearestFilter
const bright=fpTarget(),scatter=fpTarget(),nearGlow=fpTarget(),wideGlow=fpTarget(),glare=fpTarget()
const stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
const stageQuad=mesh(new T.PlaneGeometry(2,2),flat(),stage)
stageQuad.frustumCulled=false
const screenVert='varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}'
const cameraInfo={value:new T.Vector4()},params={value:new T.Vector4()}
const imageShader=(body,extra={})=>new T.ShaderMaterial({
 depthTest:false,depthWrite:false,toneMapped:false,
 uniforms:{frameMap:{value:hdrView.texture},depthMap:{value:hdrView.depthTexture},texel:inverseScreen,sunInfo:focusSun,camInfo:cameraInfo,film:params,...extra},
 vertexShader:screenVert,fragmentShader:`
 varying vec2 uv0;
 uniform sampler2D frameMap,depthMap;
 uniform vec2 texel;
 uniform vec4 camInfo,film;
 uniform vec3 sunInfo;
 float viewZ(vec2 uv){return camInfo.x/(1.-texture2D(depthMap,uv).r*(1.-camInfo.x/camInfo.y));}
 float luma(vec3 x){return dot(x,vec3(.226,.685,.089));}
 `+body
})
const extractHighlights=imageShader(`
 vec3 hi(vec2 uv){
  vec3 c=texture2D(frameMap,uv).rgb;
  float lum=max(max(c.r,c.b),c.g);
  return min(c,vec3(9.))*smoothstep(.48,1.56,lum);
 }
 void main(){
  vec2 stepV=texel*1.12;
  vec3 sum=hi(uv0+stepV)+hi(uv0-stepV)+hi(uv0+vec2(-stepV.x,stepV.y))+hi(uv0+vec2(stepV.x,-stepV.y));
  float skyMix=smoothstep(180.,400.,viewZ(uv0));
  gl_FragColor=vec4(sum*.25,skyMix);
 }`)
const blurPass=imageShader(`
 uniform sampler2D image;uniform vec2 radius;
 void main(){
 vec4 col=texture2D(image,uv0)*.227027;
 col+=.316216*(texture2D(image,uv0+radius*1.3846)+texture2D(image,uv0-radius*1.3846));
 col+=.07027*(texture2D(image,uv0+radius*3.23077)+texture2D(image,uv0-radius*3.23077));
 gl_FragColor=col;
 }`,{image:{value:null},radius:{value:new T.Vector2()}})
const airPass=imageShader(`
 uniform sampler2D image;
 void main(){
  vec2 d=sunInfo.xy-uv0;
  float ratio=camInfo.z;
  float r=length(d*vec2(ratio,1.));
  float ray=0.;
  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  if(sunInfo.z>.001){
   for(int i=0;i<19;i++){
    vec2 p=uv0+d*(float(i)+noise)*.0507;
    vec4 a=texture2D(image,p);
    ray+=a.a*(.65+.35*smoothstep(.35,2.4,a.r));
   }
  }
  vec2 s=texel*vec2(5.,.66);
  vec3 streak=texture2D(image,uv0).rgb*.17;
  for(int j=1;j<=6;j++){
   vec2 offset=vec2(float(j*j)*s.x*.34,s.y*float(j-3));
   streak+=(texture2D(image,uv0-offset).rgb+texture2D(image,uv0+offset).rgb)*(.092-.0065*float(j));
  }
  gl_FragColor=vec4(streak,ray*(1./19.)*sunInfo.z*exp(-r*3.1));
 }`,{image:{value:nearGlow.texture}})
const develop=imageShader(`
 uniform sampler2D halo,tint,flare;
 float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 // Directional depth differences make a contact shadow without darkening sloped surfaces.
 float ambient(float z){
  if(z>43.)return 1.;
  float radius=clamp(.24*camInfo.w/z,2.,23.);
  float step0=random(gl_FragCoord.xy)*3.1415926;
  vec2 dir=vec2(cos(step0),sin(step0));
  float occ=0.;
  for(int i=0;i<5;i++){
   vec2 r=dir*texel*radius*(.21+.171*float(i));
   float a=z-viewZ(uv0+r),b=z-viewZ(uv0-r);
   float scale=.012+.028*float(i);
   float da=a*inversesqrt(a*a+scale*scale),db=b*inversesqrt(b*b+scale*scale);
   float edge=clamp((da+db)*.51-.045,0.,1.);
   occ+=edge*(1.-smoothstep(.11,.72,min(abs(a),abs(b))));
   dir=mat2(.362,-.932,.932,.362)*dir;
  }
  return 1.-min(.46,occ*.196)*(1.-smoothstep(20.,43.,z));
 }
 vec3 filmic(vec3 c){
  float L=luma(c);
  c=mix(vec3(L),c,.98);
  c=max(c,vec3(0.));
  vec3 x=(c*(c*2.12+.043))/(c*(c*2.+.665)+.191);
  float grey=luma(x);
  x=mix(vec3(grey),x,1.058);
  x+=vec3(.0018,.0068,.0125)*pow(1.-clamp(grey,0.,1.),3.);
  x*=mix(vec3(.92,1.028,1.078),vec3(1.055,1.011,.965),smoothstep(.024,.63,grey));
  return clamp(x,0.,1.);
 }
 vec3 defocus(float z,vec3 base,vec2 rel){
  float coc=clamp(1.-film.x/max(z,.05),0.,1.)*film.y;
  float smear=film.z*smoothstep(.105,.57,length(rel))*smoothstep(5.,11.,z);
  if(coc+smear<.15)return base;
  float weight=1.;
  vec3 sum=base;
  vec2 ring=vec2(.891,.455);
  for(int j=0;j<12;j++){
   float k=(float(j)+.5)/12.;
   vec2 coord=uv0+ring*(.28+sqrt(k)*.89)*texel*coc*camInfo.w/549.+rel*(k-.5)*smear*.038;
   float depth=viewZ(coord);
   vec3 light=texture2D(frameMap,coord).rgb;
   float wt=(1.+min(1.32,luma(light)*.69))*smoothstep(.3,.73,depth/min(z,film.x*2.));
   sum+=light*wt;weight+=wt;
   ring=mat2(-.737,-.675,.675,-.737)*ring;
  }
  return sum/weight;
 }
 void main(){
  vec2 rel=uv0-.5;
  float z=viewZ(uv0);
  vec3 c=defocus(z,texture2D(frameMap,uv0).rgb,rel);
  c*=ambient(z);
  vec4 small=texture2D(halo,uv0);
  vec3 broad=texture2D(tint,uv0).rgb;
  vec4 m=texture2D(flare,uv0);
  c+=small.rgb*.101+broad*.139+m.rgb*vec3(.034,.031,.028);
  vec2 toSun=(uv0-sunInfo.xy)*vec2(camInfo.z,1.);
  float r2=dot(toSun,toSun);
  float source=sunInfo.z*texture2D(halo,clamp(sunInfo.xy,.0,1.)).a;
  vec3 amber=vec3(1.,.44,.162);
  c+=amber*(m.a*.184+source*.051*exp(-r2*5.));
  float strip=exp(-abs(toSun.y)*251.-abs(toSun.x)*7.);
  c+=vec3(.64,.42,.27)*strip*source*.58;
  vec2 mirror=vec2(.5)-sunInfo.xy;
  vec2 ghost=(rel-mirror*.66)*vec2(camInfo.z,1.);
  c+=source*vec3(.019,.051,.041)*(1.-smoothstep(.022,.06,length(ghost)));
  float vignette=1.-smoothstep(.047,.573,dot(rel,rel))*.34;
  c=filmic(c*vignette*film.w);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(random(gl_FragCoord.xy*.923)-.5)*.011;
 }`,{halo:{value:nearGlow.texture},tint:{value:wideGlow.texture},flare:{value:glare.texture}})
function screenPass(mat,target){stageQuad.material=mat;renderer.setRenderTarget(target);renderer.render(stage,lens)}
function soften(src,tgt,x,y){
 blurPass.uniforms.image.value=src.texture;blurPass.uniforms.radius.value.set(x/src.width,y/src.height)
 screenPass(blurPass,tgt)
}
let sampleCount=0
function expose(){
 if(!hasFilm()){
  wetActive.value=0
  renderer.setRenderTarget(null);renderer.render(active,cam);return
 }
 const w=canvas.width,h=canvas.height,photo=mode==='photo',poster=mode==='menu'||(mode==='help'&&previous==='menu')
 const msaa=min(msaaLimit,data.q>=2?4:2)
 if(sampleCount!==msaa){hdrView.dispose();hdrView.samples=sampleCount=msaa}
 hdrView.setSize(w,h)
 for(let target of [bright,nearGlow,scatter,wideGlow,glare]){
  const scale=target===wideGlow||target===scatter?12:4
  target.setSize(max(1,round(w/scale)),max(1,round(h/scale)))
 }
 inverseScreen.value.set(1/w,1/h)
 mirrorStreet(w,h)
 renderer.setRenderTarget(hdrView);renderer.render(active,cam)
 const sc=focusSun.value.copy(pathLight).multiplyScalar(80).add(cam.position).project(cam)
 sc.set(sc.x*.5+.5,sc.y*.5+.5,!inside&&sc.z<1?clamp(min(sc.x+1,sc.y+1,1-sc.x,1-sc.y)*5):0)
 cameraInfo.value.set(cam.near,cam.far,cam.aspect,h*.5/Math.tan(cam.fov*pi/360))
 const point=who()
 let focus=poster?8.04:photo?cam.position.distanceTo(v(point.x,floorY+(held?.79:1.04+hero.h),point.z)):inside?5.8:43
 params.value.set(focus,poster?1.38:photo?photoBlur:inside?.49:.57,held&&mode==='game'?clamp((abs(held.speed)-12)/27):0,(inside?1.043:1.)*(photo?pow(2,photoEV):1))
 screenPass(extractHighlights,bright)
 soften(bright,nearGlow,1,0);soften(nearGlow,bright,0,1)
 soften(bright,scatter,3.8,0);soften(scatter,wideGlow,0,1.43)
 airPass.uniforms.image.value=bright.texture
 screenPass(airPass,glare)
 develop.uniforms.halo.value=bright.texture
 screenPass(develop,null)
}
