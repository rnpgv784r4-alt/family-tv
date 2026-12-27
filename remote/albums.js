// The phone's album screen: open an album, tap photos or videos, then move, copy, trim or show them.
(()=>{
const $=id=>document.getElementById(id),link=window.phoneLink
let open=null,items=[],total=0,picked=new Set(),mode='',busy=false,trim=null,frameAt=null,frameBusy=false,waitT
const files=n=>n+(n===1?' file':' files'),time=t=>{t=Math.round(t*10)/10;const m=Math.floor(t/60),x=t-m*60;return m+':'+(x<10?'0':'')+(Number.isInteger(+x.toFixed(1))?Math.round(x):x.toFixed(1))}
const groups=()=>{const l=link.state?.channels||[],a=l.filter(c=>c.album).map(c=>({id:c.id,name:c.name,count:c.count})),one=l.filter(c=>!c.album&&c.kind!=='scene').length;if(one)a.push({id:'singles',name:'Not in an album',count:one});return a}
function listAlbums(){
 const l=link.state?.canSort&&link.ok?groups():[];$('albumsBox').hidden=!l.length;const key=JSON.stringify(l);if($('albumList').dataset.key===key)return;$('albumList').dataset.key=key
 $('albumList').replaceChildren(...l.map(a=>{const b=document.createElement('button'),n=document.createElement('strong'),k=document.createElement('small');b.type='button';n.textContent=a.name;k.textContent=files(a.count);b.append(n,k);b.onclick=()=>openAlbum(a);return b}))
}
function openAlbum(a){open=a;items=[];total=a.count;picked.clear();mode='';busy=false;$('albumNote').textContent='';$('albumTitle').textContent=a.name;$('albumGrid').replaceChildren();if(!$('albumBox').open)$('albumBox').showModal();paint();ask(0)}
const ask=at=>{clearTimeout(waitT);link.send({t:'album',id:open.id,at});waitT=setTimeout(()=>open&&items.length<total&&ask(items.length),20000)}
function closeAlbum(){open=null;clearTimeout(waitT);if($('albumBox').open)$('albumBox').close();link.send({t:'album-done'})}
function paint(){
 const one=picked.size===1?items.find(i=>picked.has(i.f)):null
 $('albumHint').textContent=picked.size?picked.size+' picked':total?'Tap photos or videos to pick them.'+(items.length<total?' Loading '+items.length+' of '+total+'…':''):'This album is empty.'
 for(const b of $('albumGrid').children)b.setAttribute('aria-pressed',String(picked.has(+b.dataset.f)))
 $('moveIt').disabled=$('copyIt').disabled=!picked.size||busy;$('trimIt').disabled=!one?.movie||busy;$('zoomIt').disabled=!one||busy;$('showIt').disabled=!one||busy
 $('sortBox').hidden=!mode;$('albumButtons').hidden=!!mode
}
function tile(i){
 const b=document.createElement('button');b.type='button';b.dataset.f=i.f;b.setAttribute('aria-label',(i.movie?'Video ':'Photo ')+i.name)
 if(i.pic){const p=new Image();p.src=i.pic;p.alt='';b.append(p)}else{const t=document.createElement('span');t.className='noPic';t.textContent=i.name;b.append(t)}
 if(i.movie){const t=document.createElement('span');t.className='film';t.textContent=i.cut?'▶ trimmed':'▶';b.append(t)}
 b.onclick=()=>{if(busy)return;picked.has(i.f)?picked.delete(i.f):picked.add(i.f);paint()};return b
}
function choose(m){
 mode=m;const l=groups().filter(a=>a.id!==open.id&&a.id!=='singles');$('sortTo').replaceChildren(...l.map(a=>new Option(a.name,a.id)),new Option('A new album',''));$('sortNameBox').hidden=$('sortTo').value!=='';$('sortName').value=''
 $('sortLabel').textContent=(m==='copy'?'Copy ':'Move ')+files(picked.size)+' to';$('sortGo').textContent=m==='copy'?'Copy':'Move';paint()
}
$('sortTo').onchange=()=>$('sortNameBox').hidden=$('sortTo').value!==''
$('moveIt').onclick=()=>choose('move');$('copyIt').onclick=()=>choose('copy');$('sortCancel').onclick=()=>{mode='';paint()}
$('sortGo').onclick=()=>{const to=$('sortTo').value,name=$('sortName').value.trim();if(!to&&!name){$('sortName').focus();$('albumNote').textContent='Give the new album a name first.';return}busy=true;$('albumNote').textContent='Saving on the TV…';link.send({t:'shift',from:open.id,to:to?+to:0,name,files:[...picked],copy:mode==='copy'});mode='';paint()}
$('showIt').onclick=()=>{link.send({t:'show-file',f:[...picked][0]});$('albumNote').textContent='Showing it on the TV.'}
$('albumClose').onclick=closeAlbum;$('albumBox').addEventListener('cancel',e=>{e.preventDefault();closeAlbum()})
// Trimming. The TV keeps the whole video and only plays the part between start and end
$('trimIt').onclick=()=>{const i=items.find(i=>picked.has(i.f));trim={f:i.f,len:0,from:0,to:0};frameAt=null;frameBusy=false;$('trimPic').removeAttribute('src');$('trimNote').textContent='Opening the video…';for(const b of $('trimBox').querySelectorAll('input,[data-nudge],#trimSave,#trimWhole'))b.disabled=true;$('trimBox').showModal();link.send({t:'film',f:i.f})}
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
// Close-ups. Shows pictures from the video, each with a box where the TV zooms in. Drag the box to move it
let zoom=null,zoomT,zoomBeat
const say=t=>$('zoomNote').textContent=t,lock=x=>{for(const b of ['zoomSave','zoomAuto','zoomAll','zoomSize','zoomSoft','zoomSplit','zoomFull'])$(b).disabled=x}
$('zoomIt').onclick=()=>{if(!link.state?.canZoom){$('albumNote').textContent=link.state?.canZoom===false?'This TV’s browser can’t show close-ups.':'The TV needs its update first. Tap Done, then Remote, then Update the TV now under Extras.';return}const i=items.find(i=>picked.has(i.f));zoom={f:i.f,movie:i.movie,spots:[],n:0,on:0};$('zoomPic').querySelector('img').removeAttribute('src');$('zoomPic').style.width=$('zoomPic').style.height='0';$('zoomStrip').replaceChildren();$('zoomHelp').textContent='';say('Getting pictures from the TV…');lock(true);$('zoomBox').showModal();link.send({t:'spots',f:i.f});clearTimeout(zoomT);zoomT=setTimeout(()=>zoom&&!zoom.n&&say('The TV isn’t answering. Close this and try again.'),25000);clearInterval(zoomBeat);zoomBeat=setInterval(()=>link.send({t:'still-here'}),12000)}
const closeZoom=()=>{if(!zoom)return;zoom=null;clearTimeout(zoomT);clearInterval(zoomBeat);if($('zoomBox').open)$('zoomBox').close()}
$('zoomCancel').onclick=()=>{closeZoom();link.send({t:'spots-done'})};$('zoomBox').addEventListener('cancel',e=>{e.preventDefault();$('zoomCancel').onclick()})
// A full-screen box has the shape of the whole TV screen, a split one the shape of the space beside the video
const shapeOf=p=>p.full?zoom.wide:zoom.shape,plain=p=>!zoom.room&&!p.full,most=p=>Math.min(1,zoom.main/shapeOf(p)),boxOf=(cx,cy,h,p)=>{h=Math.max(.15*most(p),Math.min(most(p),h));const w=h*shapeOf(p)/zoom.main;return {x:Math.max(0,Math.min(1-w,cx-w/2)),y:Math.max(0,Math.min(1-h,cy-h/2)),w,h}}
const put=(e,b)=>{for(const [k,x] of [['left',b.x],['top',b.y],['width',b.w],['height',b.h]])e.style[k]=x*100+'%'}
function showZoom(){
 const p=zoom.spots[zoom.on];if(!p)return;const frame=$('zoomPic').parentNode,h=Math.min(frame.clientHeight,frame.clientWidth/zoom.main);$('zoomPic').style.width=h*zoom.main+'px';$('zoomPic').style.height=h+'px';const i=$('zoomPic').querySelector('img');if(i.src!==p.pic)i.src=p.pic
 put($('zoomMark'),p.box);$('zoomMark').hidden=plain(p);$('zoomSize').disabled=plain(p)||$('zoomSave').disabled;$('zoomSplit').setAttribute('aria-pressed',String(!p.full));$('zoomFull').setAttribute('aria-pressed',String(!!p.full));$('softRow').hidden=!zoom.room||p.full;soften();$('zoomSize').value=p.box.h/most(p)*100;$('zoomSize').style.setProperty('--fill',($('zoomSize').value-15)/85*100+'%')
 ;[...$('zoomStrip').children].forEach((b,n)=>{b.setAttribute('aria-pressed',String(n===zoom.on));const m=b.querySelector('i');m.hidden=plain(zoom.spots[n]);put(m,zoom.spots[n].box)})
}
const move=(box,p=zoom.spots[zoom.on])=>{p.box=box;p.sure=p.mine=true;showZoom();say('Tap Save to keep it.')}
let grab=null;const spotAt=e=>{const r=$('zoomPic').getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
$('zoomPic').onpointerdown=e=>{const p=zoom?.spots[zoom.on];if(!p||plain(p)||$('zoomSize').disabled)return;e.preventDefault();$('zoomPic').setPointerCapture(e.pointerId);const [x,y]=spotAt(e),b=p.box,cx=b.x+b.w/2,cy=b.y+b.h/2,inside=x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;grab=inside?[cx-x,cy-y]:[0,0];if(!inside)move(boxOf(x,y,b.h,p))}
$('zoomPic').onpointermove=e=>{if(!grab||!zoom)return;const [x,y]=spotAt(e);const p=zoom.spots[zoom.on];move(boxOf(x+grab[0],y+grab[1],p.box.h,p))}
$('zoomPic').onpointerup=$('zoomPic').onpointercancel=()=>grab=null
$('zoomSize').oninput=()=>{const p=zoom.spots[zoom.on],b=p.box;move(boxOf(b.x+b.w/2,b.y+b.h/2,$('zoomSize').value/100*most(p),p))}
// Changing between split and full keeps the same middle, or uses the TV's own pick while nobody has moved the box
function setFull(x){const p=zoom.spots[zoom.on];if(!!p.full===x)return;p.full=x;const b=p.box,auto=!p.mine&&(x?p.big:p.small);p.box=auto?{...auto}:boxOf(b.x+b.w/2,b.y+b.h/2,x?most(p)*(zoom.room?1:.6):Math.max(b.h,most(p)*.5),p);p.sure=true;showZoom();say('Tap Save to keep it.')}
$('zoomSplit').onclick=()=>setFull(false);$('zoomFull').onclick=()=>setFull(true)
const soften=()=>$('zoomMark').classList.toggle('soft',$('zoomSoft').checked&&!zoom?.spots[zoom.on]?.full);$('zoomSoft').onchange=soften
$('zoomAll').onclick=()=>{const {box:b,full}=zoom.spots[zoom.on];for(const p of zoom.spots){p.full=full;move({...b},p)}say('Every picture is set the same now. Tap Save to keep it.')}
$('zoomSave').onclick=()=>{lock(true);say('Saving on the TV…');link.send({t:'zoom',f:zoom.f,soft:$('zoomSoft').checked,points:zoom.spots.every(plain)?null:zoom.spots.map(p=>({at:p.at,...p.box,full:!!p.full}))})}
$('zoomAuto').onclick=()=>{lock(true);say('Saving on the TV…');link.send({t:'zoom',f:zoom.f,soft:$('zoomSoft').checked,points:null})}
function heardZoom(o){
 if(!zoom||o.f&&o.f!==zoom.f)return
 if(o.t==='spots'){if(o.why){zoom.n=-1;say(o.why==='fits'?'This one fills most of the TV screen by itself, so there’s no room for a close-up beside it.':o.why==='gone'?WHY.gone:o.why==='slow'?'The TV is too busy right now. Close this and try again in a moment.':'The TV can’t open this one.');return}Object.assign(zoom,{n:o.n,main:o.main,shape:o.shape,own:o.own,wide:o.wide||o.shape,room:o.room!==false});$('zoomModes').hidden=!o.wide;$('zoomSplit').textContent=zoom.room?'Split screen':'No close-up';$('zoomSoft').checked=!!o.soft;soften();$('zoomHelp').textContent=zoom.movie?'Tap each picture to set that part of the video. The box is what the TV zooms in on, so drag it where you want.':'The box is what the TV zooms in on, so drag it where you want.';$('zoomAll').hidden=$('zoomStrip').hidden=o.n<2}
 if(o.t==='spot'){
  if(o.i!==zoom.spots.length)return;const mine=o.full?o.big:o.box,p={at:o.at,pic:o.pic,full:!!o.full,small:o.box,big:o.big,sure:!!mine,mine:zoom.own},near=zoom.spots.findLast(z=>z.sure&&z.full===p.full)?.box;p.box=mine||(near?{...near}:boxOf(.5,.42,most(p)*(p.full?1:.6),p));if(mine&&!zoom.spots.some(z=>z.sure))for(const q of zoom.spots)if(q.full===p.full)q.box={...mine}
  zoom.spots.push(p);const b=document.createElement('button'),i=new Image(),m=document.createElement('i'),n=o.i;b.type='button';b.style.width=76*Math.max(.45,zoom.main)+'px';b.setAttribute('aria-label','Picture '+(n+1)+(zoom.movie?', at '+time(o.at):''));i.src=o.pic;i.alt='';b.append(i,m);b.onclick=()=>{zoom.on=n;showZoom()};$('zoomStrip').append(b);showZoom()
  if(zoom.spots.length<zoom.n)say('Getting pictures from the TV… '+zoom.spots.length+' of '+zoom.n);else{lock(false);showZoom();$('zoomAuto').disabled=!zoom.own;say(zoom.own?'You set this one. Automatic undoes that.':!zoom.room?'This one fills most of the screen, so it has no split. Tap Full screen to zoom in.':zoom.spots.some(q=>q.sure)?'These are the spots the TV picked.':'The TV didn’t find anyone here, so place the box yourself.')}
 }
 if(o.t==='zoomed'){if(!o.ok){lock(false);showZoom();say(WHY[o.why]||'That didn’t work. Try again.');return}const zoomedSplit=zoom.spots.some(p=>!p.full);closeZoom();$('albumNote').textContent=o.own?'Saved. '+($('zoomSoft').checked&&zoomedSplit?'The close-up is blurred.':'The TV zooms in where you put the box.'):'Saved. The TV decides by itself again.';link.send({t:'spots-done'})}
}
const WHY={full:'There isn’t enough room on the TV for that. Nothing was changed.',gone:'That isn’t on the TV anymore. Close this and open the album again.'}
window.phoneAlbums={get open(){return !!open},paint:listAlbums,lost(){closeTrim();closeZoom();if(open){open=null;clearTimeout(waitT);if($('albumBox').open)$('albumBox').close()}listAlbums()},
 hear(o){
  if(['spots','spot','zoomed'].includes(o.t))return heardZoom(o)
  if(o.t==='album'){if(!open||o.id!==open.id||o.at!==items.length)return;total=o.total;items.push(...o.items);$('albumGrid').append(...o.items.map(tile));paint();if(o.items.length&&items.length<total)ask(items.length);else clearTimeout(waitT)}
  if(o.t==='shifted'){busy=false;if(!open)return;if(!o.ok){$('albumNote').textContent=WHY[o.why]||'That didn’t work. Try again.';paint();return}
   const text=files(o.n)+(o.copy?' copied to ':' moved to ')+o.name+'.'+(o.had?' '+(o.had===o.n&&o.n===1?'It was':o.had+(o.had===1?' was':' were'))+' already there, so nothing was added twice.':'')
   if(o.copy){picked.clear();paint()}else{for(const b of [...$('albumGrid').children])if(picked.has(+b.dataset.f))b.remove();items=items.filter(i=>!picked.has(i.f));total-=o.n;picked.clear();paint();if(items.length<total)ask(items.length)}$('albumNote').textContent=text}
  if(o.t==='film'&&trim?.f===o.f){if(o.bad){$('trimNote').textContent='The TV can’t open this video for trimming.';return}trim.len=o.len;trim.from=o.cut?.from||0;trim.to=o.cut?Math.min(o.cut.to,o.len):o.len;for(const r of ['trimFrom','trimTo']){$(r).max=o.len;$(r).step=.1}for(const b of $('trimBox').querySelectorAll('input,[data-nudge],#trimSave,#trimWhole'))b.disabled=false;showTrim();peek(trim.from)}
  if(o.t==='frame'){frameBusy=false;if(trim?.f===o.f){if(o.pic)$('trimPic').src=o.pic;if(frameAt!==null)peek(frameAt)}}
  if(o.t==='cut'&&trim?.f===o.f){if(!o.ok){$('trimNote').textContent=WHY[o.why]||'That didn’t work. Try again.';for(const b of ['trimSave','trimWhole'])$(b).disabled=false;return}const i=items.find(i=>i.f===o.f);if(i){i.cut=o.cut;const b=$('albumGrid').querySelector(`[data-f="${i.f}"]`);b?.replaceWith(tile(i))}closeTrim();paint();$('albumNote').textContent=o.cut?'Trimmed. The whole video is kept, so you can undo it here.':'It plays the whole video again.'}
 }}
listAlbums()
})()
