import {zipSync,strToU8} from 'three/addons/libs/fflate.module.js'
const originalScript=document.currentScript.textContent
const dialog=document.getElementById('friendDialog')
const info=document.getElementById('friendResult')
const copy=document.getElementById('friendCopy')
const message=document.getElementById('friendMessage')
const again=document.getElementById('friendRetry')
let friendFile,shareBusy=false
function prepareArchive(){
 if(!friendFile){
  // Use only the bundled static release. No rendered DOM, storage, account or browser data.
  const source=RELEASE_PARTS[0]+originalScript+RELEASE_PARTS[1]
  const payload=zipSync({'CostaLuz.html':strToU8(source),'Старт.txt':strToU8(RELEASE_PARTS[2])},{level:5,mtime:new Date(2026,11,12,12,0)})
  friendFile=new File([payload],'CostaLuz.zip',{type:'application/zip'})
 }
 return friendFile
}
function downloadArchive(){
 const url=URL.createObjectURL(prepareArchive())
 const a=document.createElement('a')
 a.href=url
 a.download=friendFile.name
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function downloadAndExplain(){
 try{
  downloadArchive()
  info.textContent='Прикрепи CostaLuz.zip к сообщению другу. Ищи архив в загрузках браузера. Внутри только игра и инструкция.'
  again.hidden=false
 }catch{
  info.textContent='Не удалось создать ZIP. Можно отправить другу сам файл CostaLuz.html как документ.'
  again.hidden=true
 }
 copy.textContent='Скопировать текст'
 if(!dialog.open)dialog.showModal()
}
async function shareGame(){
 if(shareBusy)return
 shareBusy=true
 try{
  if(typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
   const files=[prepareArchive()]
   if(navigator.canShare({files})){
    await navigator.share({files,title:'Costa Luz'})
    return
   }
  }
 }catch(e){if(e.name==='AbortError')return}
 finally{shareBusy=false}
 downloadAndExplain()
}
document.getElementById('friendShare').onclick=shareGame
document.getElementById('friendClose').onclick=()=>dialog.close()
again.onclick=downloadAndExplain
copy.onclick=async()=>{
 try{
  await navigator.clipboard.writeText(message.value)
  copy.textContent='Текст скопирован'
 }catch{
  message.focus();message.select();copy.textContent='Нажми Ctrl+C или ⌘C'
 }
}
