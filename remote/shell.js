// What's around the remote: the picture of the TV, the channel guide, sheets, settings and covers. The remote's own commands live in remote.js
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink,calm=matchMedia('(prefers-reduced-motion: reduce)')
const SCENES={winter:'winter-window',street:'lantern-lane',porch:'lakeside-porch',river:'ember-bend'},art=id=>'thumbs/'+(SCENES[id]||'winter-window')+'.webp'
let state=null,on=false,page='remote',lastAt=null,watching=false
// --- The little TV. The picture is a still from the TV, renewed when it changes, so it says so for a video
function shot(o){
 const pic=$('shot'),say=t=>{$('shotEmpty').textContent=t;$('shotEmpty').hidden=!t;pic.hidden=!!t}
 if(o.kind==='menu')say(link.state?.game?'A game is on':'TV menu');else if(o.kind==='off')say('Picture off');else{say('');const src=o.kind==='scene'?art(o.scene):o.pic;if(pic.getAttribute('src')!==src)pic.src=src}
 if(state)musicPart(state);if(!hiss)return;clearTimeout(hiss);hiss=setTimeout(quiet,140)
}
const snow=$('static'),g=snow.getContext('2d');let hiss=0,raf=0
function quiet(){clearTimeout(hiss);hiss=0;cancelAnimationFrame(raf);snow.hidden=true}
function fuzz(){if(calm.matches)return;clearTimeout(hiss);snow.hidden=false;const d=g.createImageData(160,94),go=()=>{const p=d.data;for(let i=0;i<p.length;i+=4){const v=Math.random()*210;p[i]=v;p[i+1]=v*.97;p[i+2]=v*.9;p[i+3]=255}g.putImageData(d,0,0);raf=requestAnimationFrame(go)};cancelAnimationFrame(raf);go();hiss=setTimeout(quiet,1500)}
function watch(){const want=on&&page==='remote'&&!document.hidden&&!!state?.canShow;if(want!==watching){watching=want;link.send({t:'watch',on:want})}}
document.addEventListener('visibilitychange',()=>{watch();if(!document.hidden)covers()})
let volT;function volume(x){$('volShow').textContent='VOL '+x;$('volShow').hidden=false;clearTimeout(volT);volT=setTimeout(()=>$('volShow').hidden=true,1300)}
// Volume: one tap is a step, holding keeps going
for(const [k,d] of [['louder',5],['softer',-5]]){
 const e=$(k),i=e.querySelector('input');let t,ran=false;const stop=()=>{clearTimeout(t);clearInterval(t)}
 e.addEventListener('pointerdown',()=>{ran=false;stop();if(!i.disabled)t=setTimeout(()=>{ran=true;volumeKey(d);t=setInterval(()=>{volumeKey(d);jog.tick()},170)},420)});for(const n of ['pointerup','pointercancel','pointerleave'])e.addEventListener(n,stop)
 e.addEventListener('contextmenu',x=>x.preventDefault());i.onchange=()=>{stop();if(!ran)volumeKey(d);ran=false}
}
// --- Covers, asked for one at a time and kept while the app is open
const have=new Map();let asked=null,askT
function covers(){
 if(asked)return;for(const e of document.querySelectorAll('[data-cover]')){const id=+e.dataset.cover,p=have.get(id);if(p){if(!e.style.backgroundImage)e.style.backgroundImage='url("'+p+'")'}else if(p===undefined&&on&&state?.canShow&&e.offsetParent){asked=id;link.send({t:'cover',id});askT=setTimeout(()=>{have.set(asked,'');asked=null;covers()},15000);return}}
}
// --- Channel guide
let drawn='',favT=0,saverT=0
// The heart of what's on the TV, and the albums for the television's screen saver
$('favNow').onclick=()=>{jog.tick();favT=Date.now();const on=$('favNow').getAttribute('aria-pressed')!=='true';$('favNow').setAttribute('aria-pressed',String(on));link.do('fav')}
function hearts(){const f=state?.fav;$('favNow').hidden=!on||f===undefined;if(Date.now()-favT>1500)$('favNow').setAttribute('aria-pressed',String(!!f))
 const q=on?state?.saver:null;$('setSaver').hidden=!q;if(!q||Date.now()-saverT<1500)return;const box=$('saverList'),x=JSON.stringify(q);if(box.dataset.key===x)return;box.dataset.key=x;$('saverSound').checked=q.sound
 $('sumSaver').textContent=q.pick.length>1?q.pick.length+' albums':q.pick.length?q.all.find(c=>c.id===q.pick[0])?.name||'':'Last watched';$('saverSaid').textContent='Tick one album, or several to mix them. With none ticked it shows the last album you watched.'
 box.replaceChildren(...q.all.map(c=>{const l=document.createElement('label'),i=document.createElement('input'),t=document.createElement('span');l.className='switch';i.type='checkbox';i.dataset.saver=c.id;i.checked=q.pick.includes(c.id);t.textContent=(c.id==='fav'?'♥ ':'')+c.name+(c.n?' ('+c.n+')':' (empty)');i.onchange=()=>{jog.tick();saverT=Date.now();const p=[...box.querySelectorAll('input')].filter(i=>i.checked).map(i=>i.dataset.saver);wantSaver(p);link.do('saver',p);box.dataset.key='';$('sumSaver').textContent=p.length?p.length>1?p.length+' albums':'1 album':'Last watched'};l.append(i,t);return l}))}
