(()=>{
const byId=id=>document.getElementById(id)
const panel=byId('playlist'), picker=byId('pl-songs'), tracks=byId('pl-tracks')
const play=byId('pl-play'), mute=byId('pl-mute'), volume=byId('pl-volume')
const launchers=document.querySelectorAll('.music')
let audio=new Audio()
audio.preload='none'
const defaults=(window.FAMILY_TV_TRACKS||[]).filter(name=>/^[^/\\:?#]+\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(name)).map(name=>({name:({'snowflake.mp3':'Snowflake','winter-jazz.mp3':'Winter Jazz'})[name]||name,local:'music/'+encodeURIComponent(name)}))
let Engine_=window.AudioContext||window.webkitAudioContext,vol,master=1,tap,files=[...defaults],index=0,url='',context,gain,request=0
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
// 100 is as loud as the videos, and every 5 steps are 1 dB. Past 6 dB louder the songs run out of room, so from there the videos come down instead
const more=()=>(Number(volume.value)-100)/5,mine=()=>Number(volume.value)?10**(Math.min(6,more())/20):0,share=()=>window.levelTV?.trim?.(10**(-Math.max(0,more()-6)/20))
function level(slow){
 // 100 on the slider means as loud as the videos
 const v=mine()*(window.levelTV?.gainAt?.(files[index],audio.currentTime)??1)*dip
 if(gain){vol.gain.setTargetAtTime(master,context.currentTime,.03);gain.gain.setTargetAtTime(v,context.currentTime,dip<1||fading?.22:slow===true?.6:.025)}
 else audio.volume=Math.min(1,v*master)
}
// Songs with long silences inside them jump ahead to where they go on
function hop(){if(audio.paused||!skipIntro())return;const t=window.levelTV?.soundFrom?.(files[index],audio.currentTime);if(t===-1)turn();else if(t>audio.currentTime+1)audio.currentTime=t}
setInterval(()=>{if(!audio.paused&&dip===1&&!fading){level(true);hop()}},700)
// Where each song was when it left, so it carries on from there next time. Nearly finished ones start over
const spots=new Map();const full=()=>!!window.fullSongs?.(),skipIntro=()=>{if(full())return false;try{return localStorage.getItem('family-tv-song-every')!=='0'}catch{return true}};let dip=1,fading=false,turnT,coming=-1
function mark(){const f=files[index];if(!f||!url)return;const t=audio.currentTime,left=(audio.duration||0)-t;if(audio.ended||!(t>1)||left<12)spots.delete(songKey(f));else spots.set(songKey(f),t)}
// The picture changed: fade this song out and bring in the next one. A single song just plays on
function turn(){
 if(!enabled||!wanted)return;const n=after(coming>=0?coming:index);if(n<0||n===index&&coming<0)return
 if(hushed||audio.paused){coming=-1;clearTimeout(turnT);dip=1;fading=false;if(n!==index){detach();index=n;render();/* The song that was still loading made way for this one, so this one has to start */if(!hushed)start()}return}
 coming=n;dip=0;level();clearTimeout(turnT);turnT=setTimeout(()=>{const n=coming;coming=-1;if(n<0)return;if(n===index){dip=1;level();return}detach();index=n;dip=1;fading=true;render();if(gain)gain.gain.setValueAtTime(0,context.currentTime);start();setTimeout(()=>{fading=false},1200)},700)
}
function detach(){
 mark();if(coming>=0){coming=-1;clearTimeout(turnT)}dip=1
 ++request
 audio.pause()
 audio.removeAttribute('src')
 audio.load()
 if(url.startsWith('blob:'))URL.revokeObjectURL(url)
 url=''
}
// An album can have its own songs, and those play nowhere else. picked: the keys of this album's songs, or null for the shared ones. taken: songs that belong to some album
const songKey=f=>f.name+'|'+(f.size||0)
// A song that wouldn't play is passed over for a minute, so one bad file never stops the music
const passed=new Map(),plays=f=>!(Date.now()-passed.get(songKey(f))<6e4);let blocked=false
function pass(f){passed.set(songKey(f),Date.now());detach();const n=after(index);if(n<0)return render('Unable to play this file. Try Next or choose another MP3.');index=n;render();start()}
let picked=null,taken=[]
// Tags say what a song is like. When the picture asks for one, songs with that tag play, then songs without any tag, then whatever there is
const TAGKEY='family-tv-song-tags';let tags={},want='';try{tags=JSON.parse(localStorage.getItem(TAGKEY))||{}}catch{}
const tagOf=f=>tags[songKey(f)]||'',fitting=l=>{if(!want||full())return l;const a=l.filter(f=>tagOf(f)===want);if(a.length)return a;const b=l.filter(f=>!tagOf(f));return b.length?b:l}
function tag(k,t){if(t)tags[k]=t;else delete tags[k];try{localStorage.setItem(TAGKEY,JSON.stringify(tags))}catch{}suit()}
// The picture changed kind: keep a song that fits, otherwise fade to one that does
function suit(){if(!files.length||!enabled||allowed().includes(files[coming>=0?coming:index]))return;if(audio.paused){const n=after(index);if(n>=0&&n!==index){detach();index=n;render();if(wanted&&!hushed)start()}}else turn()}
function mood(t){t=t||'';if(t===want||window.songHeld?.())return;want=t;suit()}
const shared=()=>files.filter(f=>!taken.includes(songKey(f)))
// Songs taken out of the rotation on the phone. They keep their album, their cover and everything else, and only wait until they are checked again
const RESTING='family-tv-songs-resting';let resting=new Set();try{resting=new Set(JSON.parse(localStorage.getItem(RESTING)||'[]'))}catch{}
const turns=f=>!resting.has(songKey(f)),saveRest=()=>{try{localStorage.setItem(RESTING,JSON.stringify([...resting]))}catch{}}
function rest(k,on){
 k=String(k);if(on===resting.has(k))return;on?resting.add(k):resting.delete(k);saveRest()
 const f=files[index];if(on&&f&&songKey(f)===k){const going=!audio.paused;detach();spots.delete(k);const n=after(index);if(n>=0)index=n;render();if(going||wanted&&!hushed)start()}
 else if(!on&&wanted&&enabled&&!hushed&&audio.paused)start()
}
const allowed=()=>fitting(pool().filter(f=>turns(f)&&plays(f))),pool=()=>picked===null?shared():picked.length?(l=>l.length?l:shared())(files.filter(f=>picked.includes(songKey(f)))):[]
const after=i=>{const l=allowed();if(!l.length)return -1;for(let k=1;k<=files.length;k++){const j=(i+k)%files.length;if(l.includes(files[j]))return j}return -1}
function only(keys,others=[]){
 keys=Array.isArray(keys)?keys:null;if(JSON.stringify([keys,others])===JSON.stringify([picked,taken]))return
 picked=keys;taken=others;if(files.length&&allowed().includes(files[index])){if(wanted&&enabled&&!hushed&&audio.paused)start();return}
 detach();const n=after(files.length-1);if(n>=0){index=n;if(full())spots.delete(songKey(files[n]))}render();if(wanted)start()
}
// Puts the song through the mixer, which evens out the loudness. Only once the mixer is really running, because there is no way back out of it for a player
let lidOut=null
function join(){
 if(gain||!context||context.state!=='running')return
 gain=context.createGain();gain.gain.value=0
 // The tablet's speaker can't play the deepest sounds, and they would use up all the room before anything gets louder. So they are left out
 const thin=[.5412,1.3066].map(q=>{const f=context.createBiquadFilter();f.type='highpass';f.frequency.value=150;f.Q.value=20*Math.log10(q);return f});gain.connect(thin[0]).connect(thin[1]);const lid=window.levelTV.guard(context);vol=context.createGain();vol.gain.value=master;thin[1].connect(lid);lid.out.connect(vol).connect(context.destination);lidOut={ctx:context,node:lid.out}
 const from=context.createMediaElementSource(audio);from.connect(gain);tap=context.createAnalyser();tap.fftSize=8192;from.connect(tap);out=context.createAnalyser();out.fftSize=8192;vol.connect(out);audio.volume=1;level()
}
// Leaves the mixer behind and goes on with a new player, from the same moment
function leaveMixer(why){
 escapes++;note=why;const t=audio.currentTime,f=files[index];const muted=audio.muted;++request;audio.onerror=audio.onended=audio.onpause=null;audio.pause();audio.removeAttribute('src');audio.load();if(url.startsWith('blob:'))URL.revokeObjectURL(url);url=''
 const old=context;lidOut=null;gain=vol=tap=out=null;context=null;old?.close().catch(()=>{});audio=new Audio();audio.preload='none';audio.muted=muted;wire();if(f&&t>1)spots.set(songKey(f),t);if(escapes>=3)Engine_=null;if(enabled&&wanted&&!hushed)start()
}
// Listens to what really comes out. A song that counts as playing but can't be heard gets out of the mixer
let out=null,escapes=0,note='',still=0,mute_=0,lastT=-1,heard=-120;const loudest=a=>{if(!a)return null;const b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);let e=0;for(const x of b)e+=x*x;return 10*Math.log10(e/b.length+1e-12)}
setInterval(()=>{
 if(audio.paused||!enabled||hushed||audio.muted||!master||!Number(volume.value)||document.hidden){still=mute_=0;lastT=-1;return}
 const t=audio.currentTime;still=t===lastT&&audio.readyState>=1?still+1:0;lastT=t;const db=loudest(out);heard=db??heard;if(db===null)heard=NaN
 // What should come out is about as loud as the volume asks for. Far below that for seconds, with the song itself not silent there, is a fault
 const ask=20*Math.log10(master)-62,quietSpot=levelTV.soundFrom?.(files[index],t)!==t;mute_=gain&&!quietSpot&&(context.state!=='running'||db<ask&&(loudest(tap)>-58||!!levelTV.known?.(files[index])?.track))?mute_+1:0
 if(still>=6){still=0;if(gain)leaveMixer('stuck');else{const f=files[index];detach();passed.set(songKey(f),Date.now());const n=after(index);if(n>=0)index=n;start()}}
 else if(mute_>=5){mute_=0;leaveMixer(context.state!=='running'?'asleep':'silent')}
},1000)
async function start(){
 if(!enabled||hushed||!url&&!allowed().length)return
 if(!url&&!allowed().includes(files[index])){index=after(index);render()}
 const id=++request
 try{
  const Engine=Engine_
  if(!context&&Engine){context=new Engine();context.addEventListener('statechange',()=>{if(context?.state==='running')join();else if(enabled&&!audio.paused)context?.resume().catch(()=>{})})}
  // The mixer can stay asleep until someone touches the screen. Then the song plays without it, so it's never silent
  if(context&&!gain){await Promise.race([context.resume().catch(()=>{}),new Promise(r=>setTimeout(r,350))]);if(id!==request)return;join()}
  level();const song=files[index];window.levelTV?.learn(song).then(()=>{if(files[index]!==song||id!==request)return;const from=skipIntro()?window.levelTV.startOf(song):0;if(from&&audio.currentTime<from-1)audio.currentTime=from;hop();level();const n=after(index);if(n>=0&&n!==index)window.levelTV.learn(files[n]);if(tap&&song instanceof Blob)window.levelTV.hear(song,{ctx:context,tap,current:()=>files[index]===song&&id===request,scale:()=>audio.paused||audio.muted?0:1,done:level})})
  if(!url){audio.src=url=files[index].local||URL.createObjectURL(files[index]);const f=files[index];if(f instanceof Blob)await Promise.race([window.levelTV?.learn(f),new Promise(r=>setTimeout(r,700))]);if(id!==request)return;const t=Math.max(spots.get(songKey(f))||0,skipIntro()?window.levelTV?.startOf?.(f)||0:0);const go=skipIntro()?window.levelTV?.soundFrom?.(f,t)??t:t;if(go<0)audio.currentTime=window.levelTV.startOf(f);else if(go)audio.currentTime=go}
  if(audio.error)audio.load()
  if(gain)context.resume().catch(()=>{})
  await audio.play()
  if(blocked){blocked=false;window.message?.('')}
  if(id===request)render()
 }catch(e){
  if(id!==request)return
  audio.pause()
  if(e.name==='NotAllowedError'){blocked=true;render('Tap Play to resume.');if(!hushed&&!document.getElementById('screen')?.hidden)window.message?.('Tap the screen once for music',true)}
  else if(e.name==='AbortError')render()
  else pass(files[index])
 }
}
function choose(i,resume){
 detach()
 index=i
 render()
 if(resume)start()
}
function advance(){
 const n=after(index);if(n>=0&&full())spots.delete(songKey(files[n]));if(enabled&&n>=0)choose(n,true)
}
// One song on or back, from its beginning
function skip(d){
 const l=allowed();if(!l.length||!enabled)return;const at=l.indexOf(files[index]),n=files.indexOf(l[((at+d)%l.length+l.length)%l.length]);spots.delete(songKey(files[n]));wanted=true;detach();spots.delete(songKey(files[n]));index=n;render();if(!hushed)start()
}
// Full songs was switched on or off: nothing is remembered from halfway, and the song that's on starts over when it goes on
function fresh(){spots.clear();if(full()&&url&&audio.currentTime>1)audio.currentTime=0}
function wire(){
audio.onerror=()=>{if(audio.error&&url&&enabled&&!audio.paused)pass(files[index])}
audio.onended=()=>{if(audio.ended)advance()}
audio.onpause=()=>{if(audio.paused&&!audio.error&&!audio.ended)render()}
}
wire()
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
const balance=x=>{if(!Number.isFinite(x))return;volume.value=Math.max(0,Math.min(200,Math.round(x)));try{localStorage.setItem('family-tv-music-3',volume.value)}catch{}share();level()}
try{const x=localStorage.getItem('family-tv-music-3');if(x!==null)volume.value=x}catch{}share()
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
// Songs that turned out not to play, by key
const broken=new Map()
async function test(f){const k=songKey(f);if(!broken.has(k))broken.set(k,await new Promise(r=>{const a=new Audio(),u=f.local||URL.createObjectURL(f),end=x=>{clearTimeout(t);a.onerror=a.onloadedmetadata=null;a.removeAttribute('src');if(!f.local)URL.revokeObjectURL(u);r(x)},t=setTimeout(()=>end(false),8000);a.preload='metadata';a.onloadedmetadata=()=>end(false);a.onerror=()=>end(true);a.src=u}));return broken.get(k)}
function remove(k){
 const i=files.findIndex(f=>songKey(f)===k);if(i<0||files[i].local)return false
 const here=i===index,going=!audio.paused;if(here)detach();files.splice(i,1);if(i<index)index--;if(index>=files.length)index=0;save();list();if(resting.delete(k))saveRest()
 if(here&&going)advanceFrom(index-1);return true
}
const advanceFrom=i=>{const n=after((i+files.length)%Math.max(1,files.length));if(enabled&&n>=0)choose(n,true);else render()}
// Plays one song right now to hear what it is. leave() goes back to what belongs here
function sample(k){const i=files.findIndex(f=>songKey(f)===k);if(i<0)return;detach();index=i;spots.delete(k);enabled=true;hushed=false;wanted=true;url=files[i].local||URL.createObjectURL(files[i]);audio.src=url;start()}
function leave(){detach();const n=after(files.length-1);if(n>=0)index=n;render()}
window.musicTV={
 tagOf,tag,mood,get want(){return want},
 add,rest,resting:k=>resting.has(k),get idle(){const l=pool();return l.length>0&&!l.some(turns)},skip,fresh,only,songKey,test,remove,sample,leave,turn,get at(){return audio.currentTime},
 // Songs picked on the phone should play, even after Pause was tapped in the playlist
 wish(){wanted=true},get file(){return audio.paused?null:files[index]||null},get now(){return audio.paused?null:files[index]?.name},
 // Photos: hush(true) stops the song where it is, and hush(false) carries on from there
 hush(on){hushed=on;if(on){++request;audio.pause()}else if(wanted&&audio.paused)start()},
 loud(x){master=x;level()},level,balance,get share(){return mine()},get path(){return gain?'boosted '+context.state:'direct'},get report(){return (gain?'mixer '+context.state:'no mixer')+(audio.paused?', paused':', at '+Math.round(audio.currentTime)+' s')+(Number.isFinite(heard)&&gain?', out '+Math.round(heard)+' dB':'')+(escapes?', left it '+escapes+' times ('+note+')':'')},get level100(){return Number(volume.value)},get songs(){return files},
 wake(){if(wanted&&audio.paused)start()},
 get lid(){return lidOut},get any(){return files.length>0},get playing(){return !audio.paused},
 // Why it's silent, so the phone can say so
 get why(){return !files.length?'none':!wanted?'stopped':picked&&!picked.length?'album':pool().length&&!pool().some(turns)?'rest':blocked?'tap':!audio.paused&&!audio.error?audio.muted?'muted':!master||!Number(volume.value)?'zero':'':pool().length&&!pool().some(plays)?'bad':''},
 active(on,quietly=false){
  if(on&&enabled&&wanted&&!audio.paused&&!quietly)return
  hushed=quietly;enabled=on
  if(!on){
   if(panel.open)panel.close()
   detach()
   if(gain)context?.suspend().catch(()=>{})
   render()
  }else if(wanted)start()
 },
 mute(value){audio.muted=value;render()}
}

})()