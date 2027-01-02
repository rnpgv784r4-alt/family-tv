// TV side of the phone app: shows the code, obeys the phone's buttons, and saves the photos it sends.
// It uses the player's own functions, so a phone button does the same thing as a knob.
(()=>{
const BUILD='Jan 2, 11:28 am'
const KEY='family-tv-link',box=$('phone-code'),note=$('phone-note')
const tells=new Set();tvGames.onchange=()=>{for(const f of [...tells])f()}
let mine=null,ear=null,online='',lines=new Set()
window.phoneBusy=()=>!!window.copyHere?.busy||!!window.matesTV?.busy||[...lines].some(l=>Date.now()-(l.used||0)<30e3)
try{mine=JSON.parse(localStorage.getItem(KEY))}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(mine))}catch{}}
const fresh=()=>({id:'familytv-'+familyLink.secret(12),key:familyLink.secret(16),paired:false})
const address=()=>new URL('remote/',location.href.split('#')[0].replace(/[^/]*$/,'')).href+'#tv='+mine.id+'&key='+mine.key
function paint(){
 const names=[...lines].filter(l=>l.ok).length
 note.textContent=names?names+(names===1?' phone':' phones')+' connected now.':online==='ready'?'Ready. Point your phone’s camera at the code.'+(familyLink.ways>1?' Both ways to find this TV work.':''):online==='offline'?'Can’t reach the internet yet. It keeps trying.':'Getting ready…'
}
function draw(){
 const q=qrcode(0,'M');q.addData(address());q.make()
 const n=q.getModuleCount(),c=document.createElement('canvas'),k=Math.floor(264/(n+8));c.width=c.height=k*(n+8)
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+4)*k,(y+4)*k,k,k)
 c.setAttribute('role','img');c.setAttribute('aria-label','Code for your phone');c.dataset.link=address();box.replaceChildren(c)
}
function start(){if(!ear)ear=familyLink.listen(mine.id,arrive,x=>{online=x;paint()},()=>window.restartTV?.(),mine.key)}
function openCode(){if(!mine){mine=fresh();keep()}draw();start();paint()}
// A short code for a phone that already has the app. It only works while this page is open on the TV, and it's a new one each time
let door=null;const joinBox=document.createElement('p');joinBox.id='join-code';joinBox.innerHTML='Already have the app on your phone? In the app, open <b>Settings, Your TVs</b> and type <strong></strong>';joinBox.hidden=true;note.after(joinBox)
const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',shows=()=>$('home-panel').open&&!$('panel-remote').hidden
async function openDoor(){
 if(door)return;const mark=door={};try{await familyLink.library()}catch{if(door===mark)door=null;return}if(door!==mark||!shows()){if(door===mark)door=null;return}
 const code=[...crypto.getRandomValues(new Uint8Array(8))].map(x=>LETTERS[x%LETTERS.length]).join(''),p=mark.p=new window.Peer('family-tv-join-'+code,familyLink.options())
 p.on('open',()=>{if(door!==mark)return;joinBox.querySelector('strong').textContent=code.slice(0,4)+' '+code.slice(4);joinBox.hidden=false})
 p.on('connection',c=>c.on('open',()=>{if(door!==mark)return c.close();const l=familyLink.pipe(c);l.onwords=o=>{if(o.t==='hi'&&shows())l.say({t:'join',id:mine.id,key:mine.key,name:$('tv-name').textContent,kind:window.FamilyTVApp?'tv':''})}}))
 p.on('error',e=>{if(e.type!=='peer-unavailable'&&e.type!=='webrtc')shutDoor()})
}
function shutDoor(){const d=door;door=null;joinBox.hidden=true;try{d?.p?.destroy()}catch{}}
setInterval(()=>{if(shows()&&mine&&!document.hidden)openDoor();else if(door)shutDoor()},1000)
$('tile-remote').addEventListener('click',openCode)
$('phone-forget').onclick=()=>{for(const l of lines)l.end();ear?.stop();ear=null;online='';mine=fresh();keep();draw();start();paint()}
// What the phone sees
const kind=c=>hasMovie(c)?'video':c.files?'album':'photo'
const onNow=()=>list[at]?.files?list[at].files[place.get(list[at])||0]:list[at]
function state(){
 const playing=!s.hidden
 return {t:'state',canMate:true,mates:window.matesTV?.state,nogames:tvGames.gone,carry:1,pads:true,gives:true,maps:2,mapsAt:window.padMaps?.when,prefs:window.padMaps?.when?padMaps.all:undefined,setup:!!window.tvPadSet?.on,canFav:true,filmed:window.smoothTV?.facts,fav:playing&&!isScene()?window.favTV?.on:undefined,saver:window.saverTV?.state,padN:window.tvPadSet?.far,ran:tvGames.on?undefined:tvGames.speed||undefined,canCopy:true,dots:window.sharperTV?.dots,copy:copyHere.state,game:tvGames.state,games:tvGames.list,gameMusic:tvGames.band.wanted,gameSoft:tvGames.dad.smooth,softSlow:tvGames.dad.tooSlow,gameNote:tvGames.note,build:BUILD,odd:window.oddTV?.state,border:window.edgesTV?.state,fine:playing&&!isScene()?window.fineTV?.state(onNow()):null,places:window.placesTV?.state,steer:steerTV.state,tv:$('tv-name').textContent,playing,powered,muted:v.muted,at:playing?demoTV.on?demoTV.home:at:-1,demo:playing&&demoTV.on,canDemo:true,canDeep:!!window.deepTV,canMore:true,canMood:true,canErase:true,canPark:true,canGet:true,canMatch:true,canBuzz:true,soundHeld:playing&&!v.hidden&&!!extrasTV.now()?.snd&&!levelTV.boosting,canCut:!!window.cutTV,big:bigTV.state,music_:playing&&powered&&!isScene()&&v.hidden?!flag('songs')?'off':hold?'paused':v.muted&&!quiet?'muted':musicTV.why||(loud<15?'low':''):null,musicFacts:musicTV.any?'Volume '+loud+', songs '+musicTV.level100+', '+musicTV.report+(v.hidden&&!isScene()&&playing?'. TV version '+BUILD+'. Photo: '+($('flat').hidden?'in parts':'one sheet')+(fileFact?', '+fileFact:''):'')+(gaps?'. Gaps filled: '+gaps:'')+crashNote():'',song:musicTV.file?creditTV.said(musicTV.file):'',credit:flag('credit'),needTap:playing&&powered&&!isScene()&&!v.hidden&&quiet,zoomed:!!extrasTV.now()?.zoom,glide:playing&&!isScene()&&v.hidden&&extrasTV.now()?{kind:'none',far:40,secs:12,...(extrasTV.now().glide||list[at].glide),all:!!list[at].files&&!list[at].recent&&!!list[at].glide&&!extrasTV.now().glide,album:!!list[at].files&&!list[at].recent}:null,cut:extrasTV.now()?.cut||null,mood:playing&&!isScene()&&extrasTV.now()&&moodTV.wanted?{kind:moodTV.kindOf(extrasTV.now()),mine:!!extrasTV.now().mood,note:moodTV.note,tag:musicTV.want}:null,deep:!!extrasTV.now()?.deep,smooth:playing&&!isScene()&&!v.hidden&&extrasTV.now()?smoothTV.say(extrasTV.now()):null,making:smoothTV.busy,...extrasTV.where(),deepNote:playing&&!isScene()&&v.hidden&&(lookOf(list[at])==='spatial'||extrasTV.now()?.deep)?deepTV.note:'',deepPower:deepTV.power,
  paused:playing&&(isScene()||v.hidden?hold:v.paused),nap:nap?Math.max(1,Math.round((nap-Date.now())/60e3)):0,scene:playing&&isScene(),turning:$('pan').textContent==='Stop pan',loud,beside:flag('beside'),songs:flag('songs'),shuffle:flag('shuffle'),even:flag('even'),music:musicTV.level100,anySongs:musicTV.any,zip:infoTV.text,zipNote:infoTV.status,wakeAt:$('wakeAt').value,sleepAt:$('sleepAt').value,canUpdate:$('offline').textContent,canAdd:true,canSort:true,canStep:true,canTune:true,songEvery,full:songsFull,canShow:true,canLoop:true,cur:playing&&!isScene()&&list[at]?albumTV.idOf(onNow()):0,snd:playing&&!isScene()?onNow()?.snd||null:null,canSongs:musicTV.songs.length,canHear:true,over:!!(playing&&!isScene()&&(onNow()?.hushed||fullSongs())),film:playing&&powered&&!isScene()&&!v.hidden,sought,canZoom:canTrim,light:lightTV.state,room:room(),
  channels:[...list.map(c=>({name:c.name.replace(/\.[^.]+$/,''),kind:kind(c),count:c.files?.length||1,album:!!c.files,id:albumTV.idOf(c),tune:c.songs?c.songs.length:undefined,look:c.files?.length>1&&!c.loops&&!c.demo?lookOf(c):undefined,...(c.loops||c.demo?{[c.loops?'loops':'demo']:c.files.map(f=>({f:albumTV.idOf(f),name:f.name,...(c.loops?{on:loopsOn(c).includes(f)}:{off:demoTV.isOff(f)})}))}:{}),...(c.recent?{recent:c.recent,found:c.found_||0}:{})})),...scenes.map(c=>({name:c.name,kind:'scene',id:c.id}))]}
}
// Space. Chrome always answers "10 GB free" to protect privacy, so the total is an estimate until someone types the real free space
const SPACE='family-tv-space';let used=0,space=null
try{space=JSON.parse(localStorage.getItem(SPACE))}catch{}
const measure=()=>navigator.storage?.estimate?.().then(e=>{used=Math.round((e.usage||0)/1e6)*1e6}).catch(()=>{})
measure();setInterval(measure,15000)
const room=()=>({used,total:Math.max(used,space?space.used+Math.max(space.free-1.5e9,space.free*.5):Math.max(1e10,used+1e9)),set:!!space})
const actions={
 game:id=>{if(!powered&&!s.hidden)power(true);window.tvPlays?.(false);tvGames.open(id)},gameQuit:()=>tvGames.close(),gameMusic:x=>{tvGames.band.wanted=!!x},gameSoft:x=>{tvGames.dad.smooth=x},fav:()=>favTV.now(),saver:x=>saverTV.set(x),saverSound:x=>{saverTV.sound=!!x},
 space:async g=>{if(!(g>0&&g<2000))return;await measure();space={free:g*1e9,used};try{localStorage.setItem(SPACE,JSON.stringify(space))}catch{}},
 next:()=>{demoTV.stop();s.hidden?startChannel(0):go(at+1)},previous:()=>{demoTV.stop();s.hidden?startChannel(list.length+scenes.length-1):go(at-1)},demo:()=>{if(!powered)power(true);if(s.hidden)startChannel(Math.max(0,list.findIndex(c=>c.demo)));if(!demoTV.on)demoTV.start()},
 full:x=>setFull(!!x),songStep:n=>{n=Math.round(Number(n));if(n&&Math.abs(n)<50&&fullSongs()&&!s.hidden)musicTV.skip(n)},
 step,wind,deepPower:x=>{if(['soft','normal','strong'].includes(x))deepTV.power=x},lookOf:x=>setLook(list[x?.ch],x?.look),songEvery:x=>setSongEvery(Number(x)),
 over:x=>{const c=list[at];if(s.hidden||isScene()||v.hidden||!c)return;setHushed(c,[c.files?c.files[place.get(c)||0]:c],!!x)},
 channel:n=>{if(Number.isInteger(n)&&n>=0&&n<list.length+scenes.length)s.hidden?startChannel(n):go(n)},
 power:()=>s.hidden?startChannel(0):power(!powered),pause:()=>powered&&!s.hidden&&$('pause').onclick(),mute:()=>$('mute').onclick(),
 menu:()=>steerTV.home(),steer:x=>steerTV.move(x||{}),choose:()=>steerTV.choose(),turn:()=>powered&&isScene()&&$('pan').click(),
 volume:x=>{setLoud(x);if(x>0&&v.muted)$('mute').onclick()},beside:x=>setFlag('beside',!!x),border:x=>edgesTV.set(x),songs:x=>setFlag('songs',!!x),
 // One tap that undoes whatever keeps the music silent, apart from the screen needing a touch or an album set to no music
 credit:x=>setCredit(!!x),big:x=>bigTV.start(x),bigStop:()=>bigTV.stop(),
 startMusic:()=>{musicTV.wish();if(v.muted&&!quiet)$('mute').onclick();if(loud<15)setLoud(50);if(!musicTV.level100)musicTV.balance(100);if(hold&&!s.hidden&&!isScene()&&v.hidden)$('pause').onclick();setFlag('songs',true)},shuffle:x=>setFlag('shuffle',!!x),even:x=>setFlag('even',!!x),music:x=>musicTV.balance(Number(x)),zip:x=>infoTV.place(String(x||'').slice(0,40)),
 fix:x=>{const c=list[x?.ch],f=c&&(c.files?c.files[x.n]:c);if(f&&(photoFile(f)||movieFile(f)))setFix(c,f,x.fix)},
 look:x=>list[at]&&!s.hidden&&setLook(list[at],x),
 light:x=>{if(x&&typeof x==='object')lightTV.set(x)},update:()=>window.lookNow?.(),
 times:x=>{const good=t=>t===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(t);if(x&&good(x.wake)&&good(x.sleep)){$('wakeAt').value=x.wake;$('sleepAt').value=x.sleep;$('sleepAt').onchange();if(!s.hidden)message('Daily times saved')}},
 sleep:m=>{if(NAPS.includes(m)&&!s.hidden){napAt=NAPS.indexOf(m);nap=m?Date.now()+m*60e3:0;message(m?'Sleep timer set from your phone':'Sleep timer off')}}
}
// Small copies of the photos on screen now, so the phone can show them while you adjust one
function onScreen(){
 const c=list[at];if(!c||s.hidden||isScene())return []
 if(!v.hidden){const f=onNow(),k=130/Math.max(v.videoWidth||1,v.videoHeight||1),g=document.createElement('canvas');g.width=Math.round(v.videoWidth*k)||1;g.height=Math.round(v.videoHeight*k)||1;try{g.getContext('2d').drawImage(v,0,0,g.width,g.height)}catch{}return [{ch:at,n:c.files?c.files.indexOf(f):0,thumb:g.toDataURL('image/jpeg',.65),fix:f.fix||{},auto:false,movie:true}]}
 return [...(img.hidden?[]:[img]),...$('wall').children].filter(e=>e.file&&e.naturalWidth&&!e.classList.contains('close')).map(e=>{const k=130/Math.max(e.naturalWidth,e.naturalHeight),g=document.createElement('canvas');g.width=Math.round(e.naturalWidth*k);g.height=Math.round(e.naturalHeight*k);g.getContext('2d').drawImage(e,0,0,g.width,g.height);return {ch:at,n:c.files?c.files.indexOf(e.file):0,f:albumTV.idOf(e.file),thumb:g.toDataURL('image/jpeg',.65),fix:e.file.fix||{},auto:autoColor}})
}
const go=n=>{if(!powered)power(true);show(n)}
// Receiving photos and videos. An album becomes one channel. It's saved every 25 files, at the end, and if the phone drops off.
const albums=new Map()
// One save at a time for each album. A photo stays on the waiting list until it's really saved, so a reconnecting phone can't add it twice
const commit=album=>album.turn=(album.turn||remembered).catch(()=>{}).then(()=>write(album))
async function write(album){
 if(!album.ids.length)return true
 const files=album.fresh.splice(0),ids=[...album.ids],scene=current()
 if(!files.length){}
 else if(album.channel&&list.includes(album.channel)){album.channel.files.push(...files);list=[...list]}
 else{let name=album.name,n=2;while(list.some(c=>c.name===name))name=album.name+' '+n++;album.channel={name,look:album.look,from:album.id,files};list=[...list,album.channel]}
 if(scene)at=list.length+scenes.indexOf(scene)
 await store(album.channel);measure()
 if(stored){await window.oddTV?.fromSaved(files).catch(()=>{});for(const i of ids)album.saved.add(i);album.ids=album.ids.filter(i=>!album.saved.has(i));return true}
 return false
}
const song=f=>f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name)
const works=f=>new Promise(done=>{
 const music=song(f),movie=!music&&movieFile(f),el=document.createElement(music?'audio':movie?'video':'img'),u=URL.createObjectURL(f),t=setTimeout(()=>end(true),12000)
 const end=x=>{clearTimeout(t);el.onerror=el.onload=el.onloadedmetadata=null;el.removeAttribute('src');URL.revokeObjectURL(u);done(x)}
 el.onerror=()=>end(false);if(music){el.preload='metadata';el.onloadedmetadata=()=>end(true)}else if(movie){el.muted=true;el.preload='metadata';el.onloadedmetadata=()=>end(el.videoWidth>0)}else el.onload=()=>end(true)
 el.src=u
})
function arrive(line){
 lines.add(line);let cartIn='',file=null,parts=[],small=[],size=0,held=0,album=null,holding=false,busy=Promise.resolve(),shown=''
 const knock=setTimeout(()=>{if(!line.ok)line.end()},10000)
 const tell=()=>{const y=state();/* Over the internet line, no figures that change all the time */if(line.far){delete y.odd;delete y.filmed;delete y.mates;if(y.fine)y.fine={on:y.fine.on};delete y.musicFacts;delete y.sought;delete y.room}const x=JSON.stringify(y);if(x!==shown){shown=x;line.say(JSON.parse(x))}}
 const timer=setInterval(()=>line.ok&&tell(),500);const now=()=>line.ok&&line.open!==false&&tell();tells.add(now)
 const saved=async a=>{const good=await commit(a);line.say({t:'saved',album:a.id,ids:[...a.saved],full:!good});tell()}
 const letGo=all=>{if(all===true&&parkT)park(false);stayUntil=0;if(holding){holding=false;hold=false;later()}}
 line.onclose=()=>{sharperTV.commit().catch(()=>{});letGo(true);if(line.played){tvGames.free(true)}tvGames.duo.seat(false,line);tells.delete(now);matchTV.lost(line);clearTimeout(knock);clearInterval(timer);lines.delete(line);paint();file=null;if(album)busy=busy.then(()=>commit(album))}
 line.onbytes=b=>{line.used=Date.now();if(!line.ok||!file)return;size+=b.byteLength;if(size>file.size){file=null;return}small.push(b);held+=b.byteLength;if(held>4e6){parts.push(new Blob(small));small=[];held=0}}
 line.onwords=o=>{
  line.used=Date.now()
  if(!line.ok){
   if(o.t==='hello'&&typeof o.key==='string'&&o.key===mine.key){line.ok=true;clearTimeout(knock);if(!mine.paired){mine.paired=true;keep()}line.say({t:'welcome'});tell();paint();if(!s.hidden&&!o.tv)message('Phone connected')}
   else{line.say({t:'no'});setTimeout(()=>line.end(),300)}
   return
  }
  if(o.t==='park'){park(!!o.on);return}
  if(o.t==='photos'){if(parkT){}else if(!s.hidden&&!isScene()&&!v.hidden)stayUntil=Date.now()+6e5;else if(!holding&&!hold&&!s.hidden&&!isScene()){holding=true;hold=true;clearTimeout(slide)}line.say({t:'photos',list:onScreen()});tell();return}
  if(o.t==='photos-done'){letGo();tell();return}
  if(o.t==='pad'&&Array.isArray(o.real)){const nice=l=>l.slice(0,2).map(n=>/xbox/i.test(n)?'Xbox controller':/playstation/i.test(n)?'PlayStation controller':'Controller');padNews(nice(o.real),nice(o.had||[]));return}
  if(o.t==='pad'&&(o.set||o.btn||o.names)){window.tvPadSet?.phone(o);return}
  if(o.t==='pad'&&o.prefs){padMaps.adopt(o.prefs);return}
  if(o.t==='pad'&&'map' in o){padMaps.keep(o.id,o.map&&typeof o.map==='object'?o.map:null);return}
  if(o.t==='pad'&&'seat' in o){tvGames.duo.seat(!!o.seat,line);return}
  if(o.t==='pad'&&o.p===2){line.played=true;tvGames.duo.key(String(o.k),!!o.d);return}
  if(o.t==='pad'){line.played=true;window.tvPlays?.(false);if(typeof o.k==='string')tvGames.key(o.k,!!o.d);else if(o.off)tvGames.free();else tvGames.pad(o);return}
  if(o.t==='do'){/* The rest of the remote still works: it ends the game first */if(tvGames.on&&['next','previous','channel','demo','power','menu','big','steer','choose'].includes(o.do)){tvGames.close(['next','previous'].includes(o.do));if(o.do==='power'){tell();return}}if(Object.hasOwn(actions,o.do))actions[o.do](o.value);tell();return}
  // Game files come by the direct line only: link.js lets no 'cart' over the internet line
  if(o.t==='cart'){if(line.far)return;if(o.off)tvGames.removeGame(String(o.off)).then(tell);else if(o.give){const id=String(o.give);tvGames.give(id).catch(()=>null).then(async g=>{if(!g)return line.say({t:'cart',give:id,bad:1});const n=18000;for(let i=0;i*n<g.b.length;i++){let s='';for(const c of g.b.subarray(i*n,(i+1)*n))s+=String.fromCharCode(c);line.say({t:'cart',give:id,i,b:btoa(s),...(i?{}:{h:g.h,size:g.b.length}),last:(i+1)*n>=g.b.length});if(await line.calm()===false)return}})}else if(o.take)tvGames.pack().catch(()=>'').then(async b=>{for(let i=0;!i||i*24000<b.length;i++){line.say({t:'cart',pack:1,i,b:b.slice(i*24000,(i+1)*24000),last:(i+1)*24000>=b.length});if(await line.calm?.()===false)return}});else if(o.art)tvGames.dad.coverOf(String(o.art)).then(async b=>{for(let i=0;i*24000<b.length;i++){line.say({t:'cart',art:o.art,i,b:b.slice(i*24000,(i+1)*24000),last:(i+1)*24000>=b.length});await line.calm?.()}});else{if(!o.i)cartIn='';cartIn+=String(o.b);if(cartIn.length>9e6)cartIn='';if(o.last){const b=cartIn;cartIn='';(o.carry?tvGames.carry(o.carry,b):o.cover?tvGames.dad.cover(String(o.cover),b,o.look,o.when):tvGames.addGame(String(o.name),b)).then(bad=>{line.say({t:'cart',bad});tell()})}}return}
  if(o.t==='watch'){previewTV.watch(line,!!o.on);return}
  if(o.t==='cover'){previewTV.cover(line,o.id,list.find(c=>albumTV.idOf(c)===o.id)||[...list].filter(c=>c.files&&!c.recent).flatMap(c=>c.files).find(f=>albumTV.idOf(f)===o.id));return}
  if(o.t==='places'){placesTV.change(o);tell();return}
  if(placesTV.hear(o,line,tell))return
  if(o.t==='better-end'){busy=busy.then(()=>sharperTV.hear(o,line,tell));return}
  if(sharperTV.hear(o,line,tell))return
  if(matchTV.hear(o,line))return
  if(copyHere.hear(o,line)||matesTV.hear(o,line)){tell();return}
  if(extrasTV.hear(o,line,tell))return
  if(albumTV.hear(o,line,tell))return
  if(o.t==='file'&&o.better)busy=busy.then(async()=>{
   const l=await sharperTV.smaller(o,await sharperTV.match(o));if(!l.length)return line.say({t:'got',id:o.id});const room=await navigator.storage?.estimate?.().catch(()=>null);if(room&&room.quota-room.usage<o.size*1.1+2e7)return line.say({t:'bad',id:o.id,why:'full'})
   file={id:o.id,size:o.size,name:String(o.file).slice(0,80),type:o.type,better:l};parts=[];small=[];size=held=0;line.say({t:'send',id:o.id})
  }).catch(()=>line.say({t:'bad',id:o.id,why:'cut'}))
  else if(o.t==='file')busy=busy.then(async()=>{
   if(!albums.has(o.album))albums.set(o.album,{id:o.album,name:String(o.name||'From my phone').slice(0,40),fresh:[],ids:[],saved:new Set(),channel:Number.isInteger(o.into)?[list[o.into],...list].find(c=>c?.files&&c.name.slice(0,40)===String(o.name).slice(0,40))||null:null,look:o.look})
   album=albums.get(o.album)
   // The TV restarted partway: carry on with the album it had already saved
   if(!album.channel){album.channel=list.find(c=>c.files&&c.from===o.album)||null;album.again=!!album.channel}
   if(album.saved.has(o.id)||album.ids.includes(o.id))return line.say({t:'got',id:o.id})
   // The same photo picked again isn't added twice
   if((Number.isInteger(o.into)||album.again)&&album.channel?.files.some(f=>f.name===String(o.file).slice(0,80)&&f.size===o.size)){if(o.geo)placesTV.set({name:String(o.file).slice(0,80),size:o.size},o.geo);album.saved.add(o.id);return line.say({t:'got',id:o.id})}
   // It's in this album already, perhaps smaller: then this one takes its place
   let better=null;if(o.print&&(Number.isInteger(o.into)||album.again)&&album.channel){const l=await sharperTV.match(o,album.channel.files.filter(f=>photoFile(f)&&!movieFile(f)));if(l.length){better=await sharperTV.smaller(o,l);if(!better.length){album.saved.add(o.id);return line.say({t:'got',id:o.id})}}}
   const room=await navigator.storage?.estimate?.().catch(()=>null)
   if(room&&room.quota-room.usage<o.size*1.1+2e7)return line.say({t:'bad',id:o.id,why:'full'})
   file={better,id:o.id,size:o.size,name:String(o.file).slice(0,80),type:o.type,tune:Number.isInteger(o.tune)?o.tune:0,geo:o.geo};parts=[];small=[];size=held=0;line.say({t:'send',id:o.id})
  })
  if(o.t==='end')busy=busy.then(async()=>{
   const f=file;file=null
   if(!f||f.id!==o.id||size!==f.size)return line.say({t:'bad',id:o.id,why:'cut'})
   const whole=new File([...parts,...small],f.name,{type:f.type});whole.added=Date.now();if('geo'in f&&f.geo)placesTV.set(whole,f.geo);parts=[];small=[]
   if(!await works(whole))return line.say({t:'bad',id:f.id,why:'format'})
   if(f.better){const ok=await sharperTV.add(f.better,whole);if(ok&&album)album.saved.add(f.id);return line.say(ok?{t:'got',id:f.id}:{t:'bad',id:f.id,why:'full'})}
   if(song(whole)){const k=musicTV.songKey(whole);if(!musicTV.songs.some(x=>musicTV.songKey(x)===k))musicTV.add([whole]);album.saved.add(f.id);if(f.tune)await albumTV.addSong(f.tune,k,line);return line.say({t:'got',id:f.id})}
   if(album.saved.has(f.id)||album.ids.includes(f.id))return line.say({t:'got',id:f.id})
   album.fresh.push(whole);album.ids.push(f.id);line.say({t:'got',id:f.id})
   if(album.fresh.length>=25)await saved(album)
  }).catch(()=>line.say({t:'bad',id:o.id,why:'cut'}))
  if(o.t==='save')busy=busy.then(async()=>{await sharperTV.commit();if(album&&album.id===o.album)await saved(album)})
 }
}
// Once a code was shown, listen. Not only when a phone is noted as paired: a crash seconds after the first connection can lose that note
remembered.then(()=>{if(mine)start()})
})()
