import {argon2id} from 'hash-wasm'
const serverMode=!!document.querySelector('meta[name=costa-api]')
const gate=document.getElementById('gate')
const utf=new TextEncoder()
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('')
const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
const encode=b=>btoa(Array.from(new Uint8Array(b),n=>String.fromCharCode(n)).join(''))
const decode=s=>Uint8Array.from(atob(s),n=>n.charCodeAt(0))
const aes=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt'])
const derive=(password,salt)=>argon2id({password,salt:decode(salt),iterations:3,memorySize:32768,parallelism:1,hashLength:32,outputType:'binary'}).then(aes)
const recoveryKey=(login,code)=>crypto.subtle.digest('SHA-256',utf.encode(login+'|'+code.trim().toLowerCase())).then(aes)
async function seal(key,raw){
 const iv=bytes(12)
 return [encode(iv),encode(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw))]
}
async function unseal(key,[iv,input]){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(input))
}
let account,saveQueue=Promise.resolve(),saveError=false,language='ru',onServerNews=()=>{}
try{language=localStorage.getItem('costa.language')||'ru'}catch{}
const lang=(a,b)=>language==='en'?b:a
async function api(action,body){
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Costa':'1'},body:JSON.stringify(body),credentials:'same-origin',cache:'no-store'})
 if(!res.ok)throw Error(res.status===429?lang('Подожди минуту','Wait a minute'):res.status===409?lang('Логин занят или прогресс изменён','Name in use or progress changed'):lang('Проверь данные для входа','Check your credentials'))
 return res.json()
}
const localKey=name=>'luz.13.'+name
async function localAccess(action,{login,password,code}){
 const key=localKey(login),rec=JSON.parse(localStorage.getItem(key)||'null')
 let state={},raw,codes
 const fail=lang('Проверь логин, пароль или код','Check login, password or code')
 if(action==='register'){
  if(rec)throw Error(lang('Логин занят','Name already in use'))
  raw=bytes(32)
  if(!Object.keys(localStorage).some(k=>k.startsWith('luz.13.'))){
   try{state=JSON.parse(localStorage.getItem('costaluz.save.v2')||'{}')}catch{}
  }
 }else{
  if(!rec)throw Error(fail)
  if(rec.until>Date.now())throw Error(lang('Подожди минуту','Wait a minute'))
  if(action==='recover'){
   const k=await recoveryKey(login,code)
   for(const v of rec.backup)try{raw=await unseal(k,v);break}catch{}
  }else{
   try{raw=await unseal(await derive(password,rec.salt),rec.wrapped)}catch{}
  }
  if(!raw){
   rec.fail=(rec.fail||0)+1
   if(rec.fail>=5){rec.until=Date.now()+60000;rec.fail=0}
   localStorage.setItem(key,JSON.stringify(rec));throw Error(fail)
  }
  state=JSON.parse(new TextDecoder().decode(await unseal(await aes(raw),rec.body)))
 }
 const dataKey=await aes(raw)
 let next=rec
 if(action!=='login'){
  const salt=encode(bytes(16)),wrapped=await seal(await derive(password,salt),raw)
  codes=Array.from({length:3},()=>hex(bytes(16)))
  const backup=await Promise.all(codes.map(async c=>seal(await recoveryKey(login,c),raw)))
  next={salt,wrapped,backup,body:await seal(dataKey,utf.encode(JSON.stringify(state))),revision:hex(bytes(12))}
 }
 if((JSON.parse(localStorage.getItem(key)||'null')?.revision)!==rec?.revision)throw Error(fail)
 next.fail=next.until=0
 localStorage.setItem(key,JSON.stringify(next))
 if(action==='register'&&Object.keys(state).length)localStorage.removeItem('costaluz.save.v2')
 account={key,dataKey,revision:next.revision}
 return {state,codes}
}
function persist(state){
 if(!account||saveError)return saveQueue
 const json=JSON.stringify(state)
 saveQueue=saveQueue.then(async()=>{
  if(serverMode){
   let r=await api('save',{revision:account.revision,state:JSON.parse(json)})
   account.revision=r.revision
   onServerNews(r)
  }else{
   const body=await seal(account.dataKey,utf.encode(json))
   const rec=JSON.parse(localStorage.getItem(account.key))
   if(rec.revision!==account.revision)throw Error('Profile changed')
   rec.revision=account.revision=hex(bytes(12));rec.body=body
   localStorage.setItem(account.key,JSON.stringify(rec))
  }
 }).catch(()=>{
  saveError=true
  const e=document.getElementById('saveAlert')
  e.hidden=false;e.textContent=lang('Не удалось сохранить. Перезайди в профиль.','Save failed. Sign in again.')
 })
 return saveQueue
}
async function logout(){
 await saveQueue
 if(serverMode)await api('logout',{})
 account=null;location.reload()
}
function authenticate(){
 return new Promise(resolve=>{
  gate.hidden=false
  gate.style.setProperty('--cover','url('+ASSETS.cover+')')
  document.getElementById('save').hidden=true
  const form=document.getElementById('credentials')
  function open(action){
   const reg=action==='register',reset=action==='recover'
   const input=(key,title,pwd=false)=>'<label>'+title+'<input required maxlength="128" name="'+key+'" type="'+(pwd?'password':'text')+'" autocomplete="'+(pwd?(reg||reset?'new-password':'current-password'):key==='login'?'username':'off')+'"></label>'
   const title=reg?lang('Новый профиль','New profile'):reset?lang('Восстановление','Recovery'):lang('Вход','Sign in')
   form.innerHTML='<header><b>COSTA <span>LUZ</span></b><button type="button" data-lang>'+lang('EN','RU')+'</button></header><h2>'+title+'</h2><p>'+(serverMode?lang('Аккаунт на сервере','Server profile'):lang('Этот профиль и прогресс хранятся только в этом браузере.','Profile and progress stay in this browser.'))+'</p>'+input('login',lang('Логин','Username'))+(reset?input('code',lang('Одноразовый код','Recovery code')):'')+input('password',lang('Пароль','Password')+(reg||reset?lang(' · от 10 символов',' · 10+ characters'):''),true)+(reg||reset?input('repeat',lang('Ещё раз','Confirm password'),true):'')+'<p role="alert"></p><button class="primary" type="submit">'+(reg?lang('Создать профиль','Register'):reset?lang('Сменить пароль','Reset password'):lang('Войти','Sign in'))+' <span>→</span></button><footer><button type="button" data-action="'+(reg||reset?'login':'register')+'">'+(reg||reset?lang('Войти','Sign in'):lang('Создать профиль','Register'))+'</button><button type="button" data-action="recover">'+lang('Забыл пароль','Forgot password')+'</button></footer>'
   form.onclick=e=>{
    if(e.target.dataset.lang!=null){language=lang('en','ru');try{localStorage.setItem('costa.language',language)}catch{}open(action)}
    else if(e.target.dataset.action)open(e.target.dataset.action)
   }
   form.onsubmit=async e=>{
    e.preventDefault()
    const submit=form.querySelector('button[type=submit]');if(!submit||submit.disabled)return
    const err=form.querySelector('[role=alert]')
    const {login:raw,password,repeat,code}=Object.fromEntries(new FormData(form))
    const login=raw.trim().toLowerCase()
    if(!/^[a-zа-яё0-9_-]{3,24}$/.test(login))return err.textContent=lang('Логин от 3 до 24 букв, цифр, - или _','Use 3–24 letters, numbers, - or _')
    if((reg||reset)&&(password.length<10||password!==repeat))return err.textContent=lang('Проверь длину и совпадение паролей','Check password length and confirmation')
    for(let b of form.querySelectorAll('button'))b.disabled=true
    err.textContent='…'
    try{
     if(!serverMode&&!crypto.subtle)throw Error('HTTPS / localhost')
     const r=await (serverMode?api:localAccess)(action,{login,password,code,repeat})
     if(serverMode)account={revision:r.revision}
     const startGame=()=>{
      document.getElementById('loadtext').textContent=lang('Загружаем Коста-Лус…','Loading Costa Luz…')
      form.replaceChildren();form.onsubmit=form.onclick=null;gate.hidden=true
      resolve({...r.state,lang:language})
     }
     if(!r.codes)return startGame()
     form.innerHTML='<h2>'+lang('Резервные коды','Recovery codes')+'</h2><p>'+lang('Сохрани отдельно. После восстановления весь набор заменяется.','Store privately. A reset replaces all codes.')+'</p><pre>'+r.codes.join('\n')+'</pre><button type="button" class="primary">'+lang('Коды сохранены','I saved the codes')+' →</button>'
     form.querySelector('button').onclick=startGame
    }catch(ex){
     err.textContent=ex.message
     for(let b of form.querySelectorAll('button'))b.disabled=false
    }
   }
  }
  let first=false
  try{first=!serverMode&&!Object.keys(localStorage).some(k=>k.startsWith('luz.13.'))}catch{}
  open(first?'register':'login')
 })
}
