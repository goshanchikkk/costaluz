let photoBlur=2.65,photoEV=0,photoFov=42,returnView=null,cleanFrame=false
const studio=$('studio'),snap=$('snap'),format=$('format')
function toggleStudio(){
 if(mode==='photo'){
   cameraTurn=returnView.yaw;tilt=returnView.tilt;fly=returnView.fly
   studio.hidden=true;canvas.style.cursor=''
   show(returnView.mode);return
 }
 if(mode!=='game'&&mode!=='pause')return
 returnView={yaw:cameraTurn,tilt,fly,mode}
 if(held){cameraTurn-=.67;tilt=.021}else tilt=.027
 photoFov=inside?59:held?37:43
 mode='photo';$('touch').hidden=true;keys={};mouseDrag=false;updateSound()
 $('hud').hidden=$('overlay').hidden=true
 $('focusTools').hidden=!hasFilm()
 studio.hidden=false;canvas.style.cursor='grab'
 document.activeElement?.blur();dirty=true
}
function flipHUD(){
 cleanFrame=!cleanFrame
 $('hud').hidden=cleanFrame
 dirty=true
}
$('defocus').oninput=e=>{photoBlur=+e.target.value;dirty=true}
$('brightness').oninput=e=>{photoEV=+e.target.value;dirty=true}
$('finish').onclick=toggleStudio
format.onclick=()=>{
 format.blur()
 const full=studio.classList.toggle('uncropped')
 format.textContent=full?'Весь экран':'2.39 ∶ 1'
}
canvas.addEventListener('wheel',e=>{
 if(mode!=='photo')return
 e.preventDefault();photoFov=clamp(photoFov+clamp(e.deltaY*.034,-5,5),19,81);dirty=true
},{passive:false})
function snapshot(){
 if(mode!=='photo'||snap.disabled)return
 snap.disabled=true
 // Copy WebGL pixels synchronously, before the next composite clears the drawing buffer.
 render()
 const crop=document.createElement('canvas'),wide=!studio.classList.contains('uncropped')
 crop.width=wide?min(canvas.width,round(canvas.height*2.39)):canvas.width
 crop.height=wide?min(canvas.height,round(canvas.width/2.39)):canvas.height
 crop.getContext('2d').drawImage(canvas,floor((canvas.width-crop.width)/2),floor((canvas.height-crop.height)/2),crop.width,crop.height,0,0,crop.width,crop.height)
 rememberPhoto(crop)
 crop.toBlob(file=>{
  snap.disabled=false
  if(!file)return
  const link=document.createElement('a'),url=URL.createObjectURL(file)
  link.href=url;link.download='CostaLuz-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.png'
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
 },'image/png')
}
snap.onclick=snapshot