setInterval(()=>{const q=on?state?.saver:null,p=$('saverAway');if(!q){p.hidden=true;return}const f=q.all.find(c=>c.id==='fav')?.n||0,x=window.heartsAway?.(f)||0;p.hidden=!x&&!tvBehind();p.textContent=tvBehind()?'This TV is getting its update. Favorites from your other TV come after that.':(x===1?'1 more favorite is':x+' more favorites are')+' on your other TV. The pictures come over by themselves while both TVs are on.'},1000)
// The phone remembers what was chosen for each TV, and gives it back should the TV have lost it. A later choice made on the TV itself counts more
const WANT='family-tv-saver-want',wanted=()=>{try{return JSON.parse(localStorage.getItem(WANT))||{}}catch{return {}}};function wantSaver(p){const w=wanted();w[state?.tv]={p,at:Date.now()};try{localStorage.setItem(WANT,JSON.stringify(w))}catch{}}
setInterval(()=>{const q=on?state?.saver:null,w=q&&wanted()[state.tv];if(!w?.p.length||q.pick.length||q.at===undefined||Date.now()-Math.max(w.at,saverT)<8000||q.at>=w.at-6e4)return;saverT=Date.now();link.do('saver',w.p)},3000)
$('saverSound').onchange=()=>{jog.tick();saverT=Date.now();$('saverList').dataset.key='';link.do('saverSound',$('saverSound').checked)}
// The phone carries the hearts from one TV to the next, also when the TVs can't reach each other. Only marks, no names and no pictures; the latest change counts
{const KEY='family-tv-hearts-carried';let log={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))log=o}catch{}
 window.carryHearts=l=>{if(!l||typeof l!=='object')return;const tv={...l},bring=[];for(const [id,x] of Object.entries(tv))if(Array.isArray(x)&&Number.isFinite(x[1])&&(!log[id]||x[1]>log[id][1]))log[id]=[x[0]?1:0,x[1]];for(const [id,x] of Object.entries(log))if(!tv[id]||x[1]>tv[id][1])bring.push([id,x])
  try{localStorage.setItem(KEY,JSON.stringify(log))}catch{}
  for(let i=0;i<bring.length;i+=400)link.send({t:'mate-love',l:Object.fromEntries(bring.slice(i,i+400))})}
 const ask=()=>{if(link.ok&&!link.far&&!link.guest&&state?.carry&&!document.hidden)link.send({t:'mate-hearts'})};let was='';setInterval(()=>{const now=link.ok&&state?.carry?state.tv+'|'+!!link.far:'';if(now!==was){was=now;if(now)setTimeout(ask,600)}},1000);setInterval(ask,20000)
 // How many favorites the phone knows that the TV in use doesn't show yet
 window.heartsAway=n=>Math.max(0,Object.values(log).filter(x=>x[0]).length-n)}
// This phone updates itself when it's opened, a TV only looks once an hour. So the phone tells a TV with another version to look now. Not in the middle of a game
{let mine='',sent={},n=0;fetch('tv.js').then(r=>r.text()).then(t=>mine=/^const BUILD='([^']+)'/m.exec(t)?.[1]||'').catch(()=>{});window.tvBehind=()=>!!(mine&&state?.build&&state.build!==mine)
 setInterval(()=>{if(!link.ok||link.guest||!tvBehind()||state.game||state.canUpdate===undefined||document.hidden||n>20)return;const k=state.tv+state.build;if(Date.now()-(sent[k]||0)<240000)return;sent[k]=Date.now();n++;link.do('update')},3000)}
