(()=>{
const byId=id=>document.getElementById(id)
const panel=byId('playlist'), picker=byId('pl-songs'), tracks=byId('pl-tracks')
const play=byId('pl-play'), mute=byId('pl-mute'), volume=byId('pl-volume')
const launchers=document.querySelectorAll('.music')
const audio=new Audio()
audio.preload='none'
const defaults=(window.FAMILY_TV_TRACKS||[]).filter(name=>/^[^/\\:?#]+\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(name)).map(name=>({name:({'snowflake.mp3':'Snowflake','winter-jazz.mp3':'Winter Jazz'})[name]||name,local:'music/'+encodeURIComponent(name)}))
let master=1,tap,files=[...defaults],index=0,url='',context,gain,request=0
function render(message=''){
 const empty=!files.length
 for(const el of [play,mute,tracks,byId('pl-next'),byId('pl-clear')])el.disabled=empty
 for(const button of launchers)button.textContent=empty?'♫ Add music':'♫ Playlist · '+(index+1)+'/'+files.length
 tracks.selectedIndex=index
 play.textContent=audio.paused?'Play':'Pause'
 mute.textContent=audio.muted?'Unmute':'Mute'
 byId('pl-playing').textContent=message||(empty?'No music added yet.':(audio.paused?'Paused':'Playing')+' · '+(index+1)+' of '+files.length+' · Repeat all')
}
function list(){
 tracks.replaceChildren(...files.map((file,i)=>new Option((i+1)+'  '+file.name,String(i))))
 if(!files.length)tracks.add(new Option('Empty playlist',''))
 render()
}
function level(){
 // 100 on the slider means as loud as the videos
 const v=Math.pow(Number(volume.value)/100,1.6)*master*(window.levelTV?.gain(files[index])??1)
 if(gain)gain.gain.setTargetAtTime(v,context.currentTime,.025)
 else audio.volume=Math.min(1,v)
}
function detach(){
 ++request
 audio.pause()
 audio.removeAttribute('src')
 audio.load()
 if(url.startsWith('blob:'))URL.revokeObjectURL(url)
 url=''
}
async function start(){
 if(!enabled||hushed||!files.length)return
 const id=++request
 try{
  const Engine=window.AudioContext||window.webkitAudioContext
  if(!context&&Engine){
   context=new Engine()
   gain=context.createGain()
   gain.gain.value=0
   gain.connect(window.levelTV.guard(context)).connect(context.destination)
   const from=context.createMediaElementSource(audio);from.connect(gain);tap=context.createAnalyser();tap.fftSize=8192;from.connect(tap)
  }
  level();const song=files[index];window.levelTV?.learn(song).then(()=>{if(files[index]!==song||id!==request)return;level();if(tap&&song instanceof Blob)window.levelTV.hear(song,{ctx:context,tap,current:()=>files[index]===song&&id===request,scale:()=>audio.paused||audio.muted?0:1,done:level})})
  if(!url)audio.src=url=files[index].local||URL.createObjectURL(files[index])
  if(audio.error)audio.load()
  await Promise.all([context?.resume(),audio.play()])
  if(id===request)render()
 }catch(e){
  if(id!==request)return
  audio.pause()
  if(e.name!=='NotAllowedError')wanted=false
  render(e.name==='NotAllowedError'?'Tap Play to resume.':'Unable to play this file. Try Next or choose another MP3.')
 }
}
function choose(i,resume){
 detach()
 index=i
 render()
 if(resume)start()
}
function advance(){
 if(enabled&&files.length)choose((index+1)%files.length,true)
}
audio.onended=()=>{if(audio.ended)advance()}
audio.onpause=()=>{if(audio.paused&&!audio.error&&!audio.ended)render()}
for(const button of launchers)button.onclick=()=>panel.showModal()
byId('pl-done').onclick=()=>panel.close()
byId('pl-add').onclick=()=>picker.click()
// Songs you add play by themselves whenever a living picture opens, until you tap Pause
function add(added){
 if(!added.length)return
 files.push(...added);save()
 list()
 if(audio.paused){wanted=true;start()}
}
picker.onchange=()=>{const added=Array.from(picker.files);picker.value='';add(added)}
tracks.onchange=()=>choose(tracks.selectedIndex,!audio.paused)
play.onclick=()=>{
 if(audio.paused){wanted=true;start()}
 else{wanted=false;++request;audio.pause();render()}
}
byId('pl-next').onclick=()=>{wanted=true;advance()}
mute.onclick=()=>document.getElementById('mute').click()
// How loud the music is next to the videos. Kept for next time
const balance=x=>{if(!Number.isFinite(x))return;volume.value=Math.max(0,Math.min(150,Math.round(x)));try{localStorage.setItem('family-tv-music',volume.value)}catch{}level()}
try{const x=localStorage.getItem('family-tv-music');if(x!==null)volume.value=x}catch{}
volume.oninput=()=>balance(Number(volume.value))
byId('pl-clear').onclick=()=>{
 detach()
 files=[...defaults];index=0;wanted=false;save();list()
}
window.addEventListener('pagehide',()=>{++request;audio.pause()})
list()
let hushed=false,enabled=false,wanted=defaults.length>0,queue=Promise.resolve(),dirty=false
const status=byId('savedMusic')
const library=()=>new Promise((ok,no)=>{
 const q=indexedDB.open('family-tv:living:audio:v1',1)
 q.onupgradeneeded=()=>q.result.createObjectStore('playlist')
 q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)
})
async function transact(write,data){
 const db=await library()
 try{return await new Promise((ok,no)=>{
  const t=db.transaction('playlist',write?'readwrite':'readonly'),s=t.objectStore('playlist')
  const q=write?s.put(data,'imports'):s.get('imports')
  t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)
 })}finally{db.close()}
}
function save(){
 dirty=true
 const snapshot=files.slice(defaults.length)
 status.textContent='Saving on this device…'
 queue=queue.then(()=>transact(true,snapshot)).then(()=>{
  status.textContent=snapshot.length?'Saved on this device.':'Imports cleared.'
 }).catch(()=>status.textContent='Storage unavailable. Changes apply only to this tab.')
}
transact(false).then(data=>{if(!dirty&&data?.length){files.push(...data);list();wanted=true;start()}}).catch(()=>status.textContent='Audio storage unavailable. This tab only.')
window.musicTV={
 add,
 // Photos: hush(true) stops the song where it is, and hush(false) carries on from there
 hush(on){hushed=on;if(on){++request;audio.pause()}else if(wanted&&audio.paused)start()},
 loud(x){master=x;level()},level,balance,get level100(){return Number(volume.value)},get songs(){return files},
 wake(){if(wanted&&audio.paused)start()},
 get any(){return files.length>0},get playing(){return !audio.paused},
 active(on,quietly=false){
  if(on&&enabled&&wanted&&!audio.paused&&!quietly)return
  hushed=quietly;enabled=on
  if(!on){
   if(panel.open)panel.close()
   detach()
   context?.suspend().catch(()=>{})
   render()
  }else if(wanted)start()
 },
 mute(value){audio.muted=value;render()}
}

})()