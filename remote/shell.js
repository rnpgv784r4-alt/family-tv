// What's around the remote: the picture of the TV, the channel guide, sheets, settings and covers. The remote's own commands live in remote.js
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink,calm=matchMedia('(prefers-reduced-motion: reduce)')
const SCENES={winter:'winter-window',street:'lantern-lane',porch:'lakeside-porch',river:'ember-bend'},art=id=>'thumbs/'+(SCENES[id]||'winter-window')+'.webp'
let state=null,on=false,page='remote',lastAt=null,watching=false
// --- The little TV. The picture is a still from the TV, renewed when it changes, so it says so for a video
function shot(o){
 const pic=$('shot'),say=t=>{$('shotEmpty').textContent=t;$('shotEmpty').hidden=!t;pic.hidden=!!t}
 if(o.kind==='menu')say('TV menu');else if(o.kind==='off')say('Picture off');else{say('');const src=o.kind==='scene'?art(o.scene):o.pic;if(pic.getAttribute('src')!==src)pic.src=src}
 $('shotKind').hidden=o.kind!=='video';$('shotKind').textContent='Still from the video';if(!hiss)return;clearTimeout(hiss);hiss=setTimeout(quiet,140)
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
 e.addEventListener('pointerdown',()=>{ran=false;stop();if(!i.disabled)t=setTimeout(()=>{ran=true;nudgeVolume(d);t=setInterval(()=>{nudgeVolume(d);jog.tick()},170)},420)});for(const n of ['pointerup','pointercancel','pointerleave'])e.addEventListener(n,stop)
 e.addEventListener('contextmenu',x=>x.preventDefault());i.onchange=()=>{stop();if(!ran)nudgeVolume(d);ran=false}
}
// --- Covers, asked for one at a time and kept while the app is open
const have=new Map();let asked=null,askT
function covers(){
 if(asked)return;for(const e of document.querySelectorAll('[data-cover]')){const id=+e.dataset.cover,p=have.get(id);if(p){if(!e.style.backgroundImage)e.style.backgroundImage='url("'+p+'")'}else if(p===undefined&&on&&state?.canShow&&e.offsetParent){asked=id;link.send({t:'cover',id});askT=setTimeout(()=>{have.set(asked,'');asked=null;covers()},15000);return}}
}
// --- Channel guide
let drawn=''
function guide(){
 const l=state?.channels||[],key=JSON.stringify(l);if(key!==drawn){
  drawn=key;const rows=l.map((c,i)=>{
   const r=document.createElement('div'),b=document.createElement('button'),n=document.createElement('span'),p=document.createElement('span'),t=document.createElement('span'),s=document.createElement('strong'),k=document.createElement('small'),lamp=document.createElement('i');r.className='chan';b.type='button';b.className='tune';n.className='num';n.textContent=String(i+1).padStart(2,'0');p.className='pic';s.textContent=c.name
   if(c.kind==='scene')p.style.backgroundImage='url("'+art(c.id)+'")';else p.dataset.cover=c.id
   k.textContent=c.kind==='scene'?'Living picture':c.album?link.files(c.count):c.kind==='video'?'Video':'Photo';t.className='what';t.append(s,k);lamp.className='on';b.append(n,p,t,lamp);b.onclick=()=>{jog.tick();link.do('channel',i)};r.append(b)
   if(c.album){const m=document.createElement('button');m.type='button';m.className='more';m.setAttribute('aria-label','Customize '+c.name);m.innerHTML='<svg class="icon"><use href="#i-dots"/></svg>';m.onclick=()=>customize(i);r.append(m)}
   return r})
  $('channels').replaceChildren(...rows.filter((_,i)=>l[i].kind!=='scene'&&!l[i].loops&&!l[i].demo));$('ambient').replaceChildren(...rows.filter((_,i)=>l[i].kind==='scene'));$('ambientRule').hidden=!$('ambient').children.length
  if(!$('channels').children.length)$('channels').innerHTML='<p class="help">No albums on the TV yet. Add photos in Library.</p>'
 }
 strip(l,'loops','loop','Loop ',state?.canLoop,'Tap one and it plays over and over.','Pick a video in any album, tap Copy or Move, and choose Loops. It then plays over and over from here.')
 strip(l,'demo','demo','Clip ',state?.canDemo,'Shows off what the TV can do, with your own videos in between.','Shows off what the TV can do. To add your own videos and photos, open an album, tap Copy or Move, and choose Demo.')
 $('demoGo').hidden=!state?.canDemo;$('demoGo').disabled=!on||!!state?.demo;$('demoGo').textContent=state?.demo?'The demo is playing':'Play the demo'
 for(const r of document.querySelectorAll('.chan')){const i=+r.querySelector('.num').textContent-1,b=r.querySelector('.tune');b.disabled=!on;b.setAttribute('aria-pressed',String(i===state?.at));const m=r.querySelector('.more');if(m)m.disabled=!on}
}
// Loops and Demo: a row of small pictures, one for each video in them
function strip(l,kind,id,word,can,full,none){
 const at=l.findIndex(c=>c[kind]),c=l[at],box=$(id+'List'),key=JSON.stringify([at,c?.[kind]]);$(id+'Rule').hidden=$(id+'Help').hidden=!can;$(id+'Help').textContent=c?full:none
 if(box.dataset.key!==key){box.dataset.key=key;$(id+'Num').textContent=c?'CH '+String(at+1).padStart(2,'0'):'';box.replaceChildren(...(c?.[kind]||[]).map((x,i)=>{const b=document.createElement('button'),p=document.createElement('span'),k=document.createElement('small');b.type='button';b.dataset.f=x.f;p.className='pic';p.dataset.cover=x.f;k.textContent=word+(i+1);b.setAttribute('aria-label','Play '+x.name);b.append(p,k);b.onclick=()=>{jog.tick();link.send({t:'show-file',f:x.f})};return b}))}
 for(const b of box.children){b.disabled=!on;b.setAttribute('aria-pressed',String(at===state?.at&&+b.dataset.f===state.cur))}
}
$('demoGo').onclick=()=>link.do('demo')
let ch=-1;lookPicker($('chanLook'),x=>link.do('lookOf',{ch,look:x}))
function customize(i){ch=i;const c=state.channels[i];$('chanTitle').textContent=c.name;$('chanLook').hidden=!c.look||!state.canShow;if(c.look)$('chanLook').mark(c.look);$('chanBox').showModal()}
$('chanClose').onclick=()=>$('chanBox').close();$('chanSongs').onclick=()=>{const c=state.channels[ch];$('chanBox').close();phoneAlbums.tune(c.id)};$('chanOpen').onclick=()=>{const c=state.channels[ch];$('chanBox').close();phoneAlbums.show(c.id)}
// --- Bottom sheets. The part itself moves out of Settings while the sheet is open, so there is only ever one of each control
let home=null
function shelf(id,title){const e=$(id);home={e,at:e.parentNode};$('shelfTitle').textContent=title;$('shelfBody').replaceChildren(e);$('shelf').showModal()}
function putBack(){if(!home)return;link.closeAdjust();home.at.append(home.e);home=null}
$('shelf').addEventListener('close',putBack);$('shelfClose').onclick=()=>$('shelf').close()
for(const id of ['shelf','chanBox','soundBox'])$(id).addEventListener('click',e=>{if(e.target===$(id))$(id).close()})
$('sleepIt').querySelector('input').onchange=()=>shelf('sleepPart','Sleep timer');$('pictureIt').querySelector('input').onchange=()=>shelf('picturePart','Picture');$('preview').onclick=()=>link.page('channels')
// --- Sound of one video. Heard on the TV at once, saved on Done
let snd=null,sndT
const words=g=>g===0?'normal':(g>0?'louder':'softer')+' by '+Math.abs(g)
function paintSound(){$('soundGain').value=snd.g;$('soundGain').style.setProperty('--fill',(snd.g+12)/24*100+'%');$('soundSaid').textContent=words(snd.g);for(const b of $('soundClean').children)b.setAttribute('aria-pressed',String(+b.dataset.clean===snd.clean))}
const sendSound=keep=>link.send({t:'sound',f:snd.f,g:snd.g,clean:snd.clean,keep})
function sound(o){snd={f:o.f,g:o.snd?.g||0,clean:o.snd?.clean||0,done:o.done,touched:false};$('soundName').textContent=(o.name?o.name+'. ':'')+'You hear changes on the TV right away.';$('soundNote').textContent='';paintSound();$('soundBox').showModal();sendSound(false)}
$('soundIt').onclick=()=>{if(state?.canShow===undefined||!state.cur)return;const c=state.channels[state.at];sound({f:state.cur,snd:state.snd,name:c?.name})}
$('soundGain').oninput=()=>{let g=+$('soundGain').value;if(Math.abs(g)<1)g=0;snd.g=g;snd.touched=true;paintSound();clearTimeout(sndT);sndT=setTimeout(()=>snd&&sendSound(false),70)}
for(const b of $('soundClean').children)b.onclick=()=>{snd.clean=+b.dataset.clean;snd.touched=true;paintSound();sendSound(false)}
$('soundBox').addEventListener('close',()=>{if(!snd)return;clearTimeout(sndT);sendSound(true);if(snd.touched)snd.done?.(snd.g||snd.clean?{g:snd.g,clean:snd.clean}:null);snd=null});$('soundClose').onclick=()=>$('soundBox').close()
// --- Settings: one section open at a time, and each says how it's set
const parts=[...document.querySelectorAll('details[name=set]')];for(const d of parts)d.addEventListener('toggle',()=>{if(d.open)for(const x of parts)if(x!==d)x.open=false})
const LOOK={single:'One at a time',spatial:'3D photos',collage:'Still',unpack:'Pile',slide:'Slide in',unfold:'Unfold',pop:'Pop in',closeup:'Close-up',mix:'Surprise mix'}
function sums(){
 const s=state,t=(id,x)=>{$(id).textContent=x||''},c=s?.channels[s.at];if(!s)return
 t('sumPicture',LOOK[c?.look]||'');t('sumLight',s.light?'Day '+s.light.day+'%, night '+s.light.night+'%':'');t('sumPower',s.wakeAt&&s.sleepAt?timeDial.said(s.wakeAt)+' to '+timeDial.said(s.sleepAt):s.wakeAt?'On at '+timeDial.said(s.wakeAt):s.sleepAt?'Off at '+timeDial.said(s.sleepAt):'Off')
 t('sumSleep',s.nap?s.nap+' min left':'Off');t('sumSound',s.songs===undefined?'':s.songs?'Songs on':'Songs off');t('sumClock',s.beside===undefined?'':(s.beside?'On':'Off')+(s.zip?', '+s.zip:''));t('sumPlay',s.shuffle===undefined?'':s.shuffle?'Mixed order':'In order');t('sumDevice',on?'Connected':'Not connected');t('sumAbout',/^(Update ready|Preparing)/.test(s.canUpdate||'')?'Updating':'')
 $('sleepSaid').textContent=s.nap?s.nap+' min':'Sleep';$('sleepIt').classList.toggle('lit',!!s.nap);$('mute').classList.toggle('lit',!!s.muted);$('songCount').textContent=s.canSongs===undefined?'':s.canSongs===1?'1 song':s.canSongs+' songs'
}
$('uploadInfo').onclick=()=>{const h=$('uploadHelp');h.hidden=!h.hidden;$('uploadInfo').setAttribute('aria-expanded',String(!h.hidden))}
window.shell={covers,volume,sound,
 paint(s,x){state=s;on=x;if(!s||!x){$('shotEmpty').textContent=x?'':'Not connected';if(!x){$('shotEmpty').hidden=false;$('shot').hidden=true;$('shotKind').hidden=true}}
  const gone=!on||!s||s.at<0||!s.powered;for(const k of ['sleepIt','pictureIt']){$(k).querySelector('input').disabled=gone;$(k).classList.toggle('off',gone)}$('soundIt').disabled=!on||!s?.film||!s.canShow
  if(s){if(lastAt!==null&&s.at!==lastAt&&s.at>=0&&lastAt>=0&&!hiss)fuzz();lastAt=s.at;if(on&&!s.canShow){$('shotEmpty').textContent='Update the TV to see its picture here';$('shotEmpty').hidden=false}}
  guide();sums();watch();covers()},
 pressed(d){if(d==='next'||d==='previous'){jog.tick();if(on)fuzz()}else jog.tick()},
 page(p){page=p;watch();setTimeout(covers,50)},
 hear(o){if(o.t==='shot'){shot(o);return true}if(o.t==='cover'){clearTimeout(askT);have.set(o.id,o.pic||'');asked=null;covers();return true}if(o.t==='sounded'){return true}return false},
 lost(){watching=false;on=false;asked=null;clearTimeout(askT);have.clear();drawn='';lastAt=null;quiet();if($('soundBox').open){snd=null;$('soundBox').close()}if($('chanBox').open)$('chanBox').close()}}
shell.paint(link.state,link.ok)
})()
