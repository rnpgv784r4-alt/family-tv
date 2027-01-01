// TV side of the phone's album screen: small pictures of what's in an album, moving and copying between albums, and trimming videos.
(()=>{
const ids=new WeakMap();let last=0
const idOf=x=>{if(!ids.has(x))ids.set(x,++last);return ids.get(x)}
const channel=id=>list.find(c=>idOf(c)===id),filesIn=id=>id==='singles'?list.filter(c=>!c.files):channel(id)?.files||[]
const small=new WeakMap();let job=Promise.resolve()
const queue=f=>job=job.then(f,f)
function draw(el,w,h,box,cover){
 const c=document.createElement('canvas'),k=cover?Math.max(box/w,box/h):Math.min(box/w,box/h);c.width=cover?box:Math.round(w*k);c.height=cover?box:Math.round(h*k)
 c.getContext('2d').drawImage(el,(c.width-w*k)/2,(c.height-h*k)/2,w*k,h*k);return c.toDataURL('image/jpeg',cover?.6:.7)
}
const until=(el,good,ms=6000)=>new Promise(ok=>{const end=x=>{clearTimeout(t);el.removeEventListener(good,yes);el.removeEventListener('error',no);ok(x)},yes=()=>end(true),no=()=>end(false),t=setTimeout(no,ms);el.addEventListener(good,yes);el.addEventListener('error',no)})
// One hidden player for looking inside videos. It closes by itself, so the tablet isn't left decoding two videos
let film=null,filmTimer
function closeFilm(){clearTimeout(filmTimer);if(!film)return;film.el.removeAttribute('src');film.el.load();URL.revokeObjectURL(film.u);film=null}
async function openFilm(f){
 clearTimeout(filmTimer);filmTimer=setTimeout(()=>queue(closeFilm),20000);if(film?.f===f)return film
 closeFilm();const el=document.createElement('video'),u=URL.createObjectURL(f);el.muted=true;el.playsInline=true;el.preload='auto';film={f,el,u,good:false};const ready=until(el,'loadeddata',12000);el.src=u;film.good=await ready&&el.videoWidth>0&&Number.isFinite(el.duration);return film
}
async function still(f,t,box,cover){
 const x=await openFilm(f);if(!x.good)return ''
 t=Math.max(0,Math.min(x.el.duration-.05,t));if(Math.abs(x.el.currentTime-t)>.01){const there=until(x.el,'seeked');x.el.currentTime=t;if(!await there)return ''}
 return draw(x.el,x.el.videoWidth,x.el.videoHeight,box,cover)
}
async function thumb(f){
 if(small.has(f))return small.get(f);const k=f.name+'|'+f.size+(f.cut?'|'+f.cut.from:'');let pic=await kept(k);if(pic){small.set(f,pic);return pic}
 try{
  if(movieFile(f)){await openFilm(f);pic=await still(f,f.cut?f.cut.from+.1:Math.min(1,(film.el.duration||0)/3),140,true)}
  else{const b=await createImageBitmap(f,{resizeWidth:220});pic=draw(b,b.width,b.height,140,true);b.close();await new Promise(r=>setTimeout(r,15))}
 }catch(e){}
 if(pic){small.set(f,pic);keepPic(k,pic)}return pic
}
const picDB=()=>new Promise((ok,no)=>{const q=indexedDB.open('family-tv-thumbs',1);q.onupgradeneeded=()=>q.result.createObjectStore('pics');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})
async function kept(k){try{const d=await picDB();try{return await new Promise(ok=>{const q=d.transaction('pics').objectStore('pics').get(k);q.onsuccess=()=>ok(q.result||'');q.onerror=()=>ok('')})}finally{d.close()}}catch{return ''}}
async function keepPic(k,x){try{const d=await picDB();const t=d.transaction('pics','readwrite');t.objectStore('pics').put(x,k);t.oncomplete=t.onabort=()=>d.close()}catch{}}
const copyOf=f=>{const c=new File([f],f.name,{type:f.type});if(f.fix)c.fix={...f.fix};if(f.cut)c.cut={...f.cut};if(f.zoom)c.zoom=f.zoom.map(p=>({...p}));if(f.glide)c.glide={...f.glide};if(f.soft)c.soft=true;if(f.fine)c.fine=true;if(f.hushed)c.hushed=true;if(f.fav)c.fav=true;if(f.snd)c.snd={...f.snd};if(f.deep)c.deep=true;if(f.mood)c.mood=f.mood;if(f.light){c.light=f.light;c.lightRate=f.lightRate}c.added=f.added;return c}
// Puts the picture and the counters right after files came or went
function settle(scene,playing,cur,file){
 if(scene)at=list.length+scenes.indexOf(scene);else{const i=list.indexOf(cur);at=i>=0?i:Math.min(at,list.length+scenes.length-1)}
 if(playing&&!scene&&(!list.includes(cur)||(cur.files&&!cur.files.includes(file))))load()
}
async function shift(o){
 const src=o.from==='singles'?null:channel(o.from);if(src?.recent&&!o.copy)return {ok:false,why:'recent'};const all=filesIn(o.from),files=all.filter(f=>o.files.includes(idOf(f)));if(!files.length)return {ok:false,why:'gone'}
 const kind=o.loops?'loops':o.demo?'demo':'';let to=kind?list.find(c=>c[kind])||null:o.to?channel(o.to):null;if(kind&&to&&to===src)return {ok:false,why:'gone'};if(o.to&&(!to?.files||to===src))return {ok:false,why:'gone'}
 const scene=current(),playing=!s.hidden,cur=list[at],file=cur?.files?cur.files[place.get(cur)||0]:cur
 const old={list,src:src&&[...src.files],to:to&&[...to.files],spot:src&&place.get(src)}
 const fresh=!to;if(fresh){let name=String(kind==='loops'?'Loops':kind?'Demo':o.name||'New album').trim().slice(0,40)||'New album',base=name,n=2;while(list.some(c=>c.name===name))name=base+' '+n++;to={name,look:kind?'single':'collage',files:[],...(kind?{[kind]:true}:{})}}
 const add=files.filter(f=>!to.files.some(x=>x.name===f.name&&x.size===f.size)).map(f=>o.copy?copyOf(f):f)
 to.files=[...to.files,...add];let gone=[]
 if(!o.copy){
  if(src){const seen=src.files[place.get(src)||0];src.files=src.files.filter(f=>!files.includes(f));if(!src.files.length)gone=[src];else place.set(src,Math.max(0,src.files.includes(seen)?src.files.indexOf(seen):Math.min(place.get(src)||0,src.files.length-1)))}
  else gone=files
 }
 const mine=list=[...list.filter(c=>!gone.includes(c)),...(fresh?[to]:[])];settle(scene,playing,cur,file)
 await store([src,to].filter(c=>c&&list.includes(c)),gone)
 if(stored)return {ok:true,n:files.length,had:files.length-add.length,name:to.name,copy:!!o.copy}
 if(list===mine){ // no room: put everything back the way it was, which is what is still saved
  const c2=list[at],f2=c2?.files?c2.files[place.get(c2)||0]:c2,sc=current();list=old.list;if(src){src.files=old.src;if(old.spot!==undefined)place.set(src,old.spot)}if(!fresh)to.files=old.to;settle(sc,playing,c2,f2);stored=true;count(', saved')
 }
 return {ok:false,why:'full'}
}
// Deletes from the TV for good. The last delete can be undone until the next one, or until the TV app is closed
let undo=null
async function erase(ids){
 const files=list.flatMap(c=>c.recent?[]:c.files||[c]).filter(f=>ids.includes(idOf(f)));if(!files.length)return {ok:false,why:'gone'}
 const scene=current(),playing=!s.hidden,cur=list[at],file=cur?.files?cur.files[place.get(cur)||0]:cur,was={list,parts:[],n:files.length},gone=[],kept=[]
 for(const c of list){if(c.recent)continue;if(!c.files){if(files.includes(c))gone.push(c);continue}if(!c.files.some(f=>files.includes(f)))continue
  was.parts.push([c,[...c.files]]);const seen=c.files[place.get(c)||0],i=place.get(c)||0;c.files=c.files.filter(f=>!files.includes(f));if(!c.files.length)gone.push(c);else{kept.push(c);place.set(c,Math.max(0,c.files.includes(seen)?c.files.indexOf(seen):Math.min(i,c.files.length-1)))}}
 list=list.filter(c=>!gone.includes(c));settle(scene,playing,cur,file);await store(kept,gone);undo=was;return {ok:true,n:files.length}
}
async function unerase(){
 const u=undo;if(!u)return {ok:false,why:'late'};undo=null;const scene=current(),playing=!s.hidden,cur=list[at],file=cur?.files?cur.files[place.get(cur)||0]:cur,back=[]
 for(const [c,old] of u.parts){const now=list.includes(c)?c.files:[];c.files=[...old,...now.filter(f=>!old.includes(f))];back.push(c)}
 const lost=u.list.filter(c=>!list.includes(c)&&(!c.files||u.parts.some(p=>p[0]===c)));for(const c of lost)if(!back.includes(c))back.push(c)
 const next=[...list];for(const c of lost){const i=u.list.indexOf(c);let j=0;for(let k=i-1;k>=0;k--){const x=next.indexOf(u.list[k]);if(x>=0){j=x+1;break}}next.splice(j,0,c)}
 list=next;settle(scene,playing,cur,file);await store(back);return {ok:stored,why:'full',n:u.n}
}
async function cut(o){
 const c=list.find(c=>c.recent?false:c.files?c.files.some(f=>idOf(f)===o.f):idOf(c)===o.f),f=c&&(c.files?c.files.find(f=>idOf(f)===o.f):c);if(!f||!movieFile(f))return {ok:false,why:'gone'}
 const before=f.cut;if(o.to-o.from>=.5&&o.from>=0)f.cut={from:+o.from,to:+o.to};else delete f.cut
 small.delete(f);if(!s.hidden&&!isScene()&&list[at]===c&&(!c.files||c.files[place.get(c)||0]===f))load()
 await store(c);if(stored)return {ok:true,cut:f.cut||null};if(before)f.cut=before;else delete f.cut;return {ok:false,why:'full'}
}
// Close-ups by hand. Sends pictures from the video, each with the box the TV zooms in on
const owner=f=>list.find(c=>c.recent?false:c.files?c.files.includes(f):c===f),used=new WeakMap();let wantSpots=0
const cropped=(el,W,H,q,box)=>{const w=W*q.w,h=H*q.h,k=Math.min(1,box/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(el,q.x*W,q.y*H,w,h,0,0,c.width,c.height);return c}
// A slow tablet can still be busy with the jump before this one, so make sure it has really arrived
const toTime=async(el,t)=>{if(Math.abs(el.currentTime-t)>=.01)el.currentTime=t;for(let i=0;el.seeking&&i<4;i++)await until(el,'seeked');return !el.seeking}
async function barsIn(f,el,times){ // black bars that are part of the file, when the TV hasn't met them yet
 if(boxes.has(f))return boxes.get(f);const seen=[];for(const t of times)if(await toTime(el,t)){const c=document.createElement('canvas');c.width=240;c.height=136;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(el,0,0,240,136);const b=findBars(g.getImageData(0,0,240,136).data,240,136);if(b)seen.push(b)}
 if(seen.length>1&&seen.every(b=>sameBox(b,seen[0]))&&seen[0].w*seen[0].h<1){boxes.set(f,seen[0]);return seen[0]}return FULL
}
// While the Close-up page is open, the phone hears which moment of that video the TV is at
const beats=new Map();function noBeat(line){clearInterval(beats.get(line));beats.delete(line)}
function beat(f,line){
 noBeat(line);if(!f||!movieFile(f))return;let was='';beats.set(line,setInterval(()=>{
  if(!line.open)return noBeat(line);const c=list[at],on=!s.hidden&&powered&&!isScene()&&!v.hidden&&!!c&&(c.files?c.files[place.get(c)||0]:c)===f,now=on?Math.round(v.currentTime*10)/10:null
  if(String(now)!==was){was=String(now);line.say({t:'film-at',f:idOf(f),at:now})}},250))
}
function spots(f,line){
 const turn=++wantSpots,stop=()=>turn!==wantSpots||!line.open,no=why=>line.say({t:'spots',f:f?idOf(f):0,why}),wide=innerWidth/innerHeight;if(!f)return no('gone')
 const movie=movieFile(f);let el,W,H,q=FULL,times=[0],shape,room,u,span=null
 const one=async i=>{
  if(stop())return;let box=null,big=null,full=false,pan=null,hold=null
  if(movie){const x=await openFilm(f);if(!x.good||stop())return;el=x.el;if(!await toTime(el,times[i])&&!await toTime(el,times[i]))return line.say({t:'spots',f:idOf(f),why:'slow'})}
  // The people are looked for in the very same picture that is sent
  const shot=movie?cropped(el,W,H,q,800):null,pic=cropped(shot||el,shot?shot.width:W,shot?shot.height:H,shot?FULL:q,520).toDataURL('image/jpeg',.72)
  if(!movie&&f.zoom?.[0].pan){pan=f.zoom[0].pan;big=zoomAt(f.zoom,0,q,W,H,pan.w*wide/pan.h)}
  else if(f.zoom){full=fullAt(f.zoom,times[i]);const b=zoomAt(f.zoom,times[i],q,W,H,full||!room?wide:shape);full?big=b:room&&(box=b)}
  else{const pw=W*q.w,ph=H*q.h,l=movie?await peopleTV.look(shot,[0,0,shot.width,shot.height]):await peopleTV.find(f);if(stop())return;const most=movie?{least:Math.min(200,ph*.3)}:{};if(l.length){box=room?closeup(l,pw,ph,shape,most):null;big=closeup(l,pw,ph,wide,{...most,most:1})}}
  // What the whole screen shows of a photo that is bigger than it, the way the TV would hold it
  if(!movie&&!room&&!f.zoom){const a=W/H,p=soloPlan(a,wide);if(p){const down=p.h>p.w,n=100/(down?p.h:p.w),r=keepHeads(await peopleTV.find(f),W,H,n,down),m=(r[0]+r[1])/2;if(stop())return;hold=down?{x:0,y:m,w:1,h:n}:{x:m,y:0,w:n,h:1}}}
  line.say({t:'spot',f:idOf(f),i,at:times[i],pic,box,big,full,pan,hold})
 }
 queue(async()=>{
  if(stop())return
  try{
   if(movie){
    const x=await openFilm(f);if(!x.good)return no('bad');el=x.el;W=el.videoWidth;H=el.videoHeight
    const from=f.cut?.from||0,to=Math.min(f.cut?.to??el.duration,el.duration),n=Math.max(3,Math.min(8,Math.round((to-from)/3)));times=Array.from({length:n},(_,i)=>from+(to-from)*(i+.5)/n);span=[from,to];
    // Pictures added or moved by hand come back at their own moments
    const own=(f.zoom||[]).map(p=>p.t).filter(t=>t>=from-.05&&t<=to+.05);if(own.length)times=own;q=await barsIn(f,el,[times[0],times[times.length>>1],times.at(-1)])
   }else{el=new Image();u=URL.createObjectURL(f);el.src=u;await el.decode();W=el.naturalWidth;H=el.naturalHeight}
  }catch(e){return no('bad')}finally{if(u)URL.revokeObjectURL(u)}
  if(stop())return;const main=W*q.w/(H*q.h);room=roomFor(main,wide);shape=room?wide-main:wide;used.set(f,q)
  line.say({t:'spots',f:idOf(f),n:times.length,main,shape,wide,room,own:!!f.zoom,soft:!!f.soft,fine:!!f.fine,movie,span,canPan:!movie&&!room});for(let i=0;i<times.length;i++)queue(()=>one(i).catch(()=>{}))
 })
}
// One more picture from a video, for a moment the phone asks for
function spotAt(f,at,id,line){
 const no=()=>line.say({t:'spot-pic',f:f?idOf(f):0,id});if(!f||!movieFile(f)||!Number.isFinite(at))return no()
 queue(async()=>{if(!line.open)return;try{const x=await openFilm(f);if(!x.good)return no();const el=x.el,W=el.videoWidth,H=el.videoHeight;if(!await toTime(el,at)&&!await toTime(el,at))return no();line.say({t:'spot-pic',f:idOf(f),id,at,pic:cropped(el,W,H,used.get(f)||FULL,520).toDataURL('image/jpeg',.72)})}catch{no()}})
}
const okPan=p=>{const n=(x,a,b)=>Math.max(a,Math.min(b,+x||0)),w=n(p.w,.12,.95),h=n(p.h,.12,.95);return {w,h,x:n(p.x,0,1-w),y:n(p.y,0,1-h)}}
async function zoom(f,points,soft,fine){
 const c=f&&owner(f);if(!c)return {ok:false,why:'gone'};const before=f.zoom,wasSoft=f.soft,wasFine=f.fine,q=used.get(f)||FULL,num=(x,a,b)=>Math.max(a,Math.min(b,+x||0));let l=null
 if(Array.isArray(points)&&points.length)l=points.slice(0,40).map(p=>({t:num(p.at,0,1e6),x:q.x+num(p.x,0,1)*q.w,y:q.y+num(p.y,0,1)*q.h,w:num(p.w,.02,1)*q.w,h:num(p.h,.02,1)*q.h,full:!!p.full,...(p.pan&&!movieFile(f)?{pan:okPan(p.pan)}:{})})).sort((a,b)=>a.t-b.t)
 if(fine!==undefined){if(fine)f.fine=true;else delete f.fine}setZoom(c,f,l,!!soft);await store(c);if(stored)return {ok:true,own:!!l};if(wasFine)f.fine=true;else delete f.fine;setZoom(c,f,before,wasSoft);return {ok:false,why:'full'}
}
let wantFrame=0,wantAlbum=0
// Songs for one album. They play only there. No list means the shared songs, an empty list means no music
const songsOf=id=>{const c=channel(id);return {t:'songs',id,gone:!c,pick:c?.songs??null,list:musicTV.songs.map(f=>({k:musicTV.songKey(f),name:f.name.replace(/\.[^.]+$/,''),also:list.filter(x=>x!==c&&x.songs?.includes(musicTV.songKey(f))).map(x=>x.name)}))}}
async function tune(id,pick){
 const c=channel(id);if(!c?.files)return false;if(Array.isArray(pick))c.songs=[...new Set(pick.map(String))].slice(0,500);else delete c.songs
 if(!Array.isArray(pick)||pick.length){musicTV.wish();if(!flag('songs'))setFlag('songs',true)}
 if(!s.hidden){if(isScene())musicTV.only(null,taken());else soundtrack()}await store(c);return true
}
// The list of all songs: which album each belongs to, and whether it can play
let sampling=null
const songList=()=>({t:'songlist',now:sampling,rules:moodTV.rules,on:moodTV.on,list:musicTV.songs.map(f=>{const k=musicTV.songKey(f);return {k,name:creditTV.named(k)||f.name.replace(/\.[^.]+$/,''),named:!!creditTV.named(k),fixed:!!f.local,tag:musicTV.tagOf(f),turn:!musicTV.resting(k),by:creditTV.of(f).by,art:creditTV.art(f),albums:list.filter(c=>c.songs?.includes(k)).map(c=>idOf(c))}})})
async function sendSongs(line){await creditTV.ready();const o=songList();line.say(o);const bad=[];for(const f of [...musicTV.songs])if(await musicTV.test(f))bad.push(musicTV.songKey(f));if(bad.length)line.say({t:'songbad',bad})}
const retune=()=>{if(s.hidden)return;if(isScene())musicTV.only(null,taken());else soundtrack()}
// One song goes to one album, or back to the shared songs. An album whose last song leaves goes back to the shared songs too
async function songTo(k,id){
 const changed=[];for(const c of list){if(!c.files)continue;const own=idOf(c)===id,has=c.songs?.includes(k);if(own&&!has){c.songs=[...(c.songs||[]),k];changed.push(c)}else if(!own&&has){c.songs=c.songs.filter(x=>x!==k);if(!c.songs.length)delete c.songs;changed.push(c)}}
 if(id){musicTV.wish();if(!flag('songs'))setFlag('songs',true)}if(!sampling)retune();if(changed.length)await store(changed)
}
function endSample(){if(!sampling)return;sampling=null;musicTV.leave();if(s.hidden)musicTV.active(false);else if(isScene())musicTV.active(!hold);else soundtrack()}
async function hush(o){const l=[].concat(o.files||[]);let n=0,ok=true;for(const c of list){const m=(c.files||[c]).filter(f=>l.includes(idOf(f))&&movieFile(f));if(m.length){n+=m.length;ok=await setHushed(c,m,!!o.on)&&ok}}return {t:'hushed',files:l,on:!!o.on,ok:ok&&n>0,n,songs:musicTV.any}}
// The sound of one video, set by hand. Heard at once; saved when the phone is done
async function sound(o,f){
 if(!f||!movieFile(f))return {ok:false};const g=Math.max(-15,Math.min(15,Math.round(+o.g||0))),clean=Math.max(0,Math.min(4,Math.round(+o.clean||0)));if(g||clean)f.snd={g,clean};else delete f.snd
 levelTV.refresh();stayUntil=o.keep?0:Date.now()+45e3;if(o.keep){await store(owner(f));return {ok:stored,snd:f.snd||null}}return {ok:true,snd:f.snd||null}
}
window.albumTV={/* A saved twin takes over the number and the small picture */heir(f,g){if(ids.has(f))ids.set(g,ids.get(f));if(small.has(f))small.set(g,small.get(f))},idOf,shift,async addSong(id,k,line){if(await tune(id,[...(channel(id)?.songs||[]),k]))line.say(songsOf(id))},
 // Returns true when the message was one of ours
 hear(o,line,tell){
  const find=id=>{for(const c of list){const f=c.files?c.files.find(f=>idOf(f)===id):idOf(c)===id?c:null;if(f)return f}}
  if(o.t==='album'){const turn=++wantAlbum;queue(async()=>{if(turn!==wantAlbum)return;const l=filesIn(o.id),items=[];for(const f of l.slice(o.at,o.at+4))items.push({f:idOf(f),name:f.name,movie:movieFile(f),cut:f.cut||null,hushed:!!f.hushed,snd:f.snd||null,deep:!!f.deep,fav:!!f.fav,pic:await thumb(f)});line.say({t:'album',id:o.id,at:o.at,total:l.length,items})});return true}
  if(o.t==='album-done'){wantAlbum++;wantFrame++;wantSpots++;queue(closeFilm);return true}
  if(o.t==='film'){const f=find(o.f),turn=++wantFrame;queue(async()=>{if(turn!==wantFrame)return;if(!f||!(await openFilm(f)).good)return line.say({t:'film',f:o.f,bad:true});line.say({t:'film',f:o.f,len:film.el.duration,cut:f.cut||null})});return true}
  if(o.t==='frame'){const f=find(o.f),turn=++wantFrame;queue(async()=>{if(f&&turn===wantFrame)line.say({t:'frame',f:o.f,at:o.at,pic:await still(f,o.at,420,false)})});return true}
  // A photo or video goes back to a phone: the file as it came, without the TV's own changes
  if(o.t==='get-stop'){line.getting=(line.getting||0)+1;return true}
  if(o.t==='get'){const mine=line.getting=(line.getting||0)+1,f=find(o.f);if(!(f instanceof Blob)){line.say({t:'nosend',f:o.f});return true}
   (async()=>{line.say({t:'sending',f:o.f,name:f.name,type:f.type,size:f.size});for(let i=0;i<f.size;i+=1048576){const p=await f.slice(i,i+1048576).arrayBuffer();for(let j=0;j<p.byteLength;j+=32768){if(line.getting!==mine)return;await line.bytes(p.slice(j,j+32768))}}line.say({t:'sent',f:o.f,movie:movieFile(f)})})().catch(()=>line.say({t:'nosend',f:o.f}));return true}
  // A song goes to the phone, to be heard there instead of on the TV. One that came with the TV sits at an address the phone can open by itself
  if(o.t==='song-get'){const mine=line.getting=(line.getting||0)+1,f=musicTV.songs.find(f=>musicTV.songKey(f)===o.k);if(f?.local){line.say({t:'song-at',k:o.k,url:f.local});return true}if(!(f instanceof Blob)){line.say({t:'song-none',k:o.k});return true}
   (async()=>{line.say({t:'song-coming',k:o.k,name:f.name,type:f.type,size:f.size});for(let i=0;i<f.size;i+=1048576){const p=await f.slice(i,i+1048576).arrayBuffer();for(let j=0;j<p.byteLength;j+=32768){if(line.getting!==mine)return;await line.bytes(p.slice(j,j+32768))}}if(line.getting===mine)line.say({t:'song-here',k:o.k})})().catch(()=>line.say({t:'song-none',k:o.k}));return true}
  // Only the people: who was found, and tapping someone out or back in
  if(o.t==='folk'||o.t==='folk-tap'){const c=list[o.ch],f=c&&(c.files?c.files[o.n]:c);if(!f||!photoFile(f)){line.say({t:'folk',ok:false});return true}
   (async()=>{let off=o.off||f.fix?.off||[];if(o.t==='folk-tap')off=await cutTV.tap(Object.assign(new File([f],f.name,{type:f.type}),{fix:{off}}),o.x,o.y);const like=Object.assign(new File([f],f.name,{type:f.type}),{fix:{off}}),r=await cutTV.show(like);if(f.fix?.p)setFix(c,f,{...f.fix,off:off.length?off:[]});line.say({t:'folk',ok:true,ch:o.ch,n:o.n,off,...r})})().catch(()=>line.say({t:'folk',ok:false,why:cutTV.note||'That didn’t work. Try again.'}));return true}
  if(o.t==='song-art'){/* A phone app that isn't up to date still sends see-through pictures on black */(o.pic&&!o.v?creditTV.unblack(o.pic).catch(()=>'').then(x=>x||o.pic):Promise.resolve(o.pic??null)).then(p=>creditTV.cover(String(o.k),p)).then(ok=>{line.say({...songList(),...(ok?{}:{trouble:'art'})})});return true}
  if(o.t==='song-name'){creditTV.name(String(o.k),o.name);tell?.();line.say(songList());return true}
  if(o.t==='song-thumb'){const f=musicTV.songs.find(f=>musicTV.songKey(f)===o.k);(f?creditTV.thumb(f):Promise.resolve('')).then(pic=>line.say({t:'song-thumb',k:o.k,pic}));return true}
  if(o.t==='song-by'){creditTV.set(o.k,o.by);tell?.();line.say(songList());return true}
  if(o.t==='song-turn'){musicTV.rest(o.k,!o.on);if(!sampling)retune();levelTV.refresh();tell?.();line.say(songList());return true}
  if(o.t==='song-tag'){if(o.tag===''||moodTV.TAGS.includes(o.tag)){musicTV.tag(o.k,o.tag);moodAgain()}tell?.();line.say(songList());return true}
  if(o.t==='mood-rule'){moodTV.set(o);tell?.();line.say(songList());return true}
  if(o.t==='songlist'){sendSongs(line);return true}
  if(o.t==='song-to'){songTo(o.k,o.id||0).then(()=>{tell?.();line.say(songList())});return true}
  if(o.t==='song-del'){(async()=>{if(sampling===o.k)endSample();if(musicTV.remove(o.k)){await songTo(o.k,0);creditTV.cover(String(o.k),null);creditTV.name(String(o.k),'')}tell?.();line.say(songList())})();return true}
  if(o.t==='song-play'){if(o.k&&o.k!==sampling){sampling=o.k;musicTV.sample(o.k)}else endSample();line.say(songList());return true}
  if(o.t==='hush'){hush(o).catch(()=>({t:'hushed',ok:false,files:[]})).then(r=>{tell?.();line.say(r)});return true}
  if(o.t==='sound'){sound(o,find(o.f)).catch(()=>({ok:false})).then(r=>{if(o.keep){tell?.();line.say({t:'sounded',f:o.f,...r})}});return true}
  if(o.t==='songs'){line.say(songsOf(o.id));return true}
  if(o.t==='tune'){tune(o.id,o.pick).then(()=>{tell?.();line.say({...songsOf(o.id),saved:true})});return true}
  if(o.t==='spots'){beat(find(o.f),line);spots(find(o.f),line);return true}
  if(o.t==='spots-done'){noBeat(line);wantSpots++;queue(closeFilm);return true}
  if(o.t==='erase'||o.t==='unerase'){(o.t==='erase'?erase([].concat(o.files||[])):unerase()).catch(()=>({ok:false})).then(r=>{tell?.();line.say({t:o.t==='erase'?'erased':'unerased',...r})});return true}
  if(o.t==='spot-at'){spotAt(find(o.f),+o.at,o.id,line);return true}
  if(o.t==='zoom'){zoom(find(o.f),o.points,o.soft,o.fine).catch(()=>({ok:false})).then(r=>line.say({t:'zoomed',f:o.f,...r}));return true}
  if(o.t==='shift'){shift({...o,files:[].concat(o.files||[])}).catch(()=>({ok:false})).then(r=>{tell?.();line.say({t:'shifted',...r})});return true}
  if(o.t==='cut'){cut(o).catch(()=>({ok:false})).then(r=>line.say({t:'cut',f:o.f,...r}));return true}
  if(o.t==='show-file'){const has=c=>c.files?c.files.some(f=>idOf(f)===o.f):idOf(c)===o.f,i=o.recent?list.findIndex(c=>o.in?idOf(c)===o.in&&c.recent:c.recent>0):list.findIndex(c=>!c.recent&&has(c));if(i>=0){const c=list[i];if(c.demo){if(!powered)power(true);if(s.hidden)startChannel(i);demoTV.start(c.files.find(f=>idOf(f)===o.f));return true}if(c.files){place.set(c,c.files.findIndex(f=>idOf(f)===o.f));if(c.loops)loopTo(c,c.files[place.get(c)]);shown.get(c)?.clear()}if(!powered)power(true);s.hidden?startChannel(i):show(i)}return true}
 }}
})()