function guide(){
 hearts()
 const l=state?.channels||[],bare=on&&!!state?.carry&&!l.some(c=>c.recent==='fav'),key=JSON.stringify(l)+bare;if(key!==drawn){
  drawn=key;const rows=l.map((c,i)=>{
   const r=document.createElement('div'),b=document.createElement('button'),n=document.createElement('span'),p=document.createElement('span'),t=document.createElement('span'),s=document.createElement('strong'),k=document.createElement('small'),lamp=document.createElement('i');r.className='chan';b.type='button';b.className='tune';n.className='num';n.textContent=String(i+1).padStart(2,'0');p.className='pic';s.textContent=c.name
   if(c.kind==='scene')p.style.backgroundImage='url("'+art(c.id)+'")';else p.dataset.cover=c.id
   k.textContent=c.kind==='scene'?'Living picture':c.album?link.files(c.count):c.kind==='video'?'Video':'Photo';t.className='what';t.append(s,k);lamp.className='on';b.append(n,p,t,lamp);b.onclick=()=>{jog.tick();link.do('channel',i)};if(c.recent==='fav')r.dataset.fav=1;r.append(b)
   if(c.album){const m=document.createElement('button');m.type='button';m.className='more';m.setAttribute('aria-label','Customize '+c.name);m.innerHTML='<svg class="icon"><use href="#i-dots"/></svg>';m.onclick=()=>customize(i);r.append(m)}
   return r})
  // Nothing has a heart yet: the album is shown anyway, and says how to fill it
  const empty=[];if(bare){const r=document.createElement('div');r.className='chan';r.id='favEmpty';r.innerHTML='<button type="button" class="tune"><span class="num">♥</span><span class="pic"></span><span class="what"><strong>Favorites</strong><small>Empty. Tap the heart on the Remote page, or pick photos in Library and tap Favorite.</small></span></button>';r.firstChild.onclick=()=>{jog.tick();document.querySelector('nav [data-page=library]')?.click()};empty.push(r)}
  $('channels').replaceChildren(...empty,...rows.filter((_,i)=>l[i].kind!=='scene'&&!l[i].loops&&!l[i].demo&&!(l[i].recent>0)).sort((a,b)=>(b.dataset.fav||0)-(a.dataset.fav||0)));$('ambient').replaceChildren(...rows.filter((_,i)=>l[i].kind==='scene'));$('ambientRule').hidden=!$('ambient').children.length
  if(!$('channels').children.length)$('channels').innerHTML='<p class="help">No albums on the TV yet. Add photos in Library.</p>'
 }
 strip(l,'loops','loop','Loop ',state?.canLoop,'They play one after another, over and over. Tap one to start there. Uncheck the ones to skip.','Pick a video in any album, tap Copy or Move, and choose Loops. They play one after another, over and over.')
 strip(l,'demo','demo','Clip ',state?.canDemo,'Shows off what the TV can do, with your own videos in between.','Shows off what the TV can do. To add your own videos and photos, open an album, tap Copy or Move, and choose Demo.')
 $('demoGo').hidden=!state?.canDemo;$('demoEdit').hidden=!state?.canMore;$('demoEdit').disabled=!on;recents(l);drawClips();$('demoGo').disabled=!on||!!state?.demo;$('demoGo').textContent=state?.demo?'The demo is playing':'Play the demo'
 for(const r of document.querySelectorAll('.chan')){const i=+r.querySelector('.num').textContent-1,b=r.querySelector('.tune');b.disabled=!on;b.setAttribute('aria-pressed',String(i===state?.at));const m=r.querySelector('.more');if(m)m.disabled=!on}
}
// Loops and Demo: a row of small pictures, one for each video in them
function strip(l,kind,id,word,can,full,none){
 const at=l.findIndex(c=>c[kind]),c=l[at],box=$(id+'List'),key=JSON.stringify([at,c?.[kind].map(x=>[x.f,x.name,x.on===undefined])]);$(id+'Rule').hidden=$(id+'Help').hidden=!can;$(id+'Help').textContent=c?full:none
 if(box.dataset.key!==key){box.dataset.key=key;$(id+'Num').textContent=c?'CH '+String(at+1).padStart(2,'0'):'';box.replaceChildren(...(c?.[kind]||[]).map((x,i)=>{const b=document.createElement('button'),p=document.createElement('span'),k=document.createElement('small');b.type='button';b.dataset.f=x.f;p.className='pic';p.dataset.cover=x.f;b.setAttribute('aria-label','Play '+x.name);b.onclick=()=>{jog.tick();link.send({t:'show-file',f:x.f})};if(kind!=='loops'||x.on===undefined){k.textContent=word+(i+1);b.append(p,k);return b}
  // A loop has a checkbox under its picture. The ticked ones take turns
  const d=document.createElement('div'),q=document.createElement('label'),t=document.createElement('input');d.className='loop';b.append(p);t.type='checkbox';t.checked=x.on;t.dataset.f=x.f;t.setAttribute('aria-label','Keep '+x.name+' in the loop');t.onchange=()=>{jog.tick();sendLoops([...box.querySelectorAll('input')].filter(i=>i.checked).map(i=>+i.dataset.f))};k.textContent=word+(i+1);q.append(t,k);const z=document.createElement('button');z.type='button';z.className='out';z.innerHTML='<i><svg class="icon"><use href="#i-close"/></svg></i>';z.setAttribute('aria-label','Take '+x.name+' out of Loops');z.onclick=()=>{jog.tick();z.disabled=true;loopT=0;loopSay('Saving on the TV…');link.send({t:'drop',from:'loops',f:x.f})};d.append(b,z,q);return d}))}
 if(kind==='loops'){const l=c?.loops||[],n=l.filter(x=>x.on).length;const here=!!c&&at===state?.at&&!state.demo&&state.powered&&!state.paused;$('loopGo').hidden=!l.length||l[0].on===undefined;$('loopGo').disabled=!on||here;$('loopGo').textContent=here?(n>1?n+' loops are playing on the TV':'Playing on the TV'):n>1?'Play these '+n+' on the TV':'Play it on the TV';$('loopAllRow').hidden=!can||l.length<2||l[0].on===undefined;if(Date.now()-loopT>1500){for(const i of box.querySelectorAll('input'))i.checked=!!l.find(x=>x.f===+i.dataset.f)?.on;$('loopAll').checked=l.length>0&&n===l.length}if(c&&l[0]?.on!==undefined)$('loopHelp').textContent=l.length<2?full:n>1?(n===l.length?'All of them':n+' of them')+' take turns, over and over.':'Tap a picture to loop just that one, or tick several to loop them together.'}
 for(const b of box.querySelectorAll('button:not(.out)')){b.disabled=!on;b.setAttribute('aria-pressed',String(at===state?.at&&+b.dataset.f===state.cur))}
}
let loopT=0;const sendLoops=(l,play)=>{loopT=Date.now();link.send({t:'loop-set',files:l,play:!!play});$('loopAll').checked=l.length===$('loopList').querySelectorAll('input').length}
let loopSaidT;const loopSay=t=>{$('loopNote').textContent=t;clearTimeout(loopSaidT);loopSaidT=setTimeout(()=>$('loopNote').textContent='',6000)}
$('loopAll').onchange=()=>{const l=[...$('loopList').querySelectorAll('input')],on=$('loopAll').checked;l.forEach((i,n)=>i.checked=on||n===0);sendLoops(l.filter(i=>i.checked).map(i=>+i.dataset.f),on)}
$('loopGo').onclick=()=>{jog.tick();link.send({t:'loop-set',play:true})}
// Recents: how far back is a slider, from an hour to a month
const BACK=[1,2,3,4,6,8,12,18,24,36,48,72,120,168,336,720],spell=h=>h===1?'hour':h<48?h+' hours':h/24+' days';let recentT=0,recentWait
const askRecent=play=>link.send({t:'recent',hours:BACK[$('recentHours').value],play:!!play})
$('recentHours').oninput=()=>{recentT=Date.now();$('recentSaid').textContent=spell(BACK[$('recentHours').value]);$('recentHours').style.setProperty('--fill',$('recentHours').value/15*100+'%');clearTimeout(recentWait);recentWait=setTimeout(()=>askRecent(false),150)}
$('recentGo').onclick=()=>{jog.tick();askRecent(true)}
$('recentSee').onclick=()=>{const c=state?.channels.find(c=>c.recent>0);if(c)phoneAlbums.show(c.id);else{seeSoon=Date.now();askRecent(false)}}
let seeSoon=0
function recents(l){
 const can=!!state?.canMore,at=l.findIndex(c=>c.recent>0),c=l[at];$('recentRule').hidden=$('recentBox').hidden=!can;if(!can)return
 if(c&&Date.now()-recentT>1500){let i=BACK.findIndex(h=>h>=c.recent);if(i<0)i=15;$('recentHours').value=i}$('recentHours').style.setProperty('--fill',$('recentHours').value/15*100+'%');$('recentSaid').textContent=spell(BACK[$('recentHours').value])
 $('recentNum').textContent=c?'CH '+String(at+1).padStart(2,'0'):'';$('recentNote').textContent=!c?'':c.found?link.files(c.found)+'.':'Nothing new in that time, so it shows the newest '+c.count+'.'
 for(const k of ['recentHours','recentGo','recentSee'])$(k).disabled=!on;$('recentGo').classList.toggle('lit',!!c&&at===state.at);if(c&&seeSoon&&Date.now()-seeSoon<4000){seeSoon=0;phoneAlbums.show(c.id)}
}
// Adding what's on the TV now, from Picture
let addT;const sayAdd=t=>{$('addNote').textContent=t;clearTimeout(addT);addT=setTimeout(()=>$('addNote').textContent='',6000)}
// A video that's already in Loops is shown there instead of being added again
function seeLoop(){const f=state.inLoops;if($('shelf').open)$('shelf').close();link.page('channels');const b=$('loopList').querySelector(`button[data-f="${f}"]`);if(!b)return;b.scrollIntoView({block:'center'});b.classList.add('found');setTimeout(()=>b.classList.remove('found'),2600)}
$('homeThis').onclick=()=>{const h=state?.home;if(!h)return;jog.tick();if($('shelf').open)$('shelf').close();link.page('photos');phoneAlbums.show(h.id,h.f)}
for(const [k,to] of [['toLoops','loops'],['toDemo','demo']])$(k).onclick=()=>{jog.tick();if(to==='loops'&&state?.inLoops)return seeLoop();sayAdd('Saving on the TV…');link.send({t:'add',now:true,to})}
$('deepOn').onchange=()=>{deepT=Date.now();jog.tick();link.send({t:'deep',now:true,on:$('deepOn').checked})};let deepT=0
for(const b of $('deepPower').children)b.onclick=()=>{jog.tick();link.do('deepPower',b.dataset.power)}
const KIND={city:'City',nature:'Nature',kids:'Little kids',other:'Something else'};let moodT=0;$('moodKind').onchange=()=>{moodT=Date.now();link.send({t:'mood',kind:$('moodKind').value})}
function moodPart(s){const m=s.mood;$('adjMood').hidden=!m;if(!m)return;$('sumMood').textContent=m.kind?KIND[m.kind]:'';if(Date.now()-moodT>1500&&document.activeElement!==$('moodKind'))$('moodKind').value=m.mine?m.kind:'';$('moodKind').options[0].textContent=!m.mine&&m.kind?KIND[m.kind]+' (picked by the TV)':'Let the TV decide';$('moodSaid').textContent=m.note||(!m.kind?'Still looking at it…':m.tag?'Plays songs tagged '+m.tag[0].toUpperCase()+m.tag.slice(1)+'.':'Any song can play.')}
// Slow pan and zoom. Every change shows on the TV right away
let glideAt=0,glideWait,glideNow={kind:'none',far:40,secs:12};const GLIDE={none:'Off',in:'Zoom in',out:'Zoom out',right:'Pan right',left:'Pan left',up:'Pan up',down:'Pan down'}
function glideFace(){const g=glideNow;for(const b of $('glideKind').children)b.setAttribute('aria-pressed',String(b.dataset.glide===g.kind));$('glideBox').hidden=g.kind==='none';$('glideFar').value=g.far;$('glideSecs').value=g.secs;$('glideFarSaid').textContent=g.far<30?'a little':g.far<65?'some':'a lot';$('glideSecsSaid').textContent=g.secs+' seconds';for(const [k,a,z] of [['glideFar',5,100],['glideSecs',6,30]])$(k).style.setProperty('--fill',($(k).value-a)/(z-a)*100+'%');$('sumGlide').textContent=GLIDE[g.kind]}
function glideSend(x,wait=0){glideAt=Date.now();glideNow={...glideNow,...x};glideFace();clearTimeout(glideWait);glideWait=setTimeout(()=>link.send({t:'glide',...glideNow,all:x.all??($('glideAll').checked||undefined)}),wait)}
for(const b of $('glideKind').children)b.onclick=()=>{jog.tick();glideSend({kind:b.dataset.glide})}
$('glideFar').oninput=()=>glideSend({far:+$('glideFar').value},220);$('glideSecs').oninput=()=>glideSend({secs:+$('glideSecs').value},220);$('glideAll').onchange=()=>{jog.tick();glideSend({all:$('glideAll').checked})}
function glidePart(s){const g=s.glide;$('adjGlide').hidden=!g;if(!g)return;$('glideAllRow').hidden=!g.album;$('glideNote').textContent=s.deep?'This photo is in 3D, which has its own movement. Switch 3D off to use this.':'Watch the TV while you change it. The photo itself isn’t changed.';if(Date.now()-glideAt<1500)return;glideNow={kind:g.kind,far:g.far,secs:g.secs};$('glideAll').checked=g.all;glideFace()}
$('zoomNow').onclick=()=>{jog.tick();const f=state.cur;phoneAlbums.zoom({f,movie:state.film},t=>{sayAdd(t);link.send({t:'show-file',f})})}
$('trimNow').onclick=()=>{jog.tick();phoneAlbums.trim({f:state.cur},sayAdd)}
// Delete asks once more, and can be undone for a minute
let eraseT=0,backT=0,erasing=false
function eraseFace(){$('eraseWord').textContent=erasing?'One moment…':eraseT?'Tap again to delete it. Your phone keeps its own':backT?'Undo delete':'Delete from the TV';$('eraseNow').classList.toggle('sure',!!eraseT);$('eraseNow').disabled=erasing}
$('saveNow').onclick=()=>{jog.tick();phoneSave.start([state.cur])}
$('eraseNow').onclick=()=>{jog.tick()
 if(eraseT){clearTimeout(eraseT.t);erasing=true;link.send({t:'erase',files:[eraseT.f]});eraseT=0}
 else if(backT){clearTimeout(backT);backT=0;erasing=true;link.send({t:'unerase'})}
 else{const f=state.cur;eraseT={f,t:setTimeout(()=>{eraseT=0;eraseFace()},6000)}}
 eraseFace()}
