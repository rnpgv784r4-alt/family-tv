// The phone's album screen: open an album, tap photos or videos, then move, copy, trim or show them.
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
let open=null,items=[],total=0,picked=new Set(),mode='',busy=false,trim=null,frameAt=null,frameBusy=false,waitT
const files=n=>n+(n===1?' file':' files'),time=t=>{t=Math.round(t*10)/10;const m=Math.floor(t/60),x=t-m*60;return m+':'+(x<10?'0':'')+(Number.isInteger(+x.toFixed(1))?Math.round(x):x.toFixed(1))}
const groups=()=>{const l=link.state?.channels||[],a=l.filter(c=>c.album).map(c=>({id:c.id,name:c.name,count:c.count,...(c.loops?{loops:true}:{}),...(c.demo?{demo:true}:{}),...(c.recent?{recent:true}:{})})),one=l.filter(c=>!c.album&&c.kind!=='scene').length;if(one)a.push({id:'singles',name:'Not in an album',count:one});return a}
function listAlbums(){
 const l=link.state?.canSort&&link.ok?groups():[];$('albumsBox').hidden=!l.some(a=>a.id!=='singles');const key=JSON.stringify(l);if($('albumList').dataset.key===key)return;$('albumList').dataset.key=key
 $('unsorted').replaceChildren(...l.filter(a=>a.id==='singles').map(a=>{const b=document.createElement('button');b.type='button';b.className='line';b.innerHTML='<svg class="icon"><use href="#i-box"/></svg><strong>Unsorted media</strong>';const k=document.createElement('span');k.textContent=files(a.count);b.append(k);b.onclick=()=>openAlbum({...a,name:'Unsorted media'});return b}))
 $('albumList').replaceChildren(...l.filter(a=>a.id!=='singles').map(a=>{const b=document.createElement('button'),n=document.createElement('strong'),k=document.createElement('small');b.type='button';n.textContent=a.name;k.textContent=files(a.count);const pic=document.createElement('span');pic.className='cover';pic.dataset.cover=a.id;b.append(pic,n,k);b.onclick=()=>openAlbum(a);return b}));window.shell?.covers()
}
function openAlbum(a){open=a;seek=0;items=[];total=a.count;picked.clear();mode='';busy=false;$('albumNote').textContent='';$('albumTitle').textContent=a.name;$('albumGrid').replaceChildren();if(!$('albumBox').open)$('albumBox').showModal();paint();ask(0)}
// Only what's near the part on screen is asked for, so a big album can't swamp the TV or the phone
const body=$('albumGrid').parentNode;let asking=false,back=null,seek=0
function more(){if(!open||asking||items.length>=total&&total)return;if(back||seek||body.scrollHeight-body.scrollTop-body.clientHeight<900)ask(items.length)}
body.addEventListener('scroll',()=>more(),{passive:true})
$('deepIt').onclick=()=>{const l=items.filter(i=>picked.has(i.f)&&!i.movie);if(!link.state?.canMore){$('albumNote').textContent=UPDATE;return}$('albumNote').textContent='Saving on the TV…';link.send({t:'deep',files:l.map(i=>i.f),on:!l.every(i=>i.deep)})}
function heardDeep(o){if(!open||!o.files.length)return;if(!o.ok){$('albumNote').textContent='That didn’t work. Try again.';return}for(const i of items)if(o.files.includes(i.f)&&!i.movie){i.deep=o.on;$('albumGrid').querySelector(`[data-f="${i.f}"]`)?.replaceWith(tile(i))}paint();$('albumNote').textContent=o.on?'Shows in 3D, by itself on the screen. The photo isn’t changed.':'Shows as a normal photo again.'}
$('favIt').onclick=()=>{const l=items.filter(i=>picked.has(i.f));busy=true;$('albumNote').textContent='Saving on the TV…';link.send({t:'fav',files:l.map(i=>i.f),on:!l.every(i=>i.fav)});paint()}
function heardFav(o){
 busy=false;if(!open||!o.files?.length)return;if(!o.ok){paint();$('albumNote').textContent=WHY[o.why]||'That didn’t work. Try again.';return}const inside=link.state?.channels.find(c=>c.id===open.id)?.recent==='fav'
 if(inside&&!o.on){for(const b of [...$('albumGrid').children])if(o.files.includes(+b.dataset.f))b.remove();items=items.filter(i=>!o.files.includes(i.f));total=Math.max(0,total-o.files.length)}else for(const i of items)if(o.files.includes(i.f)){i.fav=o.on;$('albumGrid').querySelector(`[data-f="${i.f}"]`)?.replaceWith(tile(i))}
 picked.clear();paint();$('albumNote').textContent=o.on?'In Favorites now. It stays in its album too, and takes no extra room.':'Taken out of Favorites. It stays in its album.'}
