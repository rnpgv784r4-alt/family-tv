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
 $('moveIt').disabled=$('copyIt').disabled=!picked.size||busy;$('trimIt').disabled=!one?.movie||busy;$('showIt').disabled=!one||busy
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
const WHY={full:'There isn’t enough room on the TV for that. Nothing was changed.',gone:'That isn’t on the TV anymore. Close this and open the album again.'}
window.phoneAlbums={get open(){return !!open},paint:listAlbums,lost(){closeTrim();if(open){open=null;clearTimeout(waitT);if($('albumBox').open)$('albumBox').close()}listAlbums()},
 hear(o){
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