function heardErase(o){
 if(!erasing)return false;erasing=false;if(o.ok&&o.t==='erased'){backT=setTimeout(()=>{backT=0;eraseFace()},60000);sayAdd('Deleted from the TV. Changed your mind? Tap Undo delete.')}else sayAdd(o.ok?'It’s back.':'That didn’t work. Try again.');eraseFace();return true
}
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
let curWas=null
// Music with photos: what plays, or why it's quiet
const WHY={none:'No songs on the TV yet. Add some in Library.',stopped:'The music was paused on the TV.',rest:'Every song for this album is taken out of the rotation. Check one in Library, Songs.',album:'This album is set to No music. Change it in Library, in the album.',tap:'Tap the TV’s screen once. After a restart it stays silent until someone touches it.',muted:'The TV is muted.',zero:'The volume is all the way down.',bad:'The TV can’t play these songs. Try another file.',off:'Songs with photos is switched off.',paused:'The TV is paused.'},SHORT={tap:'No music. Tap the TV once',muted:'Muted',stopped:'Music is paused',zero:'Volume is off',bad:'These songs won’t play'}
$('songGo').onclick=()=>{jog.tick();link.do('startMusic')}
function musicPart(s){const w=s.music_;$('songNow').hidden=w==null;$('musicFacts').textContent=s.musicFacts||'';$('matchGo').hidden=$('matchGo2').hidden=!s.canMatch||!s.canSongs;if(w!=null){$('songSaid').textContent=w==='low'?'♫ '+(s.song||'')+'. The TV’s volume is only '+s.loud+', too low to hear most songs.':w?'♫ '+WHY[w]:s.song?'♫ '+s.song:'♫ Starting…';$('songGo').hidden=!['stopped','muted','zero','low','off','paused'].includes(w);$('songGo').textContent=w==='low'||w==='zero'?'Turn it up':'Start the music'}
 const t=s.big?.on&&!s.big.linked?'Looking for the big TV…':s.big?.linked&&!s.needTap?(s.big.shows===false?'On the tablet':'On the big TV')+(s.song?'  ♫ '+s.song:SHORT[w]?'. '+SHORT[w]:''):s.needTap?'No sound. Tap the TV once':s.film?(s.song?'♫ '+s.song:'Still from the video'):SHORT[w]||(s.song?'♫ '+s.song:'');$('shotKind').textContent=t;$('shotKind').hidden=!t||$('shot').hidden}