const ask=at=>{asking=true;clearTimeout(waitT);link.send({t:'album',id:open.id,at});waitT=setTimeout(()=>open&&items.length<total&&ask(items.length),20000)}
function closeAlbum(){open=null;clearTimeout(waitT);if($('albumBox').open)$('albumBox').close();link.send({t:'album-done'})}
function paint(){
 const here=link.state?.channels.find(c=>c.id===open?.id);$('tuneIt').hidden=!link.state?.canTune||!here?.album;$('tuneSaid').textContent=tuneWords(here?.tune)
 const one=picked.size===1?items.find(i=>picked.has(i.f)):null
 $('albumHint').textContent=picked.size?picked.size+' picked':total?'Tap photos or videos to pick them.'+(items.length<total?' Loading '+items.length+' of '+total+'…':''):'This album is empty.'
 for(const b of $('albumGrid').children)b.setAttribute('aria-pressed',String(picked.has(+b.dataset.f)))
 $('moveIt').disabled=$('copyIt').disabled=!picked.size||busy;if(here?.recent)$('moveIt').disabled=true;const flat=items.filter(i=>picked.has(i.f)&&!i.movie);$('deepIt').disabled=!flat.length||busy;$('deepIt').textContent=flat.length&&flat.every(i=>i.deep)?'Make flat':'Make 3D';$('trimIt').disabled=!one?.movie||busy;$('zoomIt').disabled=!one||busy;const films=items.filter(i=>picked.has(i.f)&&i.movie),quiet=films.length>0&&films.every(i=>i.hushed);$('hushIt').disabled=!films.length||busy;$('soundOf').disabled=!one||busy;$('hushIt').textContent=(quiet?'Unmute ':'Mute ')+(films.length>1?films.length+' videos':'video');$('showIt').disabled=!one||busy;const hearts=items.filter(i=>picked.has(i.f));$('favIt').hidden=!link.state?.canFav;$('favIt').disabled=!hearts.length||busy;$('favIt').textContent=hearts.length&&hearts.every(i=>i.fav)?'♥ Take heart away':'♡ Favorite';eraseFace()
 $('sortBox').hidden=!mode;$('albumButtons').hidden=!!mode
}
function tile(i){
 const b=document.createElement('button');b.type='button';b.dataset.f=i.f;b.setAttribute('aria-label',(i.movie?'Video ':'Photo ')+i.name)
 if(i.pic){const p=new Image();p.src=i.pic;p.alt='';b.append(p)}else{const t=document.createElement('span');t.className='noPic';t.textContent=i.name;b.append(t)}
 if(i.movie){const t=document.createElement('span');t.className='film';t.textContent='▶'+(i.cut?' trimmed':'')+(i.hushed?' muted':'');b.append(t)}else if(i.deep){const t=document.createElement('span');t.className='film';t.textContent='3D';b.append(t)}
 if(i.fav){const t=document.createElement('span');t.className='hearted';t.textContent='♥';b.append(t)}
 b.onclick=()=>{if(busy)return;picked.has(i.f)?picked.delete(i.f):picked.add(i.f);paint()};return b
}
function choose(m){
 mode=m;const all=groups(),l=all.filter(a=>a.id!==open.id&&a.id!=='singles'&&!a.loops&&!a.demo&&!a.recent),here=all.find(a=>a.id===open.id),films=items.filter(i=>picked.has(i.f)).every(i=>i.movie);$('sortTo').replaceChildren(...l.map(a=>new Option(a.name,a.id)),...(link.state?.canLoop&&films&&!here?.loops?[new Option('Loops (plays one video over and over)','loops')]:[]),...(link.state?.canDemo&&!here?.demo?[new Option('Demo (your show-off channel)','demo')]:[]),new Option('A new album',''));$('sortNameBox').hidden=$('sortTo').value!=='';$('sortName').value=''
 $('sortLabel').textContent=(m==='copy'?'Copy ':'Move ')+files(picked.size)+' to';$('sortGo').textContent=m==='copy'?'Copy':'Move';paint()
}
$('sortTo').onchange=()=>$('sortNameBox').hidden=$('sortTo').value!==''
$('moveIt').onclick=()=>choose('move');$('copyIt').onclick=()=>choose('copy');$('sortCancel').onclick=()=>{mode='';paint()}
$('sortGo').onclick=()=>{const to=$('sortTo').value,name=$('sortName').value.trim();if(!to&&!name){$('sortName').focus();$('albumNote').textContent='Give the new album a name first.';return}busy=true;$('albumNote').textContent='Saving on the TV…';link.send({t:'shift',from:open.id,to:+to||0,...(to==='loops'||to==='demo'?{[to]:true}:{}),name,files:[...picked],copy:mode==='copy'});mode='';paint()}
// Delete asks once more, and can be undone for a while
let sureT=0,undoT=0
$('saveIt').onclick=()=>phoneSave.start(items.filter(i=>picked.has(i.f)).map(i=>i.f))
function eraseFace(){$('saveIt').hidden=!link.state?.canGet;$('saveIt').disabled=!picked.size;const b=$('eraseIt'),n=picked.size,sure=sureT>0&&n>0;b.hidden=!link.state?.canErase;b.classList.toggle('sure',sure);b.disabled=busy||!n&&!undoT;b.textContent=!n&&undoT?'Undo delete':sure?'Really delete'+(n>1?' '+n:'')+'?':'Delete'+(n>1?' '+n:'')}
const unsure=()=>{clearTimeout(sureT);sureT=0}
$('albumGrid').addEventListener('click',()=>{unsure();eraseFace()})
$('eraseIt').onclick=()=>{
 if(!picked.size&&undoT){busy=true;$('albumNote').textContent='Putting it back…';paint();link.send({t:'unerase'});return}
 if(!sureT){sureT=setTimeout(()=>{sureT=0;eraseFace()},6000);$('albumNote').textContent='Tap once more to delete from the TV. '+(picked.size>1?'The ones':'The one')+' on your phone '+(picked.size>1?'stay.':'stays.');eraseFace();return}
 unsure();busy=true;$('albumNote').textContent='Deleting…';link.send({t:'erase',files:[...picked]});paint()
}
function heardErase(o){
 busy=false;if(!open)return;if(!o.ok){$('albumNote').textContent=WHY[o.why]||'That didn’t work. Try again.';paint();return}
 if(o.t==='erased'){for(const b of [...$('albumGrid').children])if(picked.has(+b.dataset.f))b.remove();items=items.filter(i=>!picked.has(i.f));total=Math.max(0,total-o.n);picked.clear();clearTimeout(undoT);undoT=setTimeout(()=>{undoT=0;if(open)paint()},60000);paint();$('albumNote').textContent='Deleted from the TV. Changed your mind? Tap Undo delete.';more()}
 else{clearTimeout(undoT);undoT=0;items=[];total=0;picked.clear();$('albumGrid').replaceChildren();ask(0);paint();$('albumNote').textContent='It’s back.'}
}
$('showIt').onclick=()=>{link.send({t:'show-file',f:[...picked][0],recent:!!link.state?.channels.find(c=>c.id===open.id)?.recent,in:open.id});$('albumNote').textContent='Showing it on the TV.'}
$('albumClose').onclick=closeAlbum;$('albumBox').addEventListener('cancel',e=>{e.preventDefault();closeAlbum()})
// Trimming. The TV keeps the whole video and only plays the part between start and end
$('trimIt').onclick=()=>openTrim(items.find(i=>picked.has(i.f)))
function openTrim(i,after){if(!i)return;trim={after,f:i.f,len:0,from:0,to:0};frameAt=null;frameBusy=false;$('trimPic').removeAttribute('src');$('trimNote').textContent='Opening the video…';for(const b of $('trimBox').querySelectorAll('input,[data-nudge],#trimSave,#trimWhole'))b.disabled=true;$('trimBox').showModal();link.send({t:'film',f:i.f})}
const peek=t=>{frameAt=t;if(!frameBusy&&trim){frameBusy=true;link.send({t:'frame',f:trim.f,at:frameAt});frameAt=null}}
function showTrim(){
 $('trimFrom').value=trim.from;$('trimTo').value=trim.to;for(const [r,x] of [['trimFrom',trim.from],['trimTo',trim.to]])$(r).style.setProperty('--fill',x/trim.len*100+'%')
 $('fromText').textContent=time(trim.from);$('toText').textContent=time(trim.to);$('trimNote').textContent='Plays '+time(trim.to-trim.from)+' of '+time(trim.len)+'.'
}
function setTrim(k,x){const gap=Math.min(1,trim.len);if(k==='from')trim.from=Math.max(0,Math.min(trim.to-gap,x));else trim.to=Math.min(trim.len,Math.max(trim.from+gap,x));showTrim();peek(k==='from'?trim.from:Math.max(0,trim.to-.05))}
$('trimFrom').oninput=()=>setTrim('from',+$('trimFrom').value);$('trimTo').oninput=()=>setTrim('to',+$('trimTo').value)
for(const b of document.querySelectorAll('[data-nudge]'))b.onclick=()=>{const [k,x]=b.dataset.nudge.split(' ');setTrim(k,trim[k]+ +x)}
const sendCut=(from,to)=>{for(const b of ['trimSave','trimWhole'])$(b).disabled=true;$('trimNote').textContent='Saving on the TV…';link.send({t:'cut',f:trim.f,from,to})}
$('trimSave').onclick=()=>trim.from<.05&&trim.to>trim.len-.05?sendCut(0,0):sendCut(trim.from,trim.to);$('trimWhole').onclick=()=>sendCut(0,0)
const closeTrim=()=>{trim=null;if($('trimBox').open)$('trimBox').close()};$('trimCancel').onclick=closeTrim;$('trimBox').addEventListener('cancel',()=>trim=null)
$('soundOf').onclick=()=>{const i=items.find(i=>picked.has(i.f));if(!link.state?.canMore){$('albumNote').textContent=UPDATE;return}link.send({t:'show-file',f:i.f});shell.adjust(i.movie?'adjSound':'adjLight',i.f)}
$('hushIt').onclick=()=>{const l=items.filter(i=>picked.has(i.f)&&i.movie);if(link.state?.canSongs===undefined){$('albumNote').textContent=UPDATE;return}$('albumNote').textContent='Saving on the TV…';link.send({t:'hush',files:l.map(i=>i.f),on:!l.every(i=>i.hushed)})}
function heardHush(o){if(!open)return;if(!o.ok){$('albumNote').textContent='That didn’t work. Try again.';return}for(const i of items)if(o.files.includes(i.f)&&i.movie){i.hushed=o.on;$('albumGrid').querySelector(`[data-f="${i.f}"]`)?.replaceWith(tile(i))}paint();$('albumNote').textContent=!o.on?'Its own sound is back.':o.songs?'Muted. Your music plays over it.':'Muted. Add songs and they play over it.'}
const UPDATE='The TV needs its update first. Tap Done, then Settings, About and updates, Update the TV now.'
// All songs: hear one, give it to an album, or delete it
let songs=null,sure='',songN=-1
$('openSongs').onclick=()=>{thumbs.clear();thumbAsk=null;typing='';songs={list:[],bad:new Set(),now:null};sure='';$('songList').replaceChildren();$('songNote').textContent=!link.ok?'Not connected to the TV.':link.state?.canSongs===undefined?UPDATE:'Asking the TV…';$('songBox').showModal();if(link.state?.canSongs!==undefined){songN=link.state.canSongs;link.send({t:'songlist'})}}
// Hearing a song on this phone. The TV sends the file, and it plays here; the TV itself carries on with what it was doing.
// The player is started with a moment of silence in the tap itself, or the phone won't let it start by itself once the song has arrived
const ear=new Audio(),HUSH='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==',SOUND={mp3:'audio/mpeg',m4a:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',wav:'audio/wav',ogg:'audio/ogg',flac:'audio/flac'};let hear=null,earURL=''
const earNote=t=>{if(songs)$('songNote').textContent=t}
function earStop(note){const h=hear;hear=null;ear.pause();ear.removeAttribute('src');ear.load();if(earURL){URL.revokeObjectURL(earURL);earURL=''}if(h&&!h.on&&link.ok)link.send({t:'get-stop'});if(songs){if(note!==undefined)earNote(note);paintSongs()}}
function earStart(k){earStop();hear={k,got:0,size:0,parts:[],on:false};ear.src=HUSH;ear.play().catch(()=>{});link.send({t:'song-get',k});earNote('Getting the song from the TV…');paintSongs();const h=hear;setTimeout(()=>{if(hear===h&&!h.on&&!h.size)earStop('The TV isn’t answering. Try again.')},12000)}
function earPlay(src){const h=hear;h.on=true;ear.src=src;ear.play().then(()=>{if(hear===h)earNote('Playing on this phone.')}).catch(()=>{if(hear===h)earStop('This phone can’t play that song.')});paintSongs()}
ear.onended=()=>{if(hear?.on&&ear.ended)earStop('')};ear.onerror=()=>{if(hear?.on)earStop('This phone can’t play that song.')}
function heardEar(o){
 if(!hear||o.k!==hear.k)return
 if(o.t==='song-none')return earStop('The TV couldn’t send that song. Try again.')
 if(o.t==='song-at')return earPlay(new URL('../'+o.url,location.href).href)
 if(o.t==='song-coming'){hear.size=o.size;hear.type=o.type;hear.name=o.name;return}
 if(o.t==='song-here'){if(!hear.size||hear.got!==hear.size)return earStop('The song didn’t arrive whole. Try again.');const ext=(/\.([a-z0-9]+)$/i.exec(hear.name||'')||[])[1]?.toLowerCase();earURL=URL.createObjectURL(new Blob(hear.parts,{type:SOUND[ext]||hear.type||'audio/mpeg'}));hear.parts=[];earPlay(earURL)}
}
const closeSongs=()=>{if(!songs)return;earStop();if(songs.now)link.send({t:'song-play',k:null});songs=null;if($('songBox').open)$('songBox').close()};$('songClose').onclick=closeSongs;$('songBox').addEventListener('cancel',e=>{e.preventDefault();closeSongs()})
const TAGNAMES=[['','No tag'],['intense','Intense'],['upbeat','Upbeat'],['soft','Soft']],KINDNAMES=[['city','City'],['nature','Nature, or a lot of green'],['kids','Little kids'],['other','Everything else']]
function paintMoods(){
 const can=!!songs.rules;$('moodBox').hidden=!can;if(!can)return;$('moodOn').checked=songs.on;const n=songs.list.filter(x=>x.tag).length;$('moodSum').textContent=!songs.on?'Off':n?n+' tagged':'No tags yet'
 if(!$('moodRules').children.length)$('moodRules').append(...KINDNAMES.map(([k,name])=>{const l=document.createElement('label'),t=document.createElement('span'),e=document.createElement('select');l.className='rule-row';t.textContent=name;e.dataset.kind=k;e.append(...TAGNAMES.map(([v,x])=>new Option(v?x:'Any song',v)));e.onchange=()=>link.send({t:'mood-rule',kind:k,tag:e.value});l.append(t,e);return l}))
 for(const e of $('moodRules').querySelectorAll('select')){e.value=songs.rules[e.dataset.kind]||'';e.disabled=!songs.on}
}
$('moodOn').onchange=()=>link.send({t:'mood-rule',on:$('moodOn').checked})
// Covers of the songs, fetched one at a time and only for songs that are on the screen
const thumbs=new Map(),NOTE='<svg class="icon" aria-hidden="true"><use href="#i-note"/></svg>',PEN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z M14 6.500l3.500 3.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
let drawing=false,thumbAsk=null,thumbT,typing='';const seen=new Set(),watchThumbs=new IntersectionObserver(l=>{for(const e of l)e.isIntersecting?seen.add(e.target):seen.delete(e.target);nextThumb()},{rootMargin:'300px'})
const putThumb=(e,pic)=>{e.style.backgroundImage=pic?'url("'+pic+'")':'';e.classList.toggle('has',!!pic);/* A see-through cover comes as webp, and gets no dark box */e.classList.toggle('cut',!!pic&&!pic.startsWith('data:image/jpeg'))}
function nextThumb(){if(thumbAsk||!songs)return;for(const e of seen){if(!e.isConnected){seen.delete(e);continue}const k=e.dataset.thumb;if(e.dataset.art&&!thumbs.has(k)){thumbAsk=k;clearTimeout(thumbT);thumbT=setTimeout(()=>{thumbs.set(k,'');thumbAsk=null;nextThumb()},12000);link.send({t:'song-thumb',k});return}}}
function heardThumb(o){thumbs.set(o.k,o.pic||'');if(thumbAsk===o.k){clearTimeout(thumbT);thumbAsk=null}for(const e of document.querySelectorAll('#songList [data-thumb]'))if(e.dataset.thumb===o.k)putThumb(e,o.pic);nextThumb()}
function paintSongs(){
 // What is being typed in stays put when the list is drawn again
 const was=document.activeElement?.closest?.('#songList input[type=text]'),keep=was&&{k:was.closest('.song').dataset.k,c:was.className,v:was.value,a:was.selectionStart};watchThumbs.disconnect();seen.clear()
 paintMoods()
 const albums=(link.state?.channels||[]).filter(c=>c.album)
 drawing=true;$('songList').replaceChildren(...songs.list.map(x=>{
  const d=document.createElement('div'),n=document.createElement('strong'),p=document.createElement('button'),r=document.createElement('div'),s=document.createElement('select'),del=document.createElement('button');d.className='song';d.dataset.k=x.k;n.textContent=x.name
  const cv=document.createElement('button'),ti=document.createElement('div');cv.type='button';cv.className='thumb';cv.dataset.thumb=x.k;cv.dataset.art=x.art||'';cv.innerHTML=NOTE;cv.disabled=x.art===undefined;cv.setAttribute('aria-label',(x.art?'Change the cover of ':'Add a cover to ')+x.name);if(x.art)putThumb(cv,thumbs.get(x.k));cv.onclick=()=>{artFor=x;$('artFile').value='';$('artFile').click()};watchThumbs.observe(cv)
  ti.className='title';ti.append(n);if(x.named!==undefined){const pen=document.createElement('button'),edit=()=>{typing=x.k;paintSongs();const i=$('songList').querySelector('input.name');i?.focus();i?.select()};pen.type='button';pen.className='pen';pen.innerHTML=PEN;pen.setAttribute('aria-label','Edit the name '+x.name);pen.onclick=n.onclick=edit;ti.append(pen)
   if(typing===x.k){const i=document.createElement('input');i.type='text';i.className='name';i.maxLength=120;i.autocomplete='off';i.enterKeyHint='done';i.value=x.name;i.setAttribute('aria-label','Name of the song');let over=false;const end=save=>{if(over)return;over=true;typing='';const t=i.value.trim();if(save&&t!==x.name){songs.said=t?'Saved. It’s called '+t+' now.':'Saved. It has its file name again.';link.send({t:'song-name',k:x.k,name:t})}setTimeout(()=>songs&&!typing&&paintSongs(),0)};i.onkeydown=e=>{if(e.key==='Enter')i.blur();if(e.key==='Escape'){e.stopPropagation();e.preventDefault();end(false)}};i.onblur=()=>{if(i.isConnected&&!drawing)end(true)};ti.replaceChildren(i)}}
  if(songs.bad.has(x.k)){const b=document.createElement('span');b.className='bad';b.textContent=' Can’t play';n.append(b)}
  p.type=del.type='button';p.className=del.className='brown';const on=hear?.k===x.k||songs.now===x.k;p.textContent=on?'■ Stop':'▶ Play';p.setAttribute('aria-pressed',String(on));p.onclick=()=>{if(hear?.k===x.k)return earStop('');if(songs.now===x.k)return link.send({t:'song-play',k:null});if(link.state?.canHear)earStart(x.k);else{songs.said='Playing on the TV. To hear songs on this phone, the TV needs its update first.';link.send({t:'song-play',k:x.k})}}
  s.setAttribute('aria-label','Where '+x.name+' plays');s.append(new Option('Shared songs','0'),...albums.map(a=>new Option('Only '+a.name,a.id)));if(x.albums.length>1)s.append(new Option(x.albums.length+' albums','many'));s.value=x.albums.length>1?'many':String(x.albums[0]||0)
  s.onchange=()=>{if(s.value==='many')return;$('songNote').textContent='Saving on the TV…';songs.said=s.value==='0'?'Saved. It’s a shared song now.':'Saved. It plays only with '+s.selectedOptions[0].text.slice(5)+'.';link.send({t:'song-to',k:x.k,id:+s.value})}
  del.textContent=sure===x.k?'Delete for good?':'Delete';del.classList.toggle('sure',sure===x.k);del.hidden=x.fixed;del.onclick=()=>{if(sure!==x.k){sure=x.k;$('songNote').textContent='Tap again to delete '+x.name+' from the TV.';paintSongs();return}sure='';if(hear?.k===x.k)earStop();songs.said='Deleted '+x.name+'.';link.send({t:'song-del',k:x.k})}
  const tg=document.createElement('select');tg.className='tag';tg.setAttribute('aria-label','What '+x.name+' is like');tg.append(...TAGNAMES.map(([v,n])=>new Option(n,v)));tg.value=x.tag||'';tg.hidden=x.tag===undefined;tg.onchange=()=>{songs.said=tg.value?'Saved. '+x.name+' is tagged '+tg.selectedOptions[0].text+'.':'Saved. The tag is gone.';link.send({t:'song-tag',k:x.k,tag:tg.value})};r.className='row';r.append(s,tg,del);const by=document.createElement('input');by.type='text';by.className='by';by.maxLength=80;by.autocomplete='off';by.placeholder='Made by…';by.value=x.by||'';by.hidden=x.by===undefined;by.setAttribute('aria-label','Who made '+x.name);by.onchange=()=>{songs.said='Saved.';link.send({t:'song-by',k:x.k,by:by.value})};const ar=document.createElement('div');ar.className='row art';ar.hidden=x.art===undefined;const pick=document.createElement('button');pick.type='button';pick.className='brown';pick.textContent=x.art?'Change cover':'Add a cover';pick.onclick=()=>{artFor=x;$('artFile').value='';$('artFile').click()};ar.append(pick);if(x.art==='mine'){const no=document.createElement('button');no.type='button';no.className='brown';no.textContent='Remove cover';no.onclick=()=>{songs.said='Cover taken off.';thumbs.delete(x.k);link.send({t:'song-art',k:x.k,pic:null})};ar.append(no)}
  const tl=document.createElement('label'),tc=document.createElement('input');tl.className='turn';tl.hidden=x.turn===undefined;tc.type='checkbox';tc.checked=x.turn!==false;tc.setAttribute('aria-label',x.name+' in rotation');tl.append(tc,'In rotation');d.classList.toggle('resting',x.turn===false)
  tc.onchange=()=>{const at=s.value==='0'?'with the shared songs':s.value==='many'?'in its albums':'in '+s.selectedOptions[0].text.slice(5);songs.said=tc.checked?'Saved. '+x.name+' plays '+at+' again.':'Saved. '+x.name+' won’t play '+at+' until you check it again.';link.send({t:'song-turn',k:x.k,on:tc.checked})}
  if(x.art==='mine')d.append(cv,ti,p,by,ar,tl,r);else{ar.append(tl);d.append(cv,ti,p,by,ar,r)}return d}));drawing=false
 if(keep){const e=[...$('songList').children].find(d=>d.dataset.k===keep.k)?.querySelector('input.'+keep.c);if(e){const old=e.value;e.value=keep.v;if(keep.c==='by'&&old!==keep.v)e.onblur=()=>{if(e.value!==old)e.onchange()};e.focus({preventScroll:true});try{e.setSelectionRange(keep.a,keep.a)}catch{}}}
}
// A cover picture from the phone. It is made small and square here, and goes straight to the TV
let artFor=null
// A square of the picture. One with see-through parts stays see-through, made smaller until it's light enough to send
function coverOf(i){
 const n=Math.min(i.naturalWidth,i.naturalHeight),at=w=>{const c=document.createElement('canvas');c.width=c.height=Math.min(w,n);c.getContext('2d',{willReadFrequently:true}).drawImage(i,(i.naturalWidth-n)/2,(i.naturalHeight-n)/2,n,n,0,0,c.width,c.height);return c},c=at(400),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let holes=0;for(let k=3;k<d.length;k+=16)if(d[k]<200)holes++
 if(holes<d.length/1600)return c.toDataURL('image/jpeg',.86);let u='';for(const w of [400,340,280,230,190,150]){u=at(w).toDataURL('image/webp',.88);if(u.length<19e4)break}return u
}
$('artFile').onchange=async()=>{const f=$('artFile').files[0],x=artFor;if(!f||!x||!songs)return;$('songNote').textContent='Saving on the TV…';try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();const pic=coverOf(i);URL.revokeObjectURL(u);songs.said='Saved. '+x.name+' has a cover now.';thumbs.delete(x.k);link.send({t:'song-art',k:x.k,pic,v:2})}catch{$('songNote').textContent='That picture can’t be opened. Try another one.'}}
function heardSongList(o){if(!songs)return;if(o.trouble==='art')songs.said='The TV couldn’t keep that cover. Try again.';if(o.t==='songbad'){songs.bad=new Set(o.bad);paintSongs();if(o.bad.length)$('songNote').textContent=o.bad.length+(o.bad.length===1?' song can’t play here.':' songs can’t play here.')+' You can delete '+(o.bad.length===1?'it.':'them.');return}songs.list=o.list;songs.now=o.now;songs.rules=o.rules;songs.on=o.on;if(songs.said||!/^(Saved|Deleted)/.test($('songNote').textContent))$('songNote').textContent=songs.said||(o.list.length?'':'No songs on the TV yet.');songs.said='';paintSongs()}
function songsMoved(){if(songs&&link.state?.canSongs!==undefined&&link.state.canSongs!==songN){songN=link.state.canSongs;link.send({t:'songlist'})}}
document.getElementById('songs').addEventListener('change',()=>{if(songs)songs.said='',$('songNote').textContent='Sending. New songs show up here as they arrive. Keep this app open.'})
// Songs for this album. Every tap is saved right away
let tune=null
const tuneWords=n=>n===undefined?'shared songs':n===0?'none':n+(n===1?' song':' songs')
$('tuneIt').onclick=()=>{tune={id:open.id,mode:'',list:[],pick:null};$('tuneList').replaceChildren();$('tuneNote').textContent='Asking the TV…';$('tuneBox').showModal();link.send({t:'songs',id:tune.id})}
const closeTune=()=>{tune=null;if($('tuneBox').open)$('tuneBox').close()};$('tuneClose').onclick=closeTune;$('tuneBox').addEventListener('cancel',()=>tune=null)
function paintTune(){
 for(const b of $('tuneModes').children){b.setAttribute('aria-pressed',String(b.dataset.tune===tune.mode));b.disabled=b.dataset.tune==='some'&&!tune.list.length}
 $('tuneList').hidden=tune.mode!=='some';$('tuneList').replaceChildren(...tune.list.map(x=>{const l=document.createElement('label'),i=document.createElement('input'),n=document.createElement('span');l.className='switch';i.type='checkbox';i.checked=!!tune.pick?.includes(x.k);n.textContent=x.name+(x.also?.length?' (also with '+x.also.join(', ')+')':'');i.onchange=()=>{const p=new Set(tune.pick||[]);i.checked?p.add(x.k):p.delete(x.k);tune.pick=[...p];if(p.size)sendTune(tune.pick);else $('tuneNote').textContent='Tick at least one song, or choose No music.'};l.append(i,n);return l}))
}
const sendTune=pick=>{$('tuneNote').textContent='Saving on the TV…';link.send({t:'tune',id:tune.id,pick})}
for(const b of $('tuneModes').children)b.onclick=()=>{tune.mode=b.dataset.tune;if(tune.mode==='all'){tune.pick=null;sendTune(null)}else if(tune.mode==='none'){tune.pick=[];sendTune([])}else $('tuneNote').textContent=tune.pick?.length?'':'Tick the songs for this album.';paintTune()}
$('tuneAdd').onclick=()=>link.songsFor(tune.id)
document.getElementById('songs').addEventListener('change',()=>{if(tune)$('tuneNote').textContent='Sending. New songs show up here, already ticked. Keep this app open.'})
function heardSongs(o){
 if(!tune||o.id!==tune.id)return;if(o.gone){$('tuneNote').textContent=WHY.gone;return}
 tune.list=o.list;const choosing=tune.mode==='some'&&!o.pick?.length&&!o.saved;tune.pick=o.pick;if(!choosing)tune.mode=o.pick===null?'all':o.pick.length?'some':'none'
 $('tuneNote').textContent=o.saved?'Saved. '+(tune.mode==='all'?'This album plays the shared songs.':tune.mode==='none'?'This album has no music.':'Only these play here, and they play nowhere else.'):!o.list.length?'There are no songs on the TV yet.':'';paintTune()
}
// Close-ups. Shows pictures from the video, each with a box where the TV zooms in. Drag the box to move it
let zoom=null,zoomT,zoomBeat
const say=t=>$('zoomNote').textContent=t,lock=x=>{for(const b of ['zoomSave','zoomAuto','zoomAll','zoomSize','zoomSoft','zoomSplit','zoomPanel','zoomFull','zoomFine'])$(b).disabled=x}
$('zoomFine').onchange=()=>say('Tap Save to keep it.')
$('zoomIt').onclick=()=>openZoom(items.find(i=>picked.has(i.f)))
// Also opens from the remote, for what's on the TV now. after: what to do once it is saved
function openZoom(i,after){if(!link.state?.canZoom){$('albumNote').textContent=link.state?.canZoom===false?'This TV’s browser can’t show close-ups.':'The TV needs its update first. Tap Done, then Settings, About and updates, Update the TV now.';return}if(!i)return;zoom={after,f:i.f,movie:i.movie,spots:[],n:0,on:0};$('zoomPic').querySelector('img').removeAttribute('src');$('zoomPic').style.width=$('zoomPic').style.height='0';$('zoomStrip').replaceChildren();$('zoomHelp').textContent='';say('Getting pictures from the TV…');lock(true);$('zoomBox').showModal();link.send({t:'spots',f:i.f});clearTimeout(zoomT);zoomT=setTimeout(()=>zoom&&!zoom.n&&say('The TV isn’t answering. Close this and try again.'),25000);clearInterval(zoomBeat);zoomBeat=setInterval(()=>link.send({t:'still-here'}),12000)}
const closeZoom=()=>{if(!zoom)return;zoom=null;clearTimeout(zoomT);clearInterval(zoomBeat);if($('zoomBox').open)$('zoomBox').close()}
$('zoomCancel').onclick=()=>{closeZoom();link.send({t:'spots-done'})};$('zoomBox').addEventListener('cancel',e=>{e.preventDefault();$('zoomCancel').onclick()})
// A full-screen box has the shape of the whole TV screen, a split one the shape of the space beside the video
const shapeOf=p=>p.pan?p.pan.w*zoom.wide/p.pan.h:p.full?zoom.wide:zoom.shape,plain=p=>!zoom.room&&!p.full&&!p.pan,most=p=>Math.min(1,zoom.main/shapeOf(p)),boxOf=(cx,cy,h,p)=>{h=Math.max(.15*most(p),Math.min(most(p),h));const w=h*shapeOf(p)/zoom.main;return {x:Math.max(0,Math.min(1-w,cx-w/2)),y:Math.max(0,Math.min(1-h,cy-h/2)),w,h}}
// A photo that is bigger than the screen: the box is what the TV shows of it, and dragging it chooses that part
const whole=p=>{const q={full:true},b=p.hold||{x:.5,y:.5,w:0,h:0};return boxOf(b.x+b.w/2,b.y+b.h/2,most(q),q)},hint=()=>zoom.main<zoom.wide?'up or down':'left or right'
const put=(e,b)=>{for(const [k,x] of [['left',b.x],['top',b.y],['width',b.w],['height',b.h]])e.style[k]=x*100+'%'}
function showZoom(){
 const p=zoom.spots[zoom.on];if(!p)return;const frame=$('zoomPic').parentNode,h=Math.min(frame.clientHeight,frame.clientWidth/zoom.main);$('zoomPic').style.width=h*zoom.main+'px';$('zoomPic').style.height=h+'px';const i=$('zoomPic').querySelector('img');if(i.src!==p.pic)i.src=p.pic
 const slide=plain(p)&&!!zoom.canPan;put($('zoomMark'),slide?whole(p):p.box);$('zoomMark').hidden=plain(p)&&!slide;$('zoomSize').disabled=plain(p)||$('zoomSave').disabled;$('zoomSplit').setAttribute('aria-pressed',String(!p.full&&!p.pan));$('zoomPanel').setAttribute('aria-pressed',String(!!p.pan));paintPanel(p);$('zoomFull').setAttribute('aria-pressed',String(!!p.full));$('softRow').hidden=!zoom.room&&!p.pan||p.full;soften();$('zoomSize').value=p.box.h/most(p)*100;$('zoomSize').style.setProperty('--fill',($('zoomSize').value-15)/85*100+'%')
 moment();[...$('zoomStrip').querySelectorAll('.shot')].forEach((b,n)=>{b.setAttribute('aria-pressed',String(n===zoom.on));const m=b.querySelector('i');m.hidden=plain(zoom.spots[n]);put(m,zoom.spots[n].box)})
}
// A panel: the photo fills the TV and the close-up lies on top of it. The phone shows it the way the TV will, so what it covers can be seen
const SHAPES=[2.3,1.45,.8],panOf=(k,a,cx,cy)=>{let r=Math.sqrt(a/zoom.wide),w=k*r,h=k/r;const m=Math.min(1,.9/Math.max(w,h));w*=m;h*=m;return {w,h,x:Math.max(0,Math.min(1-w,cx-w/2)),y:Math.max(0,Math.min(1-h,cy-h/2))}},panK=n=>Math.sqrt(n.w*n.h)
function paintPanel(p){
 const n=p.pan;$('zoomPic').classList.toggle('paneled',!!n);$('zoomSeen').hidden=$('zoomPan').hidden=$('panBox').hidden=!n;$('zoomSizeName').textContent=n?'How much the panel shows':'Size of the box';if(!n)return
 const v=seenPart(zoom.main,zoom.wide,p.box),b=p.box,e=$('zoomPan'),z=(o,s)=>s>=1?0:o/(1-s)*100;put($('zoomSeen'),v);put(e,{x:v.x+n.x*v.w,y:v.y+n.y*v.h,w:n.w*v.w,h:n.h*v.h});e.style.backgroundImage='url("'+p.pic+'")';e.style.backgroundSize=100/b.w+'% '+100/b.h+'%';e.style.backgroundPosition=z(b.x,b.w)+'% '+z(b.y,b.h)+'%'
 const a=n.w*zoom.wide/n.h,near=SHAPES.reduce((x,y)=>Math.abs(Math.log(y/a))<Math.abs(Math.log(x/a))?y:x);for(const x of $('panShape').children){x.setAttribute('aria-pressed',String(+x.dataset.shape===near));x.disabled=$('zoomSave').disabled}$('panSize').disabled=$('zoomSave').disabled;$('panSize').value=panK(n)*100;$('panSize').style.setProperty('--fill',($('panSize').value-20)/45*100+'%')
}
// Where the panel covers the least of what it shows: tried in the corners and along the edges
function freeSpot(p,k,a){
 const v=seenPart(zoom.main,zoom.wide,p.box),b={x:(p.box.x-v.x)/v.w,y:(p.box.y-v.y)/v.h,w:p.box.w/v.w,h:p.box.h/v.h};let best=null
 for(const [cx,cy] of [[.98,.97],[.02,.97],[.5,.97],[.98,.03],[.02,.03],[.98,.5],[.02,.5]]){const n=panOf(k,a,cx,cy);n.x=Math.max(.025,Math.min(.975-n.w,n.x));n.y=Math.max(.035,Math.min(.965-n.h,n.y));const over=Math.max(0,Math.min(b.x+b.w,n.x+n.w)-Math.max(b.x,n.x))*Math.max(0,Math.min(b.y+b.h,n.y+n.h)-Math.max(b.y,n.y));if(!best||over<best.over-.002)best={over,n}}return best.n
}
// The panel gets a new shape, and the part it shows keeps its middle and about its height
function reshape(p,n){const b=p.box;p.pan=n;p.box=boxOf(b.x+b.w/2,b.y+b.h/2,b.h,p);p.sure=p.mine=true;showZoom();say('Tap Save to keep it.')}
$('zoomPanel').onclick=()=>{const p=zoom.spots[zoom.on];if(p.pan)return;p.full=false;const b=p.mine?p.box:p.big||p.box;p.box={...b};const a=SHAPES[0];p.pan={x:0,y:0,...panOf(.4,a,.5,.5)};p.box=boxOf(b.x+b.w/2,b.y+b.h*.42,b.h*.72,p);reshape(p,freeSpot(p,.4,a));say('Drag the panel, or the dashed box to change what it shows.')}
for(const x of $('panShape').children)x.onclick=()=>{const p=zoom.spots[zoom.on],n=p.pan;reshape(p,panOf(panK(n),+x.dataset.shape,n.x+n.w/2,n.y+n.h/2))}
$('panSize').oninput=()=>{const p=zoom.spots[zoom.on],n=p.pan;reshape(p,panOf($('panSize').value/100,n.w*zoom.wide/n.h,n.x+n.w/2,n.y+n.h/2))}
// The row of pictures. In a video there is a plus wherever another one fits
const GAP=.3,fits=()=>zoom.movie&&!!zoom.span&&zoom.spots.length>=zoom.n&&zoom.n>0,said=time
// Green: the picture whose moment the TV is playing now. The picked one stays yellow
function playing(){const l=zoom?.spots||[],t=zoom?.now,n=t==null||l.length<2?-1:l.reduce((b,p,i)=>Math.abs(p.at-t)<Math.abs(l[b].at-t)?i:b,0);[...$('zoomStrip').querySelectorAll('.shot')].forEach((b,i)=>b.classList.toggle('live',i===n))}
function strip(){
 const row=[],plus=(from,to,at)=>{if(!fits()||zoom.spots.length>=40||to-from<2*GAP)return;const b=document.createElement('button');b.type='button';b.className='plus';b.innerHTML='<svg class="icon"><use href="#i-plus"/></svg>';b.setAttribute('aria-label','Add a picture between '+said(from)+' and '+said(to));b.disabled=$('zoomSave').disabled;b.onclick=()=>addSpot((from+to)/2,at);row.push(b)}
 zoom.spots.forEach((p,n)=>{plus(n?zoom.spots[n-1].at:zoom.span?.[0]-GAP,p.at,n);const b=document.createElement('button'),i=new Image(),m=document.createElement('i');b.type='button';b.className='shot';b.style.width=76*Math.max(.45,zoom.main)+'px';b.setAttribute('aria-label','Picture '+(n+1)+(zoom.movie?', at '+said(p.at):''));i.src=p.pic||'';i.alt='';b.append(i,m);if(zoom.movie){const s=document.createElement('small');s.textContent=said(p.at);b.append(s)}b.onclick=()=>{zoom.on=n;showZoom()};row.push(b)})
 if(zoom.spots.length)plus(zoom.spots.at(-1).at,zoom.span?.[1]+GAP,zoom.spots.length);const x=$('zoomStrip').scrollLeft;$('zoomStrip').replaceChildren(...row);$('zoomStrip').scrollLeft=x;playing()
}
let spotId=0;const askSpot=p=>{p.id=++spotId;link.send({t:'spot-at',f:zoom.f,at:p.at,id:p.id})}
// A new picture starts with the box where the TV would be at that moment, so nothing changes until it is moved
function addSpot(at,n){
 at=Math.round(at*10)/10;const a=zoom.spots[n-1]||zoom.spots[n],b=zoom.spots[n]||a,from=Math.abs(at-a.at)<=Math.abs(b.at-at)?a:b,k=b.at>a.at?(at-a.at)/(b.at-a.at):0,mix=f=>f(a.box)+(f(b.box)-f(a.box))*k,p={...from,at,sure:true,mine:true}
 if(!a.full===!b.full)p.box=boxOf(mix(q=>q.x+q.w/2),mix(q=>q.y+q.h/2),mix(q=>q.h),p);else p.box={...from.box}
 zoom.spots.splice(n,0,p);zoom.on=n;strip();showZoom();$('zoomStrip').querySelectorAll('.shot')[n].scrollIntoView({block:'nearest',inline:'center'});askSpot(p);say('Picture added. Drag its box, or change its time.')
}
// When this picture happens. Closer together means a faster move
function moment(){const p=zoom.spots[zoom.on],ok=fits();$('zoomWhen').hidden=!ok;if(!ok)return;const [lo,hi]=room_(zoom.on),off=$('zoomSave').disabled;$('zoomAt').textContent=said(p.at);$('zoomEarly').disabled=off||p.at-.05<=lo;$('zoomLate').disabled=off||p.at+.05>=hi;$('zoomDrop').disabled=off||zoom.spots.length<2}
const room_=n=>[n?zoom.spots[n-1].at+GAP:zoom.span[0],n<zoom.spots.length-1?zoom.spots[n+1].at-GAP:zoom.span[1]-.1]
let whenT;function shiftSpot(d){const p=zoom.spots[zoom.on],[lo,hi]=room_(zoom.on);p.at=Math.max(lo,Math.min(hi,Math.round((p.at+d)*10)/10));p.sure=true;strip();showZoom();clearTimeout(whenT);whenT=setTimeout(()=>zoom&&zoom.spots.includes(p)&&askSpot(p),250);say('Tap Save to keep it.')}
$('zoomEarly').onclick=()=>shiftSpot(-.5);$('zoomLate').onclick=()=>shiftSpot(.5)
$('zoomDrop').onclick=()=>{if(zoom.spots.length<2)return;zoom.spots.splice(zoom.on,1);zoom.n=zoom.spots.length;zoom.on=Math.min(zoom.on,zoom.n-1);strip();showZoom();say('Picture taken out. Tap Save to keep it.')}
const move=(box,p=zoom.spots[zoom.on])=>{p.box=box;p.sure=p.mine=true;showZoom();say('Tap Save to keep it.')}
let grab=null;const spotAt=e=>{const r=$('zoomPic').getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
let grabPan=null
$('zoomPic').onpointerdown=e=>{const p=zoom?.spots[zoom.on];if(!p||$('zoomSave').disabled)return;if(plain(p)){if(!zoom.canPan)return;p.box=whole(p);p.full=p.sure=p.mine=true;showZoom()}e.preventDefault();$('zoomPic').setPointerCapture(e.pointerId);const [x,y]=spotAt(e)
 if(p.pan){const v=seenPart(zoom.main,zoom.wide,p.box),n=p.pan,sx=(x-v.x)/v.w,sy=(y-v.y)/v.h,b=p.box,on=sx>=n.x&&sx<=n.x+n.w&&sy>=n.y&&sy<=n.y+n.h,off=x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h
  if(on||!off){if(!on)return;grabPan=[n.x-sx,n.y-sy];return}}
 const b=p.box,cx=b.x+b.w/2,cy=b.y+b.h/2,inside=x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;grab=inside?[cx-x,cy-y]:[0,0];if(!inside)move(boxOf(x,y,b.h,p))}
$('zoomPic').onpointermove=e=>{if(grabPan&&zoom){const p=zoom.spots[zoom.on],[x,y]=spotAt(e),v=seenPart(zoom.main,zoom.wide,p.box),n=p.pan;p.pan={...n,x:Math.max(0,Math.min(1-n.w,(x-v.x)/v.w+grabPan[0])),y:Math.max(0,Math.min(1-n.h,(y-v.y)/v.h+grabPan[1]))};p.sure=p.mine=true;showZoom();say('Tap Save to keep it.');return}if(!grab||!zoom)return;const [x,y]=spotAt(e);const p=zoom.spots[zoom.on];move(boxOf(x+grab[0],y+grab[1],p.box.h,p))}
$('zoomPic').onpointerup=$('zoomPic').onpointercancel=()=>grab=grabPan=null
$('zoomSize').oninput=()=>{const p=zoom.spots[zoom.on],b=p.box;move(boxOf(b.x+b.w/2,b.y+b.h/2,$('zoomSize').value/100*most(p),p))}
// Changing between split and full keeps the same middle, or uses the TV's own pick while nobody has moved the box
function setFull(x){const p=zoom.spots[zoom.on];if(!!p.full===x&&!p.pan)return;p.pan=null;p.full=x;const b=p.box,auto=!p.mine&&(x?p.big:p.small);p.box=auto?{...auto}:boxOf(b.x+b.w/2,b.y+b.h/2,x?most(p)*(zoom.room?1:.6):Math.max(b.h,most(p)*.5),p);p.sure=true;showZoom();say('Tap Save to keep it.')}
$('zoomSplit').onclick=()=>setFull(false);$('zoomFull').onclick=()=>setFull(true)
const soften=()=>$('zoomMark').classList.toggle('soft',$('zoomSoft').checked&&!zoom?.spots[zoom.on]?.full);$('zoomSoft').onchange=soften
$('zoomAll').onclick=()=>{const {box:b,full}=zoom.spots[zoom.on];for(const p of zoom.spots){p.full=full;move({...b},p)}say('Every picture is set the same now. Tap Save to keep it.')}
$('zoomSave').onclick=()=>{lock(true);say('Saving on the TV…');link.send({t:'zoom',f:zoom.f,soft:$('zoomSoft').checked,fine:zoom.canFine?$('zoomFine').checked:undefined,points:zoom.spots.every(plain)?null:zoom.spots.map(p=>({at:p.at,...p.box,full:!!p.full,pan:p.pan||undefined}))})}
$('zoomAuto').onclick=()=>{lock(true);say('Saving on the TV…');link.send({t:'zoom',f:zoom.f,soft:$('zoomSoft').checked,fine:zoom.canFine?$('zoomFine').checked:undefined,points:null})}
function heardZoom(o){
 if(!zoom||o.f&&o.f!==zoom.f)return
 if(o.t==='spots'){if(o.why){zoom.n=-1;say(o.why==='fits'?'This one fills most of the TV screen by itself, so there’s no room for a close-up beside it.':o.why==='gone'?WHY.gone:o.why==='slow'?'The TV is too busy right now. Close this and try again in a moment.':'The TV can’t open this one.');return}Object.assign(zoom,{n:o.n,main:o.main,shape:o.shape,own:o.own,wide:o.wide||o.shape,canPan:!!o.canPan,room:o.room!==false,span:Array.isArray(o.span)?o.span:null});$('zoomModes').hidden=!o.wide;$('zoomPanel').hidden=!o.canPan;$('zoomSplit').textContent=zoom.room?'Split screen':'No close-up';$('zoomSoft').checked=!!o.soft;soften();zoom.canFine=typeof o.fine==='boolean';$('fineRow').hidden=$('fineHelp').hidden=!zoom.canFine;$('zoomFine').checked=!!o.fine;$('fineHelp').textContent=zoom.movie?'Smooths blocks and brings out edges while the video plays. Photos gain more than videos.':'The TV redraws the close-up with more detail. It fills in what the photo didn’t record by guessing, so small things can look a little different. The photo itself stays as it is.';$('zoomHelp').textContent=zoom.movie?'Tap a picture, then drag its box to what the TV should zoom in on.'+(zoom.span?' Tap + to add one in between. Closer in time means a faster move.':''):zoom.canPan?'The box is what the TV shows. Drag it '+hint()+' to choose, so nobody gets cut off.':'The box is what the TV zooms in on, so drag it where you want.';$('zoomAll').hidden=$('zoomStrip').hidden=o.n<2}
 if(o.t==='film-at'){zoom.now=o.at;playing();return}
 if(o.t==='spot-pic'){const p=zoom.spots.find(p=>p.id===o.id);if(!p)return;if(o.pic){p.pic=o.pic;strip();showZoom()}else say('The TV couldn’t get that picture, but the time is right.');return}
 if(o.t==='spot'){
  if(o.i!==zoom.spots.length)return;const mine=o.full||o.pan?o.big:o.box,p={at:o.at,pic:o.pic,full:!!o.full,pan:o.pan||null,small:o.box,big:o.big,hold:o.hold||null,sure:!!mine,mine:zoom.own},near=zoom.spots.findLast(z=>z.sure&&z.full===p.full)?.box;p.box=mine||(near?{...near}:boxOf(.5,.42,most(p)*(p.full?1:.6),p));if(mine&&!zoom.spots.some(z=>z.sure))for(const q of zoom.spots)if(q.full===p.full)q.box={...mine}
  zoom.spots.push(p);strip();showZoom()
  if(zoom.spots.length<zoom.n)say('Getting pictures from the TV… '+zoom.spots.length+' of '+zoom.n);else{lock(false);strip();showZoom();$('zoomAuto').disabled=!zoom.own;say(zoom.own?'You set this one. Automatic undoes that.':!zoom.room?zoom.canPan?'This photo is bigger than the screen. Drag the box '+hint()+'. Panel lays a close-up on top, Full screen zooms in.':'This one fills most of the screen, so it has no split. Tap Full screen to zoom in.':zoom.spots.some(q=>q.sure)?'These are the spots the TV picked.':'The TV didn’t find anyone here, so place the box yourself.')}
 }
 if(o.t==='zoomed'){if(!o.ok){lock(false);showZoom();say(WHY[o.why]||'That didn’t work. Try again.');return}const still=zoom.canPan&&zoom.spots.some(p=>p.full&&p.box.h>=most(p)*.98),zoomedSplit=zoom.spots.some(p=>!p.full),after=zoom.after;closeZoom();const t=o.own?'Saved. '+($('zoomSoft').checked&&zoomedSplit?'The close-up is blurred.':still?'The TV shows that part and holds it still.':'The TV zooms in where you put the box.'):'Saved. The TV decides by itself again.';if(after)after(t);else $('albumNote').textContent=t;link.send({t:'spots-done'})}
}
const WHY={late:'It’s too late to undo that one.',recent:'Recents only shows what’s in your other albums, so nothing can be moved out of it. Copy works.',full:'There isn’t enough room on the TV for that. Nothing was changed.',gone:'That isn’t on the TV anymore. Close this and open the album again.'}
window.phoneAlbums={zoom:openZoom,trim:openTrim,sounded(f,snd){const i=items.find(i=>i.f===f);if(i)i.snd=snd},get open(){return !!open||!!tune||!!songs},show(id,f){const a=groups().find(a=>a.id===id);if(a){openAlbum(a);seek=f||0;more()}},tune(id){tune={id,mode:'',list:[],pick:null};$('tuneList').replaceChildren();$('tuneNote').textContent='Asking the TV…';$('tuneBox').showModal();link.send({t:'songs',id})},paint(){listAlbums();songsMoved();if(open&&back&&busy&&link.ok&&link.state){const b=back,a=groups().find(a=>(open.id==='singles')===(a.id==='singles')&&(a.name===b.name||a.id==='singles'));if(a){openAlbum(open.id==='singles'?{...a,name:open.name}:a);back=b;$('albumNote').textContent='Back again.'}else closeAlbum()}if(open)paint()},lost(){closeTrim();closeZoom();closeTune();if(songs){const h=hear;hear=null;if(h)earStop();songs=null;if($('songBox').open)$('songBox').close()};if(open){clearTimeout(waitT);asking=false;mode='';busy=true;back={n:Math.max(items.length,back?.n||0),y:back?back.y:body.scrollTop,name:open.name};paint();$('albumNote').textContent='Lost the TV for a moment. Finding it again…'}listAlbums()},
 // Pieces of a song on its way here. True when they were ours
 bytes(b){if(!hear?.size||hear.on)return false;hear.got+=b.byteLength;hear.parts.push(b);if(Date.now()-(hear.said||0)>300){hear.said=Date.now();earNote('Getting the song from the TV… '+Math.floor(hear.got/hear.size*100)+'%')}return true},
 hear(o){
  if(['song-at','song-coming','song-here','song-none'].includes(o.t))return heardEar(o)
  if(o.t==='songs')return heardSongs(o)
  if(o.t==='song-thumb')return heardThumb(o)
  if(o.t==='songlist'||o.t==='songbad')return heardSongList(o)
  if(o.t==='hushed')return heardHush(o)
  if(['spots','spot','spot-pic','film-at','zoomed'].includes(o.t))return heardZoom(o)
  if(o.t==='album'){if(!open||o.id!==open.id||o.at!==items.length)return;total=o.total;items.push(...o.items);$('albumGrid').append(...o.items.map(tile));clearTimeout(waitT);asking=false;if(seek&&items.some(i=>i.f===seek)){const f=seek;seek=0;picked.add(f);requestAnimationFrame(()=>$('albumGrid').querySelector(`[data-f="${f}"]`)?.scrollIntoView({block:'center'}))}paint();if(back&&items.length>=Math.min(back.n,total)){body.scrollTop=back.y;back=null;$('albumNote').textContent=''}more()}
  if(o.t==='erased'||o.t==='unerased'){heardErase(o);return}
  if(o.t==='deepened'){heardDeep(o);return}
  if(o.t==='faved'){heardFav(o);return}
  if(o.t==='shifted'){busy=false;if(!open)return;if(!o.ok){$('albumNote').textContent=WHY[o.why]||'That didn’t work. Try again.';paint();return}
   const text=files(o.n)+(o.copy?' copied to ':' moved to ')+o.name+'.'+(o.had?' '+(o.had===o.n&&o.n===1?'It was':o.had+(o.had===1?' was':' were'))+' already there, so nothing was added twice.':'')
   if(o.copy){picked.clear();paint()}else{for(const b of [...$('albumGrid').children])if(picked.has(+b.dataset.f))b.remove();items=items.filter(i=>!picked.has(i.f));total-=o.n;picked.clear();paint();if(items.length<total)ask(items.length)}$('albumNote').textContent=text}
  if(o.t==='film'&&trim?.f===o.f){if(o.bad){$('trimNote').textContent='The TV can’t open this video for trimming.';return}trim.len=o.len;trim.from=o.cut?.from||0;trim.to=o.cut?Math.min(o.cut.to,o.len):o.len;for(const r of ['trimFrom','trimTo']){$(r).max=o.len;$(r).step=.1}for(const b of $('trimBox').querySelectorAll('input,[data-nudge],#trimSave,#trimWhole'))b.disabled=false;showTrim();peek(trim.from)}
  if(o.t==='frame'){frameBusy=false;if(trim?.f===o.f){if(o.pic)$('trimPic').src=o.pic;if(frameAt!==null)peek(frameAt)}}
  if(o.t==='cut'&&trim?.f===o.f){if(!o.ok){$('trimNote').textContent=WHY[o.why]||'That didn’t work. Try again.';for(const b of ['trimSave','trimWhole'])$(b).disabled=false;return}const i=items.find(i=>i.f===o.f);if(i){i.cut=o.cut;const b=$('albumGrid').querySelector(`[data-f="${i.f}"]`);b?.replaceWith(tile(i))}const after=trim.after,t=o.cut?'Trimmed. The whole video is kept, so you can undo it here.':'It plays the whole video again.';closeTrim();if(after)after(t);else{paint();$('albumNote').textContent=t}}
 }}
listAlbums()
})()
