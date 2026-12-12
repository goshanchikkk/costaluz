const touch=$('touch')
function emitKey(code,press){
 if(code)dispatchEvent(new KeyboardEvent(press?'keydown':'keyup',{code}))
}
const touchKeys=[['KeyT','☎'],['KeyM','GPS'],['KeyN','1P'],['Escape','II'],['KeyE','E'],['Space','↑'],['ShiftLeft','»'],['KeyX','X'],['KeyG','✦'],['KeyW','Газ'],['KeyS','Тормоз'],['KeyC','C']]
const button=(code,label)=>'<button data-code="'+code+'">'+label+'</button>'
touch.innerHTML='<div id="joystick"><i></i></div><div id="hot">'+touchKeys.slice(0,4).map(p=>button(...p)).join('')+'</div><div id="actions">'+touchKeys.slice(4).map(p=>button(...p)).join('')+'</div>'
document.body.classList.toggle('mobile',mobile)
const stick=$('joystick'),knob=stick.firstChild
let stickId=null
const analog={x:0,y:0}
function resetStick(){analog.x=analog.y=0;stickId=null;knob.style.transform=''}
function aimStick(e){
 if(e.pointerId!==stickId)return
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const factor=max(r.width*.37,hypot(x,y))
 analog.x=x/factor;analog.y=y/factor
 knob.style.transform='translate('+round(analog.x*74)+'%,'+round(analog.y*74)+'%)'
}
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);aimStick(e)}
stick.onpointermove=aimStick
stick.onlostpointercapture=resetStick
for(const btn of touch.querySelectorAll('button')){
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);emitKey(btn.dataset.code,true)}
 btn.onlostpointercapture=()=>emitKey(btn.dataset.code,false)
}
function updateControls(){
 touch.hidden=!mobile||mode!=='game'||cleanFrame
 if(touch.hidden)return
 touch.classList.toggle('car',!!held);touch.classList.toggle('flip',data.flip)
 touch.style.setProperty('--keyScale',data.scale)
 const b=touch.querySelector('[data-code="KeyE"]')
 const label=held?'↗':context()?.type==='talk'?'…':'E'
 if(label!==b.textContent)b.textContent=label
}
let cameraPointer
canvas.onpointerdown=e=>{
 if(mode!=='game'&&mode!=='photo')return
 mouseDrag=true;cameraPointer=[e.clientX,e.clientY,e.pointerId]
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerup=canvas.onlostpointercapture=()=>mouseDrag=false
canvas.onpointermove=e=>{
 if(!mouseDrag||cameraPointer[2]!==e.pointerId)return
 cameraTurn-=(e.clientX-cameraPointer[0])*.005*data.sensitivity
 tilt=clamp(tilt+(e.clientY-cameraPointer[1])*.004*data.sensitivity,-.178,1.007)
 cameraPointer=[e.clientX,e.clientY,e.pointerId];fly=1.86;dirty=true
}
canvas.oncontextmenu=e=>e.preventDefault()
let prevPad=[]
function pollPad(){
 let pad
 try{pad=navigator.getGamepads?.()[0]}catch{return}
 if(!pad&&!prevPad.length)return
 const buttons=pad?pad.buttons.map(b=>b.pressed):[],axes=pad?.axes||[]
 const down=i=>buttons[i]&&!prevPad[i]
 const axis=i=>abs(axes[i])>.18?axes[i]:0
 if(mode==='game'){
  analog.x=axis(0);analog.y=axis(1)
  if(axis(2)||axis(3)){cameraTurn-=axis(2)*elapsed*2.7*data.sensitivity;tilt=clamp(tilt+axis(3)*elapsed*1.6*data.sensitivity,-.178,1.007);fly=1}
  for(const [i,c] of ['KeyE','Space','KeyG','KeyT','ShiftLeft','KeyN','KeyS','KeyW','KeyM','Escape','KeyX','KeyC'].entries())
    if(!!buttons[i]!==!!prevPad[i])emitKey(c,buttons[i])
 }else if(down(1)||down(9))back()
 else if(mode==='scene'&&down(0))finishScene()
 else{
  const list=[...document.querySelectorAll('button')].filter(o=>o.offsetWidth&&!o.disabled)
  const i=list.indexOf(document.activeElement)
  if(down(0))(list[i]||list[0])?.click()
  else if(down(12)||down(13)||down(14)||down(15))list[(i+(down(12)||down(14)?-1:1)+list.length)%list.length]?.focus()
 }
 prevPad=buttons
}