function nowPart(s){
 moodPart(s);const wait=hoping(s);$('nowWait').hidden=!wait;const can=!wait&&on&&!!s.canMore&&!!s.cur,film=!!s.film,c=s.channels[s.at];$('nowBox').hidden=!can
 $('albumRule').hidden=!can;$('sumLook').textContent=LOOK[c?.look]||'';if(!can)return
 // The next picture is on: anything half asked about the last one is off
 if(curWas!==s.cur){curWas=s.cur;if(eraseT){clearTimeout(eraseT.t);eraseT=0}eraseFace();const p=$('nowPic');p.style.backgroundImage='';p.dataset.cover=s.cur}
 $('nowWhat').textContent=film?'This video':'This photo';$('nowFrom').textContent=c?.name||''
 for(const k of ['adjSound','adjSmooth','trimNow','toLoops'])$(k).hidden=!film;$('adjDeep').hidden=film;$('zoomNow').hidden=!s.canZoom;{const x=s.fine,t=x?.on?x.p!=null?'Making the close-up crisper: '+x.p+'%. It can take a few minutes, once.':x.note:'';$('fineNow').textContent=t;$('fineNow').hidden=!t};$('eraseNow').hidden=!s.canErase;$('saveNow').hidden=!s.canGet
 $('toLoops').textContent=s.inLoops?'See it in Loops':'Add to Loops';$('homeThis').hidden=!s.home;$('sumPlace').textContent=s.inLoops?'In Loops':''
 $('sumZoom').textContent=s.zoomed?'Set by you':'Automatic';$('sumTrim').textContent=s.cut?time(s.cut.to-s.cut.from)+' of it plays':'Whole video'
 $('sumDeep').textContent=s.deep||c?.look==='spatial'?'On':'Off';$('deepBox').hidden=film||!s.deepNote||!s.deepPower;for(const b of $('deepPower').children)b.setAttribute('aria-pressed',String(b.dataset.power===s.deepPower));if(Date.now()-deepT>1500)$('deepOn').checked=!!s.deep
 soundPart(s);glidePart(s)
}
function heardAdd(o){
 const w=o.to==='demo'?'Demo':'Loops',t=o.ok?(o.had?'It’s already in '+w+'.':'Added to '+w+'. You’ll find it under Channels.'):o.why==='full'?'The TV doesn’t have enough room.':o.why==='photo'?'Loops is for videos.':'That didn’t work. Try again.';sayAdd(t);$('demoNote').textContent=o.ok?'':t
}
// How smoothly this video plays
$('smoothIt').onclick=()=>{jog.tick();link.send({t:'smooth',f:state.cur})};$('smoothBack').onclick=()=>link.send({t:'smooth',f:state.cur,back:true})
function smooth(s){
 const x=s.smooth;if(!x)return;$('sumSmooth').textContent=x.part!==null?x.part+'%':x.lost===null?'':x.lost<1?'Good':'Jumpy';const size=x.W?x.W+' × '+x.H+'. ':'',skip=x.lost===null?'Still counting how many pictures it skips.':x.lost<1?'It skips almost nothing.':'It skips '+(x.lost>=50?'about half':'about 1 in '+Math.max(2,Math.round(100/x.lost)))+' of its pictures, which looks jumpy.'
 $('smoothSaid').textContent=x.part!==null?'Making a smoother copy… '+x.part+'%. Keep the TV on.':(x.light?'Playing the smoother copy. ':'')+size+skip+(x.bad==='no'?' This tablet couldn’t make a copy of it.':x.bad==='full'?' There’s no room for a copy.':!x.light&&x.wants&&x.able?' The TV makes a smoother copy by itself when no video is playing, or do it now.':'')
 $('smoothIt').hidden=!x.able||!x.more||x.part!==null;$('smoothIt').disabled=!on||s.making;$('smoothIt').textContent=x.light?'Make it lighter still':'Make a smoother copy';$('smoothBack').hidden=!x.light||x.part!==null
}
const outSaid=o=>!o.ok?'That didn’t work. Try again.':o.put?'Taken out. It was the only one, so it’s now in the album '+o.put+'.':'Taken out. It’s still in its album.'
// The demo page
let demo=null
$('demoEdit').onclick=()=>{demo={};$('demoNote').textContent='Asking the TV…';$('demoBox').showModal();link.send({t:'demo-page'})}
const closeDemo=()=>{if(!demo)return;if(document.activeElement===$('demoWords'))$('demoWords').blur();demo=null;if($('demoBox').open)$('demoBox').close()};$('demoClose').onclick=closeDemo;$('demoBox').addEventListener('cancel',()=>demo=null)
$('demoMore').onclick=()=>link.send({t:'demo-page',more:true});$('demoWords').onchange=()=>link.send({t:'demo-set',words:$('demoWords').value});$('demoSecs').onchange=()=>link.send({t:'demo-set',secs:+$('demoSecs').value});$('demoPlay').onclick=()=>{link.do('demo');closeDemo()}
const tick=(on,name,text,f)=>{const l=document.createElement('label'),i=document.createElement('input'),t=document.createElement('span'),k=document.createElement('small');l.className='switch part';i.type='checkbox';i.checked=on;t.textContent=name;k.textContent=text;t.append(k);i.onchange=()=>{jog.tick();f(i.checked)};l.append(i,t);return l}
const setDemo=(id,x)=>link.send({t:'demo-set',[x?'on':'off']:[id]})
function drawDemo(){
 if(!demo?.parts)return;if(document.activeElement!==$('demoWords'))$('demoWords').value=demo.words;$('demoSecs').value=String(demo.secs)
 $('demoParts').replaceChildren(...demo.parts.map(x=>tick(x.on,x.name,x.needs?'Add '+x.needs+(x.needs>1?' photos':' photo')+' to the demo to see this':'“'+x.says+'”',v=>setDemo(x.id,v))))
 $('demoIdeas').replaceChildren(...demo.suggest.map(x=>{const b=document.createElement('button'),p=document.createElement('span'),k=document.createElement('small');b.type='button';p.className='pic';p.dataset.cover=x.f;k.textContent=(x.movie?'▶ ':'')+x.name;b.setAttribute('aria-label','Add one from '+x.name);b.append(p,k);b.onclick=()=>{jog.tick();b.disabled=true;$('demoNote').textContent='Saving on the TV…';link.send({t:'add',f:x.f,to:'demo',page:true})};return b}));$('demoMore').hidden=demo.suggest.length<6;if(!demo.suggest.length)$('demoIdeas').innerHTML='<p class="help">Everything is in the demo already.</p>';covers()
}
let clipKey='';function drawClips(){
 if(!demo)return;const l=state?.channels.find(c=>c.demo)?.demo||[],k=JSON.stringify(l);if(k===clipKey&&$('demoClips').children.length===l.length)return;clipKey=k;$('demoClipHelp').textContent=l.length?'They play in this order, one between each part. Untick one to leave it out.':'None yet. Add some from the suggestions below.'
 $('demoClips').replaceChildren(...l.map((x,i)=>{const d=document.createElement('div'),p=document.createElement('span'),t=tick(!x.off,'Clip '+(i+1),'',v=>setDemo(x.f,v)),btn=(w,say,f,dis)=>{const b=document.createElement('button');b.type='button';b.className='brown';b.innerHTML='<svg class="icon"><use href="#i-'+w+'"/></svg>';b.setAttribute('aria-label',say);b.disabled=dis;b.onclick=()=>{jog.tick();f()};return b};d.className='clip';p.className='pic';p.dataset.cover=x.f
  d.append(p,t,btn('up','Earlier',()=>link.send({t:'demo-move',f:x.f,d:-1}),!i),btn('down','Later',()=>link.send({t:'demo-move',f:x.f,d:1}),i===l.length-1),btn('close','Take it out',()=>link.send({t:'drop',from:'demo',f:x.f,page:true}),false));return d}));covers()
}
// Sliding a finger up or down on the picture of the TV changes the volume
// On the TV's menu the same picture is a touchpad: sliding moves the gold frame, a tap chooses
let slide=null;const face=$('preview'),REACH=38;face.addEventListener('pointerdown',e=>slide={x:e.clientX,y:e.clientY,done:0,moved:false});face.addEventListener('pointermove',e=>{if(!slide)return;if(state?.steer||slide.pad){slide.pad=true;const x=e.clientX-slide.x,y=e.clientY-slide.y;if(Math.max(Math.abs(x),Math.abs(y))>=REACH){const flat=Math.abs(x)>Math.abs(y);slide.x=e.clientX;slide.y=e.clientY;slide.moved=true;jog.tick();link.do('steer',{go:flat?(x<0?'left':'right'):y<0?'up':'down'})}return}const n=Math.trunc((slide.y-e.clientY)/14);if(n!==slide.done){slide.moved=true;{const d=(n-slide.done)*4,room=Math.max(0,$('volume').value-20);nudgeVolume(d<0?-Math.min(-d,room):d)};slide.done=n;jog.tick()}});for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>{if(slide?.moved)slidT=Date.now();slide=null});let slidT=0
$('demoGo').onclick=()=>link.do('demo')
let ch=-1;lookPicker($('chanLook'),x=>link.do('lookOf',{ch,look:x}))
function customize(i){ch=i;const c=state.channels[i];$('chanTitle').textContent=c.name;$('chanLook').hidden=!c.look||!state.canShow;if(c.look)$('chanLook').mark(c.look);$('chanBox').showModal()}
$('chanClose').onclick=()=>$('chanBox').close();$('chanSongs').onclick=()=>{const c=state.channels[ch];$('chanBox').close();phoneAlbums.tune(c.id)};$('chanOpen').onclick=()=>{const c=state.channels[ch];$('chanBox').close();phoneAlbums.show(c.id)}
// --- Bottom sheets. The part itself moves out of Settings while the sheet is open, so there is only ever one of each control
let home=null,parkBeat
// While the sheet is open, the TV stays on what is being adjusted
function park(x){clearInterval(parkBeat);if(!state?.canPark)return;link.send({t:'park',on:x});if(x)parkBeat=setInterval(()=>link.send({t:'park',on:true}),9000)}
const adj=[...document.querySelectorAll('details[name=adj]')];for(const d of adj)d.addEventListener('toggle',()=>{if(!d.open)return;for(const x of adj)if(x!==d)x.open=false;if($('shelf').open)requestAnimationFrame(()=>d.scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'}));covers()})
// Opens the sheet with one section open. Used by an album for one of its videos too
let hope=null
function adjust(part,f){for(const d of adj)if(f)d.open=false;hope=f&&state?.cur!==f?{f,part,t:Date.now()}:null;if(!$('shelf').open)shelf('picturePart','Adjust');if(part&&!hope)$(part).open=true;if(state)nowPart(state);covers()}
// Picked in an album: nothing can be changed until the TV really shows that one
function hoping(s){if(!hope)return false;if(s.cur!==hope.f){$('nowWait').textContent=Date.now()-hope.t>9000?'The TV didn’t open it. Tap Done and try again.':'Opening it on the TV…';return true}const p=hope.part;hope=null;if(p)setTimeout(()=>{if($('shelf').open)$(p).open=true},60);return false}
function shelf(id,title){const e=$(id);home={e,at:e.parentNode};$('shelfTitle').textContent=title;$('shelfBody').replaceChildren(e);$('shelf').showModal();$('shelf').scrollTop=0;if(id==='picturePart')park(true)}
function putBack(){if(!home)return;hope=null;$('nowWait').hidden=true;if(home.e.id==='picturePart'){park(false);keepSound()}link.closeAdjust();home.at.append(home.e);home=null}
$('shelf').addEventListener('close',putBack);$('shelfClose').onclick=()=>$('shelf').close()
for(const id of ['shelf','chanBox'])$(id).addEventListener('click',e=>{if(e.target===$(id))$(id).close()})
$('fullIt').querySelector('input').onchange=()=>{if(!on||!link.ok)return;const x=!state?.full;link.do('full',x);if(!state?.canSongs)link.page('photos')};$('sleepIt').querySelector('input').onchange=()=>shelf('sleepPart','Sleep timer');$('pictureIt').querySelector('input').onchange=()=>adjust();$('preview').onclick=()=>{if(Date.now()-slidT<=400)return;if(on&&state?.steer){jog.tick();link.do('choose')}else link.page('channels')}
// --- Sound of one video. Heard on the TV at once, saved on Done
let snd=null,sndT,saveT
const words=g=>g===0?'normal':(g>0?'louder':'softer')+' by '+Math.abs(g),CLEAN=['Left in','Light','Medium','Strong','Insects or buzzing']
function paintSound(){$('soundGain').value=snd.g;$('soundGain').style.setProperty('--fill',(snd.g+12)/24*100+'%');$('soundSaid').textContent=words(snd.g);$('noiseSaid').textContent=CLEAN[snd.clean];$('buzzIt').setAttribute('aria-pressed',String(snd.clean===4));$('buzzIt').className=(snd.clean===4?'brass':'brown')+' full';$('sumLoud').textContent=[snd.g?words(snd.g):'',snd.clean?'noise out':''].filter(Boolean).join(', ')||'Normal';for(const b of $('soundClean').children)b.setAttribute('aria-pressed',String(+b.dataset.clean===snd.clean))}
const sendSound=keep=>link.send({t:'sound',f:snd.f,g:snd.g,clean:snd.clean,keep})
function keepSound(){clearTimeout(sndT);clearTimeout(saveT);if(snd?.dirty){snd.dirty=false;sendSound(true)}}
function soundPart(s){
 if(!s.film){if(snd){keepSound();snd=null}return}
 $('buzzIt').hidden=!s.canBuzz;$('soundHeld').hidden=!s.soundHeld
 if(snd?.f!==s.cur){keepSound();snd={f:s.cur,g:0,clean:0,dirty:false,at:0}}
 if(!snd.dirty&&Date.now()-snd.at>2000){snd.g=s.snd?.g||0;snd.clean=s.snd?.clean||0;paintSound()}
}
function turned(){snd.dirty=true;snd.at=Date.now();paintSound();clearTimeout(sndT);sndT=setTimeout(()=>snd&&sendSound(false),70);clearTimeout(saveT);saveT=setTimeout(keepSound,1500)}
$('soundGain').oninput=()=>{if(!snd)return;let g=+$('soundGain').value;if(Math.abs(g)<1)g=0;snd.g=g;turned()}
$('buzzIt').onclick=()=>{if(!snd)return;jog.tick();snd.clean=snd.clean===4?0:4;turned()}
for(const b of $('soundClean').children)b.onclick=()=>{if(!snd)return;jog.tick();snd.clean=+b.dataset.clean;turned()}
// --- Matching songs and videos by ear. Big steps first, and smaller ones once the answer flips
let mv=100,mstep=0,mdir=0
const NOMATCH={big:'Bring the picture back to the tablet first, with the big TV button.',video:'There’s no video with sound on the TV to compare with.',song:'There are no songs on the TV yet.'}
function matchGo(){if(!link.ok)return;jog.tick();if($('shelf').open)$('shelf').close();mstep=40;mdir=0;$('matchPart').textContent='Starting…';$('matchInfo').textContent='';$('matchHelp').textContent='The TV plays a bit of a video, then a bit of a song, over and over.';$('matchButtons').hidden=false;$('matchBox').showModal();link.send({t:'match-go'})}
$('matchGo').onclick=$('matchGo2').onclick=matchGo
function matchStep(d){jog.tick();if(mdir&&d!==mdir)mstep=Math.max(5,Math.round(mstep/10)*5);mdir=d;mv=Math.max(5,Math.min(200,mv+d*mstep));link.send({t:'match-set',v:mv});$('matchPart').textContent=d>0?'Made the song louder. Listen again.':'Made the song softer. Listen again.'}
$('matchUp').onclick=()=>matchStep(1);$('matchDown').onclick=()=>matchStep(-1);$('matchSame').onclick=()=>{jog.tick();$('matchBox').close()};$('matchClose').onclick=()=>$('matchBox').close();$('matchBox').addEventListener('close',()=>link.send({t:'match-end'}))
function match(o){if(o.t!=='match')return false;if(o.why){$('matchPart').textContent=NOMATCH[o.why];$('matchHelp').textContent='';$('matchButtons').hidden=true;return true}mv=o.v;if(o.info)$('matchInfo').textContent=o.info;$('matchPart').textContent=o.part==='video'?'Now: the video':'Now: the song';return true}
// --- The big TV
$('bigAddress').textContent=new URL('../big/',location.href).href.replace(/^https?:\/\//,'').replace(/\/$/,'')
$('bigGo').onclick=()=>{jog.tick();$('bigCode').blur();link.do('big',$('bigCode').value)};$('bigCode').onkeydown=e=>{if(e.key==='Enter')$('bigGo').click()};$('bigStop').onclick=()=>{jog.tick();link.do('bigStop')}
// The button beside the power button sends the picture to the big TV, and brings it back. Before a big TV has been set up it opens that part of Settings
$('kick').querySelector('input').onchange=()=>{jog.tick();const b=state?.big;if(!b)return;if(b.on)link.do('bigStop');else if(b.code)link.do('big','');else{link.page('settings');$('setBig').open=true;$('setBig').scrollIntoView({block:'start'})}}
let bigFilled=false;function bigPart(s){const b=s.big;$('kick').hidden=!b;$('kick').classList.toggle('lit',!!b?.linked);$('kick').classList.toggle('seeking',!!b?.on&&!b.linked);$('kick').querySelector('input').setAttribute('aria-label',b?.on?'Stop playing on the big TV':'Play on the big TV');$('kick').classList.toggle('off',!on);$('kick').querySelector('input').disabled=!on;$('setBig').hidden=!b;if(!b)return;if(!bigFilled&&b.code){bigFilled=true;if(!$('bigCode').value)$('bigCode').value=b.code.slice(0,4)+' '+b.code.slice(4)}$('bigNote').textContent=b.note;$('bigStop').hidden=!b.on;$('bigGo').disabled=!on||b.linked;$('sumBig').textContent=b.linked?'Playing':b.on?'Looking…':'Off'}
// --- Settings: one section open at a time, and each says how it's set
const parts=[...document.querySelectorAll('details[name=set]')];for(const d of parts)d.addEventListener('toggle',()=>{if(d.open)for(const x of parts)if(x!==d)x.open=false})
const LOOK={single:'One at a time',spatial:'3D photos',collage:'Still',unpack:'Pile',slide:'Slide in',unfold:'Unfold',pop:'Pop in',closeup:'Close-up',mix:'Surprise mix'}
function sums(){
 const s=state,t=(id,x)=>{$(id).textContent=x||''},c=s?.channels[s.at];if(!s)return
 t('sumPicture',LOOK[c?.look]||'');t('sumLight',s.light?'Day '+s.light.day+'%, night '+s.light.night+'%':'');t('sumPower',s.wakeAt&&s.sleepAt?timeDial.said(s.wakeAt)+' to '+timeDial.said(s.sleepAt):s.wakeAt?'On at '+timeDial.said(s.wakeAt):s.sleepAt?'Off at '+timeDial.said(s.sleepAt):'Off')
 t('sumSleep',s.nap?s.nap+' min left':'Off');t('sumSound',s.songs===undefined?'':s.songs?'Songs on':'Songs off');t('sumClock',s.beside===undefined?'':(s.beside?'On':'Off')+(s.zip?', '+s.zip:''));t('sumPlay',s.shuffle===undefined?'':s.shuffle?'Mixed order':'In order');t('sumDevice',on?'Connected':'Not connected');t('sumAbout',/^(Update ready|Preparing)/.test(s.canUpdate||'')?'Updating':'')
 $('sleepSaid').textContent=s.nap?s.nap+' min':'Sleep';$('sleepIt').classList.toggle('lit',!!s.nap);$('mute').classList.toggle('lit',!!s.muted);$('fullIt').hidden=s.full===undefined;$('fullIt').parentNode.classList.toggle('five',s.full!==undefined);$('fullIt').classList.toggle('lit',!!s.full);$('fullIt').querySelector('input').setAttribute('aria-pressed',String(!!s.full));jog.songs(!!s.full&&!!s.songs&&!!s.canSongs&&!!s.playing);$('songCount').textContent=s.canSongs===undefined?'':s.canSongs===1?'1 song':s.canSongs+' songs'
}
$('clickOn').checked=jog.clicky;$('clickOn').onchange=()=>jog.clicky=$('clickOn').checked
$('uploadInfo').onclick=()=>{const h=$('uploadHelp');h.hidden=!h.hidden;$('uploadInfo').setAttribute('aria-expanded',String(!h.hidden))}
window.shell={match,covers,volume,adjust,
 paint(s,x){state=s;on=x;if(!s||!x||link.far){$('shotEmpty').textContent=x?'':'Not connected';if(!x||link.far){if(x)$('shotEmpty').textContent='Buttons work here. Pictures need the TV’s Wi-Fi';$('shotEmpty').hidden=false;$('shot').hidden=true;$('shotKind').hidden=true}}
  const gone=!on||!s||s.at<0||!s.powered;{const x=!on||!s||s.at<0&&!s.steer;$('homeKey').querySelector('input').disabled=x;$('homeKey').classList.toggle('off',x)}for(const k of ['sleepIt','pictureIt']){$(k).querySelector('input').disabled=gone;$(k).classList.toggle('off',gone)}
  {const q=x&&s?.steer;$('steerShow').hidden=!q;if(q){$('steerWhere').textContent=q.where+' on the TV';$('steerOn').textContent=q.on;quiet()}$('preview').setAttribute('aria-label',q?'Slide to move on the TV’s menu, tap to choose':'What’s on the TV. Opens the channel guide')}if(s){if(lastAt!==null&&s.at!==lastAt&&s.at>=0&&lastAt>=0&&!hiss)fuzz();lastAt=s.at;if(on&&!s.canShow){$('shotEmpty').textContent='Update the TV to see its picture here';$('shotEmpty').hidden=false}}
  guide();if(s){sums();bigPart(s);musicPart(s);nowPart(s);smooth(s)}watch();covers()},
 pressed(d){if(d==='next'||d==='previous'){jog.tick();if(on)fuzz()}else jog.tick()},
 page(p){page=p;watch();setTimeout(covers,50)},
 hear(o){if(o.t==='shot'){shot(o);return true}if(o.t==='cover'){clearTimeout(askT);have.set(o.id,o.pic||'');asked=null;covers();return true}if(o.t==='sounded'){phoneAlbums.sounded(o.f,o.snd);return true}if((o.t==='erased'||o.t==='unerased')&&heardErase(o))return true;if(o.t==='added'){heardAdd(o);return true}if(o.t==='demo'){if(demo){Object.assign(demo,o);if($('demoNote').textContent==='Asking the TV…'||$('demoNote').textContent==='Saving on the TV…')$('demoNote').textContent='';drawDemo();clipKey='';drawClips()}return true}if(o.t==='dropped'){if(o.from==='demo')$('demoNote').textContent=outSaid(o);else loopSay(outSaid(o));return true}return false},
 lost(){watching=false;on=false;asked=null;clearTimeout(askT);have.clear();drawn='';lastAt=null;quiet();snd=null;clearTimeout(saveT);clearInterval(parkBeat);erasing=false;curWas=null;if($('matchBox').open)$('matchBox').close();if($('shelf').open)$('shelf').close();if($('chanBox').open)$('chanBox').close();closeDemo()}}
shell.paint(link.state,link.ok)
})()
